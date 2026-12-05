# apps/users/models.py

from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin


# ─────────────────────────────────────────
# USER MANAGER
# ─────────────────────────────────────────
class UserManager(BaseUserManager):

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required.')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff',     True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)


# ─────────────────────────────────────────
# CUSTOM USER MODEL
# ─────────────────────────────────────────
class User(AbstractBaseUser, PermissionsMixin):

    ROLE_CHOICES = [
        ('candidate', 'Candidate'),
        ('recruiter', 'Recruiter'),
    ]

    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150, blank=True)
    role = models.CharField(
        max_length=20, choices=ROLE_CHOICES, default='candidate')

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    class Meta:
        db_table = 'users'

    def __str__(self):
        return f'{self.email} ({self.role})'

    @property
    def is_recruiter(self):
        return self.role == 'recruiter'

    @property
    def is_candidate(self):
        return self.role == 'candidate'


# ─────────────────────────────────────────
# APPLICANT PROFILE
# ─────────────────────────────────────────
class ApplicantProfile(models.Model):

    EXPERIENCE_CHOICES = [
        ('0-1',  '0-1 Years'),
        ('1-3',  '1-3 Years'),
        ('3-5',  '3-5 Years'),
        ('5-10', '5-10 Years'),
        ('10+',  '10+ Years'),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name='applicant_profile')

    # Personal Info
    phone = models.CharField(max_length=20,  blank=True)
    location = models.CharField(max_length=100, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)

    # Professional Info
    headline = models.CharField(
        max_length=200, blank=True, help_text='e.g. Senior Python Developer')
    bio = models.TextField(blank=True)
    skills = models.JSONField(
        default=list,   blank=True, help_text='List of skills')
    experience_level = models.CharField(
        max_length=10,  choices=EXPERIENCE_CHOICES, blank=True)
    desired_role = models.CharField(max_length=100, blank=True)
    expected_salary = models.PositiveIntegerField(null=True, blank=True)

    # Links
    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    portfolio_url = models.URLField(blank=True)

    # Meta
    is_open_to_work = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'applicant_profiles'

    def __str__(self):
        return f'Applicant: {self.user.email}'


# ─────────────────────────────────────────
# RECRUITER PROFILE
# ─────────────────────────────────────────
class RecruiterProfile(models.Model):

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name='recruiter_profile')

    # Company Info
    company_name = models.CharField(max_length=150)
    company_website = models.URLField(blank=True)
    company_size = models.CharField(
        max_length=50,  blank=True, help_text='e.g. 1-10, 50-200')
    industry = models.CharField(max_length=100, blank=True)
    company_location = models.CharField(max_length=100, blank=True)
    company_bio = models.TextField(blank=True)

    # Recruiter Info
    job_title = models.CharField(
        max_length=100, blank=True, help_text='Recruiter job title')
    phone = models.CharField(max_length=20,  blank=True)

    # Verification
    is_verified = models.BooleanField(
        default=False, help_text='Admin verified recruiter')

    # Meta
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'recruiter_profiles'

    def __str__(self):
        return f'Recruiter: {self.user.email} @ {self.company_name}'
