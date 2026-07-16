const express = require("express");
const router = express.Router();
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const { verifyToken, verifyRole } = require("../middleware/auth");

// @route   POST /api/appointments
// @desc    Patient books an appointment
router.post("/", verifyToken, verifyRole("patient"), async (req, res) => {
  try {
    const { doctorId, date, time, reason } = req.body;

    if (!doctorId || !date || !time) {
      return res.status(400).json({ message: "Doctor, date and time are required" });
    }

    const doctorExists = await Doctor.findById(doctorId);
    if (!doctorExists) return res.status(404).json({ message: "Doctor not found" });

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorId,
      date,
      time,
      reason,
    });

    const populated = await appointment.populate([
      { path: "doctor", populate: { path: "user", select: "name email" } },
      { path: "patient", select: "name email" },
    ]);

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/appointments/my
// @desc    Get appointments for the logged-in user (patient sees own, doctor sees own, admin sees all)
router.get("/my", verifyToken, async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "patient") {
      filter = { patient: req.user._id };
    } else if (req.user.role === "doctor") {
      const doctorProfile = await Doctor.findOne({ user: req.user._id });
      if (!doctorProfile) return res.json([]);
      filter = { doctor: doctorProfile._id };
    }
    // admin: no filter, gets all appointments

    const appointments = await Appointment.find(filter)
      .populate({ path: "doctor", populate: { path: "user", select: "name email" } })
      .populate("patient", "name email")
      .sort({ date: -1, time: -1 });

    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PATCH /api/appointments/:id
// @desc    Doctor updates status/prescription/notes on their appointment
router.patch("/:id", verifyToken, verifyRole("doctor", "admin"), async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: "Appointment not found" });

    // If doctor, ensure they own this appointment
    if (req.user.role === "doctor") {
      const doctorProfile = await Doctor.findOne({ user: req.user._id });
      if (!doctorProfile || !appointment.doctor.equals(doctorProfile._id)) {
        return res.status(403).json({ message: "Not your appointment" });
      }
    }

    const { status, prescription, doctorNotes } = req.body;
    if (status) appointment.status = status;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (doctorNotes !== undefined) appointment.doctorNotes = doctorNotes;

    await appointment.save();

    const populated = await appointment.populate([
      { path: "doctor", populate: { path: "user", select: "name email" } },
      { path: "patient", select: "name email" },
    ]);

    res.json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   DELETE /api/appointments/:id
// @desc    Patient cancels their own pending appointment
router.delete("/:id", verifyToken, verifyRole("patient"), async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ message: "Appointment not found" });

    if (!appointment.patient.equals(req.user._id)) {
      return res.status(403).json({ message: "Not your appointment" });
    }

    appointment.status = "cancelled";
    await appointment.save();

    res.json({ message: "Appointment cancelled" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
