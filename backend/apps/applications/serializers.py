# apps/applications/serializers.py

from rest_framework import serializers
from django.contrib.auth import get_user_model

from .models import Application
from apps.jobs.models import Job

User = get_user_model()


# ─────────────────────────────────────────
# APPLY TO JOB
# ─────────────────────────────────────────
class ApplyJobSerializer(serializers.ModelSerializer):
    """
    Used when candidate submits an application.
    POST /api/v1/applications/apply/
    """

    class Meta:
        model  = Application
        fields = [
            'id',
            'job',
            'cover_letter',
            'expected_salary',
        ]
        read_only_fields = ['id']

    def validate_job(self, job):
        # Job must be active
        if not job.is_active:
            raise serializers.ValidationError(
                'This job is no longer accepting applications.'
            )
        return job

    def validate(self, data):
        request     = self.context.get('request')
        applicant   = request.user
        job         = data.get('job')

        # Check duplicate application
        if Application.objects.filter(applicant=applicant, job=job).exists():
            raise serializers.ValidationError(
                'You have already applied to this job.'
            )

        # Only candidates can apply
        if applicant.role != 'candidate':
            raise serializers.ValidationError(
                'Only candidates can apply to jobs.'
            )

        # Recruiter cannot apply to own job
        if job.recruiter == applicant:
            raise serializers.ValidationError(
                'You cannot apply to your own job posting.'
            )

        return data

    def create(self, validated_data):
        validated_data['applicant'] = self.context['request'].user
        return super().create(validated_data)


# ─────────────────────────────────────────
# APPLICATION LIST (CANDIDATE VIEW)
# ─────────────────────────────────────────
class MyApplicationSerializer(serializers.ModelSerializer):
    """
    Used for listing candidate's own applications.
    GET /api/v1/applications/my-applications/
    """

    job_title       = serializers.CharField(source='job.title',           read_only=True)
    company_name    = serializers.CharField(source='job.company_name',    read_only=True)
    job_location    = serializers.CharField(source='job.location',        read_only=True)
    job_status      = serializers.CharField(source='job.status',          read_only=True)
    employment_type = serializers.CharField(source='job.employment_type', read_only=True)

    class Meta:
        model  = Application
        fields = [
            'id',
            'job',
            'job_title',
            'company_name',
            'job_location',
            'job_status',
            'employment_type',
            'status',
            'match_score',
            'iq_score',
            'overall_score',
            'applied_at',
            'updated_at',
        ]
        read_only_fields = fields


# ─────────────────────────────────────────
# APPLICATION DETAIL (CANDIDATE VIEW)
# ─────────────────────────────────────────
class ApplicationDetailSerializer(serializers.ModelSerializer):
    """
    Full details for a single application.
    GET /api/v1/applications/<id>/
    """

    job_title       = serializers.CharField(source='job.title',       read_only=True)
    company_name    = serializers.CharField(source='job.company_name', read_only=True)
    job_location    = serializers.CharField(source='job.location',     read_only=True)
    required_skills = serializers.JSONField(source='job.skills',       read_only=True)

    class Meta:
        model  = Application
        fields = [
            'id',
            'job',
            'job_title',
            'company_name',
            'job_location',
            'required_skills',
            'cover_letter',
            'expected_salary',
            'status',
            'match_score',
            'iq_score',
            'overall_score',
            'applied_at',
            'updated_at',
        ]
        read_only_fields = fields


# ─────────────────────────────────────────
# APPLICANT INFO (RECRUITER VIEW)
# ─────────────────────────────────────────
class ApplicantInfoSerializer(serializers.ModelSerializer):
    """
    Shows applicant info to recruiter.
    GET /api/v1/applications/job/<job_id>/applicants/
    """

    applicant_name  = serializers.CharField(source='applicant.full_name', read_only=True)
    applicant_email = serializers.CharField(source='applicant.email',     read_only=True)

    # Applicant profile info (if exists)
    headline        = serializers.SerializerMethodField()
    skills          = serializers.SerializerMethodField()
    experience      = serializers.SerializerMethodField()
    location        = serializers.SerializerMethodField()

    class Meta:
        model  = Application
        fields = [
            'id',
            'applicant',
            'applicant_name',
            'applicant_email',
            'headline',
            'skills',
            'experience',
            'location',
            'cover_letter',
            'expected_salary',
            'status',
            'match_score',
            'iq_score',
            'overall_score',
            'recruiter_notes',
            'applied_at',
        ]
        read_only_fields = [
            'id',
            'applicant',
            'applicant_name',
            'applicant_email',
            'headline',
            'skills',
            'experience',
            'location',
            'cover_letter',
            'match_score',
            'iq_score',
            'overall_score',
            'applied_at',
        ]

    def get_headline(self, obj):
        profile = getattr(obj.applicant, 'applicant_profile', None)
        return profile.headline if profile else None

    def get_skills(self, obj):
        profile = getattr(obj.applicant, 'applicant_profile', None)
        return profile.skills if profile else []

    def get_experience(self, obj):
        profile = getattr(obj.applicant, 'applicant_profile', None)
        return profile.experience_level if profile else None

    def get_location(self, obj):
        profile = getattr(obj.applicant, 'applicant_profile', None)
        return profile.location if profile else None


# ─────────────────────────────────────────
# UPDATE APPLICATION STATUS (RECRUITER)
# ─────────────────────────────────────────
class UpdateApplicationStatusSerializer(serializers.ModelSerializer):
    """
    Recruiter updates application status and adds notes.
    PATCH /api/v1/applications/<id>/status/
    """

    class Meta:
        model  = Application
        fields = ['status', 'recruiter_notes']

    def validate_status(self, value):
        valid_statuses = [s[0] for s in Application.STATUS_CHOICES]
        if value not in valid_statuses:
            raise serializers.ValidationError(
                f'Invalid status. Choices are: {valid_statuses}'
            )
        return value