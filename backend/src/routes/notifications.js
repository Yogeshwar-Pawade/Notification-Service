const express = require('express');
const router = express.Router();
const { z } = require('zod');
const { generateNotifications } = require('../agents/notificationAgent');
const { writeStructuredOutput } = require('../services/fileService');
const { loadUserNotifications } = require('../services/notificationStore');
const { saveFCMToken, deleteAllUserFCMTokens } = require('../services/fcmTokenStore');
const { DEFAULT_USER_ID } = require('../constants');

const conversationTextSchema = z.object({
  conversationText: z.string().min(1, 'conversationText must not be empty'),
  userId: z.string().trim().min(1, 'userId must not be empty').optional(),
});

router.post('/generate', async (req, res, next) => {
  try {
    const validation = conversationTextSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid request',
        details: validation.error.errors 
      });
    }
    
    const { conversationText, userId } = validation.data;
    const resolvedUserId = userId || DEFAULT_USER_ID;
    const result = await generateNotifications(conversationText, resolvedUserId);
    
    writeStructuredOutput(result);
    
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const userId = req.query.userId || DEFAULT_USER_ID;
    const notifications = await loadUserNotifications(userId);
    // Prevent browser/proxy caching so deletes show up immediately in the UI.
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
    return res.json(notifications);
  } catch (err) {
    return next(err);
  }
});

// Save FCM token
router.post('/fcm-token', async (req, res, next) => {
  try {
    const { userId, token } = req.body;
    
    if (!userId || !token) {
      return res.status(400).json({ 
        success: false,
        error: 'userId and token are required' 
      });
    }
    
    await saveFCMToken(userId, token);
    return res.json({ success: true, message: 'FCM token saved successfully' });
  } catch (err) {
    return next(err);
  }
});

// Delete FCM token
router.delete('/fcm-token', async (req, res, next) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ 
        success: false,
        error: 'userId is required' 
      });
    }
    
    await deleteAllUserFCMTokens(userId);
    return res.json({ success: true, message: 'FCM tokens deleted successfully' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

