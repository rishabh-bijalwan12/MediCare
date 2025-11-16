import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function BookAppointmentPage() {
  const [hospitals, setHospitals] = useState([]);
  const [filteredHospitals, setFilteredHospitals] = useState([]);
  const [searchCity, setSearchCity] = useState("");
  const [searchPincode, setSearchPincode] = useState("");
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [takenTimes, setTakenTimes] = useState([]);
  const [formData, setFormData] = useState({
    hospitalId: "",
    date: "",
    time: "",
    doctorSpecialty: "",
    notes: "",
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hospitalsLoading, setHospitalsLoading] = useState(true);
  const navigate = useNavigate();
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user"));
    } catch (e) {
      return null;
    }
  })();

  const doctorSpecialties = [
    "Pulmonologist",
    "General Physician",
    "Chest Specialist",
    "Internal Medicine",
    "Cardiologist",
    "Neurologist",
  ];

  const timeSlots = [
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "11:00",
    "14:00",
    "14:30",
    "15:00",
    "15:30",
    "16:00",
    "16:30",
    "17:00",
  ];

  // Fetch hospitals on component mount
  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        setHospitalsLoading(true);
        const token = localStorage.getItem("token");
        const response = await axios.get("http://localhost:5001/api/doctors/", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        const data = response.data;
        let list = [];
        if (Array.isArray(data)) {
          list = data;
        } else if (Array.isArray(data.doctors)) {
          list = data.doctors;
        } else if (Array.isArray(data.data)) {
          list = data.data;
        } else if (data.doctors && typeof data.doctors === 'object' && Object.keys(data.doctors).length) {
          list = data.doctors;
        }

        console.debug('Fetched doctors response', data, 'resolved list length', list.length);

        setHospitals(list);
        setFilteredHospitals(list);
      } catch (err) {
        console.error("Error fetching hospitals:", err, err.response?.data || err.message);
        setError(err.response?.data?.error || err.response?.data || err.message || "Failed to load hospitals. Please try again.");
      } finally {
        setHospitalsLoading(false);
      }
    };

    fetchHospitals();
  }, []);

  const reloadHospitals = () => {
    setSearchCity('');
    setSearchPincode('');
    setHospitalsLoading(true);
    // reuse effect by calling fetch via a small hack: create an async IIFE
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5001/api/doctors/', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = response.data;
        let list = [];
        if (Array.isArray(data)) list = data;
        else if (Array.isArray(data.doctors)) list = data.doctors;
        setHospitals(list);
        setFilteredHospitals(list);
        setError(null);
      } catch (err) {
        console.error('Reload failed', err);
        setError(err.response?.data?.error || err.message || 'Reload failed');
      } finally {
        setHospitalsLoading(false);
      }
    })();
  };

  useEffect(() => {
    const fetchTakenTimes = async () => {
      try {
        setError(null);
        setTakenTimes([]);
        if (!selectedHospital || !formData.date) return;
        const resp = await axios.get(
          `http://localhost:5001/api/appointments/availability?doctorId=${selectedHospital._id}&date=${formData.date}`
        );
        if (resp.data.appointments) {
          const times = resp.data.appointments.map((a) => a.time);
          setTakenTimes(times);
        }
      } catch (err) {
        console.error('Failed to fetch taken times', err);
      }
    };

    fetchTakenTimes();
  }, [selectedHospital, formData.date]);

  // Filter hospitals by city and pincode
  useEffect(() => {
    let filtered = hospitals;

    if (searchCity) {
      filtered = filtered.filter((h) =>
        h.location?.toLowerCase().includes(searchCity.toLowerCase())
      );
    }

    if (searchPincode) {
      filtered = filtered.filter((h) =>
        h.pincode?.toString().includes(searchPincode)
      );
    }

    setFilteredHospitals(filtered);
  }, [searchCity, searchPincode, hospitals]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-2xl p-8 text-center max-w-md">
          <h2 className="text-2xl font-bold mb-4 text-gray-800">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-6">
            Please register or login first to book an appointment.
          </p>
          <button
            onClick={() => navigate("/register")}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition font-semibold shadow-lg"
          >
            Go to Registration
          </button>
        </div>
      </div>
    );
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      setLoading(true);

      if (!formData.hospitalId || !formData.date || !formData.time) {
        setError("Please fill in all required fields.");
        return;
      }

      // Find selected hospital
      const selectedHospital = hospitals.find(
        (h) => h._id === formData.hospitalId
      );

      if (!selectedHospital) {
        setError("Invalid hospital selected.");
        return;
      }

      const appointmentData = {
        doctorId: formData.hospitalId,
        date: formData.date,
        time: formData.time,
        doctorSpecialty: formData.doctorSpecialty || "General Physician",
        notes: formData.notes,
      };

      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5001/api/appointments/", appointmentData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setSuccess("Appointment booked successfully!");
      
      setTimeout(() => {
        navigate("/profile");
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to book appointment. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Get minimum date (today)
  const today = new Date().toISOString().split("T")[0];
  // Get maximum date (60 days from today)
  const maxDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-blue-100 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
            📅 Book an Appointment
          </h1>
          <p className="text-gray-600">
            Select your preferred hospital, date, and time slot
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Search Filters */}
          {!selectedHospital && (
            <div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl">
              <h3 className="font-semibold text-gray-800 mb-4">🔍 Search Hospitals</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Search by city..."
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Search by pincode..."
                  value={searchPincode}
                  onChange={(e) => setSearchPincode(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Found {filteredHospitals.length} hospital(s)
              </p>
            </div>
          )}

          {/* Hospital Selection or Details */}
          {!selectedHospital ? (
            <>
              {/* Hospital List */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-gray-700 mb-4">
                  Select Hospital *
                </label>
                {hospitalsLoading ? (
                  <div className="p-4 bg-blue-50 rounded-lg text-blue-700">
                    Loading hospitals...
                  </div>
                ) : filteredHospitals.length === 0 ? (
                  <>
                    <div className="p-4 bg-red-50 rounded-lg text-red-700">
                      No hospitals found matching your search.
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <button
                        onClick={reloadHospitals}
                        className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                      >
                        🔄 Reload Hospitals
                      </button>
                      {error && (
                        <div className="text-sm text-red-600">Error: {String(error)}</div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {filteredHospitals.map((h) => (
                      <button
                        key={h._id}
                        onClick={() => {
                          setSelectedHospital(h);
                          setFormData((prev) => ({ ...prev, hospitalId: h._id }));
                        }}
                        className="w-full text-left p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
                      >
                        <h4 className="font-bold text-gray-800">{h.name}</h4>
                        <p className="text-sm text-gray-600">
                          📍 {h.location} | 📮 {h.pincode}
                        </p>
                        <p className="text-sm text-blue-600 mt-2">Click to select →</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Hospital Details */}
              <div className="mb-8 p-6 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl">
                <button
                  onClick={() => {
                    setSelectedHospital(null);
                    setFormData((prev) => ({ ...prev, hospitalId: "" }));
                  }}
                  className="float-right px-3 py-1 bg-white text-blue-600 rounded hover:bg-gray-100 font-semibold text-sm"
                >
                  ← Change Hospital
                </button>
                <h3 className="text-2xl font-bold mb-4">{selectedHospital.name}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="opacity-75">Location</p>
                    <p className="font-semibold">{selectedHospital.location}</p>
                  </div>
                  <div>
                    <p className="opacity-75">Pincode</p>
                    <p className="font-semibold">{selectedHospital.pincode}</p>
                  </div>
                  <div>
                    <p className="opacity-75">Contact</p>
                    <p className="font-semibold">{selectedHospital.email}</p>
                  </div>
                  <div>
                    <p className="opacity-75">Status</p>
                    <p className="font-semibold">✅ Active</p>
                  </div>
                </div>
              </div>

              {/* Booking Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Doctor Specialty */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Doctor Specialty
                  </label>
                  <select
                    name="doctorSpecialty"
                    value={formData.doctorSpecialty}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition bg-white text-gray-900"
                  >
                    <option value="">-- Select Specialty --</option>
                    {doctorSpecialties.map((specialty) => (
                      <option key={specialty} value={specialty}>
                        {specialty}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Appointment Date *
                  </label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleChange}
                    min={today}
                    max={maxDate}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                </div>

                {/* Time Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Select Time Slot * ({formData.time || "No slot selected"})
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {timeSlots.map((slot) => {
                      const isTaken = takenTimes.includes(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => !isTaken && setFormData((prev) => ({ ...prev, time: slot }))}
                          disabled={isTaken}
                          className={`py-2 px-3 rounded-lg font-semibold transition ${
                            formData.time === slot
                              ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg"
                              : isTaken
                              ? "bg-red-200 text-red-800 cursor-not-allowed border border-red-300"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-200"
                          }`}
                        >
                          {slot} {isTaken ? "• Taken" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Additional Notes */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    Additional Notes
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                    placeholder="Any special requirements or medical history..."
                  />
                </div>

                {/* Error Message */}
                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-700 text-sm font-medium">
                      <span className="font-bold">Error:</span> {error}
                    </p>
                  </div>
                )}

                {/* Success Message */}
                {success && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-green-700 text-sm font-medium">✓ {success}</p>
                  </div>
                )}

                {/* Submit Buttons */}
                <div className="flex gap-4 pt-6">
                  <button
                    type="button"
                    onClick={() => navigate("/profile")}
                    className="flex-1 py-3 px-4 rounded-lg font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition border border-gray-300"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading || hospitalsLoading}
                    className={`flex-1 py-3 px-4 rounded-lg font-semibold text-white transition shadow-lg ${
                      loading || hospitalsLoading
                        ? "bg-gray-400 cursor-not-allowed"
                        : "bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                    }`}
                  >
                    {loading ? (
                      <>
                        <span className="inline-block animate-spin mr-2">⏳</span>
                        Booking...
                      </>
                    ) : (
                      "Book Appointment"
                    )}
                  </button>
                </div>
              </form>

              {/* Info Box */}
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-blue-800 text-sm">
                  <span className="font-semibold">💡 Tip:</span> You can book multiple appointments and reschedule them from your profile.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
