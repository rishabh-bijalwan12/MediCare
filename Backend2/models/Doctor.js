const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const doctorSchema = new mongoose.Schema({
  
  email: {
    type: String,
    required: [true, 'Please provide an email'],
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false
  },
  phone: {
    type: String,
    required: [true, 'Please provide phone number'],
    validate: [(val) => validator.isMobilePhone(val, 'any'), 'Please provide a valid phone number']
  },
  hospitalName: {
    type: String,
    required: [true, 'Please provide hospital name']
  },
  location: {
    type: String,
    required: [true, 'Please provide hospital location or address']
  },
  city: {
    type: String,
    required: [true, 'Please provide city']
  },
  pincode: {
    type: String,
    required: [true, 'Please provide pincode']
  },
  licenseNumber: {
    type: String,
    required: [true, 'Please provide license number'],
    unique: true,
    trim: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

// Hash password before saving
doctorSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

doctorSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Doctor', doctorSchema);
