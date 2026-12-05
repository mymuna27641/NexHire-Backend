# apps/jobs/urls.py

from django.urls import path
from .views import JobListCreateView, JobDetailView, MyJobsView

app_name = 'jobs'

urlpatterns = [
    path('',              JobListCreateView.as_view(), name='job-list-create'),
    path('my-jobs/',      MyJobsView.as_view(),        name='my-jobs'),
    path('<int:pk>/',     JobDetailView.as_view(),     name='job-detail'),
]