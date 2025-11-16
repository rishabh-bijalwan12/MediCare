const Hospital = require('../models/Hospital');
const { generateToken } = require('../config/jwt');

// Hospital Registration
exports.registerHospital = async (req, res) => {
  try {
    const { name, email, password, location, pincode, phone } = req.body;

    // Validation
    if (!name || !email || !password || !location || !pincode) {
      return res.status(400).json({ error: 'All required fields must be provided' });
    }

    // Check if hospital already exists
    const existingHospital = await Hospital.findOne({ email });
    if (existingHospital) {
      return res.status(409).json({ error: 'Hospital email already registered' });
    }

    // Create new hospital
    const hospital = new Hospital({
      name,
      email,
      password,
      location,
      pincode,
      phone
    });

    await hospital.save();

    // Generate token
    const token = generateToken(hospital._id, 'hospital');

    res.status(201).json({
      success: true,
      message: 'Hospital registered successfully',
      token,
      hospital: {
        id: hospital._id,
        name: hospital.name,
        email: hospital.email,
        location: hospital.location,
        pincode: hospital.pincode,
        phone: hospital.phone
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Hospital Login
exports.loginHospital = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const hospital = await Hospital.findOne({ email }).select('+password');

    if (!hospital) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = await hospital.matchPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(hospital._id, 'hospital');

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      hospital: {
        id: hospital._id,
        name: hospital.name,
        email: hospital.email,
        location: hospital.location,
        pincode: hospital.pincode,
        phone: hospital.phone
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get All Hospitals
exports.getAllHospitals = async (req, res) => {
  try {
    const hospitals = await Hospital.find({}, '-password');

    res.status(200).json({
      success: true,
      hospitals,
      count: hospitals.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Hospital Profile
exports.getHospitalProfile = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.user.userId);

    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    res.status(200).json({
      success: true,
      hospital: {
        id: hospital._id,
        name: hospital.name,
        email: hospital.email,
        location: hospital.location,
        pincode: hospital.pincode,
        phone: hospital.phone,
        createdAt: hospital.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update Hospital Profile
exports.updateHospitalProfile = async (req, res) => {
  try {
    const { name, location, pincode, phone } = req.body;

    const hospital = await Hospital.findByIdAndUpdate(
      req.user.userId,
      {
        name,
        location,
        pincode,
        phone,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );

    if (!hospital) {
      return res.status(404).json({ error: 'Hospital not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      hospital: {
        id: hospital._id,
        name: hospital.name,
        email: hospital.email,
        location: hospital.location,
        pincode: hospital.pincode,
        phone: hospital.phone
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
