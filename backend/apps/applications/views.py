# apps/applications/views.py

from rest_framework.views       import APIView
from rest_framework.response    import Response
from rest_framework             import status
from rest_framework.permissions import IsAuthenticated

from apps.jobs.models  import Job
from apps.users.permissions import IsRecruiter, IsCandidate

from .models       import Application
from .serializers  import (
    ApplyJobSerializer,
    MyApplicationSerializer,
    ApplicationDetailSerializer,
    ApplicantInfoSerializer,
    UpdateApplicationStatusSerializer,
)


# ─────────────────────────────────────────
# CANDIDATE: APPLY TO JOB
# ─────────────────────────────────────────
class ApplyJobView(APIView):
    """
    POST /api/v1/applications/apply/
    Candidate applies to a job.
    """
    permission_classes = [IsAuthenticated, IsCandidate]

    def post(self, request):
        serializer = ApplyJobSerializer(
            data=request.data,
            context={'request': request}
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        application = serializer.save()

        return Response(
            {
                'message': 'Application submitted successfully.',
                'data': ApplicationDetailSerializer(application).data
            },
            status=status.HTTP_201_CREATED
        )


# ─────────────────────────────────────────
# CANDIDATE: MY APPLICATIONS
# ─────────────────────────────────────────
class MyApplicationsView(APIView):
    """
    GET /api/v1/applications/my-applications/
    Returns all applications of the logged-in candidate.
    """
    permission_classes = [IsAuthenticated, IsCandidate]

    def get(self, request):
        applications = Application.objects.filter(
            applicant=request.user
        ).select_related('job')

        # Optional status filter
        filter_status = request.query_params.get('status', '')
        if filter_status:
            applications = applications.filter(status=filter_status)

        serializer = MyApplicationSerializer(applications, many=True)

        return Response({
            'count': applications.count(),
            'results': serializer.data
        })


# ─────────────────────────────────────────
# CANDIDATE: APPLICATION DETAIL
# ─────────────────────────────────────────
class ApplicationDetailView(APIView):
    """
    GET    /api/v1/applications/<id>/
    DELETE /api/v1/applications/<id>/   → Withdraw application
    """
    permission_classes = [IsAuthenticated, IsCandidate]

    def get(self, request, pk):
        application = self._get_application(pk, request.user)

        if not application:
            return Response(
                {'error': 'Application not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ApplicationDetailSerializer(application)
        return Response(serializer.data)

    def delete(self, request, pk):
        application = self._get_application(pk, request.user)

        if not application:
            return Response(
                {'error': 'Application not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Can only withdraw if still in 'applied' stage
        if application.status != 'applied':
            return Response(
                {
                    'error': f'Cannot withdraw. Application is already {application.status}.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        application.delete()

        return Response(
            {'message': 'Application withdrawn successfully.'},
            status=status.HTTP_200_OK
        )

    def _get_application(self, pk, user):
        try:
            return Application.objects.get(pk=pk, applicant=user)
        except Application.DoesNotExist:
            return None


# ─────────────────────────────────────────
# RECRUITER: VIEW JOB APPLICANTS
# ─────────────────────────────────────────
class JobApplicantsView(APIView):
    """
    GET /api/v1/applications/job/<job_id>/applicants/
    Recruiter sees all applicants for a specific job.
    """
    permission_classes = [IsAuthenticated, IsRecruiter]

    def get(self, request, job_id):
        # Make sure job belongs to this recruiter
        try:
            job = Job.objects.get(pk=job_id, recruiter=request.user)
        except Job.DoesNotExist:
            return Response(
                {'error': 'Job not found or you do not own this job.'},
                status=status.HTTP_404_NOT_FOUND
            )

        applications = Application.objects.filter(
            job=job
        ).select_related('applicant', 'applicant__applicant_profile')

        # Optional filters
        filter_status = request.query_params.get('status', '')
        if filter_status:
            applications = applications.filter(status=filter_status)

        serializer = ApplicantInfoSerializer(applications, many=True)

        return Response({
            'job_title': job.title,
            'total_applicants': applications.count(),
            'results': serializer.data
        })


# ─────────────────────────────────────────
# RECRUITER: UPDATE APPLICATION STATUS
# ─────────────────────────────────────────
class UpdateApplicationStatusView(APIView):
    """
    PATCH /api/v1/applications/<id>/status/
    Recruiter updates status of an application.
    e.g. applied → reviewing → shortlisted → hired/rejected
    """
    permission_classes = [IsAuthenticated, IsRecruiter]

    def patch(self, request, pk):
        # Find the application under one of recruiter's jobs
        try:
            application = Application.objects.select_related('job').get(
                pk=pk,
                job__recruiter=request.user
            )
        except Application.DoesNotExist:
            return Response(
                {'error': 'Application not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = UpdateApplicationStatusSerializer(
            application,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer.save()

        return Response({
            'message': 'Application status updated.',
            'data': {
                'application_id': application.id,
                'status': application.status,
                'recruiter_notes': application.recruiter_notes,
            }
        })


# ─────────────────────────────────────────
# RECRUITER: ALL APPLICATIONS ACROSS JOBS
# ─────────────────────────────────────────
class RecruiterAllApplicationsView(APIView):
    """
    GET /api/v1/applications/recruiter/all/
    Recruiter sees all applications across all their jobs.
    """
    permission_classes = [IsAuthenticated, IsRecruiter]

    def get(self, request):
        applications = Application.objects.filter(
            job__recruiter=request.user
        ).select_related('job', 'applicant', 'applicant__applicant_profile')

        # Filters
        filter_status = request.query_params.get('status', '')
        filter_job    = request.query_params.get('job_id', '')

        if filter_status:
            applications = applications.filter(status=filter_status)

        if filter_job:
            applications = applications.filter(job_id=filter_job)

        serializer = ApplicantInfoSerializer(applications, many=True)

        return Response({
            'total': applications.count(),
            'results': serializer.data
        })