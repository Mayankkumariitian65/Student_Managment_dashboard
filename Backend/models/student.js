
const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120
    },

    marks: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },

    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    }
  },
  {
    timestamps: true
  }
);

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;
