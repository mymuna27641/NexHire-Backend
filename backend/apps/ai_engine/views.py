# import os
# from rest_framework.views import APIView
# from rest_framework.response import Response
# from rest_framework import status, permissions
# from django.shortcuts import get_object_or_404
# from django.utils import timezone
# from .models import IQTest, IQQuestion, IQAnswer, CVUpload, CVAnalysis, CombinedRanking
# from apps.jobs.models import Job
# from .serializers import (
#     IQTestSerializer, IQQuestionSerializer, CVUploadSerializer, 
#     CVAnalysisSerializer, CombinedRankingSerializer
# )
# from .services import (
#     generate_iq_questions, analyze_cv, extract_text_from_cv,
#     update_iq_ranks, update_cv_ranks, update_combined_ranks
# )

# # ─────────────────────────────────────────
# # 1. AI IQ TEST SYSTEM
# # ─────────────────────────────────────────

# class StartIQTestView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def post(self, request, job_id):
#         job = get_object_or_404(Job, id=job_id)
        
#         # Check if already started
#         iq_test, created = IQTest.objects.get_or_create(
#             applicant=request.user,
#             job=job
#         )
        
#         if not created and iq_test.status == 'completed':
#             return Response({'error': 'You have already completed the IQ test for this job.'}, status=status.HTTP_400_BAD_REQUEST)
            
#         if created:
#             # Generate Questions via Gemini
#             questions_data = generate_iq_questions(
#                 job.title, job.skills, job.experience_level, job.description
#             )
            
#             for q_data in questions_data:
#                 IQQuestion.objects.create(
#                     iq_test=iq_test,
#                     question_text=q_data.get('question_text'),
#                     option_a=q_data.get('option_a'),
#                     option_b=q_data.get('option_b'),
#                     option_c=q_data.get('option_c'),
#                     option_d=q_data.get('option_d'),
#                     correct_answer=q_data.get('correct_answer', 'A'),
#                     difficulty=q_data.get('difficulty', 'Medium')
#                 )
                
#         serializer = IQTestSerializer(iq_test)
#         return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


# class SubmitIQTestView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def post(self, request, test_id):
#         iq_test = get_object_or_404(IQTest, id=test_id, applicant=request.user)
        
#         if iq_test.status == 'completed':
#             return Response({'error': 'Test already submitted.'}, status=status.HTTP_400_BAD_REQUEST)
            
#         answers = request.data.get('answers', [])
#         correct_count = 0
#         total_questions = iq_test.questions.count()
        
#         for answer_data in answers:
#             question_id = answer_data.get('question_id')
#             selected_answer = answer_data.get('selected_answer')
            
#             question = get_object_or_404(IQQuestion, id=question_id, iq_test=iq_test)
#             is_correct = (selected_answer == question.correct_answer)
#             if is_correct:
#                 correct_count += 1
                
#             IQAnswer.objects.update_or_create(
#                 iq_test=iq_test,
#                 question=question,
#                 defaults={'selected_answer': selected_answer, 'is_correct': is_correct}
#             )
            
#         # Calculate Score
#         iq_test.status = 'completed'
#         iq_test.submitted_at = timezone.now()
#         # Ensure duration_minutes is handled
#         if iq_test.started_at:
#             delta = iq_test.submitted_at - iq_test.started_at
#             iq_test.duration_minutes = int(delta.total_seconds() / 60)
        
#         iq_score = (correct_count / total_questions) * 100 if total_questions > 0 else 0
#         iq_test.total_score = iq_score
#         iq_test.save()
        
#         # Update Ranks
#         update_iq_ranks(iq_test.job.id)
        
#         # Update or Create Combined Ranking
#         ranking, _ = CombinedRanking.objects.get_or_create(applicant=request.user, job=iq_test.job)
#         ranking.iq_score = iq_score
#         ranking.combined_score = (ranking.iq_score + ranking.cv_score) / 2
#         ranking.save()
#         update_combined_ranks(iq_test.job.id)
        
#         serializer = IQTestSerializer(iq_test)
#         return Response(serializer.data, status=status.HTTP_200_OK)


# class IQTestResultView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, test_id):
#         iq_test = get_object_or_404(IQTest, id=test_id, applicant=request.user)
#         serializer = IQTestSerializer(iq_test)
#         return Response(serializer.data)


# class IQLeaderboardView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, job_id):
#         tests = IQTest.objects.filter(job_id=job_id, status='completed').order_by('rank')
#         serializer = IQTestSerializer(tests, many=True)
#         return Response(serializer.data)


# class ApplicantIQHistoryView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request):
#         tests = IQTest.objects.filter(applicant=request.user).order_by('-started_at')
#         serializer = IQTestSerializer(tests, many=True)
#         return Response(serializer.data)


# # ─────────────────────────────────────────
# # 2. CV UPLOAD & AI ANALYSIS SYSTEM
# # ─────────────────────────────────────────

# class UploadCVView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def post(self, request, job_id):
#         job = get_object_or_404(Job, id=job_id)
#         file = request.FILES.get('file')
        
#         if not file:
#             return Response({'error': 'File is required.'}, status=status.HTTP_400_BAD_REQUEST)
            
#         if not (file.name.endswith('.pdf') or file.name.endswith('.docx')):
#             return Response({'error': 'Only PDF and DOCX files are allowed.'}, status=status.HTTP_400_BAD_REQUEST)
            
#         # Validate if IQ test completed
#         iq_test = IQTest.objects.filter(applicant=request.user, job=job, status='completed').first()
#         if not iq_test:
#             return Response({'error': 'You must complete the IQ test before uploading a CV.'}, status=status.HTTP_403_FORBIDDEN)
            
#         cv_upload, created = CVUpload.objects.get_or_create(applicant=request.user, job=job)
#         cv_upload.file = file
#         cv_upload.save()
        
#         serializer = CVUploadSerializer(cv_upload)
#         return Response(serializer.data, status=status.HTTP_201_CREATED)


# class AnalyzeCVView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def post(self, request, upload_id):
#         cv_upload = get_object_or_404(CVUpload, id=upload_id, applicant=request.user)
        
#         # Extract text
#         file_path = cv_upload.file.path
#         cv_text = extract_text_from_cv(file_path)
        
#         # Analyze via Gemini
#         analysis_data = analyze_cv(cv_text, cv_upload.job.title, cv_upload.job.description)
        
#         cv_analysis, _ = CVAnalysis.objects.update_or_create(
#             cv_upload=cv_upload,
#             defaults={
#                 'extracted_skills': analysis_data.get('extracted_skills', []),
#                 'extracted_experience': analysis_data.get('extracted_experience', ''),
#                 'ai_summary': analysis_data.get('ai_summary', ''),
#                 'strengths': analysis_data.get('strengths', []),
#                 'weaknesses': analysis_data.get('weaknesses', []),
#                 'cv_score': analysis_data.get('cv_score', 0)
#             }
#         )
        
#         update_cv_ranks(cv_upload.job.id)
        
#         # Update Combined Ranking
#         ranking, _ = CombinedRanking.objects.get_or_create(applicant=request.user, job=cv_upload.job)
#         ranking.cv_score = cv_analysis.cv_score
#         ranking.combined_score = (ranking.iq_score + ranking.cv_score) / 2
#         ranking.save()
#         update_combined_ranks(cv_upload.job.id)
        
#         serializer = CVAnalysisSerializer(cv_analysis)
#         return Response(serializer.data, status=status.HTTP_200_OK)


# class CVAnalysisResultView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, upload_id):
#         analysis = get_object_or_404(CVAnalysis, cv_upload_id=upload_id, cv_upload__applicant=request.user)
#         serializer = CVAnalysisSerializer(analysis)
#         return Response(serializer.data)


# class CVLeaderboardView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, job_id):
#         analyses = CVAnalysis.objects.filter(cv_upload__job_id=job_id).order_by('rank')
#         serializer = CVAnalysisSerializer(analyses, many=True)
#         return Response(serializer.data)


# class RecruiterCVReviewView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, upload_id):
#         # In a real app, verify request.user is recruiter for this job
#         analysis = get_object_or_404(CVAnalysis, cv_upload_id=upload_id)
#         serializer = CVAnalysisSerializer(analysis)
#         return Response(serializer.data)


# # ─────────────────────────────────────────
# # 3. COMBINED RANKING SYSTEM
# # ─────────────────────────────────────────

# class CombinedLeaderboardView(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, job_id):
#         rankings = CombinedRanking.objects.filter(job_id=job_id).order_by('final_rank')
#         serializer = CombinedRankingSerializer(rankings, many=True)
#         return Response(serializer.data)


# class TopApplicantsAPI(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, job_id):
#         limit = int(request.query_params.get('limit', 10))
#         rankings = CombinedRanking.objects.filter(job_id=job_id).order_by('final_rank')[:limit]
#         serializer = CombinedRankingSerializer(rankings, many=True)
#         return Response(serializer.data)


# class RecruiterRankingDashboardAPI(APIView):
#     permission_classes = [permissions.IsAuthenticated]

#     def get(self, request, job_id):
#         # A view returning all details needed for dashboard
#         rankings = CombinedRanking.objects.filter(job_id=job_id).order_by('final_rank')
#         serializer = CombinedRankingSerializer(rankings, many=True)
        
#         # Could also attach IQ and CV averages here
#         total = rankings.count()
#         avg_iq = sum([r.iq_score for r in rankings]) / total if total > 0 else 0
#         avg_cv = sum([r.cv_score for r in rankings]) / total if total > 0 else 0
        
#         data = {
#             'job_id': job_id,
#             'total_applicants': total,
#             'average_iq_score': avg_iq,
#             'average_cv_score': avg_cv,
#             'rankings': serializer.data
#         }
#         return Response(data)


import os
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.parsers import FormParser, MultiPartParser
from django.shortcuts import get_object_or_404
from django.utils import timezone

# pyrefly: ignore [missing-import]
from .models import IQTest, IQQuestion, IQAnswer, CVUpload, CVAnalysis, CombinedRanking
from apps.jobs.models import Job

# pyrefly: ignore [missing-import]
from .serializers import ( IQTestSerializer,
    IQQuestionSerializer,
    CVUploadSerializer,
    CVAnalysisSerializer,
    CombinedRankingSerializer
)

# pyrefly: ignore [missing-import]
from .services import (generate_iq_questions,
    analyze_cv,
    extract_text_from_cv,
    update_iq_ranks,
    update_cv_ranks,
    update_combined_ranks
)

# ─────────────────────────────
# 1. IQ TEST SYSTEM
# ─────────────────────────────

class StartIQTestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, job_id):
        job = get_object_or_404(Job, id=job_id)

        iq_test, _ = IQTest.objects.get_or_create(
            applicant=request.user,
            job=job
        )

        if iq_test.status == "completed":
            return Response(
                {"error": "Already completed"},
                status=400
            )

        # 🔥 FIX: ALWAYS ensure questions exist
        if iq_test.questions.count() == 0:

            skills = job.skills
            if hasattr(job.skills, "values_list"):
                skills = ", ".join(job.skills.values_list("name", flat=True))

            questions_data = generate_iq_questions(
                job.title,
                skills,
                job.experience_level,
                job.description
            )

            print("🔥 QUESTIONS:", questions_data)

            if not questions_data:
                return Response(
                    {"error": "AI failed to generate questions"},
                    status=500
                )

            for q in questions_data:
                IQQuestion.objects.create(
                    iq_test=iq_test,
                    question_text=q["question_text"],
                    option_a=q["option_a"],
                    option_b=q["option_b"],
                    option_c=q["option_c"],
                    option_d=q["option_d"],
                    correct_answer=q.get("correct_answer", "A"),
                    difficulty=q.get("difficulty", "Medium"),
                )

        
        return Response(IQTestSerializer(iq_test).data)
        # return Response(IQTestResultSerializer(iq_test).data)



# ─────────────────────────────
# 2. SUBMIT TEST
# ─────────────────────────────

class SubmitIQTestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, test_id):
        iq_test = get_object_or_404(
            IQTest,
            id=test_id,
            applicant=request.user
        )

        if iq_test.status == "completed":
            return Response(
                {"error": "Already submitted"},
                status=400
            )

        answers = request.data.get("answers", [])
        correct_count = 0
        total_questions = iq_test.questions.count()

        for ans in answers:
            question = get_object_or_404(
                IQQuestion,
                id=ans.get("question_id"),
                iq_test=iq_test
            )

            is_correct = ans.get("selected_answer") == question.correct_answer

            if is_correct:
                correct_count += 1

            IQAnswer.objects.update_or_create(
                iq_test=iq_test,
                question=question,
                defaults={
                    "selected_answer": ans.get("selected_answer"),
                    "is_correct": is_correct
                }
            )

        # Update test
        iq_test.status = "completed"
        iq_test.submitted_at = timezone.now()

        if iq_test.started_at:
            iq_test.duration_minutes = int(
                (iq_test.submitted_at - iq_test.started_at).total_seconds() / 60
            )

        iq_test.total_score = (
            (correct_count / total_questions) * 100
            if total_questions > 0 else 0
        )

        iq_test.save()

        # Ranking update
        update_iq_ranks(iq_test.job.id)

        ranking, _ = CombinedRanking.objects.get_or_create(
            applicant=request.user,
            job=iq_test.job
        )

        ranking.iq_score = iq_test.total_score
        ranking.combined_score = (ranking.iq_score + ranking.cv_score) / 2
        ranking.save()

        update_combined_ranks(iq_test.job.id)

        # ✅ CLEAN RESPONSE (NO QUESTIONS)
        return Response({
            "id": iq_test.id,
            "job": iq_test.job.id,
            "status": iq_test.status,
            "total_score": iq_test.total_score,
            "duration_minutes": iq_test.duration_minutes,
            "submitted_at": iq_test.submitted_at
        })

# ─────────────────────────────
# 3. RESULT VIEW
# ─────────────────────────────

class IQTestResultView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, test_id):
        iq_test = get_object_or_404(IQTest, id=test_id, applicant=request.user)
        return Response(IQTestSerializer(iq_test).data)


# ─────────────────────────────
# 4. LEADERBOARD
# ─────────────────────────────

class IQLeaderboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, job_id):
        tests = IQTest.objects.filter(
            job_id=job_id,
            status="completed"
        ).order_by("rank")

        return Response(IQTestSerializer(tests, many=True).data)


class ApplicantIQHistoryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        tests = IQTest.objects.filter(
            applicant=request.user
        ).order_by("-started_at")

        return Response(IQTestSerializer(tests, many=True).data)


# ─────────────────────────────
# 5. CV UPLOAD
# ─────────────────────────────

class UploadCVView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, job_id):
        job = get_object_or_404(Job, id=job_id)
        file = request.FILES.get("file")

        if not file:
            return Response({"error": "File required"}, status=400)

        extension = os.path.splitext(file.name)[1].lower()
        if extension not in [".pdf", ".docx"]:
            return Response(
                {"error": "Only PDF and DOCX files are allowed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if file.size > 5 * 1024 * 1024:
            return Response(
                {"error": "CV file must be 5 MB or smaller."},
                status=status.HTTP_400_BAD_REQUEST
            )

        iq_test = IQTest.objects.filter(
            applicant=request.user,
            job=job,
            status="completed"
        ).first()

        if not iq_test:
            return Response(
                {"error": "Complete IQ test first"},
                status=403
            )

        cv = CVUpload.objects.create(
            applicant=request.user,
            job=job,
            file=file
        )

        return Response(CVUploadSerializer(cv).data)


# ─────────────────────────────
# 6. CV ANALYSIS
# ─────────────────────────────

class AnalyzeCVView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, upload_id):
        cv_upload = get_object_or_404(
            CVUpload,
            id=upload_id,
            applicant=request.user
        )

        text = extract_text_from_cv(cv_upload.file.path)

        result = analyze_cv(
            text,
            cv_upload.job.title,
            cv_upload.job.description
        )

        analysis, _ = CVAnalysis.objects.update_or_create(
            cv_upload=cv_upload,
            defaults=result
        )

        update_cv_ranks(cv_upload.job.id)

        ranking, _ = CombinedRanking.objects.get_or_create(
            applicant=request.user,
            job=cv_upload.job
        )

        ranking.cv_score = analysis.cv_score
        ranking.combined_score = (ranking.iq_score + ranking.cv_score) / 2
        ranking.save()

        update_combined_ranks(cv_upload.job.id)

        return Response(CVAnalysisSerializer(analysis).data)


# ─────────────────────────────
# 7. OTHER VIEWS
# ─────────────────────────────

class CVAnalysisResultView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, upload_id):
        analysis = get_object_or_404(
            CVAnalysis,
            cv_upload_id=upload_id,
            cv_upload__applicant=request.user
        )
        return Response(CVAnalysisSerializer(analysis).data)


class CVLeaderboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, job_id):
        data = CVAnalysis.objects.filter(
            cv_upload__job_id=job_id
        ).order_by("rank")

        return Response(CVAnalysisSerializer(data, many=True).data)


class RecruiterCVReviewView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, upload_id):
        data = get_object_or_404(CVAnalysis, cv_upload_id=upload_id)
        return Response(CVAnalysisSerializer(data).data)


# ─────────────────────────────
# 8. COMBINED RANKING
# ─────────────────────────────

class CombinedLeaderboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, job_id):
        data = CombinedRanking.objects.filter(job_id=job_id).order_by("final_rank")
        return Response(CombinedRankingSerializer(data, many=True).data)


class TopApplicantsAPI(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, job_id):
        limit = int(request.query_params.get("limit", 10))
        data = CombinedRanking.objects.filter(job_id=job_id).order_by("final_rank")[:limit]
        return Response(CombinedRankingSerializer(data, many=True).data)


class RecruiterRankingDashboardAPI(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, job_id):
        rankings = CombinedRanking.objects.filter(job_id=job_id)

        total = rankings.count()
        avg_iq = sum(r.iq_score for r in rankings) / total if total else 0
        avg_cv = sum(r.cv_score for r in rankings) / total if total else 0

        return Response({
            "job_id": job_id,
            "total_applicants": total,
            "average_iq_score": avg_iq,
            "average_cv_score": avg_cv,
            "rankings": CombinedRankingSerializer(rankings, many=True).data
        })
