/**
 * Student routes: /api/students
 *
 * Every route below requires a valid JWT (router.use(protect)).
 * Write operations (POST / PUT / DELETE) additionally require the admin role,
 * while both roles can read (GET) — see the authorization rules in the assignment.
 */
const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  createStudent,
  getStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');

// --- authentication middleware protecting all student routes ---
router.use(protect);

router
  .route('/')
  .post(adminOnly, createStudent)   // admin only
  .get(getStudents);               // admin or student

router
  .route('/:id')
  .get(getStudentById)              // admin or student
  .put(adminOnly, updateStudent)   // admin only
  .delete(adminOnly, deleteStudent); // admin only

module.exports = router;
