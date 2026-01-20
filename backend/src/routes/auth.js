const express = require('express');
const router = express.Router();
const { loginUser, logoutUser, getCurrentUser } = require('../controllers/auth.controller');
const { authMiddleware } = require('../middlewares/auth');

// Public routes
router.post('/login', loginUser);
router.post('/logout', logoutUser);

// Protected routes
router.get('/me', authMiddleware, getCurrentUser);

module.exports = router;

