# apps/jobs/serializers.py

from rest_framework import serializers
from .models import Job


class JobListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for job listings.
    Used in GET /jobs/ (public listing)
    """
    has_applied = serializers.SerializerMethodField()

    class Meta:
        model  = Job
        fields = [
            'id',
            'title',
            'location',
            'experience_level',
            'employment_type',
            'company_name',
            'salary_min',
            'salary_max',
            'salary_currency',
            'skills',
            'status',
            'deadline',
            'has_applied',
            'created_at',
        ]

    def get_has_applied(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.applications.filter(applicant=request.user).exists()
        return False


class JobDetailSerializer(serializers.ModelSerializer):
    """
    Full job details for recruiters and applicants.
    Used in GET /jobs/<id>/
    """
    recruiter_name = serializers.CharField(source='recruiter.full_name', read_only=True)
    recruiter_email = serializers.CharField(source='recruiter.email', read_only=True)
    application_count = serializers.SerializerMethodField()
    has_applied = serializers.SerializerMethodField()

    class Meta:
        model  = Job
        fields = [
            'id',
            'title',
            'description',
            'requirements',
            'responsibilities',
            'skills',
            'experience_level',
            'employment_type',
            'location',
            'salary_min',
            'salary_max',
            'salary_currency',
            'company_name',
            'status',
            'deadline',
            'recruiter_name',
            'recruiter_email',
            'application_count',
            'has_applied',
            'created_at',
            'updated_at',
        ]

    def get_application_count(self, obj):
        return obj.applications.count()

    def get_has_applied(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.applications.filter(applicant=request.user).exists()
        return False


class JobCreateUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for recruiters to create/update jobs.
    """
    company_name = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model  = Job
        fields = [
            'id',
            'title',
            'description',
            'requirements',
            'responsibilities',
            'skills',
            'experience_level',
            'employment_type',
            'location',
            'salary_min',
            'salary_max',
            'salary_currency',
            'company_name',
            'status',
            'deadline',
        ]
        read_only_fields = ['id']

    def validate_skills(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError('Skills must be a list of strings.')
        return [s.strip() for s in value if s.strip()]

    def validate_salary(self, data):
        salary_min = data.get('salary_min')
        salary_max = data.get('salary_max')

        if salary_min and salary_max and salary_min > salary_max:
            raise serializers.ValidationError(
                'Minimum salary cannot be greater than maximum salary.'
            )
        return data