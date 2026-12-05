# apps/jobs/admin.py

from django.contrib import admin
from .models import Job


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = [
        'title',
        'company_name',
        'recruiter',
        'experience_level',
        'employment_type',
        'status',
        'created_at',
    ]
    list_filter  = ['status', 'experience_level', 'employment_type', 'created_at']
    search_fields = ['title', 'company_name', 'recruiter__email']
    ordering = ['-created_at']
    raw_id_fields = ['recruiter']