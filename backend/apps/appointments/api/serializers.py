from django.utils import timezone
from rest_framework import serializers
from ..models import TimeSlot, Appointment


class TimeSlotSerializer(serializers.ModelSerializer):
    """
    Serializes available and booked time slots for doctors and patients.
    """
    class Meta:
        model = TimeSlot
        fields = ('id', 'doctor', 'date', 'start_time', 'end_time', 'is_booked')
        read_only_fields = ('id', 'doctor', 'is_booked')

    def validate(self, attrs):
        date = attrs.get('date')
        start_time = attrs.get('start_time')
        end_time = attrs.get('end_time')

        if date and date < timezone.localdate():
            raise serializers.ValidationError({"date": "تاریخ بازه زمانی نمی‌تواند در گذشته باشد."})

        if start_time and end_time and start_time >= end_time:
            raise serializers.ValidationError({"end_time": "ساعت پایان باید بعد از ساعت شروع باشد."})

        return attrs


class BulkTimeSlotCreateSerializer(serializers.Serializer):
    """
    Validates input payload for generating multiple sequential time slots in a single request.
    """
    date = serializers.DateField()
    start_time = serializers.TimeField()
    end_time = serializers.TimeField()
    duration_minutes = serializers.IntegerField(min_value=5, max_value=240, default=20)


class AppointmentCreateSerializer(serializers.Serializer):
    """
    Validates booking payload submitted by a patient.
    """
    time_slot_id = serializers.IntegerField()
    patient_notes = serializers.CharField(required=False, allow_blank=True, max_length=500)


class AppointmentDetailSerializer(serializers.ModelSerializer):
    """
    Detailed representation of a booked appointment including doctor, patient, time, and review info.
    """
    doctor_name = serializers.SerializerMethodField()
    specialty_name = serializers.CharField(source='doctor.specialty.name', read_only=True)
    patient_name = serializers.SerializerMethodField()
    patient_phone = serializers.CharField(source='patient.phone_number', read_only=True)
    date = serializers.DateField(source='time_slot.date', read_only=True)
    start_time = serializers.TimeField(source='time_slot.start_time', read_only=True)
    end_time = serializers.TimeField(source='time_slot.end_time', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    review = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = (
            'id',
            'tracking_code',
            'doctor',
            'doctor_name',
            'specialty_name',
            'patient_name',
            'patient_phone',
            'date',
            'start_time',
            'end_time',
            'status',
            'status_display',
            'patient_notes',
            'review',
            'created_at',
        )

    def get_doctor_name(self, obj):
        name = obj.doctor.user.get_full_name()
        return f"دکتر {name}" if name else f"دکتر ({obj.doctor.user.phone_number})"

    def get_patient_name(self, obj):
        return obj.patient.get_full_name() or obj.patient.phone_number

    def get_review(self, obj):
        review = getattr(obj, 'review', None)
        if not review:
            return None
        return {
            'id': review.id,
            'rating': review.rating,
            'comment': review.comment,
            'created_at': review.created_at,
        }