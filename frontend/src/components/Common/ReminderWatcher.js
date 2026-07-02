import { useCallback, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { AppointmentAPI, MedicineAPI, TaskAPI } from '../../services/api.service';
import { useAuth } from '../../contexts/AuthContext';

const CHECK_INTERVAL_MS = 30000;
const REMINDER_WINDOW_MINUTES = 1;

const getToday = () => new Date().toISOString().slice(0, 10);
const timeToMinutes = (time) => {
  if (!time || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const isToday = (value) => {
  if (!value) return true;
  return new Date(value).toISOString().slice(0, 10) === getToday();
};

const isDueNow = (time) => {
  const scheduled = timeToMinutes(time);
  if (scheduled === null) return false;
  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();
  return Math.abs(current - scheduled) <= REMINDER_WINDOW_MINUTES;
};

const speak = (message) => {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  utterance.volume = 1;
  window.speechSynthesis.speak(utterance);
};

const playBeep = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const audioContext = new AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, audioContext.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.8);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.85);
  } catch (error) {
    // Some browsers block audio until the user interacts with the page.
  }
};

const ReminderWatcher = () => {
  const { isAuthenticated, token, user } = useAuth();
  const remindedRef = useRef(new Set());

  const remind = useCallback((key, message) => {
    const todayKey = `${getToday()}-${key}`;
    if (remindedRef.current.has(todayKey)) return;
    remindedRef.current.add(todayKey);
    playBeep();
    speak(message);
    toast(message, { duration: 12000, icon: '🔔' });

    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('AI Memory Assistant', { body: message });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((permission) => {
          if (permission === 'granted') new Notification('AI Memory Assistant', { body: message });
        });
      }
    }
  }, []);

  const checkReminders = useCallback(async () => {
    if (!isAuthenticated || !token || user?.role === 'caregiver') return;

    try {
      const [medicinesRes, appointmentsRes, tasksRes] = await Promise.all([
        MedicineAPI.getAll({ status: 'active' }),
        AppointmentAPI.getAll({ status: 'upcoming' }),
        TaskAPI.getAll({ status: 'pending' }),
      ]);

      medicinesRes.data.forEach((medicine) => {
        if (!medicine.taken && isDueNow(medicine.reminderTime)) {
          remind(`medicine-${medicine._id}-${medicine.reminderTime}`, `Reminder. You have to take ${medicine.name} ${medicine.dosage || ''} now.`);
        }
      });

      appointmentsRes.data.forEach((appointment) => {
        if (isToday(appointment.date) && isDueNow(appointment.time)) {
          remind(`appointment-${appointment._id}-${appointment.time}`, `Reminder. You have an appointment with Dr. ${appointment.doctorName} right now.`);
        }
      });

      tasksRes.data.forEach((task) => {
        if (isDueNow(task.time)) {
          remind(`task-${task._id}-${task.time}`, `Reminder. You have to do your task now: ${task.title}.`);
        }
      });
    } catch (error) {
      // Keep reminders quiet if the API is briefly unavailable.
    }
  }, [isAuthenticated, token, user?.role, remind]);

  useEffect(() => {
    checkReminders();
    const interval = setInterval(checkReminders, CHECK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [checkReminders]);

  return null;
};

export default ReminderWatcher;
