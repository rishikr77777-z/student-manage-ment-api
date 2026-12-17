/**
 * Student controller — CRUD + search / filtering / sorting.
 *
 * GET /api/students supports these optional query parameters (they can be combined):
 *   city=Delhi               → students of that city (case-insensitive)
 *   department=CSE           → students of that department (case-insensitive)
 *   marksGreaterThan=80      → students with marks strictly greater than 80
 *   minAge=18  maxAge=25     → students within an age range (each works alone too)
 *   sortBy=marks&order=desc  → sort by marks|name|age|createdAt, order asc|desc
 */
const mongoose = require('mongoose');
const Student = require('../models/Student');

// Escape user input before using it inside a RegExp
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ALLOWED_SORT_FIELDS = ['marks', 'name', 'age', 'createdAt'];

// POST /api/students  (admin only — enforced by route middleware)
exports.createStudent = async (req, res, next) => {
  try {
    const student = await Student.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Student created successfully',
      data: student,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/students  (any authenticated user)
exports.getStudents = async (req, res, next) => {
  try {
    const { city, department, marksGreaterThan, minAge, maxAge, sortBy, order } = req.query;
    const filter = {};

    if (city) filter.city = new RegExp(escapeRegex(city), 'i');
    if (department) filter.department = new RegExp(escapeRegex(department), 'i');

    if (marksGreaterThan !== undefined && marksGreaterThan !== '') {
      const marks = Number(marksGreaterThan);
      if (Number.isNaN(marks)) {
        return res
          .status(400)
          .json({ success: false, message: 'marksGreaterThan must be a number' });
      }
      filter.marks = { $gt: marks };
    }

    if (minAge !== undefined && minAge !== '') {
      const age = Number(minAge);
      if (!Number.isFinite(age)) {
        return res.status(400).json({ success: false, message: 'minAge must be a number' });
      }
      filter.age = { ...filter.age, $gte: age };
    }

    if (maxAge !== undefined && maxAge !== '') {
      const age = Number(maxAge);
      if (!Number.isFinite(age)) {
        return res.status(400).json({ success: false, message: 'maxAge must be a number' });
      }
      filter.age = { ...filter.age, $lte: age };
    }

    const sortField = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = String(order).toLowerCase() === 'desc' ? -1 : 1;

    const students = await Student.find(filter).sort({ [sortField]: sortOrder });

    res.json({ success: true, count: students.length, data: students });
  } catch (err) {
    next(err);
  }
};

// GET /api/students/:id  (any authenticated user)
exports.getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: `"${id}" is not a valid student ID format` });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
};

// PUT /api/students/:id  (admin only) — partial updates allowed
exports.updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: `"${id}" is not a valid student ID format` });
    }

    // Only copy whitelisted fields — unknown fields are ignored
    const { name, email, age, marks, city, department } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (age !== undefined) updates.age = age;
    if (marks !== undefined) updates.marks = marks;
    if (city !== undefined) updates.city = city;
    if (department !== undefined) updates.department = department;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one field to update (name, email, age, marks, city, department)',
      });
    }

    const student = await Student.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({ success: true, message: 'Student updated successfully', data: student });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/students/:id  (admin only)
exports.deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: `"${id}" is not a valid student ID format` });
    }

    const student = await Student.findByIdAndDelete(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.json({ success: true, message: 'Student deleted successfully', data: student });
  } catch (err) {
    next(err);
  }
};
