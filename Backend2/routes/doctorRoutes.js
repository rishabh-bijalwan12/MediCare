const express = require('express');
const authMiddleware = require('../middleware/auth');
const doctorController = require('../controllers/doctorController');

const router = express.Router();

// Public routes
router.post('/register', doctorController.registerDoctor);
router.post('/login', doctorController.loginDoctor);
router.get('/', doctorController.getAllDoctors);

// Protected routes
router.get('/profile', authMiddleware, doctorController.getDoctorProfile);
router.put('/profile', authMiddleware, doctorController.updateDoctorProfile);
router.post('/change-password', authMiddleware, doctorController.changePassword);
router.post('/logout', authMiddleware, doctorController.logoutDoctor);

module.exports = router;
