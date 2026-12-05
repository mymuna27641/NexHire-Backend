# apps/applications/urls.py

from django.urls import path
from .views import (
    ApplyJobView,
    MyApplicationsView,
    ApplicationDetailView,
    JobApplicantsView,
    UpdateApplicationStatusView,
    RecruiterAllApplicationsView,
)

app_name = 'applications'

urlpatterns = [

    # ── Candidate ─────────────────────────────────────────────────
    path('apply/',                        ApplyJobView.as_view(),             name='apply'),
    path('my-applications/',              MyApplicationsView.as_view(),       name='my-applications'),
    path('<int:pk>/',                     ApplicationDetailView.as_view(),    name='detail'),

    # ── Recruiter ─────────────────────────────────────────────────
    path('job/<int:job_id>/applicants/',  JobApplicantsView.as_view(),        name='job-applicants'),
    path('<int:pk>/status/',              UpdateApplicationStatusView.as_view(), name='update-status'),
    path('recruiter/all/',               RecruiterAllApplicationsView.as_view(), name='recruiter-all'),

]