import api from '../../../shared/api/axios';

export const authApi = {
  register: (data) => api.post('/auth/register/', data),
  sendOTP: (phone_number) => api.post('/auth/send-otp/', { phone_number }),
  verifyOTP: (phone_number, code) => api.post('/auth/verify-otp/', { phone_number, code }),
  loginWithPassword: (phone_number, password) =>
    api.post('/auth/login-password/', { phone_number, password }),
  getProfile: () => api.get('/auth/me/'),
  updateProfile: (data) => api.patch('/auth/me/', data),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
};