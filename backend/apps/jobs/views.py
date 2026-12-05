# apps/jobs/views.py

from rest_framework.views       import APIView
from rest_framework.response    import Response
from rest_framework             import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.filters     import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend

from .models       import Job
from .serializers  import (
    JobListSerializer,
    JobDetailSerializer,
    JobCreateUpdateSerializer,
)
from .permissions  import IsRecruiter, IsRecruiterOwner


class JobListCreateView(APIView):
    """
    GET  /api/v1/jobs/        → List all active jobs (public)
    POST /api/v1/jobs/        → Create a new job (recruiter only)
    """

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated(), IsRecruiter()]
        return [AllowAny()]

    def get(self, request):
        jobs = Job.objects.filter(status='active').order_by('-created_at')

        # Optional filters from query params
        search     = request.query_params.get('search', '')
        experience = request.query_params.get('experience', '')
        location   = request.query_params.get('location', '')
        employment = request.query_params.get('employment_type', '')

        if search:
            jobs = jobs.filter(title__icontains=search)
        if experience:
            jobs = jobs.filter(experience_level=experience)
        if location:
            jobs = jobs.filter(location__icontains=location)
        if employment:
            jobs = jobs.filter(employment_type=employment)

        serializer = JobListSerializer(jobs, many=True, context={'request': request})
        return Response({
            'count': jobs.count(),
            'results': serializer.data
        })

    def post(self, request):
        serializer = JobCreateUpdateSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        # Auto-assign recruiter and company name
        job = serializer.save(recruiter=request.user)

        # If company_name not provided, try to get from recruiter profile
        if not job.company_name:
            profile = getattr(request.user, 'recruiter_profile', None)
            if profile and profile.company_name:
                job.company_name = profile.company_name
                job.save(update_fields=['company_name'])

        return Response(
            JobDetailSerializer(job, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )


class JobDetailView(APIView):
    """
    GET    /api/v1/jobs/<id>/   → Job details (public)
    PUT    /api/v1/jobs/<id>/   → Update job (recruiter owner only)
    DELETE /api/v1/jobs/<id>/   → Delete job (recruiter owner only)
    """
    permission_classes = [IsRecruiterOwner]

    def get(self, request, pk):
        try:
            job = Job.objects.get(pk=pk)
        except Job.DoesNotExist:
            return Response({'error': 'Job not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = JobDetailSerializer(job, context={'request': request})
        return Response(serializer.data)

    def put(self, request, pk):
        try:
            job = Job.objects.get(pk=pk)
        except Job.DoesNotExist:
            return Response({'error': 'Job not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Permission check: only owner can update
        if job.recruiter != request.user:
            return Response(
                {'error': 'You can only update your own jobs.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = JobCreateUpdateSerializer(job, data=request.data, partial=True)

        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        job = serializer.save()

        return Response(
            {
                'message': 'Job updated successfully.',
                'data': JobDetailSerializer(job, context={'request': request}).data
            }
        )

    def delete(self, request, pk):
        try:
            job = Job.objects.get(pk=pk)
        except Job.DoesNotExist:
            return Response({'error': 'Job not found.'}, status=status.HTTP_404_NOT_FOUND)

        # Permission check: only owner can delete
        if job.recruiter != request.user:
            return Response(
                {'error': 'You can only delete your own jobs.'},
                status=status.HTTP_403_FORBIDDEN
            )

        job.delete()

        return Response(
            {'message': 'Job deleted successfully.'},
            status=status.HTTP_200_OK
        )


class MyJobsView(APIView):
    """
    GET /api/v1/jobs/my-jobs/    → List jobs posted by logged-in recruiter
    """
    permission_classes = [IsAuthenticated, IsRecruiter]

    def get(self, request):
        jobs = Job.objects.filter(recruiter=request.user).order_by('-created_at')

        serializer = JobDetailSerializer(jobs, many=True, context={'request': request})
        return Response({
            'count': jobs.count(),
            'results': serializer.data
        })