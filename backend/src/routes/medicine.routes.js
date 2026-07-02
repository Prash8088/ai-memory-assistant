// backend/src/routes/medicine.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const medicineController = require('../controllers/medicine.controller');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Make sure all controller methods exist
router.post('/', medicineController.createMedicine);
router.get('/', medicineController.getMedicines);
router.get('/:id', medicineController.getMedicineById);
router.put('/:id', medicineController.updateMedicine);
router.delete('/:id', medicineController.deleteMedicine);
router.post('/:id/mark-taken', medicineController.markTaken);

module.exports = router;