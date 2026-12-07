from django.urls import path
from .views import (
    SpecialtyListGenericView,
    DoctorListGenericView,
    DoctorDetailGenericView,
    DoctorMyProfileGenericView,
    DoctorProfileCreateGenericView,
    DoctorReviewsListGenericView,
    SubmitDoctorReviewGenericView,
)

urlpatterns = [
    # Public endpoints
    path('specialties/', SpecialtyListGenericView.as_view(), name='specialty-list'),
    path('', DoctorListGenericView.as_view(), name='doctor-list'),
    path('<int:pk>/', DoctorDetailGenericView.as_view(), name='doctor-detail'),
    path('<int:pk>/reviews/', DoctorReviewsListGenericView.as_view(), name='doctor-reviews'),

    # Patient review submission
    path('reviews/submit/', SubmitDoctorReviewGenericView.as_view(), name='submit-doctor-review'),

    # Doctor dashboard endpoints
    path('me/', DoctorMyProfileGenericView.as_view(), name='doctor-my-profile'),
    path('me/create/', DoctorProfileCreateGenericView.as_view(), name='doctor-profile-create'),
]