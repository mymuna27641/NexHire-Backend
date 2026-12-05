import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getIQHistory } from '../../api/aiApi';
import { listMyApplications } from '../../api/applicationsApi';
import { unwrapList } from '../../api/client';
import { getApplicantProfile } from '../../api/profileApi';
import { getDashboardCV, getLatestCVAnalysis } from '../../utils/cv-analysis/latestAnalysis';

const ReactECharts = lazy(() => import('echarts-for-react'));

const cvUploadRoute = '/cv-upload';
const cvReviewRoute = (uploadId) =>
  uploadId ? `/cv-review?uploadId=${uploadId}` : cvUploadRoute;

const scoreFromTest = (test = {}) => {
  const rawScore =
    test.total_score ??
    test.score ??
    test.percentage ??
    test.percent ??
    test.iq_score ??
    test.final_score;
  const score = Number(rawScore);
  if (!Number.isFinite(score)) return null;
  return Math.max(0, Math.min(100, Math.round(score > 0 && score <= 1 ? score * 100 : score)));
};

const dateFromTest = (test = {}) =>
  test.completed_at ||
  test.submitted_at ||
  test.created_at ||
  test.started_at ||
  test.updated_at ||
  test.date;

const normalizeIQTest = (test = {}, index) => {
  const dateValue = dateFromTest(test);
  const date = dateValue ? new Date(dateValue) : null;
  const hasValidDate = date && !Number.isNaN(date.getTime());
  const jobId = typeof test.job === 'object' ? test.job?.id : test.job || test.job_id;

  return {
    id: test.id || test.test_id || test.iq_test_id || `${jobId || 'test'}-${dateValue || index}`,
    title:
      test.job_title ||
      test.title ||
      test.job?.title ||
      test.job_name ||
      (jobId ? `Job #${jobId}` : `IQ Test #${index + 1}`),
    company: test.company_name || test.job?.company_name || test.company || '',
    score: scoreFromTest(test),
    status: test.status || (scoreFromTest(test) !== null ? 'completed' : 'taken'),
    dateLabel: hasValidDate
      ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : '-',
    timeLabel: hasValidDate
      ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      : '-',
    sortTime: hasValidDate ? date.getTime() : 0,
  };
};

function ChartLoader() {
  return (
    <div className="muted" style={{ height: '100%', display: 'grid', placeItems: 'center', fontSize: 13 }}>
      Loading chart...
    </div>
  );
}

const Dashboard = () => {
  const [stats, setStats] = useState({
    iqScore: null,
    hasResume: false,
    assessments: 0,
    applications: 0,
    profileStrength: 0,
  });
  const [latestResume, setLatestResume] = useState(null);
  const [iqHistory, setIqHistory] = useState([]);
  const [showAssessmentHistory, setShowAssessmentHistory] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      const savedResume = getLatestCVAnalysis() || getDashboardCV();
      const [applicationsData, iqData, profileData] = await Promise.all([
        listMyApplications().catch(() => ({ results: [] })),
        getIQHistory().catch(() => []),
        getApplicantProfile().catch(() => null),
      ]);

      if (!active) return;

      const applications = unwrapList(applicationsData);
      const iqTests = unwrapList(iqData)
        .map(normalizeIQTest)
        .sort((a, b) => b.sortTime - a.sortTime);
      const scoredIq = iqTests.filter((test) => test.score !== null);
      const avgIq = scoredIq.length
        ? Math.round(
            scoredIq.reduce((sum, test) => sum + test.score, 0) / scoredIq.length,
          )
        : null;
      const profileFields = [
        profileData?.headline,
        profileData?.bio,
        profileData?.skills?.length,
        profileData?.desired_role,
        profileData?.location,
      ].filter(Boolean).length;
      const resume = savedResume?.uploadId
        ? {
            uploadId: savedResume.uploadId,
            fileName: savedResume.context?.fileName || savedResume.fileName || 'Uploaded CV',
            fileUrl: savedResume.context?.fileUrl || savedResume.fileUrl || '',
            role: savedResume.context?.role || savedResume.role || 'Latest upload',
          }
        : null;

      setStats({
        iqScore: avgIq,
        hasResume: Boolean(resume),
        assessments: scoredIq.length,
        applications: applications.length,
        profileStrength: Math.round((profileFields / 5) * 100),
      });
      setLatestResume(resume);
      setIqHistory(iqTests);
    });

    return () => {
      active = false;
    };
  }, []);

  const chartOptions = useMemo(() => {
    const rows = iqHistory
      .filter((test) => test.score !== null)
      .sort((a, b) => a.sortTime - b.sortTime)
      .slice(-7);

    return {
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: rows.map((test) => test.dateLabel || test.title),
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
      },
      series: [
        {
          data: rows.map((test) => test.score),
          type: 'line',
          smooth: true,
          itemStyle: { color: '#8aacef' },
          areaStyle: { color: 'rgba(138, 172, 239, 0.1)' },
        },
      ],
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
    };
  }, [iqHistory]);

  const bestIqScore = iqHistory
    .map((test) => test.score)
    .filter((score) => score !== null)
    .reduce((best, score) => Math.max(best, score), 0);

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--primary)' }}>
            <i className="fas fa-brain"></i>
          </div>
          <div className="stat-content">
              <div className="stat-label">IQ Score</div>
              <div className="stat-value-group">
              <div className="stat-value">{stats.iqScore ?? '-'}</div>
              <div className="stat-trend trend-up">
                <i className="fas fa-caret-up"></i> Live
              </div>
            </div>
          </div>
        </div>
        <Link
          to={cvReviewRoute(latestResume?.uploadId)}
          className="stat-card stat-card-clickable"
        >
          <div className="stat-icon-box" style={{ color: 'var(--accent)' }}>
            <i className="fas fa-file-alt"></i>
          </div>
          <div className="stat-content">
              <div className="stat-label">CV Review</div>
              <div className="stat-value-group">
              <div className="stat-value">{stats.hasResume ? 'Ready' : '-'}</div>
              <div className="stat-trend trend-up">
                <i className={`fas ${latestResume ? 'fa-circle-check' : 'fa-cloud-arrow-up'}`}></i>
                {latestResume ? 'Uploaded' : 'Upload'}
              </div>
            </div>
          </div>
          <i className="fas fa-chevron-right stat-card-cue"></i>
        </Link>
        <button
          type="button"
          className="stat-card stat-card-clickable"
          onClick={() => setShowAssessmentHistory(true)}
        >
          <div className="stat-icon-box" style={{ color: 'var(--warning)' }}>
            <i className="fas fa-tasks"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Assessments</div>
            <div className="stat-value-group">
              <div className="stat-value">{stats.assessments}</div>
            </div>
          </div>
          <i className="fas fa-chevron-right stat-card-cue"></i>
        </button>
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--danger)' }}>
            <i className="fas fa-video"></i>
          </div>
          <div className="stat-content">
            <div className="stat-label">Applications</div>
            <div className="stat-value-group">
              <div className="stat-value">{stats.applications}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="shortcuts-grid">
        <Link
          to={cvReviewRoute(latestResume?.uploadId)}
          className={`shortcut-card resume-shortcut ${latestResume ? 'has-resume' : ''}`}
        >
          <i className={`fas ${latestResume ? 'fa-file-circle-check' : 'fa-user-edit'}`}></i>
          <span>{latestResume ? latestResume.fileName : 'CV Review'}</span>
          <small>
            {latestResume
              ? 'View strengths and areas to improve'
              : 'Upload CV'}
          </small>
        </Link>
        <div className="shortcut-card">
          <i className="fas fa-briefcase"></i>
          <span>Career</span>
        </div>
        <div className="shortcut-card">
          <i className="fas fa-comments"></i>
          <span>Interview</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="grid-card">
          <div className="card-header">
            <h3>IQ Score Trend</h3>
            <select className="modern-select">
              <option>Recent Tests</option>
            </select>
          </div>
          <div style={{ width: '100%', height: '320px' }}>
            {stats.assessments === 0 ? (
              <div className="muted" style={{ height: '100%', display: 'grid', placeItems: 'center', fontSize: 13 }}>
                Complete an IQ test to see your score trend.
              </div>
            ) : (
              <Suspense fallback={<ChartLoader />}>
                <ReactECharts option={chartOptions} style={{ height: '100%', width: '100%' }} />
              </Suspense>
            )}
          </div>
        </div>

        <div className="grid-card">
          <div className="card-header">
            <h3>Assessment Summary</h3>
          </div>
          <div className="ranking-list">
            <div className="ranking-item">
              <div className="rank-num">{stats.assessments}</div>
              <div className="rank-details">
                <p className="rank-name">Completed Tests</p>
                <p className="rank-meta">From backend IQ history</p>
              </div>
              <div className="rank-score">{stats.assessments}</div>
            </div>
            <div className="ranking-item">
              <div className="rank-num">{bestIqScore || '-'}</div>
              <div className="rank-details">
                <p className="rank-name">Best IQ Score</p>
                <p className="rank-meta">Highest recorded result</p>
              </div>
              <div className="rank-score">{bestIqScore ? `${bestIqScore}%` : '-'}</div>
            </div>
          </div>
          <div className="progress-section" style={{ marginTop: '1.5rem' }}>
            <div className="progress-info" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Profile Strength</span>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>{stats.profileStrength}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${stats.profileStrength}%` }}></div>
            </div>
          </div>
        </div>
      </div>

      {showAssessmentHistory && (
        <div className="modal-overlay active" onClick={() => setShowAssessmentHistory(false)}>
          <div className="modal-container assessment-history-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Assessment History</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                  All IQ tests you have taken with score, date, and time.
                </p>
              </div>
              <button
                type="button"
                className="btn-icon-only"
                onClick={() => setShowAssessmentHistory(false)}
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="modal-body">
              {iqHistory.length === 0 ? (
                <div className="assessment-history-empty">
                  <i className="fas fa-brain"></i>
                  <h3>No IQ tests yet</h3>
                  <p>Once you complete a job IQ test, the score and timestamp will appear here.</p>
                </div>
              ) : (
                <div className="assessment-history-table-wrap">
                  <table className="leaderboard-table assessment-history-table">
                    <thead>
                      <tr>
                        <th>Test</th>
                        <th>IQ Score</th>
                        <th>Date</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {iqHistory.map((test) => (
                        <tr key={test.id}>
                          <td>
                            <div className="assessment-test-cell">
                              <strong>{test.title}</strong>
                              {test.company && <span>{test.company}</span>}
                            </div>
                          </td>
                          <td>
                            <span className="assessment-score-pill">
                              {test.score !== null ? `${test.score}%` : '-'}
                            </span>
                          </td>
                          <td>{test.dateLabel}</td>
                          <td>{test.timeLabel}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Dashboard;
