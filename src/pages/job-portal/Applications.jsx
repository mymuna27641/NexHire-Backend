import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApplication } from '../../api/applicationsApi';
import {
  getCVAnalysisResult,
  getIQHistory,
} from '../../api/aiApi';
import { unwrapList } from '../../api/client';
import { getJob } from '../../api/jobsApi';
import { matchFromScore } from '../../api/normalize';
import { useJobs } from '../../context/job-portal/JobsContext';
import { normalizeJobForPortal } from '../../data/job-portal/jobs';
import { getCVForJob, getDashboardCV, getLatestCVAnalysis, saveCVForJob } from '../../utils/cv-analysis/latestAnalysis';

const STATUS_CLASS = {
  Submitted: 'status-process',
  'In Review': 'status-process',
  Interview: 'status-hired',
  Rejected: 'status-rejected',
};

const unwrapPayload = (data) => data?.data || data?.result || data?.application || data || {};

const scoreFrom = (...values) => {
  for (const value of values) {
    if (value === 0) return 0;
    if (value !== undefined && value !== null && value !== '' && !Number.isNaN(Number(value))) {
      const number = Number(value);
      const normalized = number > 0 && number <= 1 ? number * 100 : number;
      return Math.max(0, Math.min(100, Math.round(normalized)));
    }
  }

  return null;
};

const firstText = (...values) => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
  }

  return '';
};

const firstObject = (...values) =>
  values.find((value) => value && typeof value === 'object' && !Array.isArray(value)) || {};

const toList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\n|;\s+|,\s+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const formatDate = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatScore = (score, fallback = '-') =>
  score === null || score === undefined || score === '' ? fallback : `${score}%`;

const safeResult = (result) =>
  result.status === 'fulfilled' ? result.value : null;

const savedCVForJob = (jobId) =>
  getCVForJob(jobId) ||
  [getLatestCVAnalysis(), getDashboardCV()].find(
    (item) => item?.context?.jobId && String(item.context.jobId) === String(jobId),
  ) || null;

function getCVArtifacts(raw = {}, fallback = {}) {
  const fallbackAnalysis = firstObject(
    fallback.analysis,
    fallback.cv_analysis,
    fallback.cvAnalysis,
    fallback.result,
    fallback.data,
  );
  const upload = firstObject(raw.cv_upload, raw.upload, raw.resume_upload, raw.cvUpload);
  const analysis = firstObject(
    raw.cv_analysis,
    raw.cvAnalysis,
    raw.analysis,
    raw.cv_analysis_result,
    raw.cvAnalysisResult,
    raw.cv_result,
    raw.cvResult,
    raw.cvReview,
    raw.cv_review,
    upload.analysis,
    upload.cv_analysis,
    upload.cvAnalysis,
    fallbackAnalysis,
    fallback,
  );
  const review = firstObject(raw.cv_review, raw.cvReview, raw.review, raw.cv_review_result, raw.cvReviewResult, analysis.review);
  const fallbackContext = fallback.context || {};
  const uploadedUrl = firstText(
    raw.resume_url,
    raw.resumeUrl,
    raw.cv_file,
    raw.cvFile,
    raw.cv_file_url,
    raw.cvFileUrl,
    raw.resume,
    upload.file,
    upload.file_url,
    upload.fileUrl,
    upload.url,
    fallbackContext.fileUrl,
    fallback.fileUrl,
  );
  const reviewedUrl = firstText(
    raw.reviewed_cv,
    raw.reviewedCv,
    raw.reviewed_cv_url,
    raw.reviewedCvUrl,
    raw.cv_review_file,
    raw.cvReviewFile,
    review.file,
    review.file_url,
    review.fileUrl,
    analysis.reviewed_cv,
    analysis.reviewedCv,
    analysis.review_file,
    analysis.reviewFile,
  );
  const score = scoreFrom(
    analysis.cv_score,
    analysis.cvScore,
    analysis.cv_match_score,
    analysis.cvMatchScore,
    analysis.match_score,
    analysis.matchScore,
    analysis.score,
    analysis.percentage,
    raw.cv_score,
    raw.cvScore,
    raw.cv_match_score,
    raw.cvMatchScore,
    fallback.cvScore,
    fallback.cv_score,
    fallback.cvMatchScore,
    fallback.cv_match_score,
    fallback.score,
  );

  return {
    uploadId: firstText(upload.id, raw.cv_upload_id, raw.cvUploadId, raw.upload_id, raw.uploadId, fallback.uploadId),
    analysisId: firstText(
      analysis.id,
      analysis.analysisId,
      analysis.cvAnalysisId,
      raw.cv_analysis_id,
      raw.cvAnalysisId,
      raw.analysis_id,
      raw.analysisId,
      fallback.analysisId,
    ),
    fileName: firstText(fallbackContext.fileName, fallback.fileName, raw.file_name, raw.fileName, raw.resume_name, raw.resumeName) || 'Uploaded CV',
    uploadedUrl,
    reviewedUrl,
    summary: firstText(analysis.ai_summary, analysis.aiSummary, analysis.summary, analysis.feedback, review.summary, review.feedback),
    score,
    skills: toList(analysis.extracted_skills || analysis.extractedSkills || analysis.skills),
    strengths: toList(analysis.strengths || review.strengths),
    weaknesses: toList(analysis.weaknesses || analysis.improvements || review.weaknesses),
    hasArtifacts: Boolean(
      uploadedUrl ||
        reviewedUrl ||
        score !== null ||
        fallback.uploadId ||
        fallback.analysisId ||
        analysis.ai_summary ||
        analysis.summary,
    ),
  };
}

const normalizeIQResult = (test = {}, fallback = {}) => {
  const source = test?.data || test?.result || test;
  const job = typeof source.job === 'object' ? source.job?.id : source.job;

  return {
    id: source.id || source.test_id || source.iq_test_id || fallback.testId,
    jobId: job || source.job_id || source.jobId || fallback.jobId,
    score: scoreFrom(
      source.total_score,
      source.totalScore,
      source.score,
      source.percentage,
      source.percent,
      source.iq_score,
      source.iqScore,
      source.iq_test_score,
      source.iqTestScore,
      source.final_score,
      source.finalScore,
    ),
    status: source.status || '',
    submittedAt: source.submitted_at || source.submittedAt || source.completed_at || source.completedAt || source.updated_at || source.updatedAt || source.started_at || source.startedAt || '',
  };
};

function ScoreBar({ label, value, icon, tone = 'primary', emptyLabel = 'Not available yet' }) {
  const width = value === null || value === undefined ? 0 : value;

  return (
    <div className="application-score-row">
      <div>
        <span><i className={`fas ${icon}`}></i> {label}</span>
        <strong>{formatScore(value, emptyLabel)}</strong>
      </div>
      <div className="application-score-track">
        <div className={`application-score-fill ${tone}`} style={{ width: `${width}%` }}></div>
      </div>
    </div>
  );
}

function ApplicationInsightModal({ insight, onClose }) {
  const { app, job, data, error, loading } = insight;
  const detail = data?.detail || app;
  const jobDetail = data?.job || job;
  const cv = data?.cv || {};
  const iq = data?.iq || {};
  const combinedScore = data?.combinedScore ?? null;
  const cvScoreLabel = cv.hasArtifacts ? 'Waiting for CV score' : 'Analyzing CV...';
  const combinedEmptyLabel = cv.score === null || cv.score === undefined
    ? cvScoreLabel
    : iq.score === null || iq.score === undefined
      ? 'Waiting for IQ score'
      : 'Not available yet';
  const matchLabel = combinedScore !== null ? matchFromScore(combinedScore) : combinedEmptyLabel;
  const expectedSalary = firstText(detail.expected_salary, detail.salary_expectation, detail._raw?.expected_salary);
  const description = jobDetail.description || detail.job_description || detail._raw?.job?.description || '';
  const requirements = jobDetail.requirements || toList(detail._raw?.job?.requirements);
  const responsibilities = jobDetail.responsibilities || toList(detail._raw?.job?.responsibilities);

  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div className="modal-container application-insight-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header application-insight-head">
          <div>
            <span className="applications-eyebrow">
              <i className="fas fa-chart-simple"></i>
              Application insights
            </span>
            <h2>{jobDetail.title}</h2>
            <p>{jobDetail.company} - {jobDetail.location}</p>
          </div>
          <button type="button" className="btn-icon-only" onClick={onClose} title="Close">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="modal-body application-insight-body">
          {loading && (
            <div className="application-detail-state">
              <i className="fas fa-spinner"></i>
              <h3>Loading application details</h3>
              <p>Gathering your job, IQ, and CV context.</p>
            </div>
          )}

          {!loading && error && (
            <div className="application-detail-alert">
              <i className="fas fa-circle-exclamation"></i>
              <span>{error}</span>
            </div>
          )}

          {!loading && (
            <>
              <div className="application-insight-metrics">
                <div>
                  <span>Status</span>
                  <strong>{detail.status || app.status}</strong>
                </div>
                <div>
                  <span>Combined score</span>
                  <strong>{formatScore(combinedScore, combinedEmptyLabel)}</strong>
                </div>
                <div>
                  <span>Match level</span>
                  <strong>{matchLabel}</strong>
                </div>
              </div>

              <div className="application-insight-grid">
                <section className="application-detail-card span-2">
                  <h3><i className="fas fa-list-check"></i> Role expectations</h3>
                  <div className="application-summary-grid">
                    <div>
                      <span>Responsibilities</span>
                      <p>{responsibilities?.length ? responsibilities.slice(0, 3).join(' ') : 'Not listed by employer.'}</p>
                    </div>
                    <div>
                      <span>Requirements</span>
                      <p>{requirements?.length ? requirements.slice(0, 3).join(' ') : 'Not listed by employer.'}</p>
                    </div>
                  </div>
                </section>

                <section className="application-detail-card span-2">
                  <div className="application-detail-card-head">
                    <div>
                      <h3><i className="fas fa-briefcase"></i> Job details</h3>
                      <p>Applied on {formatDate(detail.appliedAt || app.appliedAt)}</p>
                    </div>
                    {jobDetail.id && (
                      <Link to={`/jobs/${jobDetail.id}`} className="btn btn-secondary btn-sm" onClick={onClose}>
                        <i className="fas fa-up-right-from-square"></i> Open Job
                      </Link>
                    )}
                  </div>

                  <div className="application-job-facts">
                    <span><i className="fas fa-location-dot"></i> {jobDetail.location || 'Location not specified'}</span>
                    <span><i className="fas fa-laptop-house"></i> {jobDetail.mode || 'Work mode not specified'}</span>
                    <span><i className="fas fa-clock"></i> {jobDetail.type || 'Type not specified'}</span>
                    <span><i className="fas fa-sack-dollar"></i> {jobDetail.salary || expectedSalary || 'Salary undisclosed'}</span>
                  </div>

                  {description && <p className="application-job-description">{description}</p>}

                  {jobDetail.skills?.length > 0 && (
                    <div className="skill-tags">
                      {jobDetail.skills.slice(0, 10).map((skill) => (
                        <span className="skill-tag-sm" key={skill}>{skill}</span>
                      ))}
                    </div>
                  )}
                </section>

                <section className="application-detail-card span-2">
                  <h3><i className="fas fa-wand-magic-sparkles"></i> Your match</h3>
                  <ScoreBar label="CV score" value={cv.score} icon="fa-file-lines" emptyLabel={cvScoreLabel} />
                  <ScoreBar label="IQ score" value={iq.score} icon="fa-brain" tone="info" />
                  <ScoreBar label="Combined score" value={combinedScore} icon="fa-award" tone="success" emptyLabel={combinedEmptyLabel} />
                </section>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

const Applications = () => {
  const {
    applications,
    applicationsLoading,
    applicationsError,
    refreshApplications,
  } = useJobs();
  const [insight, setInsight] = useState(null);

  const rows = applications.map((app) => ({
    app,
    job: {
      id: app.jobId,
      title: app.jobTitle,
      company: app.company,
      location: app.location,
      logo: (app.company || 'NA')
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase(),
      logoBg: 'var(--primary-soft)',
      logoColor: 'var(--primary)',
    },
  }));
  const activeCount = applications.filter((app) =>
    ['Submitted', 'In Review'].includes(app.status),
  ).length;
  const interviewCount = applications.filter((app) => app.status === 'Interview').length;

  const openInsight = async (app, fallbackJob) => {
    const jobId = app.jobId || fallbackJob.id;
    const cachedCV = savedCVForJob(jobId);

    setInsight({
      app,
      job: fallbackJob,
      loading: true,
      error: '',
      data: null,
    });

    const [
      applicationResult,
      jobResult,
      iqHistoryResult,
      savedCVAnalysisResult,
    ] = await Promise.allSettled([
      app.id ? getApplication(app.id) : Promise.resolve(app._raw || app),
      jobId ? getJob(jobId) : Promise.resolve(null),
      getIQHistory(),
      cachedCV?.uploadId ? getCVAnalysisResult(cachedCV.uploadId) : Promise.resolve(null),
    ]);

    const detailRaw = {
      ...(app._raw || {}),
      ...unwrapPayload(safeResult(applicationResult)),
    };
    const remoteJobRaw = unwrapPayload(safeResult(jobResult));
    const detailJobRaw = firstObject(detailRaw.job, remoteJobRaw?.job, remoteJobRaw);
    const jobDetail = detailJobRaw?.id || detailJobRaw?.title
      ? normalizeJobForPortal(detailJobRaw)
      : fallbackJob;
    let savedCV = cachedCV;
    const savedCVAnalysis = unwrapPayload(safeResult(savedCVAnalysisResult));
    let cv = getCVArtifacts(detailRaw, { ...(savedCV || {}), analysis: savedCVAnalysis });
    if (cv.score === null && cv.uploadId) {
      try {
        const result = await getCVAnalysisResult(cv.uploadId);
        const analysis = unwrapPayload(result);
        savedCV = {
          ...(savedCV || {}),
          uploadId: cv.uploadId,
          analysisId: cv.analysisId || analysis.id,
          cvScore: scoreFrom(analysis.cv_score, analysis.cvScore, analysis.cv_match_score, analysis.cvMatchScore, analysis.score),
          score: scoreFrom(analysis.cv_score, analysis.cvScore, analysis.cv_match_score, analysis.cvMatchScore, analysis.score),
          analysis,
        };
        saveCVForJob(jobId, savedCV);
        cv = getCVArtifacts(detailRaw, savedCV);
      } catch {
        // Keep the existing CV upload artifact and show a processing message below.
      }
    }
    const iqFromDetail = normalizeIQResult(
      firstObject(detailRaw.iq_test, detailRaw.iq_result, detailRaw.test, detailRaw.iq),
      { jobId },
    );
    const iqFromHistory = unwrapList(safeResult(iqHistoryResult))
      .map((test, index) => normalizeIQResult(test, { testId: `history-${index}`, jobId }))
      .find((test) => String(test.jobId) === String(jobId) && test.score !== null);
    const iq = iqFromDetail.score !== null ? iqFromDetail : iqFromHistory || iqFromDetail;
    const localCombinedScore = cv.score !== null && cv.score !== undefined && iq.score !== null && iq.score !== undefined
      ? Math.round(cv.score * 0.6 + iq.score * 0.4)
      : null;
    const combinedScore = scoreFrom(
      detailRaw.combined_score,
      detailRaw.combinedScore,
      app.combined_score,
      app.combinedScore,
      detailRaw.overall_score,
      detailRaw.overallScore,
      detailRaw.overall_match,
      detailRaw.overallMatch,
      detailRaw.ai_score,
      detailRaw.aiScore,
      detailRaw.match_score,
      detailRaw.matchScore,
      detailRaw.score,
      localCombinedScore,
    );
    const data = {
      detail: {
        ...detailRaw,
        ...app,
        _raw: detailRaw,
      },
      job: jobDetail,
      cv,
      iq,
      combinedScore,
    };
    const hadDetailError = applicationResult.status === 'rejected';

    setInsight({
      app,
      job: fallbackJob,
      loading: false,
      error: hadDetailError ? 'Some application detail could not be loaded, so this view is showing available data.' : '',
      data,
    });
  };

  return (
    <div className="jobs-page">
      <div className="applications-hero">
        <div className="applications-hero-copy">
          <span className="applications-eyebrow">
            <i className="fas fa-paper-plane"></i>
            Application tracker
          </span>
          <h2>My Applications</h2>
          <p>
            {applicationsLoading
              ? 'Loading your submitted applications...'
              : 'Track progress, review status changes, and manage every role from one place.'}
          </p>
        </div>

        <div className="applications-hero-side">
          <div className="applications-stats">
            <div className="applications-stat">
              <span>Total</span>
              <strong>{applicationsLoading ? '-' : rows.length}</strong>
            </div>
            <div className="applications-stat">
              <span>Active</span>
              <strong>{applicationsLoading ? '-' : activeCount}</strong>
            </div>
            <div className="applications-stat">
              <span>Interviews</span>
              <strong>{applicationsLoading ? '-' : interviewCount}</strong>
            </div>
          </div>

          <div className="applications-actions">
            <button className="btn btn-secondary btn-sm" onClick={refreshApplications} disabled={applicationsLoading}>
              <i className="fas fa-rotate-right"></i> Refresh
            </button>
            <Link to="/saved-jobs" className="btn btn-secondary btn-sm">
              <i className="fas fa-bookmark"></i> Saved Jobs
            </Link>
            <Link to="/recommendations" className="btn btn-secondary btn-sm">
              <i className="fas fa-star"></i> Recommendations
            </Link>
            <Link to="/jobs" className="btn btn-primary btn-sm">
              <i className="fas fa-briefcase"></i> Browse Jobs
            </Link>
          </div>
        </div>
      </div>

      {applicationsError && (
        <div className="empty-state" style={{ marginBottom: '1rem' }}>
          <i className="fas fa-circle-exclamation"></i>
          <h3>Could not refresh applications</h3>
          <p>{applicationsError}</p>
          <button className="btn btn-primary btn-sm" onClick={refreshApplications}>
            Try again
          </button>
        </div>
      )}

      {applicationsLoading ? (
        <div className="empty-state">
          <i className="fas fa-spinner"></i>
          <h3>Loading applications</h3>
          <p>Fetching your latest application statuses.</p>
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-state">
          <i className="fas fa-paper-plane"></i>
          <h3>No applications yet</h3>
          <p>When you apply to a job, it will show up here.</p>
          <Link to="/jobs" className="btn btn-primary btn-sm">
            <i className="fas fa-briefcase"></i> Browse Jobs
          </Link>
        </div>
      ) : (
        <div className="leaderboard-card">
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Applied On</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ app, job }) => (
                <tr key={app.id || job.id}>
                  <td>
                    <div className="user-cell">
                      <div className="user-avatar-md" style={{ background: job.logoBg, color: job.logoColor }}>
                        {job.logo}
                      </div>
                      <div>
                        <p className="user-name">{job.title}</p>
                        <p className="user-role">{job.company} · {job.location}</p>
                      </div>
                    </div>
                  </td>
                  <td><span className="user-role">{formatDate(app.appliedAt)}</span></td>
                  <td>
                    <span className={`status-badge ${STATUS_CLASS[app.status] || 'status-process'}`}>
                      {app.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => openInsight(app, job)}
                    >
                      <i className="fas fa-eye"></i> View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {insight && (
        <ApplicationInsightModal
          insight={insight}
          onClose={() => setInsight(null)}
        />
      )}
    </div>
  );
};

export default Applications;
