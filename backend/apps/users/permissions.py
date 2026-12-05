# apps/users/permissions.py

from rest_framework.permissions import BasePermission


class IsRecruiter(BasePermission):
    """Only recruiters can access this view."""

    message = 'Access restricted to recruiters only.'

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            request.user.role == 'recruiter'
        )


class IsCandidate(BasePermission):
    """Only candidates can access this view."""

    message = 'Access restricted to candidates only.'

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            request.user.role == 'candidate'
        )


class IsOwner(BasePermission):
    """Only the owner of the object can access it."""

    message = 'You do not have permission to access this.'

    def has_object_permission(self, request, view, obj):
        return obj.user == request.user