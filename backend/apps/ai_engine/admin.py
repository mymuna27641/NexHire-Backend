from django.contrib import admin
from .models import IQTest, IQQuestion, IQAnswer, CVUpload, CVAnalysis, CombinedRanking

@admin.register(IQTest)
class IQTestAdmin(admin.ModelAdmin):
    list_display = ('applicant', 'job', 'status', 'total_score', 'percentile')
    list_filter = ('status', 'job')
    search_fields = ('applicant__email', 'job__title')

@admin.register(IQQuestion)
class IQQuestionAdmin(admin.ModelAdmin):
    list_display = ('iq_test', 'difficulty', 'correct_answer')

@admin.register(IQAnswer)
class IQAnswerAdmin(admin.ModelAdmin):
    list_display = ('iq_test', 'question', 'selected_answer', 'is_correct')

@admin.register(CVUpload)
class CVUploadAdmin(admin.ModelAdmin):
    list_display = ('applicant', 'job', 'uploaded_at')

@admin.register(CVAnalysis)
class CVAnalysisAdmin(admin.ModelAdmin):
    list_display = ('cv_upload', 'cv_score', 'rank')

@admin.register(CombinedRanking)
class CombinedRankingAdmin(admin.ModelAdmin):
    list_display = ('applicant', 'job', 'iq_score', 'cv_score', 'combined_score', 'final_rank')
    list_filter = ('job',)
    search_fields = ('applicant__email', 'job__title')
