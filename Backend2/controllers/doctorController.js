const Doctor = require('../models/Doctor');
const jwt = require('jsonwebtoken');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_secret_key', {
    expiresIn: '24h'
  });
};

exports.registerDoctor = async (req, res) => {
  try {
    const { email, password, phone, hospitalName, location, city, pincode, licenseNumber } = req.body;

    // Validation
    if (!email || !password || !phone || !hospitalName || !location || !city || !pincode || !licenseNumber) {
      return res.status(400).json({
        success: false,
        error: 'Please provide all required fields'
      });
    }

    // Check if doctor already exists
    const existingDoctor = await Doctor.findOne({ email });
    if (existingDoctor) {
      return res.status(409).json({
        success: false,
        error: 'Doctor with this email already exists'
      });
    }

    // Create doctor
    const doctor = await Doctor.create({
      email,
      password,
      // specialization removed
      phone,
      hospitalName,
      location,
      city,
      pincode,
      licenseNumber
    });

    // Generate token
    const token = generateToken(doctor._id);

    res.status(201).json({
      success: true,
      token,
      doctor: {
        id: doctor._id,
        // name removed
        email: doctor.email,
        // removed specialization
        phone: doctor.phone,
        hospitalName: doctor.hospitalName,
        location: doctor.location,
        city: doctor.city,
        pincode: doctor.pincode,
        licenseNumber: doctor.licenseNumber
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.loginDoctor = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide email and password'
      });
    }

    // Get doctor with password field
    const doctor = await Doctor.findOne({ email }).select('+password');
    if (!doctor) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check password
    const isPasswordCorrect = await doctor.matchPassword(password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(doctor._id);

    res.status(200).json({
      success: true,
      token,
      doctor: {
        id: doctor._id,
        // name removed
        email: doctor.email,
        // removed specialization
        phone: doctor.phone,
        hospitalName: doctor.hospitalName,
        location: doctor.location,
        city: doctor.city,
        pincode: doctor.pincode,
        licenseNumber: doctor.licenseNumber
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.getDoctorProfile = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.doctor.id);
    
    res.status(200).json({
      success: true,
      doctor: {
        id: doctor._id,
        email: doctor.email,
        phone: doctor.phone,
        hospitalName: doctor.hospitalName,
        location: doctor.location,
        city: doctor.city,
        pincode: doctor.pincode,
        licenseNumber: doctor.licenseNumber,
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.updateDoctorProfile = async (req, res) => {
  try {
    const { hospitalName, phone, location, city, pincode, licenseNumber } = req.body;

    const doctor = await Doctor.findByIdAndUpdate(
      req.doctor.id,
      { hospitalName, phone, location, city, pincode, licenseNumber },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Please provide old and new password'
      });
    }

    const doctor = await Doctor.findById(req.doctor.id).select('+password');
    
    const isPasswordCorrect = await doctor.matchPassword(oldPassword);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        error: 'Old password is incorrect'
      });
    }

    doctor.password = newPassword;
    await doctor.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

exports.logoutDoctor = async (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Doctor logged out successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// Get All Doctors
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await Doctor.find({}, '-password');

    res.status(200).json({
      success: true,
      doctors,
      count: doctors.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};
