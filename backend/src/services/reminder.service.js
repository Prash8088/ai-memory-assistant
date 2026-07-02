const Medicine = require('../models/Medicine.model');
const Appointment = require('../models/Appointment.model');
const Task = require('../models/Task.model');
const Notification = require('../models/Notification.model');
const User = require('../models/User.model');
const nodemailer = require('nodemailer');

class ReminderService {
  constructor() {
    // FIXED: Changed from createTransporter to createTransport
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
  }

  async checkReminders() {
    try {
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5);
      const currentDate = now.toISOString().split('T')[0];

      console.log(`Checking reminders at ${currentTime} on ${currentDate}`);

      await this.checkMedicineReminders(currentTime, currentDate, now);
      await this.checkAppointmentReminders(currentDate, now);
      await this.checkTaskReminders(currentTime, currentDate, now);
    } catch (error) {
      console.error('Error checking reminders:', error);
    }
  }

  async checkMedicineReminders(currentTime, currentDate, now) {
    const medicines = await Medicine.find({
      status: 'active',
      reminderTime: currentTime,
      startDate: { $lte: now },
      $or: [{ endDate: { $gte: now } }, { endDate: null }]
    });

    for (const medicine of medicines) {
      const alreadyTaken = medicine.history.some(
        h => h.date.toISOString().split('T')[0] === currentDate && h.taken
      );

      if (!alreadyTaken) {
        await this.sendMedicineReminder(medicine);
      }
    }
  }

  async checkAppointmentReminders(currentDate, now) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowDate = tomorrow.toISOString().split('T')[0];

    const todayAppointments = await Appointment.find({
      date: { $gte: new Date(currentDate), $lt: new Date(tomorrowDate) },
      status: 'upcoming'
    });

    for (const appointment of todayAppointments) {
      if (!appointment.reminderSent.hourBefore) {
        const appointmentDateTime = new Date(appointment.date);
        const [hours, minutes] = appointment.time.split(':');
        appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0);

        const hourBefore = new Date(appointmentDateTime);
        hourBefore.setHours(hourBefore.getHours() - 1);

        if (now >= hourBefore) {
          await this.sendAppointmentReminder(appointment, 'hour');
          appointment.reminderSent.hourBefore = true;
          await appointment.save();
        }
      }
    }

    const dayAfterTomorrow = new Date(tomorrow);
    dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 1);
    const dayAfterTomorrowDate = dayAfterTomorrow.toISOString().split('T')[0];

    const tomorrowAppointments = await Appointment.find({
      date: { $gte: new Date(tomorrowDate), $lt: new Date(dayAfterTomorrowDate) },
      status: 'upcoming',
      'reminderSent.dayBefore': false
    });

    for (const appointment of tomorrowAppointments) {
      await this.sendAppointmentReminder(appointment, 'day');
      appointment.reminderSent.dayBefore = true;
      await appointment.save();
    }
  }

  async checkTaskReminders(currentTime, currentDate, now) {
    const tasks = await Task.find({
      status: 'pending',
      time: currentTime
    });

    for (const task of tasks) {
      const alreadyCompleted = task.history.some(
        h => h.date.toISOString().split('T')[0] === currentDate && h.completed
      );

      if (!alreadyCompleted) {
        await this.sendTaskReminder(task);
      }
    }
  }

  async sendMedicineReminder(medicine) {
    const user = await User.findById(medicine.userId);
    if (!user) return;

    await Notification.create({
      userId: medicine.userId,
      type: 'medicine',
      title: '💊 Medicine Reminder',
      message: `Time to take ${medicine.name} (${medicine.dosage})`,
      actionUrl: '/medicines',
      metadata: { medicineId: medicine._id }
    });

    if (user.email) {
      try {
        await this.transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: user.email,
          subject: '💊 Medicine Reminder',
          html: `
            <h1>Medicine Reminder</h1>
            <p><strong>Medicine:</strong> ${medicine.name}</p>
            <p><strong>Dosage:</strong> ${medicine.dosage}</p>
            <p><strong>Time:</strong> ${medicine.reminderTime}</p>
            <p>Please take your medicine now.</p>
          `
        });
      } catch (error) {
        console.error('Email send error:', error);
      }
    }

    console.log(`Medicine reminder sent: ${medicine.name} to ${user.fullName}`);
  }

  async sendAppointmentReminder(appointment, type) {
    const user = await User.findById(appointment.userId);
    if (!user) return;

    const message = type === 'day'
      ? `You have an appointment with Dr. ${appointment.doctorName} tomorrow at ${appointment.time}`
      : `You have an appointment with Dr. ${appointment.doctorName} in 1 hour at ${appointment.time}`;

    await Notification.create({
      userId: appointment.userId,
      type: 'appointment',
      title: '📅 Appointment Reminder',
      message,
      actionUrl: '/appointments',
      metadata: { appointmentId: appointment._id }
    });

    if (user.email) {
      try {
        await this.transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: user.email,
          subject: '📅 Appointment Reminder',
          html: `
            <h1>Appointment Reminder</h1>
            <p><strong>Doctor:</strong> ${appointment.doctorName}</p>
            <p><strong>Date:</strong> ${appointment.date.toLocaleDateString()}</p>
            <p><strong>Time:</strong> ${appointment.time}</p>
            ${appointment.hospitalName ? `<p><strong>Hospital:</strong> ${appointment.hospitalName}</p>` : ''}
            <p>${type === 'day' ? 'This appointment is tomorrow.' : 'This appointment is in 1 hour.'}</p>
          `
        });
      } catch (error) {
        console.error('Email send error:', error);
      }
    }
  }

  async sendTaskReminder(task) {
    const user = await User.findById(task.userId);
    if (!user) return;

    await Notification.create({
      userId: task.userId,
      type: 'task',
      title: '✅ Task Reminder',
      message: `Don't forget to complete: ${task.title}`,
      actionUrl: '/tasks',
      metadata: { taskId: task._id }
    });

    if (user.email) {
      try {
        await this.transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: user.email,
          subject: '✅ Task Reminder',
          html: `
            <h1>Task Reminder</h1>
            <p><strong>Task:</strong> ${task.title}</p>
            <p><strong>Time:</strong> ${task.time}</p>
            ${task.description ? `<p><strong>Description:</strong> ${task.description}</p>` : ''}
            <p>Please complete your task.</p>
          `
        });
      } catch (error) {
        console.error('Email send error:', error);
      }
    }
  }
}

const reminderService = new ReminderService();
exports.checkReminders = () => reminderService.checkReminders();