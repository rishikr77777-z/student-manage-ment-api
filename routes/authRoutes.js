/**
 * Auth routes: /api/auth
 */
const router = require('express').Router();
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe); // example of a protected route

module.exports = router;
