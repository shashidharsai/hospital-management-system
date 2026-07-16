const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    specialization: { type: String, required: true, trim: true },
    experienceYears: { type: Number, default: 0 },
    availableSlots: [
      {
        day: { type: String }, // e.g. "Monday"
        startTime: { type: String }, // e.g. "10:00"
        endTime: { type: String }, // e.g. "13:00"
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Doctor", doctorSchema);
