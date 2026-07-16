const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Doctor = require("../models/Doctor");
const { verifyToken, verifyRole } = require("../middleware/auth");

// @route   GET /api/doctors
// @desc    List all doctors (any logged-in user can view, needed to book appointments)
router.get("/", verifyToken, async (req, res) => {
  try {
    const doctors = await Doctor.find().populate("user", "name email phone");
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/doctors
// @desc    Admin creates a new doctor (creates both User + Doctor records)
router.post("/", verifyToken, verifyRole("admin"), async (req, res) => {
  try {
    const { name, email, password, phone, specialization, experienceYears } = req.body;

    if (!name || !email || !password || !specialization) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already in use" });
    }

    const user = await User.create({ name, email, password, phone, role: "doctor" });

    const doctor = await Doctor.create({
      user: user._id,
      specialization,
      experienceYears: experienceYears || 0,
    });

    const populatedDoctor = await doctor.populate("user", "name email phone");
    res.status(201).json(populatedDoctor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   DELETE /api/doctors/:id
// @desc    Admin removes a doctor (removes Doctor doc + linked User)
router.delete("/:id", verifyToken, verifyRole("admin"), async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    await User.findByIdAndDelete(doctor.user);
    await doctor.deleteOne();

    res.json({ message: "Doctor removed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
