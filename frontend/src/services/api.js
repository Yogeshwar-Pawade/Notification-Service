import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

export const api = axios.create({ 
  baseURL,
  withCredentials: true,
  headers: {
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
  }
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth endpoints
export const login = async (userId, password) => {
  const response = await api.post('/auth/login', { userId, password });
  return response.data;
};

export const logout = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

// Notifications endpoints
export const fetchNotifications = async (userId) => {
  const params = { _ts: Date.now() }; // cache-buster to avoid 304/cached payloads
  if (userId) {
    params.userId = userId;
  }
  const response = await api.get('/notifications', { 
    params,
    headers: {
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    }
  });
  return response.data;
};

// FCM Token endpoints
export const saveFCMToken = async (userId, token) => {
  const response = await api.post('/notifications/fcm-token', { userId, token });
  return response.data;
};

export const deleteFCMToken = async (userId) => {
  const response = await api.delete('/notifications/fcm-token', { data: { userId } });
  return response.data;
};
