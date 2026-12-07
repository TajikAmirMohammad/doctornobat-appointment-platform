import api from '../../../shared/api/axios';

export const paymentsApi = {
  initiatePayment: (appointmentId) =>
    api.post('/payments/request/', { appointment_id: appointmentId }),
  verifyPayment: (authority, status) =>
    api.post('/payments/verify/', { authority, status }),
  getMyPayments: () => api.get('/payments/my/'),
};