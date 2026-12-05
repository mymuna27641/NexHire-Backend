# apps/applications/models.py

from django.db import models
from django.conf import settings


class Application(models.Model):

    STATUS_CHOICES = [
        ('applied',    'Applied'),
        ('reviewing',  'Reviewing'),
        ('shortlisted','Shortlisted'),
        ('rejected',   'Rejected'),
        ('hired',      'Hired'),
    ]

    # ── Core Relations ────────────────────────────────────────────
    applicant   = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='applications'
    )
    job         = models.ForeignKey(
        'jobs.Job',
        on_delete=models.CASCADE,
        related_name='applications'
    )

    # ── Status ────────────────────────────────────────────────────
    status      = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='applied'
    )

    # ── Applicant Inputs ──────────────────────────────────────────
    cover_letter    = models.TextField(blank=True)
    expected_salary = models.PositiveIntegerField(null=True, blank=True)

    # ── AI Scores (filled later by ai_engine) ─────────────────────
    match_score     = models.FloatField(
        null=True,
        blank=True,
        help_text='AI-calculated job match score (0-100)'
    )
    iq_score        = models.FloatField(
        null=True,
        blank=True,
        help_text='IQ test score (0-100)'
    )
    overall_score   = models.FloatField(
        null=True,
        blank=True,
        help_text='Combined final score (0-100)'
    )

    # ── Recruiter Notes ───────────────────────────────────────────
    recruiter_notes = models.TextField(blank=True)

    # ── Timestamps ────────────────────────────────────────────────
    applied_at      = models.DateTimeField(auto_now_add=True)
    updated_at      = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-applied_at']
        # Prevent duplicate application
        unique_together = ('applicant', 'job')
        verbose_name = 'Application'
        verbose_name_plural = 'Applications'

    def __str__(self):
        return f'{self.applicant.email} → {self.job.title}'