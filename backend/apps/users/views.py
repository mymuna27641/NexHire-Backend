# apps/users/views.py

from rest_framework.views       import APIView
from rest_framework.response    import Response
from rest_framework             import status
from rest_framework.permissions import IsAuthenticated, AllowAny

from django.contrib.auth import get_user_model

from .models       import ApplicantProfile, RecruiterProfile
from .serializers  import (
    RegisterSerializer,
    UserSerializer,
    ApplicantProfileSerializer,
    ApplicantProfileDetailSerializer,
    RecruiterProfileSerializer,
    RecruiterProfileDetailSerializer,
)
from .permissions import IsRecruiter, IsCandidate

User = get_user_model()


# ─────────────────────────────────────────
# AUTH VIEWS
# ─────────────────────────────────────────
class RegisterView(APIView):
    """
    POST /api/v1/auth/register/
    Register a new user (candidate or recruiter)
    """
    permission_classes = [AllowAny]

    def post(self, request):

        print("REQUEST DATA =", request.data)

        serializer = RegisterSerializer(data=request.data)

        if not serializer.is_valid():

            print("SERIALIZER ERRORS =", serializer.errors)

            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        user = serializer.save()

        return Response(
            {
                'message': 'Account created successfully.',
                'user': UserSerializer(user).data
            },
            status=status.HTTP_201_CREATED
        )


class MeView(APIView):
    """
    GET  /api/v1/auth/me/  → get current user info
    PUT  /api/v1/auth/me/  → update name or role
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def put(self, request):
        serializer = UserSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        serializer.save()
        return Response(serializer.data)


# ─────────────────────────────────────────
# APPLICANT PROFILE VIEWS
# ─────────────────────────────────────────
class ApplicantProfileView(APIView):
    """
    GET    /api/v1/profile/applicant/  → get profile
    POST   /api/v1/profile/applicant/  → create profile
    PUT    /api/v1/profile/applicant/  → update profile
    """
    permission_classes = [IsAuthenticated, IsCandidate]

    def get(self, request):
        profile = self._get_profile(request.user)

        if not profile:
            return Response(
                {'message': 'Profile not found. Please create your profile.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ApplicantProfileDetailSerializer(profile)
        return Response(serializer.data)

    def post(self, request):
        # Check if profile already exists
        if ApplicantProfile.objects.filter(user=request.user).exists():
            return Response(
                {'error': 'Profile already exists. Use PUT to update.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = ApplicantProfileSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        profile = serializer.save(user=request.user)

        return Response(
            {
                'message': 'Profile created successfully.',
                'data': ApplicantProfileDetailSerializer(profile).data
            },
            status=status.HTTP_201_CREATED
        )

    def put(self, request):
        profile = self._get_profile(request.user)

        if not profile:
            return Response(
                {'error': 'Profile not found. Use POST to create.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ApplicantProfileSerializer(
            profile,
            data=request.data,
            partial=True          # Allow partial updates
        )

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        profile = serializer.save()

        return Response(
            {
                'message': 'Profile updated successfully.',
                'data': ApplicantProfileDetailSerializer(profile).data
            }
        )

    def _get_profile(self, user):
        """Helper to safely get profile."""
        try:
            return ApplicantProfile.objects.get(user=user)
        except ApplicantProfile.DoesNotExist:
            return None


# ─────────────────────────────────────────
# RECRUITER PROFILE VIEWS
# ─────────────────────────────────────────
class RecruiterProfileView(APIView):
    """
    GET    /api/v1/profile/recruiter/  → get profile
    POST   /api/v1/profile/recruiter/  → create profile
    PUT    /api/v1/profile/recruiter/  → update profile
    """
    permission_classes = [IsAuthenticated, IsRecruiter]

    def get(self, request):
        profile = self._get_profile(request.user)

        if not profile:
            return Response(
                {'message': 'Profile not found. Please create your profile.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = RecruiterProfileDetailSerializer(profile)
        return Response(serializer.data)

    def post(self, request):
        # Check if profile already exists
        if RecruiterProfile.objects.filter(user=request.user).exists():
            return Response(
                {'error': 'Profile already exists. Use PUT to update.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = RecruiterProfileSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        profile = serializer.save(user=request.user)

        return Response(
            {
                'message': 'Profile created successfully.',
                'data': RecruiterProfileDetailSerializer(profile).data
            },
            status=status.HTTP_201_CREATED
        )

    def put(self, request):
        profile = self._get_profile(request.user)

        if not profile:
            return Response(
                {'error': 'Profile not found. Use POST to create.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = RecruiterProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        profile = serializer.save()

        return Response(
            {
                'message': 'Profile updated successfully.',
                'data': RecruiterProfileDetailSerializer(profile).data
            }
        )

    def _get_profile(self, user):
        """Helper to safely get profile."""
        try:
            return RecruiterProfile.objects.get(user=user)
        except RecruiterProfile.DoesNotExist:
            return None