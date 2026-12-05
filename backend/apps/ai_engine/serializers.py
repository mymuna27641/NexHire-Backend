from rest_framework import serializers
from .models import IQTest, IQQuestion, IQAnswer, CVUpload, CVAnalysis, CombinedRanking
from apps.users.models import User

class UserBasicSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'full_name']

class IQQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = IQQuestion
        fields = ['id', 'question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'difficulty']

class IQAnswerSerializer(serializers.ModelSerializer):
    class Meta:
        model = IQAnswer
        fields = ['id', 'question', 'selected_answer', 'is_correct']
        read_only_fields = ['is_correct']

class IQTestSerializer(serializers.ModelSerializer):
    applicant = UserBasicSerializer(read_only=True)
    questions = IQQuestionSerializer(many=True, read_only=True)

    class Meta:
        model = IQTest
        fields = ['id', 'applicant', 'job', 'started_at', 'submitted_at', 'duration_minutes', 'total_score', 'rank', 'percentile', 'status', 'questions']
        read_only_fields = ['applicant', 'started_at', 'submitted_at', 'duration_minutes', 'total_score', 'rank', 'percentile', 'status']

# class IQTestResultSerializer(serializers.ModelSerializer):
#     applicant = UserBasicSerializer(read_only=True)

#     class Meta:
#         model = IQTest
#         fields = [
#             'id', 'applicant', 'job',
#             'started_at', 'submitted_at',
#             'duration_minutes', 'total_score',
#             'rank', 'percentile', 'status'
#         ]
class CVUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = CVUpload
        fields = ['id', 'job', 'file', 'uploaded_at']
        read_only_fields = ['uploaded_at']

class CVAnalysisSerializer(serializers.ModelSerializer):
    cv_upload = CVUploadSerializer(read_only=True)

    class Meta:
        model = CVAnalysis
        fields = ['id', 'cv_upload', 'extracted_skills', 'extracted_experience', 'ai_summary', 'strengths', 'weaknesses', 'cv_score', 'rank']

class CombinedRankingSerializer(serializers.ModelSerializer):
    applicant = UserBasicSerializer(read_only=True)

    class Meta:
        model = CombinedRanking
        fields = ['id', 'applicant', 'job', 'iq_score', 'cv_score', 'combined_score', 'final_rank']
