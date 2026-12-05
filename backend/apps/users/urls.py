# apps/users/urls.py

from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenBlacklistView,
)
from .views import (
    RegisterView,
    MeView,
    ApplicantProfileView,
    RecruiterProfileView,
)

app_name = 'users'

urlpatterns = [

    # ── Auth ────────────────────────────────────────────────────
    path('auth/register/', RegisterView.as_view(),        name='register'),
    path('auth/login/',    TokenObtainPairView.as_view(), name='login'),
    path('auth/refresh/',  TokenRefreshView.as_view(),    name='token-refresh'),
    path('auth/logout/',   TokenBlacklistView.as_view(),  name='logout'),
    path('auth/me/',       MeView.as_view(),              name='me'),

    # ── Profiles ─────────────────────────────────────────────────
    path('profile/applicant/', ApplicantProfileView.as_view(), name='applicant-profile'),
    path('profile/recruiter/', RecruiterProfileView.as_view(), name='recruiter-profile'),

]