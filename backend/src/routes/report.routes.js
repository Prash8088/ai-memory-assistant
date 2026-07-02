const express = require('express');
const router = express.Router();
const { authMiddleware, roleMiddleware } = require('../middleware/auth.middleware');
const reportController = require('../controllers/report.controller');

router.use(authMiddleware);

router.get('/daily', reportController.getDailyReport);
router.get('/weekly', reportController.getWeeklyReport);
router.get('/monthly', reportController.getMonthlyReport);
router.get('/adherence', reportController.getAdherenceReport);
router.get('/export', reportController.exportReport);

// Caregiver routes
router.get('/caregiver/:userId', roleMiddleware('caregiver'), reportController.getUserReport);

// Admin routes
router.get('/admin/all', roleMiddleware('admin'), reportController.getAllReports);

module.exports = router;