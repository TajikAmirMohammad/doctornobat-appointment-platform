import re
from rest_framework import serializers
from appointments.models import Appointment
from ..models import Specialty, DoctorProfile, DoctorReview


class SpecialtySerializer(serializers.ModelSerializer):
    """
    Serializes medical specialties for public listing and filtering.
    """
    class Meta:
        model = Specialty
        fields = ('id', 'name', 'slug', 'description')


class DoctorReviewSerializer(serializers.ModelSerializer):
    """
    Serializes patient reviews for public display on a doctor's profile.
    """
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = DoctorReview
        fields = ('id', 'patient_name', 'rating', 'comment', 'created_at')

    def get_patient_name(self, obj):
        if obj.patient.first_name:
            return f"{obj.patient.first_name} {obj.patient.last_name[:1]}." if obj.patient.last_name else obj.patient.first_name
        return "کاربر تاییدشده"


class DoctorReviewCreateSerializer(serializers.ModelSerializer):
    """
    Validates review submission ensuring the patient completed the referenced appointment.
    """
    appointment_id = serializers.IntegerField(write_only=True)

    class Meta:
        model = DoctorReview
        fields = ('id', 'appointment_id', 'rating', 'comment', 'created_at')
        read_only_fields = ('id', 'created_at')

    def validate(self, attrs):
        request = self.context.get('request')
        appointment_id = attrs.get('appointment_id')

        try:
            appointment = Appointment.objects.select_related('doctor').get(id=appointment_id)
        except Appointment.DoesNotExist:
            raise serializers.ValidationError({"appointment_id": "نوبت مورد نظر یافت نشد."})

        if appointment.patient != request.user:
            raise serializers.ValidationError({"appointment_id": "شما فقط برای نوبت‌های خود می‌توانید نظر ثبت کنید."})

        if appointment.status != Appointment.Status.COMPLETED:
            raise serializers.ValidationError({"appointment_id": "ثبت نظر فقط پس از انجام شدن ویزیت امکان‌پذیر است."})

        if hasattr(appointment, 'review'):
            raise serializers.ValidationError({"appointment_id": "شما قبلاً برای این نوبت نظر ثبت کرده اید."})

        attrs['appointment'] = appointment
        return attrs

    def create(self, validated_data):
        appointment = validated_data.pop('appointment')
        validated_data.pop('appointment_id', None)
        return DoctorReview.objects.create(
            doctor=appointment.doctor,
            patient=self.context['request'].user,
            appointment=appointment,
            **validated_data
        )


class DoctorListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for displaying doctors in search results and directory cards.
    """
    full_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()
    specialty = SpecialtySerializer(read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    reviews_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = DoctorProfile
        fields = (
            'id',
            'full_name',
            'avatar',
            'specialty',
            'medical_council_code',
            'consultation_fee',
            'clinic_address',
            'average_rating',
            'reviews_count',
        )

    def get_full_name(self, obj):
        name = obj.user.get_full_name()
        return f"دکتر {name}" if name else f"دکتر ({obj.user.phone_number})"

    def get_avatar(self, obj):
        return obj.avatar.url if obj.avatar else None


class DoctorDetailSerializer(serializers.ModelSerializer):
    """
    Detailed serializer for a single doctor profile page including ratings and recent reviews.
    """
    full_name = serializers.SerializerMethodField()
    avatar = serializers.SerializerMethodField()
    specialty = SpecialtySerializer(read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    reviews_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = DoctorProfile
        fields = (
            'id',
            'full_name',
            'avatar',
            'specialty',
            'medical_council_code',
            'bio',
            'consultation_fee',
            'clinic_address',
            'clinic_phone',
            'average_rating',
            'reviews_count',
            'created_at',
        )

    def get_full_name(self, obj):
        name = obj.user.get_full_name()
        return f"دکتر {name}" if name else f"دکتر ({obj.user.phone_number})"

    def get_avatar(self, obj):
        return obj.avatar.url if obj.avatar else None


class DoctorProfileManageSerializer(serializers.ModelSerializer):
    """
    Allows an authenticated doctor to create or update their own professional profile and avatar.
    """
    specialty_detail = SpecialtySerializer(source='specialty', read_only=True)

    class Meta:
        model = DoctorProfile
        fields = (
            'id',
            'medical_council_code',
            'specialty',
            'specialty_detail',
            'avatar',
            'bio',
            'consultation_fee',
            'clinic_address',
            'clinic_phone',
            'is_verified',
        )
        read_only_fields = ('id', 'is_verified')

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['avatar'] = instance.avatar.url if instance.avatar else None
        return data

    def validate_consultation_fee(self, value):
        if value < 0:
            raise serializers.ValidationError("تعرفه ویزیت نمی‌تواند مقدار منفی باشد.")
        return value

    def validate_clinic_phone(self, value):
        if not value:
            return value
        cleaned = value.strip().replace('-', '').replace(' ', '')
        if not re.match(r'^0\d{10}$', cleaned):
            raise serializers.ValidationError("شماره تماس مطب باید ۱۱ رقم و با ۰ شروع شود (مثلاً 02188776655).")
        return cleaned

    def validate_avatar(self, value):
        if value:
            max_size = 2 * 1024 * 1024  # 2 MB
            if value.size > max_size:
                raise serializers.ValidationError("حجم تصویر پروفایل نباید بیشتر از ۲ مگابایت باشد.")
        return value