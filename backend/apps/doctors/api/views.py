from django.db.models import Avg, Count, Q, Value, FloatField
from django.db.models.functions import Coalesce
from rest_framework import generics, filters
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import NotFound, ValidationError
from django_filters.rest_framework import DjangoFilterBackend

from accounts.permissions import IsDoctor
from ..models import Specialty, DoctorProfile, DoctorReview
from .serializers import (
    SpecialtySerializer,
    DoctorListSerializer,
    DoctorDetailSerializer,
    DoctorProfileManageSerializer,
    DoctorReviewSerializer,
    DoctorReviewCreateSerializer,
)
from .filters import DoctorFilter


def _get_annotated_verified_doctors():
    """
    Returns verified doctors annotated with average rating and approved review count.
    """
    return DoctorProfile.objects.filter(is_verified=True).select_related('user', 'specialty').annotate(
        average_rating=Coalesce(
            Avg('reviews__rating', filter=Q(reviews__is_approved=True)),
            Value(0.0),
            output_field=FloatField()
        ),
        reviews_count=Count('reviews', filter=Q(reviews__is_approved=True))
    )


class SpecialtyListGenericView(generics.ListAPIView):
    """
    Public endpoint returning all available medical specialties.
    """
    queryset = Specialty.objects.all().order_by('name')
    serializer_class = SpecialtySerializer


class DoctorListGenericView(generics.ListAPIView):
    """
    Public searchable and filterable directory of admin-verified doctors.
    """
    serializer_class = DoctorListSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = DoctorFilter
    search_fields = ['user__first_name', 'user__last_name', 'specialty__name', 'clinic_address']
    ordering_fields = ['consultation_fee', 'average_rating', 'created_at']
    ordering = ['-average_rating', '-created_at']

    def get_queryset(self):
        return _get_annotated_verified_doctors()


class DoctorDetailGenericView(generics.RetrieveAPIView):
    """
    Public endpoint returning full profile details for a verified doctor.
    """
    serializer_class = DoctorDetailSerializer

    def get_queryset(self):
        return _get_annotated_verified_doctors()


class DoctorMyProfileGenericView(generics.RetrieveUpdateAPIView):
    """
    Allows an authenticated user with the DOCTOR role to view and update their profile and avatar.
    """
    permission_classes = [IsDoctor]
    serializer_class = DoctorProfileManageSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        try:
            return DoctorProfile.objects.select_related('specialty').get(user=self.request.user)
        except DoctorProfile.DoesNotExist:
            raise NotFound("پروفایل پزشکی برای حساب کاربری شما ثبت نشده است. ابتدا پروفایل خود را تکمیل کنید.")


class DoctorProfileCreateGenericView(generics.CreateAPIView):
    """
    Allows a user with the DOCTOR role to submit their initial professional profile.
    """
    permission_classes = [IsDoctor]
    serializer_class = DoctorProfileManageSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        if DoctorProfile.objects.filter(user=self.request.user).exists():
            raise ValidationError({"error": "پروفایل پزشکی شما قبلاً ثبت شده است."})
        serializer.save(user=self.request.user)


class DoctorReviewsListGenericView(generics.ListAPIView):
    """
    Public endpoint listing all approved patient reviews for a specific doctor.
    """
    serializer_class = DoctorReviewSerializer

    def get_queryset(self):
        doctor_id = self.kwargs.get('pk')
        return DoctorReview.objects.filter(
            doctor_id=doctor_id,
            doctor__is_verified=True,
            is_approved=True
        ).select_related('patient')


class SubmitDoctorReviewGenericView(generics.CreateAPIView):
    """
    Allows an authenticated patient to submit a rating and review for a completed appointment.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = DoctorReviewCreateSerializer