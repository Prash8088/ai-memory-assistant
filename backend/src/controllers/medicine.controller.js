const Medicine = require('../models/Medicine.model');
const Notification = require('../models/Notification.model');

exports.createMedicine = async (req, res) => {
  try {
    const { name, dosage, frequency, reminderTime, startDate, endDate, notes } = req.body;
    
    const medicine = new Medicine({
      userId: req.userId,
      name,
      dosage,
      frequency,
      reminderTime,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      notes
    });

    await medicine.save();

    // Create notification for the new medicine
    await Notification.create({
      userId: req.userId,
      type: 'system',
      title: 'Medicine Added',
      message: `Medicine "${name}" has been added to your schedule.`,
      actionUrl: '/medicines'
    });

    res.status(201).json({
      message: 'Medicine added successfully',
      medicine
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getMedicines = async (req, res) => {
  try {
    const { status, date } = req.query;
    const query = { userId: req.userId };
    
    if (status) query.status = status;
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      query.startDate = { $lte: endOfDay };
      query.$or = [
        { endDate: { $gte: startOfDay } },
        { endDate: null }
      ];
    }

    const medicines = await Medicine.find(query).sort({ reminderTime: 1 });
    res.json(medicines);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getMedicineById = async (req, res) => {
  try {
    const { id } = req.params;
    const medicine = await Medicine.findOne({
      _id: id,
      userId: req.userId
    });

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    res.json(medicine);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const medicine = await Medicine.findOneAndUpdate(
      { _id: id, userId: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    res.json({
      message: 'Medicine updated successfully',
      medicine
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    
    const medicine = await Medicine.findOneAndDelete({
      _id: id,
      userId: req.userId
    });

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    res.json({ message: 'Medicine deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.markTaken = async (req, res) => {
  try {
    const { id } = req.params;
    
    const medicine = await Medicine.findOne({
      _id: id,
      userId: req.userId
    });

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    
    // Update history
    const existingHistory = medicine.history.find(
      h => h.date.toISOString().split('T')[0] === dateStr
    );

    if (existingHistory) {
      existingHistory.taken = true;
      existingHistory.takenAt = now;
    } else {
      medicine.history.push({
        date: now,
        taken: true,
        takenAt: now
      });
    }

    medicine.taken = true;
    medicine.takenAt = now;
    await medicine.save();

    // Create notification
    await Notification.create({
      userId: req.userId,
      type: 'medicine',
      title: 'Medicine Taken',
      message: `You have taken ${medicine.name}`,
      actionUrl: '/medicines'
    });

    res.json({
      message: 'Medicine marked as taken',
      medicine
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};