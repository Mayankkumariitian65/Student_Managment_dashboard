require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("./models/user");
const connectDB = require("./config/db");

async function createAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD before running this command");
  }

  const name = ADMIN_NAME.trim();
  const email = ADMIN_EMAIL.trim().toLowerCase();
  if (
    !name ||
    name.length > 100 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    ADMIN_PASSWORD.length < 6 ||
    Buffer.byteLength(ADMIN_PASSWORD, "utf8") > 72
  ) {
    throw new Error("Admin name, email or password does not meet validation requirements");
  }

  await connectDB();
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("An account already exists for this email address");
  }

  const password = await bcrypt.hash(ADMIN_PASSWORD, 10);
  const user = await User.create({
    name,
    email,
    password,
    role: "admin"
  });

  console.log(`Admin account created for ${user.email}`);
}

if (require.main === module) {
  createAdmin()
    .catch((error) => {
      const safeMessage = [
        "Set ADMIN_NAME",
        "Admin name, email or password",
        "An account already exists"
      ].find((message) => error.message.startsWith(message));
      console.error(
        "Admin account setup failed:",
        safeMessage ? error.message : "Database operation failed; verify connectivity and account setup."
      );
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = createAdmin;
