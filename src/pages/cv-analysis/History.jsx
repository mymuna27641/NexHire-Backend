import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getCVReview } from '../../api/aiApi';
import { API_BASE_URL } from '../../api/client';
import {
  normalizeBackendAnalysis,
  unwrapAnalysisPayload,
} from '../../data/cv-analysis/apiAnalysis';
import { getDashboardCV, getLatestCVAnalysis } from '../../utils/cv-analysis/latestAnalysis';

const uploadRoute = () =>
  window.location.pathname.startsWith('/cv-') ? '/cv-upload' : '/upload';

const absolutizeFileUrl = (url = '') => {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;

  try {
    const apiOrigin = new URL(API_BASE_URL).origin;
    return new URL(url, `${apiOrigin}/`).toString();
  } catch {
    return url;
  }
};

const fileExtension = (review = {}) => {
  const source = `${review.fileName || ''} ${review.fileUrl || ''}`.toLowerCase();
  const match = source.match(/\.([a-z0-9]+)(?:[?#\s]|$)/);
  return match?.[1] || '';
};

const previewUrlFor = (review = {}) => {
  const absoluteUrl = absolutizeFileUrl(review.fileUrl);
  const ext = fileExtension(review);

  if (!absoluteUrl) return '';
  if (['doc', 'docx'].includes(ext)) {
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absoluteUrl)}`;
  }

  return absoluteUrl;
};

const canFrameDirectly = (review = {}) => {
  const ext = fileExtension(review);
  return ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext) || !ext;
};

const getSavedCVContext = (uploadId) => {
  const saved = [getLatestCVAnalysis(), getDashboardCV()].find(
    (item) => item?.uploadId && String(item.uploadId) === String(uploadId),
  );

  if (!saved) return null;

  return {
    uploadId,
    analysisId: saved.analysisId,
    fileName: saved.context?.fileName || saved.fileName,
    fileUrl: saved.context?.fileUrl || saved.fileUrl,
    role: saved.context?.role || saved.role,
    jobId: saved.context?.jobId || saved.jobId,
  };
};

const ReviewList = ({ empty, icon, tone, items }) => (
  <div className="cv-review-list">
    {items.length ? (
      items.map((item, index) => (
        <div className="cv-review-row" key={`${item}-${index}`}>
          <i className={`fas ${icon} ${tone}`}></i>
          <span>{item}</span>
        </div>
      ))
    ) : (
      <div className="mini-empty">
        <i className="fas fa-inbox"></i>
        <p>{empty}</p>
      </div>
    )}
  </div>
);

const UploadedCVPreview = ({ review }) => {
  const absoluteUrl = absolutizeFileUrl(review.fileUrl);
  const ext = fileExtension(review);
  const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext);
  const [blobPreview, setBlobPreview] = useState({ source: '', url: '' });
  const directPreviewUrl = previewUrlFor(review);
  const authenticatedPreviewUrl = blobPreview.source === absoluteUrl ? blobPreview.url : '';
  const previewUrl = authenticatedPreviewUrl || directPreviewUrl;
  const canPreview = Boolean(previewUrl);

  useEffect(() => {
    if (!absoluteUrl || !canFrameDirectly(review)) {
      return undefined;
    }

    let active = true;
    let objectUrl = '';
    const token = localStorage.getItem('accessToken');

    fetch(absoluteUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((response) => {
        if (!response.ok) throw new Error('Could not fetch uploaded CV.');
        return response.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobPreview({ source: absoluteUrl, url: objectUrl });
      })
      .catch(() => {
        // Direct iframe/image preview remains as the fallback.
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [absoluteUrl, review]);

  return (
    <section className="grid-card candidate-cv-preview-card">
      <div className="card-header">
        <h3><i className="fas fa-file-lines"></i> Uploaded CV</h3>
        {absoluteUrl && (
          <a className="btn btn-secondary btn-sm" href={absoluteUrl} target="_blank" rel="noreferrer">
            <i className="fas fa-up-right-from-square"></i> Open
          </a>
        )}
      </div>

      {canPreview ? (
        <div className="candidate-cv-preview-frame">
          {isImage ? (
            <img src={previewUrl} alt="Uploaded CV preview" />
          ) : (
            <iframe
              title="Uploaded CV preview"
              src={previewUrl}
              loading="lazy"
            />
          )}
        </div>
      ) : (
        <div className="candidate-cv-preview-empty">
          <i className="fas fa-file-circle-exclamation"></i>
          <h3>Preview unavailable</h3>
          <p>The upload was saved, but the file URL was not returned by the server.</p>
        </div>
      )}

      {absoluteUrl && !canFrameDirectly(review) && (
        <p className="candidate-cv-preview-note">
          <i className="fas fa-circle-info"></i>
          If the embedded document viewer cannot load this file, use Open to view it in a new tab.
        </p>
      )}
    </section>
  );
};

const CVReview = () => {
  const location = useLocation();
  const uploadId = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('uploadId') || location.state?.uploadId || '';
  }, [location.search, location.state]);
  const savedContext = useMemo(() => getSavedCVContext(uploadId), [uploadId]);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(Boolean(uploadId));
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      if (!active) return;

      if (!uploadId) {
        setLoading(false);
        setReview(null);
        setError('');
        return;
      }

      setLoading(true);
      setError('');

      try {
        const data = await getCVReview(uploadId);
        if (active) {
          setReview(
            normalizeBackendAnalysis(unwrapAnalysisPayload(data), savedContext || { uploadId }),
          );
        }
      } catch (err) {
        if (!active) return;

        if (savedContext?.uploadId) {
          setReview(normalizeBackendAnalysis({}, savedContext));
          setError('');
        } else {
          setError(err.message || 'Could not load CV review.');
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [savedContext, uploadId]);

  if (!uploadId || loading || error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">
          <i className={`fas ${loading ? 'fa-spinner' : error ? 'fa-circle-exclamation' : 'fa-clipboard-check'}`}></i>
        </div>
        <h2>{loading ? 'Loading CV review' : error ? 'Could not load CV review' : 'No CV review selected'}</h2>
        <p>
          {loading
            ? 'Fetching your CV review.'
            : error || 'Upload a CV to view your strengths and areas to improve.'}
        </p>
        <Link to={uploadRoute()} className="btn btn-primary">
          <i className="fas fa-cloud-arrow-up"></i> Upload a CV
        </Link>
      </div>
    );
  }

  return (
    <div className="analysis-page candidate-cv-review-page">
      <div className="candidate-review-heading">
        <h1>CV Review</h1>
        <p>Review of your uploaded resume.</p>
      </div>

      <section className="grid-card candidate-uploaded-cv-card">
        <div className="report-file">
          <div className="report-file-icon">
            <i className="fas fa-file-lines"></i>
          </div>
          <div>
            <h3>{review.fileName || 'Uploaded CV'}</h3>
            <p>{review.role || `Upload #${review.uploadId}`}</p>
          </div>
        </div>

        <div className="candidate-uploaded-cv-actions">
          <span className={`score-band band-${review.band?.tone || 'warning'}`}>
            {review.score !== null ? `${review.score}% CV Score` : 'Uploaded'}
          </span>
          {review.fileUrl ? (
            <a
              className="btn btn-primary btn-sm"
              href={absolutizeFileUrl(review.fileUrl)}
              target="_blank"
              rel="noreferrer"
            >
              <i className="fas fa-up-right-from-square"></i> Open Uploaded CV
            </a>
          ) : (
            <span className="candidate-cv-file-note">
              <i className="fas fa-circle-info"></i> File link unavailable
            </span>
          )}
        </div>
      </section>

      <UploadedCVPreview review={review} />

      <section className="grid-card candidate-review-card">
        <div className="card-header">
          <h3><i className="fas fa-thumbs-up"></i> Strengths</h3>
        </div>
        <ReviewList
          icon="fa-circle-check"
          tone="positive"
          items={review.strengths}
          empty="No strengths were returned."
        />
      </section>

      <section className="grid-card candidate-review-card">
        <div className="card-header">
          <h3><i className="fas fa-triangle-exclamation"></i> Areas to Improve</h3>
        </div>
        <ReviewList
          icon="fa-circle-arrow-up"
          tone="warning"
          items={review.weaknesses}
          empty="No improvement areas were returned."
        />
      </section>
    </div>
  );
};

export default CVReview;
