const Student = require("../models/student");
const {
  InputError,
  sanitizeStudentInput,
  buildStudentQueryOptions
} = require("../utils/studentInput");

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

function sendStudentError(error, res, fallbackMessage) {
  if (error instanceof InputError || error.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: error instanceof InputError ? error.message : "Invalid student details"
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Student email already exists"
    });
  }

  console.error("Student request failed:", error.name || "Error");
  return res.status(500).json({
    success: false,
    message: fallbackMessage
  });
}

const createStudent = async (req, res) => {
  try {
    const data = sanitizeStudentInput(req.body);
    const existingStudent = await Student.exists({ email: data.email });
    if (existingStudent) {
      return res.status(409).json({
        success: false,
        message: "Student email already exists"
      });
    }

    const student = await Student.create(data);

    return res.status(201).json({
      success: true,
      message: "Student created successfully",
      student
    });
  } catch (error) {
    return sendStudentError(error, res, "Could not create student");
  }
};

const getAllStudents = async (req, res) => {
  try {
    const options = buildStudentQueryOptions(req.query);
    const [totalStudents, [summary]] = await Promise.all([
      Student.countDocuments(options.filter),
      Student.aggregate([
        {
          $group: {
            _id: null,
            totalStudents: { $sum: 1 },
            averageMarks: { $avg: "$marks" },
            departments: { $addToSet: "$department" }
          }
        }
      ])
    ]);
    const students = options.skip >= totalStudents
      ? []
      : await Student.find(options.filter)
        .sort(options.sort)
        .skip(options.skip)
        .limit(options.limit);

    const departments = (summary?.departments || []).sort((a, b) => a.localeCompare(b));

    return res.status(200).json({
      success: true,
      totalStudents,
      currentPage: options.page,
      totalPages: Math.ceil(totalStudents / options.limit),
      stats: {
        totalStudents: summary?.totalStudents || 0,
        averageMarks: summary ? Math.round(summary.averageMarks) : 0,
        departmentCount: departments.length,
        departments
      },
      students
    });
  } catch (error) {
    return sendStudentError(error, res, "Could not load students");
  }
};

const getStudentById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    return res.status(200).json({ success: true, student });
  } catch (error) {
    return sendStudentError(error, res, "Could not load student");
  }
};

const updateStudent = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const changes = sanitizeStudentInput(req.body, true);
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    Object.assign(student, changes);
    await student.save();

    return res.status(200).json({
      success: true,
      message: "Student updated successfully",
      student
    });
  } catch (error) {
    return sendStudentError(error, res, "Could not update student");
  }
};

const deleteStudent = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student deleted successfully"
    });
  } catch (error) {
    return sendStudentError(error, res, "Could not delete student");
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent
};
