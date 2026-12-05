# apps/jobs/models.py

from django.db import models
from django.conf import settings


class Job(models.Model):

    EXPERIENCE_CHOICES = [
        ('entry',     'Entry Level (0-2 Years)'),
        ('mid',       'Mid Level (2-5 Years)'),
        ('senior',    'Senior Level (5-10 Years)'),
        ('lead',      'Lead / Principal (10+ Years)'),
    ]

    EMPLOYMENT_TYPE_CHOICES = [
        ('full_time',  'Full Time'),
        ('part_time',  'Part Time'),
        ('contract',   'Contract'),
        ('internship', 'Internship'),
        ('remote',     'Remote'),
    ]

    STATUS_CHOICES = [
        ('active',   'Active'),
        ('closed',   'Closed'),
        ('draft',    'Draft'),
    ]

    # ── Recruiter (owner of the job) ──────────────────────────────
    recruiter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posted_jobs'
    )

    # ── Job Details ──────────────────────────────────────────────
    title            = models.CharField(max_length=250)
    description      = models.TextField()
    requirements     = models.TextField(blank=True)
    responsibilities = models.TextField(blank=True)
    skills           = models.JSONField(
        default=list,
        blank=True,
        help_text='List of required skills as strings'
    )
    experience_level = models.CharField(
        max_length=10,
        choices=EXPERIENCE_CHOICES,
        default='mid'
    )
    employment_type  = models.CharField(
        max_length=20,
        choices=EMPLOYMENT_TYPE_CHOICES,
        default='full_time'
    )

    # ── Location & Salary ─────────────────────────────────────────
    location      = models.CharField(max_length=150, blank=True)
    salary_min    = models.PositiveIntegerField(null=True, blank=True)
    salary_max    = models.PositiveIntegerField(null=True, blank=True)
    salary_currency = models.CharField(max_length=10, default='USD')

    # ── Company Info (auto-filled from recruiter profile) ────────
    company_name  = models.CharField(max_length=150, blank=True)

    # ── Status & Dates ───────────────────────────────────────────
    status        = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='active'
    )
    deadline      = models.DateField(null=True, blank=True)
    created_at    = models.DateTimeField(auto_now_add=True)
    updated_at    = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Job'
        verbose_name_plural = 'Jobs'

    def __str__(self):
        return f'{self.title} @ {self.company_name or "N/A"}'

    @property
    def is_active(self):
        return self.status == 'active'