// backend/src/routes/task.routes.js
const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const taskController = require('../controllers/task.controller');

// Apply auth middleware to all routes
router.use(authMiddleware);

// Make sure all controller methods exist
router.post('/', taskController.createTask);
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);
router.post('/:id/complete', taskController.completeTask);

module.exports = router;