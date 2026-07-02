const express = require('express');
const { authMiddleware, roleMiddleware } = require('../middleware/auth.middleware');
const caregiverController = require('../controllers/caregiver.controller');

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware('caregiver', 'admin'));

router.get('/elders', caregiverController.getElders);
router.post('/elders/link', caregiverController.linkElder);
router.get('/elders/:elderId/overview', caregiverController.getElderOverview);
router.post('/elders/:elderId/medicines', caregiverController.addMedicineForElder);
router.post('/elders/:elderId/appointments', caregiverController.addAppointmentForElder);
router.post('/elders/:elderId/tasks', caregiverController.addTaskForElder);

module.exports = router;
