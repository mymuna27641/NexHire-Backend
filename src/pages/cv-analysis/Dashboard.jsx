import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCVReview } from '../../api/aiApi';
import {
  normalizeBackendAnalysis,
  unwrapAnalysisPayload,
} from '../../data/cv-analysis/apiAnalysis';
import { getLatestCVAnalysis } from '../../utils/cv-analysis/latestAnalysis';

const uploadRoute = () =>
  window.location.pathname.startsWith('/cv-') ? '/cv-upload' : '/upload';

const reviewRoute = (uploadId) => {
  const base = window.location.pathname.startsWith('/cv-') ? '/cv-review' : '/review';
  return uploadId ? `${base}?uploadId=${uploadId}` : base;
};

const Dashboard = () => {
  const [latest, setLatest] = useState(null);
  const [latestMeta, setLatestMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      const saved = getLatestCVAnalysis();

      if (!saved?.uploadId) {
        if (!active) return;
        setLatest(null);
        setLatestMeta(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const result = await getCVReview(saved.uploadId);
        if (!active) return;

        setLatest(normalizeBackendAnalysis(unwrapAnalysisPayload(result), saved.context));
        setLatestMeta(saved);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Could not load the latest CV review.');
        setLatest(null);
        setLatestMeta(saved);
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const emptyValue = loading ? '...' : 'No result';

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--primary)' }}><i className="fas fa-file-circle-check"></i></div>
          <div className="stat-content">
            <div className="stat-label">CV Review</div>
            <div className="stat-value-group">
              <div className={`stat-value ${latest || loading ? '' : 'is-empty'}`}>
                {loading ? '...' : latest ? 'Ready' : 'No review'}
              </div>
              {latest ? (
                <div className="stat-trend trend-up">
                  <i className="fas fa-circle-check"></i>
                  Uploaded
                </div>
              ) : (
                <Link to={uploadRoute()} className="stat-action">
                  <i className="fas fa-cloud-arrow-up"></i>
                  Upload CV
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--success)' }}><i className="fas fa-thumbs-up"></i></div>
          <div className="stat-content">
            <div className="stat-label">Strengths</div>
            <div className="stat-value-group">
              <div className={`stat-value ${latest || loading ? '' : 'is-empty'}`}>
                {loading ? '...' : latest ? latest.strengths.length : emptyValue}
              </div>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-box" style={{ color: 'var(--warning)' }}><i className="fas fa-triangle-exclamation"></i></div>
          <div className="stat-content">
            <div className="stat-label">Areas to Improve</div>
            <div className="stat-value-group">
              <div className={`stat-value ${latest || loading ? '' : 'is-empty'}`}>
                {loading ? '...' : latest ? latest.weaknesses.length : emptyValue}
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="dashboard-api-note">
          <i className="fas fa-circle-info"></i>
          <span>{error}</span>
        </div>
      )}

      {/* Hero CTA */}
      <div className="dash-hero">
        <div className="dash-hero-text">
          <h2>{latest ? 'Latest CV review is ready.' : 'Upload your CV for review.'}</h2>
          <p>
            {latest
              ? `${latest.fileName} is ready for ${latest.role}.`
              : 'Upload a CV for a selected job and view your strengths and areas to improve.'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {latestMeta?.uploadId && (
              <Link to={reviewRoute(latestMeta.uploadId)} className="btn dash-hero-btn">
                <i className="fas fa-clipboard-check"></i> CV Review
              </Link>
            )}
            <Link to={uploadRoute()} className="btn dash-hero-btn">
              <i className="fas fa-cloud-arrow-up"></i> {latest ? 'Submit New CV' : 'Submit CV'}
            </Link>
          </div>
        </div>
        <div className="dash-hero-art"><i className="fas fa-file-magnifying-glass"></i></div>
      </div>
    </>
  );
};

export default Dashboard;
