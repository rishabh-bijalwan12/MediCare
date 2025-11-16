const Appointment = require('../models/Appointment');

// Create Appointment
exports.createAppointment = async (req, res) => {
  try {
    const { doctorId, date, time, doctorSpecialty, notes } = req.body;

    if (!doctorId || !date || !time || !doctorSpecialty) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Prevent double-booking: check if the doctor already has an appointment at the same date and time
    const conflict = await Appointment.findOne({
      hospitalId: doctorId,
      date,
      time,
      status: { $ne: 'cancelled' }
    });

    if (conflict) {
      return res.status(409).json({ error: 'Selected time slot is not available for this doctor' });
    }

    const appointment = new Appointment({
      patientId: req.user.userId,
      hospitalId: doctorId,
      date,
      time,
      doctorSpecialty,
      notes
    });

    await appointment.save();
    await appointment.populate('hospitalId', '-password');

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Patient Appointments
exports.getPatientAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.userId })
      .populate('hospitalId', '-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      appointments,
      count: appointments.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Appointments for a Hospital (for hospital users)
exports.getHospitalAppointments = async (req, res) => {
  try {
    // optionally filter by date via query param
    const { date } = req.query;

    // only hospital users should access this
    if (req.user.userType !== 'hospital') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const query = { hospitalId: req.user.userId };
    if (date) query.date = date;

    const appointments = await Appointment.find(query)
      .populate('patientId', '-password')
      .populate('hospitalId', '-password')
      .sort({ date: 1, time: 1 });

    res.status(200).json({ success: true, appointments, count: appointments.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Public: Get appointments for a doctor on a specific date (used to check availability)
exports.getAppointmentsByHospitalAndDate = async (req, res) => {
  try {
    const { doctorId, date } = req.query;

    if (!doctorId || !date) {
      return res.status(400).json({ error: 'doctorId and date query parameters are required' });
    }

    const appointments = await Appointment.find({ hospitalId: doctorId, date, status: { $ne: 'cancelled' } })
      .populate('patientId', '-password')
      .sort({ time: 1 });

    res.status(200).json({ success: true, appointments, count: appointments.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get Single Appointment
exports.getAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patientId', '-password')
      .populate('hospitalId', '-password');

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    // Check authorization
    if (req.user.userType === 'patient' && appointment.patientId._id.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.status(200).json({
      success: true,
      appointment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Reschedule Appointment
exports.rescheduleAppointment = async (req, res) => {
  try {
    const { date, time } = req.body;

    if (!date || !time) {
      return res.status(400).json({ error: 'Date and time are required' });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    appointment.date = date;
    appointment.time = time;
    appointment.status = 'rescheduled';
    appointment.updatedAt = new Date();

    await appointment.save();
    await appointment.populate('hospitalId', '-password');

    res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully',
      appointment
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Cancel Appointment
exports.cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await Appointment.deleteOne({ _id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
