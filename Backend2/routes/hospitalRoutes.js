const express = require('express');
const authMiddleware = require('../middleware/auth');
const hospitalController = require('../controllers/hospitalController');

const router = express.Router();

// Public routes
router.post('/register', hospitalController.registerHospital);
router.post('/login', hospitalController.loginHospital);
router.get('/', hospitalController.getAllHospitals);

// Protected routes
router.get('/profile', authMiddleware, hospitalController.getHospitalProfile);
router.put('/profile', authMiddleware, hospitalController.updateHospitalProfile);

module.exports = router;
