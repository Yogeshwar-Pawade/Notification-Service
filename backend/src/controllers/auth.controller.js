const jwt = require('jsonwebtoken');

// Hardcoded test user credentials
const TEST_USER = {
  userId: 'test_user',
  password: 'password',
  email: 'test@example.com',
  fullName: 'Test User'
};

// Simple JWT secret (in production, use environment variable)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';
const JWT_EXPIRES_IN = '7d';

const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

const loginUser = async (req, res, next) => {
  try {
    const { userId, password } = req.body;

    // Validate input
    if (!userId || !password) {
      return res.status(400).json({
        success: false,
        message: 'userId and password are required'
      });
    }

    // Check credentials
    if (userId !== TEST_USER.userId || password !== TEST_USER.password) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const accessToken = generateAccessToken(TEST_USER.userId);

    // Set cookie options
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: 'lax'
    };

    // Send response with cookie and token
    return res
      .status(200)
      .cookie('accessToken', accessToken, cookieOptions)
      .json({
        success: true,
        message: 'User logged in successfully',
        data: {
          user: {
            userId: TEST_USER.userId,
            email: TEST_USER.email,
            fullName: TEST_USER.fullName
          },
          accessToken
        }
      });
  } catch (error) {
    return next(error);
  }
};

const logoutUser = async (req, res, next) => {
  try {
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
    };

    return res
      .status(200)
      .clearCookie('accessToken', cookieOptions)
      .json({
        success: true,
        message: 'User logged out successfully',
        data: {}
      });
  } catch (error) {
    return next(error);
  }
};

const getCurrentUser = async (req, res, next) => {
  try {
    // User is attached by auth middleware
    return res.status(200).json({
      success: true,
      message: 'Current user fetched successfully',
      data: {
        user: req.user
      }
    });
  } catch (error) {
    return next(error);
  }
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
};

module.exports = {
  loginUser,
  logoutUser,
  getCurrentUser,
  verifyToken,
  TEST_USER
};

