const VoiceAssistantService = require('../services/voiceAssistant.service');

exports.processCommand = async (req, res) => {
  try {
    const { command } = req.body;
    
    if (!command) {
      return res.status(400).json({ message: 'Command is required' });
    }

    const response = await VoiceAssistantService.processCommand(command, req.userId);
    
    res.json({
      success: true,
      response
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getCommandHistory = async (req, res) => {
  try {
    // In a real implementation, you would store command history
    // For now, return a sample response
    res.json({
      commands: [
        { command: 'Show my medicines', timestamp: new Date() },
        { command: 'Add appointment with doctor tomorrow', timestamp: new Date() }
      ]
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};