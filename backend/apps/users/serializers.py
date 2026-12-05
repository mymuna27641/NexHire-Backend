# apps/users/serializers.py

from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import ApplicantProfile, RecruiterProfile

User = get_user_model()


# ─────────────────────────────────────────
# AUTH SERIALIZERS
# ─────────────────────────────────────────
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model  = User
        fields = ['id', 'email', 'full_name', 'role', 'password']

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = ['id', 'email', 'full_name', 'role', 'created_at']


# ─────────────────────────────────────────
# APPLICANT PROFILE SERIALIZERS
# ─────────────────────────────────────────
class ApplicantProfileSerializer(serializers.ModelSerializer):
    """Used for create and update."""

    class Meta:
        model  = ApplicantProfile
        fields = [
            'id',
            'phone',
            'location',
            'date_of_birth',
            'headline',
            'bio',
            'skills',
            'experience_level',
            'desired_role',
            'expected_salary',
            'linkedin_url',
            'github_url',
            'portfolio_url',
            'is_open_to_work',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_skills(self, value):
        # Skills must be a list of strings
        if not isinstance(value, list):
            raise serializers.ValidationError('Skills must be a list.')

        if not all(isinstance(s, str) for s in value):
            raise serializers.ValidationError('Each skill must be a string.')

        return value


class ApplicantProfileDetailSerializer(serializers.ModelSerializer):
    """Used for GET - includes user info."""

    user = UserSerializer(read_only=True)

    class Meta:
        model  = ApplicantProfile
        fields = [
            'id',
            'user',
            'phone',
            'location',
            'date_of_birth',
            'headline',
            'bio',
            'skills',
            'experience_level',
            'desired_role',
            'expected_salary',
            'linkedin_url',
            'github_url',
            'portfolio_url',
            'is_open_to_work',
            'created_at',
            'updated_at',
        ]


# ─────────────────────────────────────────
# RECRUITER PROFILE SERIALIZERS
# ─────────────────────────────────────────
class RecruiterProfileSerializer(serializers.ModelSerializer):
    """Used for create and update."""

    class Meta:
        model  = RecruiterProfile
        fields = [
            'id',
            'company_name',
            'company_website',
            'company_size',
            'industry',
            'company_location',
            'company_bio',
            'job_title',
            'phone',
            'is_verified',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_verified', 'created_at', 'updated_at']

    def validate_company_name(self, value):
        if not value.strip():
            raise serializers.ValidationError('Company name cannot be empty.')
        return value


class RecruiterProfileDetailSerializer(serializers.ModelSerializer):
    """Used for GET - includes user info."""

    user = UserSerializer(read_only=True)

    class Meta:
        model  = RecruiterProfile
        fields = [
            'id',
            'user',
            'company_name',
            'company_website',
            'company_size',
            'industry',
            'company_location',
            'company_bio',
            'job_title',
            'phone',
            'is_verified',
            'created_at',
            'updated_at',
        ]