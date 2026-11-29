
const express = require("express");
const router = express.Router();

// Import student controller functions
const {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent
} = require("../controllers/studentController");

// Import authentication middleware
const protect = require("../middlewar/authMiddleware");
const authorizeRoles = require("../middlewar/roleMiddleware");

// ADMIN: Create student
router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  createStudent
);

// ADMIN + STUDENT: Get all students
router.get(
  "/",
  protect,
  authorizeRoles("admin", "student"),
  getAllStudents
);

// ADMIN + STUDENT: Get student by ID
router.get(
  "/:id",
  protect,
  authorizeRoles("admin", "student"),
  getStudentById
);

// ADMIN: Update student
router.put(
  "/:id",
  protect,
  authorizeRoles("admin"),
  updateStudent
);

// ADMIN: Delete student
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  deleteStudent
);

module.exports = router;
