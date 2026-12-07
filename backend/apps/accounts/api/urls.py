from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterGenericView,
    SendOTPGenericView,
    VerifyOTPGenericView,
    PasswordLoginGenericView,
    SetPasswordGenericView,
    UserProfileGenericView,
    LogoutGenericView,
)

urlpatterns = [
    # Registration
    path('register/', RegisterGenericView.as_view(), name='register'),

    # OTP Authentication
    path('send-otp/', SendOTPGenericView.as_view(), name='send-otp'),
    path('verify-otp/', VerifyOTPGenericView.as_view(), name='verify-otp'),

    # Password Authentication
    path('login-password/', PasswordLoginGenericView.as_view(), name='login-password'),
    path('set-password/', SetPasswordGenericView.as_view(), name='set-password'),

    # Session Management
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', LogoutGenericView.as_view(), name='logout'),

    # Profile Management
    path('me/', UserProfileGenericView.as_view(), name='user-profile'),
]