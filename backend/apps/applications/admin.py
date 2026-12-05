# apps/applications/admin.py

from django.contrib import admin
from .models import Application


@admin.register(Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display  = [
        'applicant',
        'job',
        'status',
        'match_score',
        'iq_score',
        'overall_score',
        'applied_at',
    ]
    list_filter   = ['status', 'applied_at']
    search_fields = ['applicant__email', 'job__title']
    ordering      = ['-applied_at']
    raw_id_fields = ['applicant', 'job']

    fieldsets = (
        ('Application Info', {
            'fields': ('applicant', 'job', 'status', 'cover_letter', 'expected_salary')
        }),
        ('AI Scores', {
            'fields': ('match_score', 'iq_score', 'overall_score')
        }),
        ('Recruiter', {
            'fields': ('recruiter_notes',)
        }),
    )