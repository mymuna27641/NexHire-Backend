# apps/jobs/permissions.py

from rest_framework.permissions import BasePermission


class IsRecruiterOwner(BasePermission):
    """
    Recruiter can only modify their own jobs.
    Others can only view.
    """
    message = 'You can only modify your own jobs.'

    def has_object_permission(self, request, view, obj):
        # Allow read-only for anyone
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        # Write permissions only for job owner
        return obj.recruiter == request.user


class IsRecruiter(BasePermission):
    """Only authenticated recruiters can create jobs."""

    message = 'Only recruiters can post jobs.'

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated and
            request.user.role == 'recruiter'
        )