// backend/src/routes/emergencyContact.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const emergencyContactController = require('../controllers/emergencyContact.controller');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Make sure all controller methods exist
router.post('/', emergencyContactController.createContact);
router.get('/', emergencyContactController.getContacts);
router.get('/:id', emergencyContactController.getContactById);
router.put('/:id', emergencyContactController.updateContact);
router.delete('/:id', emergencyContactController.deleteContact);
router.post('/:id/emergency', emergencyContactController.sendEmergencyAlert);

module.exports = router;