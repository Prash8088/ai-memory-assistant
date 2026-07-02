const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  data: {
    medicines: {
      total: Number,
      taken: Number,
      missed: Number,
      adherence: Number
    },
    tasks: {
      total: Number,
      completed: Number,
      missed: Number,
      completion: Number
    },
    appointments: {
      total: Number,
      attended: Number,
      missed: Number,
      attendance: Number
    },
    summary: String,
    recommendations: [String]
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Report', reportSchema);