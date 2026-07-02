// backend/src/controllers/admin.controller.js
const User = require('../models/User.model');
const Medicine = require('../models/Medicine.model');
const Task = require('../models/Task.model');
const Appointment = require('../models/Appointment.model');
const Notification = require('../models/Notification.model');

exports.getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    const total = await User.countDocuments(query);

    res.json({
      users,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const [medicines, tasks, appointments] = await Promise.all([
      Medicine.countDocuments({ userId: id }),
      Task.countDocuments({ userId: id }),
      Appointment.countDocuments({ userId: id })
    ]);

    res.json({
      user,
      stats: { medicines, tasks, appointments }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive, role } = req.body;
    
    const user = await User.findByIdAndUpdate(
      id,
      { isActive, role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User updated successfully', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (id === req.userId) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(id);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Promise.all([
      Medicine.deleteMany({ userId: id }),
      Task.deleteMany({ userId: id }),
      Appointment.deleteMany({ userId: id }),
      Notification.deleteMany({ userId: id })
    ]);

    res.json({ message: 'User and all associated data deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getSystemStats = async (req, res) => {
  try {
    const [totalUsers, totalElderly, totalCaregivers, totalAdmins] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'elderly' }),
      User.countDocuments({ role: 'caregiver' }),
      User.countDocuments({ role: 'admin' })
    ]);

    const [totalMedicines, totalTasks, totalAppointments] = await Promise.all([
      Medicine.countDocuments(),
      Task.countDocuments(),
      Appointment.countDocuments()
    ]);

    const recentUsers = await User.find()
      .select('fullName email role createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      stats: {
        users: { total: totalUsers, elderly: totalElderly, caregivers: totalCaregivers, admins: totalAdmins },
        medicines: totalMedicines,
        tasks: totalTasks,
        appointments: totalAppointments
      },
      recentUsers
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getSystemReports = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    res.json({
      message: 'System reports endpoint',
      data: { startDate, endDate }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateSystemSettings = async (req, res) => {
  try {
    const settings = req.body;
    
    res.json({
      message: 'Settings updated successfully',
      settings
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};