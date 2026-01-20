const { tool } = require("@openai/agents");
const { z } = require("zod");
const loggingService = require("../../services/loggingService");
const notificationStore = require("../../services/notificationStore");
const { SCHEDULED_NOTIFICATIONS_Z } = require("../../constants/schemas");

const LoadExistingNotificationsTool = tool({
  name: "LoadExistingNotificationsTool",
  description:
    "Retrieves all pending scheduled notifications for the provided user so they can be merged with new ones.",
  parameters: z.object({
    userId: z.string().min(1, "userId is required"),
  }),
  output: SCHEDULED_NOTIFICATIONS_Z,
  execute: async ({ userId }) => {
    const data = await notificationStore.loadUserNotifications(userId);
    const logger = loggingService.getCurrentRunLogger();
    logger &&
      logger.logToolInvocation({
        toolName: "LoadExistingNotificationsTool",
        input: { userId },
        output: data,
        reasoningSummary: "Loaded previously scheduled notifications from the persistence store.",
      });
    return data;
  },
});

module.exports = { LoadExistingNotificationsTool };
