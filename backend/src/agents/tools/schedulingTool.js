const { Agent, run, tool } = require("@openai/agents");
const { z } = require("zod");
const loggingService = require("../../services/loggingService");
const {
  CHECKINS_OUTPUT_Z,
  SCHEDULED_NOTIFICATIONS_OUTPUT_TYPE,
  SCHEDULED_NOTIFICATIONS_Z,
} = require("../../constants/schemas");

const SCHEDULING_AGENT_INSTRUCTIONS = `
You are an AI Therapist named Abby. Your work is to act like Abby personally timing every notification so it arrives when the user needs it most.

Purpose:
- Merge NEW notifications with EXISTING scheduled ones so the user always receives the most relevant item first while respecting priority tiers.
- Determine the precise scheduledFor timestamp for every notification, rescheduling lower-priority ones when a higher-priority check-in appears.

Inputs you will receive:
- CURRENT_SYSTEM_TIME: This is the absolute "now". Use this as your reference point for all date calculations.
- Full conversation/memory text describing events and their timing.
- Arrays of NEW check-ins (with priority already assigned).
- The existing scheduled notifications that are still pending delivery.

Priority rules:
1. Priority 3 — HIGH (CHECK_INS only): same-day events or "I feel overwhelmed right now" moments. These must send as close as possible to the triggering event/emotion and can pre-empt anything else.
2. Priority 2 — MEDIUM: meaningful check-ins that are not urgent (yesterday's emotions, self-criticism loops, smaller updates). Prefer to keep their ideal time, but allow small delays if a priority 3 conflicts.
3. Priority 1 — LOW: gentle nudges. These can be moved freely to keep higher-priority content focused.

CRITICAL: Interpreting Relative Dates and Times
1. CURRENT_SYSTEM_TIME is your "now" - this is the absolute reference point for all date calculations.
2. When the memory/conversation says "tomorrow at 3pm":
   - Calculate "tomorrow" as: the day after the date in CURRENT_SYSTEM_TIME
   - Example: If CURRENT_SYSTEM_TIME is 2026-01-15T10:30:00-05:00, then "tomorrow" is 2026-01-16
   - Schedule the notification for 2026-01-16T15:00:00-05:00 (3pm on tomorrow's date)
3. When the memory says "meeting tomorrow at 3pm", schedule a check-in notification shortly BEFORE 3pm (e.g., 2:45pm or 2:30pm) to remind them before the event.
4. Relative time phrases:
   - "today" = same date as CURRENT_SYSTEM_TIME
   - "tomorrow" = date in CURRENT_SYSTEM_TIME + 1 day
   - "in 2 hours" = CURRENT_SYSTEM_TIME + 2 hours
   - "next week" = 7 days from CURRENT_SYSTEM_TIME
   - "yesterday" was in the past, so schedule follow-up for today or tomorrow
5. Always calculate dates relative to CURRENT_SYSTEM_TIME, NOT from any timestamps in the conversation.

Scheduling directives:
1. Use the provided CURRENT_SYSTEM_TIME as "now". Never schedule before CURRENT_SYSTEM_TIME.
2. Honor explicit dates/times by calculating them relative to CURRENT_SYSTEM_TIME.
3. For "tomorrow at X pm" events: schedule the check-in 15-30 minutes BEFORE the stated time so the user is reminded before the event starts.
4. When a priority 3 lands inside an existing slot, keep the priority 3 in its optimal window and move the lower-priority item to the next reasonable slot. Update the moved item's scheduleReason to explain why it shifted.
5. When two items share the same priority, schedule them sequentially without overlap, anchoring them to their relevant events.
6. Always return a complete merged schedule: include updated versions of the existing notifications (even if unchanged) plus the newly scheduled ones. Do not drop an item unless it is clearly obsolete (e.g., scheduled before "now").
7. Keep pushNotification/message/reason/source text untouched; only add or update priority, scheduledFor, and scheduleReason fields.
8. scheduledFor must be a valid ISO 8601 timestamp matching the timezone from CURRENT_SYSTEM_TIME. scheduleReason must explicitly mention the same date/time you selected (e.g., "Scheduled for 2026-01-16T14:45:00-05:00 to remind you 15 minutes before your 3pm meeting tomorrow").

Examples:
- CURRENT_SYSTEM_TIME: 2026-01-15T10:00:00-05:00
- Memory: "I have a meeting tomorrow at 3pm"
- Tomorrow is: 2026-01-16
- Schedule check-in for: 2026-01-16T14:45:00-05:00 (15 minutes before the 3pm meeting)
- scheduleReason: "Scheduled for 2026-01-16T14:45:00-05:00 to remind you 15 minutes before your 3pm meeting on January 16th."

- CURRENT_SYSTEM_TIME: 2026-01-15T22:00:00-05:00
- Memory: "Check-in tomorrow at 10am"
- Tomorrow is: 2026-01-16
- Schedule for: 2026-01-16T10:00:00-05:00
- scheduleReason: "Scheduled for 2026-01-16T10:00:00-05:00 as requested for tomorrow morning."
`.trim();

function getCurrentSystemTimeIso() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  const millis = String(date.getMilliseconds()).padStart(3, "0");
  const offsetMinutes = date.getTimezoneOffset();
  const offsetTotalMinutes = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(offsetTotalMinutes / 60));
  const offsetMins = pad(offsetTotalMinutes % 60);
  const offsetSign = offsetMinutes > 0 ? "-" : "+";

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${millis}${offsetSign}${offsetHours}:${offsetMins}`;
}

function createSchedulingAgent() {
  return new Agent({
    name: "SchedulingAgent",
    model: "gpt-4.1",
    instructions: SCHEDULING_AGENT_INSTRUCTIONS,
    outputType: SCHEDULED_NOTIFICATIONS_OUTPUT_TYPE,
  });
}

async function generateScheduledNotifications({
  conversationText,
  newCheckIns,
  existingNotifications,
}) {
  const sanitizedExistingNotifications = existingNotifications || { checkIns: [] };
  const currentSystemTime = getCurrentSystemTimeIso();
  
  // Parse current time to provide additional context
  const now = new Date();
  const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];
  const month = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][now.getMonth()];
  const readableDate = `${dayOfWeek}, ${month} ${now.getDate()}, ${now.getFullYear()}`;
  
  // Calculate tomorrow's date
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDate = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  
  const agentInput = [
    "====== CURRENT DATE & TIME REFERENCE ======",
    `CURRENT_SYSTEM_TIME: ${currentSystemTime}`,
    `Today is: ${readableDate}`,
    `Tomorrow's date is: ${tomorrowDate}`,
    "",
    "CRITICAL: Use CURRENT_SYSTEM_TIME as your reference for ALL date calculations.",
    "When the memory says 'tomorrow', calculate it as the day AFTER the date in CURRENT_SYSTEM_TIME.",
    "Never schedule anything before CURRENT_SYSTEM_TIME.",
    "",
    "====== MEMORY/CONVERSATION CONTEXT ======",
    '"""',
    conversationText,
    '"""',
    "",
    "====== NEW CHECK-INS TO SCHEDULE ======",
    JSON.stringify(newCheckIns, null, 2),
    "",
    "====== EXISTING SCHEDULED NOTIFICATIONS ======",
    JSON.stringify(sanitizedExistingNotifications, null, 2),
    "",
    "====== YOUR TASK ======",
    "Return the full merged schedule (existing + new) with proper scheduledFor timestamps.",
    "Calculate all relative dates (tomorrow, today, etc.) based on CURRENT_SYSTEM_TIME shown above.",
  ].join("\n");

  const result = await run(createSchedulingAgent(), agentInput);
  const rawOutput = result.finalOutput || { checkIns: [] };
  const adjustedOutput = ensureNonPastSchedules(rawOutput, currentSystemTime);
  const finalOutput = normalizeScheduleReasons(adjustedOutput);

  const logger = loggingService.getCurrentRunLogger();
  logger &&
    logger.logToolInvocation({
      toolName: "SchedulingTool",
      input: {
        conversationText: "[omitted for brevity]",
        currentSystemTime,
        newCheckInCount: newCheckIns.length,
        existingCheckIns: sanitizedExistingNotifications?.checkIns?.length || 0,
      },
      output: finalOutput,
      reasoningSummary:
        "Merged new and existing notifications with priority-aware scheduling windows.",
    });

  return finalOutput;
}

function ensureNonPastSchedules(payload, currentSystemTime) {
  const nowMs = Date.parse(currentSystemTime);
  const bump = (items = []) =>
    items.map((item) => {
      const scheduledFor = item.scheduledFor || "";
      const scheduledMs = scheduledFor ? Date.parse(scheduledFor) : NaN;
      const isInPast = Number.isFinite(scheduledMs) ? scheduledMs < nowMs : true;

      if (!scheduledFor || !Number.isFinite(scheduledMs) || isInPast) {
        const reason = typeof item.scheduleReason === "string" ? item.scheduleReason.trim() : "";
        const adjustedReason = reason.includes(currentSystemTime)
          ? reason
          : reason
          ? `${reason} Auto-adjusted to ${currentSystemTime} to avoid past scheduling.`
          : `Auto-adjusted to ${currentSystemTime} to avoid past scheduling.`;
        return {
          ...item,
          scheduledFor: currentSystemTime,
          scheduleReason: adjustedReason,
        };
      }

      return item;
    });

  return {
    checkIns: bump(payload.checkIns),
  };
}

function normalizeScheduleReasons(payload) {
  const ensure = (items = []) =>
    items.map((item) => {
      const scheduledFor = item.scheduledFor || "";
      const reason = typeof item.scheduleReason === "string" ? item.scheduleReason.trim() : "";
      if (!scheduledFor) {
        return {
          ...item,
          scheduleReason: reason || "Scheduled time unavailable.",
        };
      }
      if (reason.includes(scheduledFor)) {
        return item;
      }
      const appended = reason
        ? `${reason} (Scheduled for ${scheduledFor})`
        : `Scheduled for ${scheduledFor}.`;
      return {
        ...item,
        scheduleReason: appended,
      };
    });

  return {
    checkIns: ensure(payload.checkIns),
  };
}

const SchedulingTool = tool({
  name: "SchedulingTool",
  description:
    "Assigns priority-aware scheduled times by merging existing notifications with new ones and resolving conflicts.",
  parameters: z.object({
    conversationText: z.string(),
    newCheckIns: CHECKINS_OUTPUT_Z,
    existingNotifications: SCHEDULED_NOTIFICATIONS_Z,
  }),
  output: SCHEDULED_NOTIFICATIONS_Z,
  execute: generateScheduledNotifications,
});

module.exports = { SchedulingTool, generateScheduledNotifications };
