const User = require('../models/User.model');
const Medicine = require('../models/Medicine.model');
const Appointment = require('../models/Appointment.model');
const Task = require('../models/Task.model');
const Notification = require('../models/Notification.model');

const ensureCaregiverAccess = async (caregiverId, elderId) => {
  const elder = await User.findOne({
    _id: elderId,
    role: 'elderly',
    caregiverId
  }).select('-password');

  return elder;
};

exports.getElders = async (req, res) => {
  try {
    const elders = await User.find({
      role: 'elderly',
      caregiverId: req.userId
    }).select('-password').sort({ fullName: 1 });

    res.json(elders);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.linkElder = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Elder email is required' });
    }

    const elder = await User.findOne({
      email: email.toLowerCase().trim(),
      role: 'elderly'
    });

    if (!elder) {
      return res.status(404).json({ message: 'No elderly user found with that email' });
    }

    elder.caregiverId = req.userId;
    await elder.save();

    res.json({
      message: 'Elder linked successfully',
      elder: {
        id: elder._id,
        fullName: elder.fullName,
        email: elder.email,
        age: elder.age,
        gender: elder.gender,
        phoneNumber: elder.phoneNumber
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getElderOverview = async (req, res) => {
  try {
    const { elderId } = req.params;
    const elder = await ensureCaregiverAccess(req.userId, elderId);

    if (!elder) {
      return res.status(404).json({ message: 'Elder not found or not linked to you' });
    }

    const [medicines, appointments, tasks] = await Promise.all([
      Medicine.find({ userId: elderId }).sort({ reminderTime: 1 }),
      Appointment.find({ userId: elderId }).sort({ date: 1, time: 1 }),
      Task.find({ userId: elderId }).sort({ time: 1 })
    ]);

    res.json({ elder, medicines, appointments, tasks });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.addMedicineForElder = async (req, res) => {
  try {
    const { elderId } = req.params;
    const elder = await ensureCaregiverAccess(req.userId, elderId);

    if (!elder) {
      return res.status(404).json({ message: 'Elder not found or not linked to you' });
    }

    const { name, dosage, frequency, reminderTime, startDate, endDate, notes } = req.body;
    const medicine = await Medicine.create({
      userId: elderId,
      name,
      dosage,
      frequency,
      reminderTime,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      notes
    });

    await Notification.create({
      userId: elderId,
      type: 'system',
      title: 'Medicine Added by Caregiver',
      message: `${req.user.fullName} added medicine "${name}" to your schedule.`,
      actionUrl: '/medicines'
    });

    res.status(201).json({ message: 'Medicine added for elder', medicine });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.addAppointmentForElder = async (req, res) => {
  try {
    const { elderId } = req.params;
    const elder = await ensureCaregiverAccess(req.userId, elderId);

    if (!elder) {
      return res.status(404).json({ message: 'Elder not found or not linked to you' });
    }

    const { doctorName, hospitalName, department, date, time, notes } = req.body;
    const appointment = await Appointment.create({
      userId: elderId,
      doctorName,
      hospitalName,
      department,
      date: new Date(date),
      time,
      notes
    });

    await Notification.create({
      userId: elderId,
      type: 'system',
      title: 'Appointment Added by Caregiver',
      message: `${req.user.fullName} scheduled an appointment with Dr. ${doctorName}.`,
      actionUrl: '/appointments'
    });

    res.status(201).json({ message: 'Appointment added for elder', appointment });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.addTaskForElder = async (req, res) => {
  try {
    const { elderId } = req.params;
    const elder = await ensureCaregiverAccess(req.userId, elderId);

    if (!elder) {
      return res.status(404).json({ message: 'Elder not found or not linked to you' });
    }

    const { title, description, time, frequency, days } = req.body;
    const task = await Task.create({
      userId: elderId,
      title,
      description,
      time,
      frequency: frequency || 'daily',
      days: days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    });

    await Notification.create({
      userId: elderId,
      type: 'system',
      title: 'Task Added by Caregiver',
      message: `${req.user.fullName} added task "${title}" to your schedule.`,
      actionUrl: '/tasks'
    });

    res.status(201).json({ message: 'Task added for elder', task });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
