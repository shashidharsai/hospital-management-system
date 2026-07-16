// Run once with: node seedAdmin.js
// Creates the first admin account so you can log in and start adding doctors.
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");

const ADMIN_EMAIL = "admin@hms.com";
const ADMIN_PASSWORD = "admin123"; // change after first login

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log("Admin already exists:", ADMIN_EMAIL);
    process.exit(0);
  }

  await User.create({
    name: "System Admin",
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: "admin",
  });

  console.log("Admin created:");
  console.log("  email:", ADMIN_EMAIL);
  console.log("  password:", ADMIN_PASSWORD);
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
