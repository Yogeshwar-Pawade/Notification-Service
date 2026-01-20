const { Agent, run } = require("@openai/agents");
const { z } = require("zod");
const loggingService = require("../services/loggingService");
const notificationStore = require("../services/notificationStore");
const { CheckInTool } = require("./tools/checkInTool");
const { SchedulingTool } = require("./tools/schedulingTool");
const { LoadExistingNotificationsTool } = require("./tools/loadExistingNotificationsTool");
const {
  SCHEDULED_CHECKINS_Z,
  FINAL_OUTPUT_Z,
} = require("../constants/schemas");
const {
  NOTIFICATION_AGENT_PROMPT,
} = require("../constants/prompts/notificationAgentPrompt");
const { CONVERSATION_TEXT_TRUNCATE_LENGTH, DEFAULT_USER_ID } = require("../constants");

const AGENT_FINAL_OUTPUT_Z = z.object({
  checkIns: SCHEDULED_CHECKINS_Z,
});

const notificationAgent = new Agent({
  name: "NotificationAgent",
  model: "gpt-4.1",
  instructions: NOTIFICATION_AGENT_PROMPT,
  tools: [CheckInTool, LoadExistingNotificationsTool, SchedulingTool],
  outputType: AGENT_FINAL_OUTPUT_Z,
});

// Final output type validation lives in constants as FINAL_OUTPUT_Z

async function generateNotifications(conversationText, userId = DEFAULT_USER_ID) {
  // Prepare per-run logger that writes to file and is returned in output
  const runLogger = loggingService.createRunLogger();
  loggingService.setCurrentRunLogger(runLogger);

  const runInput = [
    `USER_ID: ${userId}`,
    "",
    "CONVERSATION:",
    '"""',
    conversationText,
    '"""',
    "",
    "Use the registered tools as needed and respond with JSON.",
  ].join("\n");

  try {
    runLogger.logAgentEvent({
      eventName: "run_started",
      details: {
        conversationLength: conversationText ? conversationText.length : 0,
        userId,
      },
      reasoningSummary:
        "Starting notification generation via autonomous agent loop with CheckInTool and SchedulingTool.",
    });

    const agentResult = await run(notificationAgent, runInput);
    const agentOutput =
      agentResult.finalOutput || {
        checkIns: [],
      };

    runLogger.logAgentEvent({
      eventName: "run_completed",
      details: {
        checkInsCount: agentOutput.checkIns.length,
        userId,
      },
      reasoningSummary:
        "Agent returned structured output using registered tools.",
    });

    const logs = runLogger.getAll().map((e) => {
      if (
        e.kind === "tool" &&
        e.input &&
        typeof e.input.conversationText === "string" &&
        e.input.conversationText.length > CONVERSATION_TEXT_TRUNCATE_LENGTH
      ) {
        return {
          ...e,
          input: { ...e.input, conversationText: "[truncated]" },
        };
      }
      return e;
    });

    const finalOutput = { ...agentOutput, logs };
    const parsed = FINAL_OUTPUT_Z.safeParse(finalOutput);
    const payloadToPersist = {
      checkIns: finalOutput.checkIns,
    };

    try {
      await notificationStore.saveUserNotifications(userId, payloadToPersist);
    } catch (err) {
      runLogger.logAgentEvent({
        eventName: "notification_store_write_failed",
        details: { error: err.message, userId },
        reasoningSummary: "Failed to persist scheduled notifications; continuing with response.",
      });
    }

    if (!parsed.success) {
      runLogger.logAgentEvent({
        eventName: "validation_failed",
        details: { issues: parsed.error.issues },
        reasoningSummary:
          "Final output did not match schema; returning best-effort output.",
      });
      return finalOutput;
    }

    return parsed.success ? parsed.data : finalOutput;
  } finally {
    loggingService.setCurrentRunLogger(null);
  }
}

module.exports = {
  generateNotifications,
};
