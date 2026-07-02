// backend/src/routes/appointment.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const appointmentController = require('../controllers/appointment.controller');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Make sure all controller methods exist
router.post('/', appointmentController.createAppointment);
router.get('/', appointmentController.getAppointments);
router.get('/:id', appointmentController.getAppointmentById);
router.put('/:id', appointmentController.updateAppointment);
router.delete('/:id', appointmentController.deleteAppointment);
router.post('/:id/mark-attended', appointmentController.markAttended);

module.exports = router;