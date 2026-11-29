
const Student = require("../models/student");

// CREATE STUDENT
const createStudent = async (req, res) => {
  try {
    const { name, email, age, marks, city, department } = req.body;

    if (
      !name ||
      !email ||
      age === undefined ||
      marks === undefined ||
      !city ||
      !department
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const existingStudent = await Student.findOne({ email });

    if (existingStudent) {
      return res.status(409).json({
        success: false,
        message: "Student email already exists"
      });
    }

    const student = await Student.create({
      name,
      email,
      age,
      marks,
      city,
      department
    });

    res.status(201).json({
      success: true,
      message: "Student created successfully",
      student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET ALL STUDENTS + SEARCH + FILTER + SORT + PAGINATION
const getAllStudents = async (req, res) => {
  try {
    const {
      city,
      department,
      minMarks,
      minAge,
      maxAge,
      sort,
      page = 1,
      limit = 10
    } = req.query;

    const query = {};

    if (city) {
      query.city = { $regex: city, $options: "i" };
    }

    if (department) {
      query.department = { $regex: department, $options: "i" };
    }

    if (minMarks !== undefined) {
      query.marks = { $gt: Number(minMarks) };
    }

    if (minAge !== undefined || maxAge !== undefined) {
      query.age = {};

      if (minAge !== undefined) {
        query.age.$gte = Number(minAge);
      }

      if (maxAge !== undefined) {
        query.age.$lte = Number(maxAge);
      }
    }

    const currentPage = Math.max(1, Number(page));
    const perPage = Math.min(100, Math.max(1, Number(limit)));

    const sortOrder = sort === "asc" ? 1 : sort === "desc" ? -1 : null;
    const sortQuery = sortOrder ? { marks: sortOrder } : {};

    const totalStudents = await Student.countDocuments(query);

    const students = await Student.find(query)
      .sort(sortQuery)
      .skip((currentPage - 1) * perPage)
      .limit(perPage);

    res.status(200).json({
      success: true,
      totalStudents,
      currentPage,
      totalPages: Math.ceil(totalStudents / perPage),
      students
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET STUDENT BY ID
const getStudentById = async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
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

    res.status(200).json({
      success: true,
      student
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// UPDATE STUDENT
const updateStudent = async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID"
      });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Student updated successfully",
      student
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// DELETE STUDENT
const deleteStudent = async (req, res) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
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

    res.status(200).json({
      success: true,
      message: "Student deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent
};
