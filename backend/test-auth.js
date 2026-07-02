// backend/test-auth.js
const authController = require('./src/controllers/auth.controller');
console.log('Auth controller loaded:', Object.keys(authController));
console.log('logout function:', typeof authController.logout);