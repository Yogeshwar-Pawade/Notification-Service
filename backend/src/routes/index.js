const express = require('express');
const router = express.Router();

const v1 = require('./v1');
const authRouter = require('./auth');
const notificationsRouter = require('./notifications');
const mem0WebhookRouter = require('./webhooks/mem0');

router.use('/v1', v1);
router.use('/auth', authRouter);
router.use('/notifications', notificationsRouter);
router.use('/webhooks', mem0WebhookRouter);

module.exports = router;

