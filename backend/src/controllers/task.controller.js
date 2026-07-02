const Task = require('../models/Task.model');
const Notification = require('../models/Notification.model');

exports.createTask = async (req, res) => {
  try {
    const { title, description, time, frequency, days } = req.body;
    
    const task = new Task({
      userId: req.userId,
      title,
      description,
      time,
      frequency: frequency || 'daily',
      days: days || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    });

    await task.save();

    await Notification.create({
      userId: req.userId,
      type: 'system',
      title: 'Task Added',
      message: `Task "${title}" has been added to your schedule.`,
      actionUrl: '/tasks'
    });

    res.status(201).json({
      message: 'Task added successfully',
      task
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getTasks = async (req, res) => {
  try {
    const { status, date } = req.query;
    const query = { userId: req.userId };
    
    if (status) query.status = status;
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      // Check if task was due on this date
      query.$or = [
        { createdAt: { $gte: startOfDay, $lte: endOfDay } },
        { completedAt: { $gte: startOfDay, $lte: endOfDay } }
      ];
    }

    const tasks = await Task.find(query).sort({ time: 1 });
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findOne({
      _id: id,
      userId: req.userId
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json(task);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const task = await Task.findOneAndUpdate(
      { _id: id, userId: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({
      message: 'Task updated successfully',
      task
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    
    const task = await Task.findOneAndDelete({
      _id: id,
      userId: req.userId
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.completeTask = async (req, res) => {
  try {
    const { id } = req.params;
    
    const task = await Task.findOne({
      _id: id,
      userId: req.userId
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    
    // Update history
    task.history.push({
      date: now,
      completed: true,
      completedAt: now
    });

    task.status = 'completed';
    task.completedAt = now;
    await task.save();

    await Notification.create({
      userId: req.userId,
      type: 'task',
      title: 'Task Completed',
      message: `You have completed task "${task.title}"`,
      actionUrl: '/tasks'
    });

    res.json({
      message: 'Task completed successfully',
      task
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};