const { z } = require('zod');

const PRIORITY_VALUES = [1, 2, 3];

const PROFILE_OUTPUT_TYPE = {
  type: 'json_schema',
  name: 'ProfileOutput',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      persona: { type: 'string' },
      interests: { type: 'array', items: { type: 'string' } },
      tonePreference: {
        type: 'string',
        enum: ['professional', 'casual', 'motivational', 'empathetic', 'balanced'],
      },
      sensitivityFlags: {
        type: 'array',
        items: {
          type: 'string',
          enum: ['anxiety', 'grief_or_depression', 'burnout', 'privacy'],
        },
      },
    },
    required: ['persona', 'interests', 'tonePreference', 'sensitivityFlags'],
    additionalProperties: false,
  },
};

const CHECKINS_OUTPUT_TYPE = {
  type: 'json_schema',
  name: 'CheckInsOutput',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', const: 'CHECK_IN' },
            pushNotification: { type: 'string' },
            message: { type: 'string' },
            reason: { type: 'string' },
            priority: { type: 'integer', enum: PRIORITY_VALUES },
          },
          required: ['type', 'pushNotification', 'message', 'reason', 'priority'],
          additionalProperties: false,
        },
      },
    },
    required: ['items'],
    additionalProperties: false,
  },
};

const SCHEDULED_CHECKIN_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    type: { type: 'string', const: 'CHECK_IN' },
    pushNotification: { type: 'string' },
    message: { type: 'string' },
    reason: { type: 'string' },
    priority: { type: 'integer', enum: PRIORITY_VALUES },
    scheduledFor: { type: 'string' },
    scheduleReason: { type: 'string' },
  },
  required: [
    'type',
    'pushNotification',
    'message',
    'reason',
    'priority',
    'scheduledFor',
    'scheduleReason',
  ],
  additionalProperties: false,
};

const SCHEDULED_NOTIFICATIONS_OUTPUT_TYPE = {
  type: 'json_schema',
  name: 'ScheduledNotificationsOutput',
  strict: true,
  schema: {
    type: 'object',
    properties: {
      checkIns: { type: 'array', items: SCHEDULED_CHECKIN_ITEM_SCHEMA },
    },
    required: ['checkIns'],
    additionalProperties: false,
  },
};

// Zod shapes for tool output declarations and final response validation
const PROFILE_OUTPUT_Z = z.object({
  persona: z.string(),
  interests: z.array(z.string()),
  tonePreference: z.enum(['professional', 'casual', 'motivational', 'empathetic', 'balanced']),
  sensitivityFlags: z.array(z.enum(['anxiety', 'grief_or_depression', 'burnout', 'privacy'])),
});

const PRIORITY_Z = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const CHECKIN_ITEM_Z = z.object({
  type: z.literal('CHECK_IN'),
  pushNotification: z.string(),
  message: z.string(),
  reason: z.string(),
  priority: PRIORITY_Z,
});

const CHECKINS_OUTPUT_Z = z.array(CHECKIN_ITEM_Z);

const SCHEDULED_CHECKINS_Z = z.array(
  CHECKIN_ITEM_Z.extend({
    scheduledFor: z.string(),
    scheduleReason: z.string(),
  })
);

const SCHEDULED_NOTIFICATIONS_Z = z.object({
  checkIns: SCHEDULED_CHECKINS_Z,
});

const FINAL_OUTPUT_Z = z.object({
  checkIns: SCHEDULED_CHECKINS_Z,
  logs: z.array(
    z.object({
      toolName: z.string().optional(),
      input: z.any().optional(),
      output: z.any().optional(),
      timestamp: z.string().optional(),
      reasoningSummary: z.string().optional(),
      kind: z.string().optional(),
      eventName: z.string().optional(),
      details: z.any().optional(),
      runId: z.string().optional(),
    })
  ),
});

const ABBY_MESSAGE_OUTPUT_Z = z.object({
  message: z.string().min(1).max(280),
});

module.exports = {
  CHECKINS_OUTPUT_TYPE,
  SCHEDULED_NOTIFICATIONS_OUTPUT_TYPE,
  CHECKINS_OUTPUT_Z,
  SCHEDULED_CHECKINS_Z,
  SCHEDULED_NOTIFICATIONS_Z,
  FINAL_OUTPUT_Z,
  ABBY_MESSAGE_OUTPUT_Z,
};
