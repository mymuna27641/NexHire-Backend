from django.urls import path

from .views import (
    StartIQTestView, SubmitIQTestView, IQTestResultView, IQLeaderboardView, ApplicantIQHistoryView,
    UploadCVView, AnalyzeCVView, CVAnalysisResultView, CVLeaderboardView, RecruiterCVReviewView,
    CombinedLeaderboardView, TopApplicantsAPI, RecruiterRankingDashboardAPI
)

urlpatterns = [
    # IQ Test APIs
    
    path('iq-test/start/<int:job_id>/', StartIQTestView.as_view(), name='start_iq_test'),
    path('iq-test/submit/<int:test_id>/', SubmitIQTestView.as_view(), name='submit_iq_test'),
    path('iq-test/result/<int:test_id>/', IQTestResultView.as_view(), name='iq_test_result'),
    path('iq-test/leaderboard/<int:job_id>/', IQLeaderboardView.as_view(), name='iq_leaderboard'),
    path('iq-test/history/', ApplicantIQHistoryView.as_view(), name='iq_history'),

    # CV Upload & Analysis APIs
    path('cv/upload/<int:job_id>/', UploadCVView.as_view(), name='upload_cv'),
    path('cv/analyze/<int:upload_id>/', AnalyzeCVView.as_view(), name='analyze_cv'),
    path('cv/result/<int:upload_id>/', CVAnalysisResultView.as_view(), name='cv_result'),
    path('cv/leaderboard/<int:job_id>/', CVLeaderboardView.as_view(), name='cv_leaderboard'),
    path('cv/review/<int:upload_id>/', RecruiterCVReviewView.as_view(), name='cv_review'),

    # Combined Ranking APIs
    path('ranking/leaderboard/<int:job_id>/', CombinedLeaderboardView.as_view(), name='combined_leaderboard'),
    path('ranking/top/<int:job_id>/', TopApplicantsAPI.as_view(), name='top_applicants'),
    path('ranking/dashboard/<int:job_id>/', RecruiterRankingDashboardAPI.as_view(), name='ranking_dashboard'),
]
