import re
from django.contrib.auth import authenticate
from rest_framework import serializers
from ..models import User


class SendOTPSerializer(serializers.Serializer):
    """
    Validates Iranian mobile phone format before dispatching an OTP.
    """
    phone_number = serializers.CharField(max_length=15)

    def validate_phone_number(self, value):
        pattern = r'^09\d{9}$'
        if not re.match(pattern, value):
            raise serializers.ValidationError("شماره موبایل وارد شده معتبر نیست (مثال صحیح: 09123456789).")
        return value


class VerifyOTPSerializer(serializers.Serializer):
    """
    Validates payload required to verify 5-digit OTP and authenticate the user.
    """
    phone_number = serializers.CharField(max_length=15)
    code = serializers.CharField(max_length=5, min_length=5)


class RegisterSerializer(serializers.Serializer):
    """
    Validates and creates a new patient account with phone number, name, and password.
    """
    first_name = serializers.CharField(max_length=50)
    last_name = serializers.CharField(max_length=50)
    phone_number = serializers.CharField(max_length=15)
    password = serializers.CharField(min_length=8, write_only=True)
    confirm_password = serializers.CharField(min_length=8, write_only=True)

    def validate_phone_number(self, value):
        if not re.match(r'^09\d{9}$', value):
            raise serializers.ValidationError("شماره موبایل وارد شده معتبر نیست (مثال صحیح: 09123456789).")
        if User.objects.filter(phone_number=value).exists():
            raise serializers.ValidationError("این شماره موبایل قبلاً ثبت‌نام شده است. لطفاً وارد شوید.")
        return value

    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "رمز عبور و تکرار آن یکسان نیستند."})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(
            phone_number=validated_data['phone_number'],
            password=validated_data['password'],
            first_name=validated_data['first_name'].strip(),
            last_name=validated_data['last_name'].strip(),
            role=User.Role.PATIENT,
        )


class PasswordLoginSerializer(serializers.Serializer):
    """
    Validates phone number and password credentials for standard login.
    """
    phone_number = serializers.CharField(max_length=15)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        phone_number = attrs.get('phone_number')
        password = attrs.get('password')

        if not User.objects.filter(phone_number=phone_number).exists():
            raise serializers.ValidationError("حساب کاربری با این شماره موبایل یافت نشد. لطفاً ابتدا ثبت‌نام کنید.")

        user = authenticate(
            request=self.context.get('request'),
            phone_number=phone_number,
            password=password
        )

        if not user:
            raise serializers.ValidationError("شماره موبایل یا رمز عبور اشتباه است.")

        if not user.is_active:
            raise serializers.ValidationError("حساب کاربری شما غیرفعال شده است.")

        attrs['user'] = user
        return attrs


class SetPasswordSerializer(serializers.Serializer):
    """
    Allows authenticated users (e.g., doctors/staff) to set or update their password.
    """
    new_password = serializers.CharField(min_length=8, write_only=True)
    confirm_password = serializers.CharField(min_length=8, write_only=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError("رمز عبور جدید و تکرار آن یکسان نیستند.")
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializes user profile data for presentation.
    """
    class Meta:
        model = User
        fields = ('id', 'phone_number', 'first_name', 'last_name', 'national_code', 'role')
        read_only_fields = ('id', 'phone_number', 'role')


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """
    Validates and updates user profile fields including official Iranian national code checksum.
    """
    class Meta:
        model = User
        fields = ('first_name', 'last_name', 'national_code')

    def validate_national_code(self, value):
        if not value:
            return value

        if not re.match(r'^\d{10}$', value):
            raise serializers.ValidationError("کد ملی باید دقیقاً ۱۰ رقم باشد.")

        if len(set(value)) == 1:
            raise serializers.ValidationError("کد ملی وارد شده نامعتبر است.")

        check_digit = int(value[9])
        total_sum = sum(int(value[i]) * (10 - i) for i in range(9))
        remainder = total_sum % 11

        is_valid = (remainder < 2 and check_digit == remainder) or (remainder >= 2 and check_digit == (11 - remainder))
        if not is_valid:
            raise serializers.ValidationError("کد ملی با الگوریتم ثبت احوال همخوانی ندارد.")

        return value


class LogoutSerializer(serializers.Serializer):
    """
    Validates refresh token submission for session termination.
    """
    refresh = serializers.CharField()