const mongoose = require('mongoose');

const voiceCommandSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  command: {
    type: String,
    required: true
  },
  intent: {
    type: String,
    required: true
  },
  parameters: mongoose.Schema.Types.Mixed,
  response: {
    text: String,
    action: mongoose.Schema.Types.Mixed
  },
  success: {
    type: Boolean,
    default: true
  },
  processedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('VoiceCommand', voiceCommandSchema);