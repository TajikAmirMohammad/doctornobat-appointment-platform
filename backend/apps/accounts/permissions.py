from rest_framework.permissions import BasePermission
from .models import User


class IsDoctor(BasePermission):
    """
    Grants access strictly to authenticated users with the DOCTOR role.
    """

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == User.Role.DOCTOR
        )


class IsPatient(BasePermission):
    """
    Grants access strictly to authenticated users with the PATIENT role.
    """

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            request.user.role == User.Role.PATIENT
        )


class IsStaffOrAdmin(BasePermission):
    """
    Grants access to clinic staff or administrative users.
    """

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            (request.user.is_staff or request.user.role in [User.Role.STAFF, User.Role.ADMIN])
        )