const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  dosage: {
    type: String,
    required: true
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'as-needed'],
    required: true
  },
  reminderTime: {
    type: String,
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date
  },
  notes: String,
  status: {
    type: String,
    enum: ['active', 'completed', 'expired'],
    default: 'active'
  },
  taken: {
    type: Boolean,
    default: false
  },
  takenAt: Date,
  missedCount: {
    type: Number,
    default: 0
  },
  history: [{
    date: Date,
    taken: Boolean,
    takenAt: Date
  }]
}, {
  timestamps: true
});

module.exports = mongoose.model('Medicine', medicineSchema);