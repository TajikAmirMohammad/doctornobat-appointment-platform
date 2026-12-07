from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken, TokenError
from drf_spectacular.utils import extend_schema

from .serializers import (
    SendOTPSerializer,
    VerifyOTPSerializer,
    RegisterSerializer,
    PasswordLoginSerializer,
    SetPasswordSerializer,
    UserProfileSerializer,
    ProfileUpdateSerializer,
    LogoutSerializer,
)
from ..services import AuthService
from ..throttles import OTPSendRateThrottle
from ..models import User


class RegisterGenericView(generics.GenericAPIView):
    """
    Registers a new user account and immediately returns JWT tokens.
    """
    serializer_class = RegisterSerializer

    @extend_schema(responses={201: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()
        refresh = RefreshToken.for_user(user)

        return Response({
            "message": "ثبت‌نام با موفقیت انجام شد.",
            "tokens": {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            "user": UserProfileSerializer(user).data
        }, status=status.HTTP_201_CREATED)


class SendOTPGenericView(generics.GenericAPIView):
    """
    Generates and sends a 5-digit OTP code ONLY if the user account already exists.
    """
    serializer_class = SendOTPSerializer
    throttle_classes = [OTPSendRateThrottle]

    @extend_schema(responses={200: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        phone_number = serializer.validated_data['phone_number']

        if not User.objects.filter(phone_number=phone_number).exists():
            return Response(
                {"error": "حساب کاربری با این شماره موبایل وجود ندارد. لطفاً ابتدا از بخش ثبت‌نام حساب ایجاد کنید."},
                status=status.HTTP_404_NOT_FOUND
            )

        AuthService.generate_and_send_otp(phone_number)

        return Response(
            {"message": "کد تایید با موفقیت ارسال شد."},
            status=status.HTTP_200_OK
        )


class VerifyOTPGenericView(generics.GenericAPIView):
    """
    Validates the verification code for existing users and returns JWT token pair.
    """
    serializer_class = VerifyOTPSerializer

    @extend_schema(responses={200: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        phone = serializer.validated_data['phone_number']
        code = serializer.validated_data['code']

        if not User.objects.filter(phone_number=phone).exists():
            return Response(
                {"error": "حساب کاربری با این شماره موبایل یافت نشد. لطفاً ابتدا ثبت‌نام کنید."},
                status=status.HTTP_404_NOT_FOUND
            )

        user = AuthService.verify_otp_and_get_user(phone, code)
        if not user:
            return Response(
                {"error": "کد تایید وارد شده نامعتبر یا منقضی شده است."},
                status=status.HTTP_400_BAD_REQUEST
            )

        refresh = RefreshToken.for_user(user)

        return Response({
            "message": "ورود با موفقیت انجام شد.",
            "tokens": {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            "user": UserProfileSerializer(user).data
        }, status=status.HTTP_200_OK)


class PasswordLoginGenericView(generics.GenericAPIView):
    """
    Authenticates users via phone number and password, returning JWT tokens.
    """
    serializer_class = PasswordLoginSerializer

    @extend_schema(responses={200: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)

        return Response({
            "message": "ورود با موفقیت انجام شد.",
            "tokens": {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            "user": UserProfileSerializer(user).data
        }, status=status.HTTP_200_OK)


class SetPasswordGenericView(generics.GenericAPIView):
    """
    Sets or updates the password for the currently authenticated user.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = SetPasswordSerializer

    @extend_schema(responses={200: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])

        return Response(
            {"message": "رمز عبور با موفقیت تنظیم شد."},
            status=status.HTTP_200_OK
        )


class UserProfileGenericView(generics.RetrieveUpdateAPIView):
    """
    Retrieves and updates the currently authenticated user's profile.
    """
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return ProfileUpdateSerializer
        return UserProfileSerializer


class LogoutGenericView(generics.GenericAPIView):
    """
    Blacklists the submitted refresh token to safely terminate the session.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = LogoutSerializer

    @extend_schema(responses={200: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            token = RefreshToken(serializer.validated_data['refresh'])
            token.blacklist()
            return Response(
                {"message": "خروج از حساب کاربری با موفقیت انجام شد."},
                status=status.HTTP_200_OK
            )
        except TokenError:
            return Response(
                {"error": "توکن ارسالی نامعتبر یا منقضی شده است."},
                status=status.HTTP_400_BAD_REQUEST
            )