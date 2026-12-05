# apps/users/admin.py

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, ApplicantProfile, RecruiterProfile


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display  = ['email', 'full_name', 'role', 'is_active', 'created_at']
    list_filter   = ['role', 'is_active']
    search_fields = ['email', 'full_name']
    ordering      = ['-created_at']

    fieldsets = (
        ('Login',       {'fields': ('email', 'password')}),
        ('Info',        {'fields': ('full_name', 'role')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser')}),
    )

    add_fieldsets = (
        (None, {
            'fields': ('email', 'full_name', 'role', 'password1', 'password2')
        }),
    )

    filter_horizontal = ()


@admin.register(ApplicantProfile)
class ApplicantProfileAdmin(admin.ModelAdmin):
    list_display  = ['user', 'headline', 'experience_level', 'is_open_to_work', 'created_at']
    search_fields = ['user__email', 'headline']
    list_filter   = ['experience_level', 'is_open_to_work']


@admin.register(RecruiterProfile)
class RecruiterProfileAdmin(admin.ModelAdmin):
    list_display  = ['user', 'company_name', 'industry', 'is_verified', 'created_at']
    search_fields = ['user__email', 'company_name']
    list_filter   = ['is_verified', 'industry']