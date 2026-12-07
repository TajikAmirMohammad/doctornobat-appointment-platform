import api from '../../../shared/api/axios';

export const doctorsApi = {
  getSpecialties: () => api.get('/doctors/specialties/'),
  getDoctors: (params = {}) => api.get('/doctors/', { params }),
  getDoctorDetail: (id) => api.get(`/doctors/${id}/`),
  getDoctorReviews: (id) => api.get(`/doctors/${id}/reviews/`),
  submitReview: (data) => api.post('/doctors/reviews/submit/', data),
  getMyDoctorProfile: () => api.get('/doctors/me/'),
  updateMyDoctorProfile: (formData) =>
    api.patch('/doctors/me/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};