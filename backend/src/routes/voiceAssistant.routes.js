const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const voiceAssistantController = require('../controllers/voiceAssistant.controller');

router.use(authMiddleware);

router.post('/process', voiceAssistantController.processCommand);
router.get('/commands', voiceAssistantController.getCommandHistory);

module.exports = router;