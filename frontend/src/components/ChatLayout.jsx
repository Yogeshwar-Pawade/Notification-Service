import { useState, useEffect, useMemo } from 'react';
import Sidebar from './Sidebar';
import ChatPanel from './ChatPanel';
import { logout, saveFCMToken } from '../services/api';
import { requestNotificationPermission, onForegroundMessage } from '../services/firebase';

function ChatLayout({ onLogout }) {
  const [user, setUser] = useState(null);
  const [realtimeNotifications, setRealtimeNotifications] = useState([]);

  const notificationCount = useMemo(
    () => realtimeNotifications.length,
    [realtimeNotifications]
  );

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // Helper to add a new realtime notification to UI state
  function pushRealtimeNotification(payload) {
    const title = payload?.notification?.title || payload?.data?.title || 'Notification';
    const body = payload?.notification?.body || payload?.data?.body || '';
    const receivedAt = new Date().toISOString();

    setRealtimeNotifications((prev) => [{ title, body, receivedAt }, ...prev]);
  }

  useEffect(() => {
    // Request FCM notification permission and save token
    async function setupFCM() {
      if (user?.userId) {
        try {
          const token = await requestNotificationPermission();
          if (token) {
            // Save FCM token to backend
            await saveFCMToken(user.userId, token);
            console.log('FCM token saved successfully');
          }
        } catch (err) {
          console.error('Error setting up FCM:', err);
        }
      }
    }

    setupFCM();

    // Listen for foreground messages
    const unsubscribe = onForegroundMessage((payload) => {
      console.log('Received foreground notification:', payload);
      pushRealtimeNotification(payload);
    });

    // Listen for background messages forwarded by the service worker
    function onServiceWorkerMessage(event) {
      const data = event?.data;
      if (data?.type === 'FCM_BACKGROUND_MESSAGE' && data?.payload) {
        console.log('Received background notification (via SW):', data.payload);
        pushRealtimeNotification(data.payload);
      }
    }

    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener('message', onServiceWorkerMessage);
    }

    return () => {
      if (unsubscribe) unsubscribe();
      if (navigator.serviceWorker) {
        navigator.serviceWorker.removeEventListener('message', onServiceWorkerMessage);
      }
    };
  }, [user]);

  async function handleLogout() {
    try {
      await logout();
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      if (onLogout) {
        onLogout();
      }
    } catch (err) {
      console.error('Logout error:', err);
      // Clear local storage anyway
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      if (onLogout) {
        onLogout();
      }
    }
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: '#fbf1ef' }}>
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header with user info and logout */}
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
          {user && (
            <div className="flex items-center gap-4">
              {/* Notification Bell Icon */}
              <button
                className="relative inline-flex items-center justify-center p-2 rounded-lg hover:bg-gray-100 transition-colors"
                title="Notifications"
              >
                {/* Bell Icon SVG */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                  stroke="currentColor"
                  className="w-6 h-6 text-gray-700"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                  />
                </svg>
                {/* Notification Badge */}
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </button>

              <div className="text-sm text-gray-600">
                <span className="font-medium">{user.fullName}</span>
                <span className="ml-2 text-gray-400">({user.userId})</span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center justify-center rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
        
        {/* Main content */}
        <div className="flex-1 overflow-auto">
          <ChatPanel realtimeNotifications={realtimeNotifications} />
        </div>
      </main>
    </div>
  );
}

export default ChatLayout;


// user:I have meeting with Rob, I am feeling anxious
// assistant: It’s okay to feel anxious before meeting Rob—your body is just in “alert mode” because the moment feels important, not because anything is actually wrong. Take a slow breath and remind yourself that this is simply a conversation, not a test. Rob is just another person who wants the meeting to go smoothly, and you already know your work, your progress, and your intentions better than anyone. You don’t need to be perfect—just present and honest. Ground yourself in the fact that you’ve handled much bigger challenges, and this is just one more step you’re ready for. You’ve got this.


