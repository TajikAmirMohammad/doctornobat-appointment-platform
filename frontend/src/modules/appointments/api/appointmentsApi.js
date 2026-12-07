import api from '../../../shared/api/axios';

export const appointmentsApi = {
  getAvailableSlots: (doctorId, date = null) => {
    const params = date ? { date } : {};
    return api.get(`/appointments/available-slots/${doctorId}/`, { params });
  },
  bookAppointment: (timeSlotId, patientNotes = '') =>
    api.post('/appointments/book/', {
      time_slot_id: timeSlotId,
      patient_notes: patientNotes,
    }),
  getMyAppointments: () => api.get('/appointments/my/'),
  cancelAppointment: (appointmentId) => api.post(`/appointments/${appointmentId}/cancel/`),

  // Doctor endpoints
  getDoctorSlots: () => api.get('/appointments/doctor/slots/'),
  createSingleSlot: (data) => api.post('/appointments/doctor/slots/', data),
  createBulkSlots: (data) => api.post('/appointments/doctor/slots/bulk/', data),
  deleteDoctorSlot: (slotId) => api.delete(`/appointments/doctor/slots/${slotId}/`),
  getDoctorAppointments: () => api.get('/appointments/doctor/list/'),
  completeAppointment: (appointmentId) =>
    api.post(`/appointments/doctor/appointments/${appointmentId}/complete/`),
};