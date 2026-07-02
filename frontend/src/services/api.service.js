import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const AuthAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const MedicineAPI = {
  getAll: (params) => api.get('/medicines', { params }),
  getById: (id) => api.get(`/medicines/${id}`),
  create: (data) => api.post('/medicines', data),
  update: (id, data) => api.put(`/medicines/${id}`, data),
  delete: (id) => api.delete(`/medicines/${id}`),
  markTaken: (id) => api.post(`/medicines/${id}/mark-taken`),
};

export const AppointmentAPI = {
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  create: (data) => api.post('/appointments', data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  delete: (id) => api.delete(`/appointments/${id}`),
  markAttended: (id) => api.post(`/appointments/${id}/mark-attended`),
};

export const TaskAPI = {
  getAll: (params) => api.get('/tasks', { params }),
  getById: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: (id) => api.delete(`/tasks/${id}`),
  complete: (id) => api.post(`/tasks/${id}/complete`),
};

export const EmergencyContactAPI = {
  getAll: () => api.get('/emergency-contacts'),
  getById: (id) => api.get(`/emergency-contacts/${id}`),
  create: (data) => api.post('/emergency-contacts', data),
  update: (id, data) => api.put(`/emergency-contacts/${id}`, data),
  delete: (id) => api.delete(`/emergency-contacts/${id}`),
  sendEmergency: (id, message) => api.post(`/emergency-contacts/${id}/emergency`, { message }),
};

export const VoiceAssistantAPI = {
  process: (command) => api.post('/voice-assistant/process', { command }),
  getHistory: () => api.get('/voice-assistant/commands'),
};

export const NotificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export const ReportAPI = {
  getDaily: (date) => api.get('/reports/daily', { params: { date } }),
  getWeekly: () => api.get('/reports/weekly'),
  getMonthly: (month, year) => api.get('/reports/monthly', { params: { month, year } }),
  getAdherence: (days) => api.get('/reports/adherence', { params: { days } }),
  export: (format) => api.get('/reports/export', { params: { format } }),
};

export const CaregiverAPI = {
  getElders: () => api.get('/caregiver/elders'),
  linkElder: (email) => api.post('/caregiver/elders/link', { email }),
  getOverview: (elderId) => api.get(`/caregiver/elders/${elderId}/overview`),
  addMedicine: (elderId, data) => api.post(`/caregiver/elders/${elderId}/medicines`, data),
  addAppointment: (elderId, data) => api.post(`/caregiver/elders/${elderId}/appointments`, data),
  addTask: (elderId, data) => api.post(`/caregiver/elders/${elderId}/tasks`, data),
};

export const AdminAPI = {
  getUsers: () => api.get('/admin/users'),
  getStats: () => api.get('/admin/stats'),
  getReports: () => api.get('/admin/reports'),
};

export default api;
