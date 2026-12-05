import os
import json
# pyrefly: ignore [missing-import]
from google import genai
from PyPDF2 import PdfReader
from docx import Document
from django.conf import settings
from .models import IQTest, IQQuestion, CVAnalysis, CombinedRanking
from django.db.models import F, Window
from django.db.models.functions import Rank, PercentRank
from dotenv import load_dotenv
import os

load_dotenv()

api_key=os.getenv("GEMINI_API_KEY")
print("Gemini API Key:", api_key)

# ─────────────────────────────────────────
# GEMINI PROMPTS & GENERATION
# ─────────────────────────────────────────

# def generate_iq_questions(job_title, skills, experience_level, description, num_questions=10):
#     """
#     Generate IQ questions based on job details using Gemini AI.
#     Returns a list of dictionaries.
#     """
#     prompt = f"""
#     You are an expert technical recruiter and assessment creator. 
#     Generate an AI-based IQ test for a job applicant applying for:
#     Job Title: {job_title}
#     Required Skills: {skills}
#     Experience Level: {experience_level}
#     Job Description: {description}

#     Create exactly {num_questions} multiple-choice questions. 
#     Include a mix of: MCQ (Technical), Logical reasoning, Analytical thinking, and Problem-solving.

#     Return the output strictly as a JSON array of objects. 
#     Each object must have the following keys:
#     - "question_text": The question text.
#     - "option_a": First option.
#     - "option_b": Second option.
#     - "option_c": Third option.
#     - "option_d": Fourth option.
#     - "correct_answer": Exactly one character: "A", "B", "C", or "D".
#     - "difficulty": "Easy", "Medium", or "Hard".
    
#     Do not wrap the JSON in Markdown code blocks like ```json, just return raw JSON array.
#     """
#     client = genai.Client(api_key=api_key)
#     response = client.models.generate_content(model="gemini-2.5-flash",contents=prompt)
#     print(response.text)
#     try:
#         # Try to parse the response text as JSON
#         text = response.text.strip()
#         if text.startswith('```json'):
#             text = text[7:-3]
#         elif text.startswith('```'):
#             text = text[3:-3]
#         return json.loads(text.strip())
#     except Exception as e:
#         print("Failed to parse Gemini response:", e)
#         print("Raw response:", response.text)
#         return []
import json
import re
from google import genai
def clean_json(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```json", "", text)
    text = re.sub(r"^```", "", text)
    text = re.sub(r"```$", "", text)
    return text.strip()


def generate_iq_questions(job_title, skills, experience_level, description, num_questions=10):

    prompt = f"""
Generate {num_questions} IQ MCQ questions.

Return ONLY valid JSON array.

Format:
[
  {{
    "question_text": "...",
    "option_a": "...",
    "option_b": "...",
    "option_c": "...",
    "option_d": "...",
    "correct_answer": "A",
    "difficulty": "Easy"
  }}
]

Job: {job_title}
Skills: {skills}
Experience: {experience_level}
Description: {description}
"""

    client = genai.Client(api_key=api_key)

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )

        raw = response.text
        print("🔥 RAW GEMINI OUTPUT:\n", raw)

        if not raw:
            return []

        # 🔥 SUPER SAFE CLEANING
        raw = raw.strip()
        raw = raw.replace("```json", "").replace("```", "")

        # sometimes model adds text before [
        start = raw.find("[")
        end = raw.rfind("]")

        if start == -1 or end == -1:
            print("❌ No JSON array found")
            return []

        json_text = raw[start:end+1]

        data = json.loads(json_text)

        print("✅ Parsed questions:", len(data))
        return data

    except Exception as e:
        print("❌ Gemini ERROR:", e)
        return []
def analyze_cv(cv_text, job_title, job_description):
    """
    Analyze CV text against job requirements using Gemini AI.
    """
    fallback = {
        "extracted_skills": [],
        "extracted_experience": "Analysis unavailable",
        "ai_summary": "CV uploaded successfully, but AI analysis is temporarily unavailable.",
        "strengths": [],
        "weaknesses": [],
        "cv_score": 0
    }

    if not api_key:
        return fallback

    prompt = f"""
    You are an expert AI recruiter. Analyze the following candidate CV against the job requirements.
    
    Job Title: {job_title}
    Job Description: {job_description}
    
    Candidate CV:
    {cv_text}
    
    Provide your analysis strictly as a JSON object with the following keys:
    - "extracted_skills": A list of strings (skills found in CV).
    - "extracted_experience": A short string summarizing their years and type of experience.
    - "ai_summary": A brief 2-3 sentence summary of the candidate's fit for the role.
    - "strengths": A list of strings (candidate's strong points matching the job).
    - "weaknesses": A list of strings (areas where the candidate lacks required skills).
    - "cv_score": A number from 0 to 100 representing how well the CV matches the job.

    Do not wrap the JSON in Markdown code blocks like ```json, just return raw JSON object.
    """

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
        text = response.text.strip()
        text = text.replace("```json", "").replace("```", "").strip()
        start = text.find("{")
        end = text.rfind("}")

        if start == -1 or end == -1:
            return fallback

        data = json.loads(text[start:end + 1])
        return {
            "extracted_skills": data.get("extracted_skills", []),
            "extracted_experience": data.get("extracted_experience", ""),
            "ai_summary": data.get("ai_summary", fallback["ai_summary"]),
            "strengths": data.get("strengths", []),
            "weaknesses": data.get("weaknesses", []),
            "cv_score": data.get("cv_score", 0)
        }
    except Exception as e:
        print("CV analysis failed:", e)
        return fallback


# ─────────────────────────────────────────
# CV PARSING
# ─────────────────────────────────────────

def extract_text_from_cv(file_path):
    text = ""
    lower_path = file_path.lower()

    if lower_path.endswith('.pdf'):
        try:
            reader = PdfReader(file_path)
            for page in reader.pages:
                text += (page.extract_text() or "") + "\n"
        except Exception as e:
            print("Error reading PDF:", e)
    elif lower_path.endswith('.docx'):
        try:
            doc = Document(file_path)
            for para in doc.paragraphs:
                text += para.text + "\n"
        except Exception as e:
            print("Error reading DOCX:", e)
    return text


# ─────────────────────────────────────────
# RANKING & PERCENTILE UPDATES
# ─────────────────────────────────────────

def update_iq_ranks(job_id):
    """
    Recalculates the rank and percentile for all completed IQ tests for a specific job.
    """
    tests = IQTest.objects.filter(job_id=job_id, status='completed').order_by('-total_score')
    total = tests.count()
    if total == 0:
        return
        
    for i, test in enumerate(tests):
        test.rank = i + 1
        # Percentile: % of people who scored LESS than this person
        # If rank is 1, and total is 10, 9 people scored less. (10 - 1) / 10 * 100 = 90%
        # Simple formula: ((total - rank) / total) * 100. 
        # Using a slight variation if total is 1.
        if total > 1:
            test.percentile = ((total - test.rank) / (total - 1)) * 100
        else:
            test.percentile = 100.0
        test.save(update_fields=['rank', 'percentile'])

def update_cv_ranks(job_id):
    """
    Recalculates the rank for all CV analyses for a specific job.
    """
    analyses = CVAnalysis.objects.filter(cv_upload__job_id=job_id).order_by('-cv_score')
    for i, analysis in enumerate(analyses):
        analysis.rank = i + 1
        analysis.save(update_fields=['rank'])

def update_combined_ranks(job_id):
    """
    Recalculates the combined ranking for a specific job.
    Formula: combined_score = (iq_score + cv_score) / 2
    """
    rankings = CombinedRanking.objects.filter(job_id=job_id).order_by('-combined_score')
    for i, ranking in enumerate(rankings):
        ranking.final_rank = i + 1
        ranking.save(update_fields=['final_rank'])
