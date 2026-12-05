from django.db import models
from django.conf import settings
from apps.jobs.models import Job

# ─────────────────────────────────────────
# IQ TEST SYSTEM
# ─────────────────────────────────────────
class IQTest(models.Model):
    STATUS_CHOICES = [
        ('started', 'Started'),
        ('completed', 'Completed'),
    ]

    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='iq_tests')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='iq_tests')
    started_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    duration_minutes = models.PositiveIntegerField(null=True, blank=True)
    total_score = models.FloatField(null=True, blank=True)
    rank = models.PositiveIntegerField(null=True, blank=True)
    percentile = models.FloatField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='started')

    class Meta:
        db_table = 'ai_iq_tests'
        unique_together = ('applicant', 'job') # one test per job per applicant

    def __str__(self):
        return f"IQ Test for {self.applicant.email} (Job: {self.job.title})"

class IQQuestion(models.Model):
    iq_test = models.ForeignKey(IQTest, on_delete=models.CASCADE, related_name='questions')
    question_text = models.TextField()
    option_a = models.CharField(max_length=255)
    option_b = models.CharField(max_length=255)
    option_c = models.CharField(max_length=255)
    option_d = models.CharField(max_length=255)
    correct_answer = models.CharField(max_length=1, help_text="A, B, C, or D")
    difficulty = models.CharField(max_length=50, blank=True)

    class Meta:
        db_table = 'ai_iq_questions'

class IQAnswer(models.Model):
    iq_test = models.ForeignKey(IQTest, on_delete=models.CASCADE, related_name='answers')
    question = models.ForeignKey(IQQuestion, on_delete=models.CASCADE, related_name='answers')
    selected_answer = models.CharField(max_length=1, null=True, blank=True)
    is_correct = models.BooleanField(default=False)

    class Meta:
        db_table = 'ai_iq_answers'
        unique_together = ('iq_test', 'question')


# ─────────────────────────────────────────
# CV UPLOAD & ANALYSIS SYSTEM
# ─────────────────────────────────────────
class CVUpload(models.Model):
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='cv_uploads')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='cv_uploads')
    file = models.FileField(upload_to='cvs/')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_cv_uploads'

class CVAnalysis(models.Model):
    cv_upload = models.OneToOneField(CVUpload, on_delete=models.CASCADE, related_name='analysis')
    extracted_skills = models.JSONField(default=list, blank=True)
    extracted_experience = models.TextField(blank=True)
    ai_summary = models.TextField(blank=True)
    strengths = models.JSONField(default=list, blank=True)
    weaknesses = models.JSONField(default=list, blank=True)
    cv_score = models.FloatField(null=True, blank=True)
    rank = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        db_table = 'ai_cv_analyses'


# ─────────────────────────────────────────
# COMBINED RANKING SYSTEM
# ─────────────────────────────────────────
class CombinedRanking(models.Model):
    applicant = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='combined_rankings')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='combined_rankings')
    iq_score = models.FloatField(null=True, blank=True, default=0.0)
    cv_score = models.FloatField(null=True, blank=True, default=0.0)
    combined_score = models.FloatField(null=True, blank=True, default=0.0)
    final_rank = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        db_table = 'ai_combined_rankings'
        unique_together = ('applicant', 'job')
        ordering = ['-combined_score']

    def __str__(self):
        return f"Ranking for {self.applicant.email} (Job: {self.job.title}) - Score: {self.combined_score}"
