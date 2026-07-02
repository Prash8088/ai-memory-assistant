const Appointment = require('../models/Appointment.model');
const Notification = require('../models/Notification.model');

exports.createAppointment = async (req, res) => {
  try {
    const { doctorName, hospitalName, department, date, time, notes } = req.body;
    
    const appointment = new Appointment({
      userId: req.userId,
      doctorName,
      hospitalName,
      department,
      date: new Date(date),
      time,
      notes
    });

    await appointment.save();

    await Notification.create({
      userId: req.userId,
      type: 'system',
      title: 'Appointment Added',
      message: `Appointment with Dr. ${doctorName} on ${new Date(date).toLocaleDateString()} at ${time}`,
      actionUrl: '/appointments'
    });

    res.status(201).json({
      message: 'Appointment added successfully',
      appointment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAppointments = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const query = { userId: req.userId };
    
    if (status) query.status = status;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const appointments = await Appointment.find(query).sort({ date: 1, time: 1 });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findOne({
      _id: id,
      userId: req.userId
    });

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, userId: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json({
      message: 'Appointment updated successfully',
      appointment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    
    const appointment = await Appointment.findOneAndDelete({
      _id: id,
      userId: req.userId
    });

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json({ message: 'Appointment deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.markAttended = async (req, res) => {
  try {
    const { id } = req.params;
    
    const appointment = await Appointment.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { attended: true, status: 'completed' },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json({
      message: 'Appointment marked as attended',
      appointment
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};