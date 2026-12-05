import { API_BASE_URL } from '../../api/client'

export function firstObject(...values) {
  return values.find((value) =>
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0
  ) || {}
}

export function firstText(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
  }
  return ''
}

export function firstValueText(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
  }
  return ''
}

export function numberValue(...values) {
  for (const value of values) {
    if (value === 0) return 0
    if (value !== undefined && value !== null && value !== '' && !Number.isNaN(Number(value))) {
      const number = Number(value)
      const normalized = number > 0 && number <= 1 ? number * 100 : number
      return Math.max(0, Math.min(100, Math.round(normalized)))
    }
  }
  return null
}

export function formatScore(value) {
  return value === null || value === undefined ? '-' : value
}

export function applicantRouteId(app = {}) {
  return firstValueText(app.id, app.applicationId, app._raw?.id, app._raw?.pk) ||
    `${app.jobId || 'job'}-${app.email || app.name || 'applicant'}`
}

export function toList(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item
        if (item && typeof item === 'object') {
          return item.name || item.label || item.title || item.value || ''
        }
        return item
      })
      .filter(Boolean)
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\n|;\s+|,\s+/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

function detailSources(app = {}) {
  const raw = app._raw || {}
  const application = firstObject(raw.application, raw.job_application, raw.jobApplication)
  const detail = firstObject(raw.detail, raw.application_detail, raw.applicationDetail)
  const applicant = firstObject(
    raw.applicant,
    raw.candidate,
    raw.user,
    application.applicant,
    application.candidate,
    detail.applicant,
    detail.candidate,
  )
  const user = firstObject(applicant.user, application.user, detail.user)
  const profile = firstObject(
    raw.profile,
    raw.applicant_profile,
    raw.candidate_profile,
    application.profile,
    application.applicant_profile,
    detail.profile,
    detail.applicant_profile,
    applicant.profile,
    applicant.applicant_profile,
    user.profile,
  )

  return [app, raw, application, detail, profile, applicant, user]
}

export function readDetail(app = {}, keys = []) {
  for (const source of detailSources(app)) {
    for (const key of keys) {
      const value = source?.[key]
      if (value !== undefined && value !== null && value !== '') return value
    }
  }
  return ''
}

export function absolutizeRecruiterFileUrl(url = '') {
  if (!url) return ''
  if (/^(https?:|blob:|data:)/i.test(url)) return url

  try {
    const apiOrigin = new URL(API_BASE_URL).origin
    return new URL(url, `${apiOrigin}/`).toString()
  } catch {
    return url
  }
}

export function getApplicantProfileDetails(app = {}) {
  return {
    phone: readDetail(app, ['phone', 'phone_number', 'contact_number', 'mobile']),
    headline: readDetail(app, ['headline', 'professional_headline', 'title']),
    location: readDetail(app, ['location', 'city', 'address']),
    experience: readDetail(app, ['experience', 'experience_level', 'years_of_experience']),
    expectedSalary: readDetail(app, ['expected_salary', 'salary_expectation']),
    education: readDetail(app, ['education', 'degree', 'highest_education']),
    portfolio: readDetail(app, ['portfolio', 'portfolio_url', 'website', 'linkedin']),
    skills: toList(readDetail(app, ['skills', 'skill_set', 'extracted_skills'])),
    coverLetter: readDetail(app, ['cover_letter', 'application_message', 'message']),
  }
}

function cvFileUrlFrom(source = {}) {
  return firstText(
    source.cv,
    source.resume,
    source.resume_url,
    source.resumeUrl,
    source.resume_file,
    source.resumeFile,
    source.resume_file_url,
    source.resumeFileUrl,
    source.cv_file,
    source.cv_file_url,
    source.cvFile,
    source.cvFileUrl,
    source.cv_url,
    source.cvUrl,
    source.file,
    source.file_url,
    source.fileUrl,
    source.file_path,
    source.filePath,
    source.path,
    source.download_url,
    source.downloadUrl,
    source.media_url,
    source.mediaUrl,
    source.absolute_url,
    source.absoluteUrl,
    source.cv_upload_file,
    source.cvUploadFile,
    source.uploaded_file,
    source.uploadedFile,
    source.uploaded_file_url,
    source.uploadedFileUrl,
    source.uploaded_cv,
    source.uploaded_cv_url,
    source.uploadedCv,
    source.uploadedCvUrl,
    source.uploaded_url,
    source.uploadedUrl,
    source.original_file,
    source.originalFile,
    source.original_cv,
    source.originalCv,
    source.source_file,
    source.sourceFile,
    source.url,
  )
}

export function getCVArtifacts(app = {}, fetchedReview = {}) {
  const raw = app._raw || {}
  const application = firstObject(raw.application, raw.job_application, raw.jobApplication)
  const detail = firstObject(raw.detail, raw.application_detail, raw.applicationDetail)
  const cvPayload = firstObject(
    raw.cv,
    raw.cv_artifacts,
    raw.cvArtifacts,
    raw.cv_data,
    raw.cvData,
    application.cv,
    detail.cv,
  )
  const cvRanking = firstObject(
    raw.cv_leaderboard,
    raw.cvRanking,
    raw.cv_ranking,
    application.cv_leaderboard,
    application.cvRanking,
    cvPayload.cv_leaderboard,
    cvPayload.cvRanking,
  )
  const fetched = fetchedReview || {}
  const fetchedPayload = firstObject(fetched.data, fetched.result, fetched)
  const fetchedAnalysis = firstObject(
    fetchedPayload.analysis,
    fetchedPayload.cv_analysis,
    fetchedPayload.cvAnalysis,
    fetchedPayload.cv_result,
    fetchedPayload.cvResult,
    fetchedPayload,
  )
  const fetchedCV = firstObject(fetchedPayload.cv, fetchedPayload.cv_artifacts, fetchedPayload.cvArtifacts)
  const upload = firstObject(
    raw.cv_upload,
    raw.upload,
    raw.resume_upload,
    raw.cvUpload,
    application.cv_upload,
    application.upload,
    application.resume_upload,
    application.cvUpload,
    detail.cv_upload,
    detail.upload,
    cvPayload.cv_upload,
    cvPayload.upload,
    cvRanking.cv_upload,
    cvRanking.upload,
    cvRanking.resume_upload,
    cvRanking.cvUpload,
    fetchedCV.cv_upload,
    fetchedCV.upload,
    fetchedAnalysis.cv_upload,
    fetchedAnalysis.upload,
    fetchedPayload.cv_upload,
    fetchedPayload.upload,
  )
  const analysis = firstObject(
    fetchedAnalysis,
    fetchedCV.analysis,
    fetchedCV.cv_analysis,
    cvPayload.analysis,
    cvPayload.cv_analysis,
    cvPayload.cvAnalysis,
    cvRanking.cv_analysis,
    cvRanking.cvAnalysis,
    cvRanking.analysis,
    cvRanking.cv_analysis_result,
    cvRanking.cvAnalysisResult,
    cvRanking.cv_result,
    cvRanking.cvResult,
    cvRanking,
    raw.cv_analysis,
    raw.analysis,
    raw.cv_analysis_result,
    raw.cv_result,
    raw.cvReview,
    raw.cv_review,
    application.cv_analysis,
    application.analysis,
    upload.analysis,
    upload.cv_analysis,
  )
  const review = firstObject(
    raw.cv_review,
    raw.cvReview,
    raw.review,
    raw.cv_review_result,
    raw.cvReviewResult,
    application.cv_review,
    application.cvReview,
    cvPayload.cv_review,
    cvPayload.cvReview,
    fetchedCV.cv_review,
    fetchedCV.cvReview,
    cvRanking.cv_review,
    cvRanking.cvReview,
    cvRanking.review,
    analysis.review,
  )
  const uploadedUrl = firstText(
    cvFileUrlFrom(raw),
    cvFileUrlFrom(application),
    cvFileUrlFrom(detail),
    cvFileUrlFrom(cvPayload),
    cvFileUrlFrom(fetchedCV),
    cvFileUrlFrom(fetchedPayload),
    cvFileUrlFrom(fetchedAnalysis),
    cvFileUrlFrom(cvRanking),
    cvFileUrlFrom(upload),
  )
  const reviewedUrl = firstText(
    raw.reviewed_cv,
    raw.reviewed_cv_url,
    raw.cv_review_file,
    cvPayload.reviewed_cv,
    cvPayload.reviewed_cv_url,
    cvPayload.reviewedCv,
    cvPayload.reviewedCvUrl,
    cvPayload.cv_review_file,
    cvPayload.cvReviewFile,
    review.file,
    review.file_url,
    review.fileUrl,
    analysis.reviewed_cv,
    analysis.reviewedCv,
    analysis.reviewed_cv_url,
    analysis.reviewedCvUrl,
    analysis.review_file,
    analysis.reviewFile,
  )
  const summary = firstText(
    analysis.ai_summary,
    analysis.aiSummary,
    analysis.summary,
    analysis.feedback,
    review.summary,
    review.feedback,
  )
  const score = firstValueText(
    analysis.cv_score,
    analysis.cvScore,
    analysis.cv_match_score,
    analysis.cvMatchScore,
    analysis.match_score,
    analysis.matchScore,
    analysis.score,
    analysis.percentage,
    cvRanking.cv_score,
    cvRanking.cvScore,
    cvRanking.cv_match_score,
    cvRanking.cvMatchScore,
    cvRanking.score,
    cvRanking.percentage,
    app.cv,
  )
  const strengths = toList(analysis.strengths || review.strengths)
  const weaknesses = toList(
    analysis.weaknesses ||
      analysis.improvements ||
      analysis.improvement_areas ||
      analysis.areas_to_improve ||
      review.weaknesses ||
      review.improvements,
  )
  const skills = toList(analysis.extracted_skills || analysis.extractedSkills || analysis.skills)
  const hasDetails = Boolean(
    uploadedUrl ||
      reviewedUrl ||
      summary ||
      skills.length ||
      strengths.length ||
      weaknesses.length
  )

  return {
    uploadId: firstValueText(
      upload.id,
      upload.pk,
      raw.cv_upload,
      raw.upload,
      raw.resume_upload,
      raw.cvUpload,
      application.cv_upload,
      application.upload,
      application.resume_upload,
      application.cvUpload,
      detail.cv_upload,
      detail.upload,
      cvPayload.uploadId,
      cvPayload.upload_id,
      cvPayload.cv_upload_id,
      cvPayload.cvUploadId,
      fetchedAnalysis.upload_id,
      fetchedAnalysis.uploadId,
      fetchedAnalysis.cv_upload_id,
      fetchedAnalysis.cvUploadId,
      cvRanking.cv_upload,
      cvRanking.upload,
      cvRanking.resume_upload,
      cvRanking.cvUpload,
      cvRanking.upload_id,
      cvRanking.uploadId,
      cvRanking.cv_upload_id,
      cvRanking.cvUploadId,
      cvRanking.result_id,
      cvRanking.resultId,
      raw.cv_upload_id,
      raw.cvUploadId,
      raw.upload_id,
      raw.uploadId,
    ),
    analysisId: firstValueText(
      analysis.id,
      analysis.analysisId,
      analysis.cvAnalysisId,
      cvPayload.analysis_id,
      cvPayload.analysisId,
      cvPayload.cv_analysis_id,
      cvPayload.cvAnalysisId,
      cvRanking.analysis_id,
      cvRanking.analysisId,
      cvRanking.cv_analysis_id,
      cvRanking.cvAnalysisId,
      raw.cv_analysis_id,
      raw.cvAnalysisId,
      raw.analysis_id,
      raw.analysisId,
    ),
    uploadedUrl,
    reviewedUrl,
    summary,
    score,
    skills,
    strengths,
    weaknesses,
    hasDetails,
    hasArtifacts: Boolean(hasDetails || score),
  }
}

export function getApplicantScores(app = {}, cvArtifacts = {}) {
  const raw = app._raw || {}
  const cv = numberValue(app.cv, raw.cv_score, raw.cvScore, cvArtifacts.score)
  const iq = numberValue(app.iq, raw.iq_score, raw.iqScore, raw.iq_test_score, raw.iqTestScore)
  const combinedScore = numberValue(
    app.combinedScore,
    app.score,
    raw.combined_score,
    raw.combinedScore,
    raw.overall_score,
    raw.overallScore,
  )
  const finalRank = numberValue(app.finalRank, raw.final_rank, raw.finalRank, raw.rank)

  return { cv, iq, combinedScore, finalRank }
}
