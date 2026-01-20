import { useMemo } from "react";

const formatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatScheduledFor(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return formatter.format(date);
}

function formatPriority(value) {
  if (value === 3) return "High";
  if (value === 2) return "Medium";
  if (value === 1) return "Low";
  return null;
}

function ChatPanel({ realtimeNotifications }) {
  const items = useMemo(() => realtimeNotifications || [], [realtimeNotifications]);

  return (
    <div className="max-w-3xl mx-auto w-full p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-800">
          Push Notifications
        </h2>
      </div>

      <div className="min-h-40 rounded-xl border border-gray-200 p-4 shadow-sm" style={{ backgroundColor: '#fff9f8' }}>
        {items.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">
              Realtime Notifications ({items.length})
            </h3>
            {items.map((notification, index) => (
              <div
                key={index}
                className="p-4 rounded-lg bg-gray-50 border border-gray-200 hover:border-gray-300 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-abby-dark text-white text-xs font-semibold flex-shrink-0 mt-0.5">
                    {index + 1}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-gray-800">
                        {notification.title || 'Notification'}
                      </p>
                    </div>
                    {notification.body && (
                      <p className="mt-1 text-gray-900">{notification.body}</p>
                    )}
                    {notification.receivedAt && (
                      <p className="mt-2 text-xs text-gray-600">
                        Received:{" "}
                        <span className="font-medium">
                          {formatScheduledFor(notification.receivedAt)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {items.length === 0 && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">
              No realtime notifications yet. Trigger a Mem0 check-in to receive one.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatPanel;
