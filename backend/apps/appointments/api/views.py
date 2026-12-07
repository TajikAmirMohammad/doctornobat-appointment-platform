from django.db import IntegrityError
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import NotFound, ValidationError, PermissionDenied
from drf_spectacular.utils import extend_schema

from accounts.permissions import IsDoctor
from doctors.models import DoctorProfile
from ..models import TimeSlot, Appointment
from ..services import AppointmentService
from .serializers import (
    TimeSlotSerializer,
    BulkTimeSlotCreateSerializer,
    AppointmentCreateSerializer,
    AppointmentDetailSerializer,
)


# ==========================================
# 1. Doctor TimeSlot & Visit Management
# ==========================================

class DoctorTimeSlotListCreateGenericView(generics.ListCreateAPIView):
    """
    Allows an authenticated doctor to view their defined time slots and create a single slot.
    """
    permission_classes = [IsDoctor]
    serializer_class = TimeSlotSerializer

    def _get_doctor_profile(self):
        try:
            return DoctorProfile.objects.get(user=self.request.user)
        except DoctorProfile.DoesNotExist:
            raise NotFound("پروفایل پزشکی شما ثبت نشده است. ابتدا پروفایل خود را ایجاد کنید.")

    def get_queryset(self):
        doctor = self._get_doctor_profile()
        return TimeSlot.objects.filter(doctor=doctor).order_by('date', 'start_time')

    def perform_create(self, serializer):
        doctor = self._get_doctor_profile()
        date = serializer.validated_data['date']
        start_time = serializer.validated_data['start_time']
        end_time = serializer.validated_data['end_time']

        has_overlap = TimeSlot.objects.filter(
            doctor=doctor,
            date=date,
            start_time__lt=end_time,
            end_time__gt=start_time
        ).exists()

        if has_overlap:
            raise ValidationError({"error": "این بازه زمانی با بازه‌های زمانی ثبت‌شده قبلی شما هم‌پوشانی دارد."})

        try:
            serializer.save(doctor=doctor)
        except IntegrityError:
            raise ValidationError({"error": "شما قبلاً برای این تاریخ و ساعت شروع، بازه زمانی ثبت کرده‌اید."})


class DoctorBulkTimeSlotCreateGenericView(generics.GenericAPIView):
    """
    Allows an authenticated doctor to automatically generate multiple sequential slots for a shift.
    """
    permission_classes = [IsDoctor]
    serializer_class = BulkTimeSlotCreateSerializer

    @extend_schema(responses={201: TimeSlotSerializer(many=True)})
    def post(self, request, *args, **kwargs):
        try:
            doctor = DoctorProfile.objects.get(user=request.user)
        except DoctorProfile.DoesNotExist:
            raise NotFound("پروفایل پزشکی شما ثبت نشده است. ابتدا پروفایل خود را ایجاد کنید.")

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        created_slots = AppointmentService.generate_bulk_slots(
            doctor=doctor,
            date=serializer.validated_data['date'],
            start_time=serializer.validated_data['start_time'],
            end_time=serializer.validated_data['end_time'],
            duration_minutes=serializer.validated_data['duration_minutes']
        )

        return Response(
            {
                "message": f"{len(created_slots)} بازه زمانی با موفقیت ایجاد شد.",
                "slots": TimeSlotSerializer(created_slots, many=True).data
            },
            status=status.HTTP_201_CREATED
        )


class DoctorTimeSlotDeleteGenericView(generics.DestroyAPIView):
    """
    Allows a doctor to delete an unbooked time slot.
    """
    permission_classes = [IsDoctor]
    serializer_class = TimeSlotSerializer

    def get_queryset(self):
        return TimeSlot.objects.filter(doctor__user=self.request.user)

    def perform_destroy(self, instance):
        if instance.is_booked:
            raise ValidationError({"error": "این بازه زمانی رزرو شده است و امکان حذف مستقیم آن وجود ندارد."})
        instance.delete()


class DoctorAppointmentsListGenericView(generics.ListAPIView):
    """
    Lists all appointments booked with the authenticated doctor.
    """
    permission_classes = [IsDoctor]
    serializer_class = AppointmentDetailSerializer

    def get_queryset(self):
        return Appointment.objects.filter(
            doctor__user=self.request.user
        ).select_related('doctor__user', 'doctor__specialty', 'patient', 'time_slot')


class CompleteAppointmentGenericView(generics.GenericAPIView):
    """
    Allows the assigned doctor to mark a confirmed appointment as completed.
    """
    permission_classes = [IsDoctor]

    @extend_schema(request=None, responses={200: AppointmentDetailSerializer})
    def post(self, request, pk, *args, **kwargs):
        try:
            appointment = Appointment.objects.select_related('doctor__user', 'patient', 'time_slot').get(pk=pk)
        except Appointment.DoesNotExist:
            raise NotFound("نوبت مورد نظر یافت نشد.")

        if appointment.doctor.user != request.user:
            raise PermissionDenied("شما مجوز تغییر وضعیت نوبت سایر پزشکان را ندارید.")

        updated_appointment = AppointmentService.complete_appointment(appointment)

        return Response(
            {
                "message": "نوبت با موفقیت به وضعیت انجام‌شده تغییر یافت.",
                "appointment": AppointmentDetailSerializer(updated_appointment).data
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# 2. Public & Patient Booking Endpoints
# ==========================================

class PublicDoctorAvailableSlotsGenericView(generics.ListAPIView):
    """
    Public endpoint returning unbooked future time slots for a specific verified doctor.
    """
    serializer_class = TimeSlotSerializer

    def get_queryset(self):
        doctor_id = self.kwargs.get('doctor_id')
        queryset = TimeSlot.objects.filter(
            doctor_id=doctor_id,
            doctor__is_verified=True,
            is_booked=False,
            date__gte=timezone.localdate()
        ).order_by('date', 'start_time')

        date_param = self.request.query_params.get('date')
        if date_param:
            queryset = queryset.filter(date=date_param)

        return queryset


class BookAppointmentGenericView(generics.GenericAPIView):
    """
    Books an available time slot for the authenticated patient using atomic row-level locking.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AppointmentCreateSerializer

    @extend_schema(responses={201: AppointmentDetailSerializer})
    def post(self, request, *args, **kwargs):
        if getattr(request.user, 'role', None) != 'PATIENT':
            raise PermissionDenied("رزرو نوبت فقط برای حساب‌های کاربری بیمار امکان‌پذیر است.")

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        appointment = AppointmentService.book_appointment(
            patient=request.user,
            time_slot_id=serializer.validated_data['time_slot_id'],
            patient_notes=serializer.validated_data.get('patient_notes', '')
        )

        return Response(
            {
                "message": "نوبت شما با موفقیت رزرو شد.",
                "appointment": AppointmentDetailSerializer(appointment).data
            },
            status=status.HTTP_201_CREATED
        )


class PatientMyAppointmentsGenericView(generics.ListAPIView):
    """
    Lists all appointments belonging to the currently authenticated patient.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AppointmentDetailSerializer

    def get_queryset(self):
        return Appointment.objects.filter(
            patient=self.request.user
        ).select_related('doctor__user', 'doctor__specialty', 'patient', 'time_slot')


class CancelAppointmentGenericView(generics.GenericAPIView):
    """
    Allows the patient or the assigned doctor to cancel an appointment and free up the time slot.
    """
    permission_classes = [IsAuthenticated]

    @extend_schema(request=None, responses={200: AppointmentDetailSerializer})
    def post(self, request, pk, *args, **kwargs):
        try:
            appointment = Appointment.objects.select_related('doctor__user', 'patient', 'time_slot').get(pk=pk)
        except Appointment.DoesNotExist:
            raise NotFound("نوبت مورد نظر یافت نشد.")

        is_owner = (appointment.patient == request.user)
        is_assigned_doctor = (appointment.doctor.user == request.user)

        if not (is_owner or is_assigned_doctor):
            raise PermissionDenied("شما مجوز لغو این نوبت را ندارید.")

        updated_appointment = AppointmentService.cancel_appointment(appointment)

        return Response(
            {
                "message": "نوبت با موفقیت لغو شد و زمان مربوطه آزاد گردید.",
                "appointment": AppointmentDetailSerializer(updated_appointment).data
            },
            status=status.HTTP_200_OK
        )