from django.urls import path
from .views import (
    DoctorTimeSlotListCreateGenericView,
    DoctorBulkTimeSlotCreateGenericView,
    DoctorTimeSlotDeleteGenericView,
    DoctorAppointmentsListGenericView,
    CompleteAppointmentGenericView,
    PublicDoctorAvailableSlotsGenericView,
    BookAppointmentGenericView,
    PatientMyAppointmentsGenericView,
    CancelAppointmentGenericView,
)

urlpatterns = [
    # Doctor schedule & appointments management
    path('doctor/slots/', DoctorTimeSlotListCreateGenericView.as_view(), name='doctor-slots'),
    path('doctor/slots/bulk/', DoctorBulkTimeSlotCreateGenericView.as_view(), name='doctor-slots-bulk'),
    path('doctor/slots/<int:pk>/', DoctorTimeSlotDeleteGenericView.as_view(), name='doctor-slot-delete'),
    path('doctor/list/', DoctorAppointmentsListGenericView.as_view(), name='doctor-appointments'),
    path('doctor/appointments/<int:pk>/complete/', CompleteAppointmentGenericView.as_view(), name='complete-appointment'),

    # Public availability & patient booking flow
    path('available-slots/<int:doctor_id>/', PublicDoctorAvailableSlotsGenericView.as_view(), name='available-slots'),
    path('book/', BookAppointmentGenericView.as_view(), name='book-appointment'),
    path('my/', PatientMyAppointmentsGenericView.as_view(), name='my-appointments'),
    path('<int:pk>/cancel/', CancelAppointmentGenericView.as_view(), name='cancel-appointment'),
]