import { useRef, useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { analyzeCV, getIQHistory, uploadCV } from '../../api/aiApi';
import { listMyApplications } from '../../api/applicationsApi';
import { unwrapList } from '../../api/client';
import { CV_SCAN_STAGES } from '../../data/cv-analysis/apiAnalysis';
import { saveCVForJob, saveLatestCVAnalysis } from '../../utils/cv-analysis/latestAnalysis';

const ACCEPTED = ['.pdf', '.docx'];

const getReviewRoute = () =>
  window.location.pathname.startsWith('/cv-') ? '/cv-review' : '/review';

const normalizeApplicationOption = (application = {}) => ({
  id: application.job,
  title: application.job_title || `Job #${application.job}`,
  company: application.company_name || 'Unknown company',
});

const hasCompletedIQ = (tests = []) =>
  tests.some(
    (test) =>
      test.status === 'completed' ||
      (test.total_score !== null && test.total_score !== undefined),
  );

const extractUploadFileUrl = (upload = {}) =>
  upload.file ||
  upload.file_url ||
  upload.url ||
  upload.resume ||
  upload.resume_url ||
  upload.cv_file ||
  upload.cv_file_url ||
  upload.data?.file ||
  upload.data?.file_url ||
  upload.data?.url ||
  upload.data?.resume ||
  upload.data?.resume_url ||
  upload.data?.cv_file ||
  upload.data?.cv_file_url ||
  upload.cv_upload?.file ||
  upload.cv_upload?.file_url ||
  upload.data?.cv_upload?.file ||
  upload.data?.cv_upload?.file_url ||
  '';

const clampScore = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const normalized = number > 0 && number <= 1 ? number * 100 : number;
  return Math.max(0, Math.min(100, Math.round(normalized)));
};

const extractAnalysisPayload = (analysis = {}) =>
  analysis.data || analysis.result || analysis.analysis || analysis.cv_analysis || analysis;

const extractAnalysisScore = (analysis = {}) =>
  clampScore(
    analysis.cv_score ??
      analysis.cvScore ??
      analysis.cv_match_score ??
      analysis.cvMatchScore ??
      analysis.match_score ??
      analysis.matchScore ??
      analysis.score ??
      analysis.percentage,
  );

const Upload = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [checkingIQ, setCheckingIQ] = useState(true);
  const [completedIQ, setCompletedIQ] = useState(false);

  // Scanning animation state
  const [scanning, setScanning] = useState(false);
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      setLoadingJobs(true);
      try {
        const data = await listMyApplications();
        const params = new URLSearchParams(location.search);
        const routeJobId = params.get('jobId');
        let options = unwrapList(data)
          .map(normalizeApplicationOption)
          .filter((option) => option.id);
        if (routeJobId && !options.some((option) => String(option.id) === String(routeJobId))) {
          options = [
            {
              id: routeJobId,
              title: `Job #${routeJobId}`,
              company: 'Selected job',
            },
            ...options,
          ];
        }
        const routeOption = options.find((option) => String(option.id) === String(routeJobId));

        if (!active) return;

        setApplications(options);
        setSelectedJobId((current) => current || String(routeOption?.id || options[0]?.id || ''));
      } catch (err) {
        if (active) setError(err.message || 'Could not load your applications.');
      } finally {
        if (active) setLoadingJobs(false);
      }
    });

    return () => {
      active = false;
    };
  }, [location.search]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      setCheckingIQ(true);

      try {
        const history = await getIQHistory();
        if (active) setCompletedIQ(hasCompletedIQ(unwrapList(history)));
      } catch {
        if (active) setCompletedIQ(false);
      } finally {
        if (active) setCheckingIQ(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const validate = (f) => {
    if (!f) return false;
    const ext = '.' + f.name.split('.').pop().toLowerCase();
    if (!ACCEPTED.includes(ext)) {
      setError(`Unsupported file type. Use ${ACCEPTED.join(', ')}.`);
      return false;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError('File is larger than 5 MB.');
      return false;
    }
    setError('');
    return true;
  };

  const onFiles = (files) => {
    const f = files?.[0];
    if (validate(f)) setFile(f);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    onFiles(e.dataTransfer.files);
  };

  const continueToIQTest = () => {
    const query = selectedJobId ? `?jobId=${encodeURIComponent(selectedJobId)}` : '';
    navigate(`/tests${query}`);
  };

  const startScan = async () => {
    if (!file || scanning) return;
    if (!selectedJobId) {
      setError('Select a job before uploading a CV.');
      return;
    }
    if (!completedIQ) {
      setError('');
      return;
    }

    setScanning(true);
    setStage(0);
    setProgress(0);
    setError('');

    let p = 0;
    const progressTimer = setInterval(() => {
      p = Math.min(92, p + Math.random() * 6 + 2);
      setProgress(p);
    }, 120);

    const stageTimer = setInterval(() => {
      setStage((s) => Math.min(CV_SCAN_STAGES.length - 1, s + 1));
    }, 850);

    try {
      const selectedApplication = applications.find(
        (application) => String(application.id) === String(selectedJobId),
      );
      const upload = await uploadCV(selectedJobId, file);
      const uploadId = upload?.id || upload?.data?.id;
      const fileUrl = extractUploadFileUrl(upload);
      if (!uploadId) throw new Error('CV uploaded, but upload id was not returned.');

      const analysis = await analyzeCV(uploadId);
      const analysisPayload = extractAnalysisPayload(analysis);
      const analysisId =
        analysisPayload?.id ||
        analysisPayload?.analysisId ||
        analysisPayload?.cvAnalysisId ||
        analysis?.id ||
        analysis?.analysisId ||
        analysis?.cvAnalysisId ||
        analysis?.data?.id ||
        analysis?.result?.id;
      const analysisScore = extractAnalysisScore(analysisPayload);
      const context = {
        fileName: file.name,
        fileSize: `${(file.size / 1024).toFixed(0)} KB`,
        fileUrl,
        role: selectedApplication
          ? `${selectedApplication.title} at ${selectedApplication.company}`
          : `Job #${selectedJobId}`,
        jobId: selectedJobId,
      };
      const savedPayload = {
        uploadId,
        analysisId,
        fileName: file.name,
        fileSize: context.fileSize,
        fileUrl,
        jobId: selectedJobId,
        role: context.role,
        cvScore: analysisScore,
        score: analysisScore,
        analysis: analysisPayload,
        context,
      };
      saveLatestCVAnalysis(savedPayload);
      saveCVForJob(selectedJobId, savedPayload);

      setProgress(100);
      setStage(CV_SCAN_STAGES.length - 1);
      const params = new URLSearchParams({ uploadId: String(uploadId) });
      if (analysisId) params.set('analysisId', String(analysisId));
      setTimeout(() => {
        navigate(`${getReviewRoute()}?${params.toString()}`, {
          state: {
            analysis,
            uploadId,
            context,
          },
        });
      }, 450);
    } catch (err) {
      if (/complete.*iq/i.test(err.message || '')) {
        setCompletedIQ(false);
        setError('');
      } else {
        setError(err.message || 'CV submission failed.');
      }
      setScanning(false);
    } finally {
      clearInterval(progressTimer);
      clearInterval(stageTimer);
    }
  };

  const fileExt = file ? file.name.split('.').pop().toUpperCase() : '';

  return (
    <div className="upload-page">
      <div className="upload-grid">
        {/* Dropzone */}
        <div className="grid-card upload-card">
          <div
            className={`dropzone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => !file && inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED.join(',')}
              hidden
              onChange={(e) => onFiles(e.target.files)}
            />

            {!file ? (
              <>
                <div className="dropzone-icon">
                  <i className="fas fa-cloud-arrow-up"></i>
                </div>
                <h3>Drag & drop your resume</h3>
                <p>or <span className="link">browse files</span> from your computer</p>
                <div className="dropzone-formats">
                  {ACCEPTED.map((f) => <span key={f} className="format-chip">{f.replace('.', '').toUpperCase()}</span>)}
                </div>
                <p className="dropzone-hint">Max 5 MB · PDF or DOCX</p>
              </>
            ) : (
              <div className="file-preview">
                <div className="file-thumb">
                  <i className="fas fa-file-lines"></i>
                  <span className="file-ext">{fileExt}</span>
                </div>
                <div className="file-info">
                  <h4>{file.name}</h4>
                  <p>{(file.size / 1024).toFixed(0)} KB · Ready to submit</p>
                </div>
                <button
                  className="btn-icon-only file-remove"
                  onClick={(e) => { e.stopPropagation(); setFile(null); setError(''); }}
                  title="Remove file"
                >
                  <i className="fas fa-trash-can"></i>
                </button>
              </div>
            )}
          </div>

            {error && <p className="upload-error"><i className="fas fa-circle-exclamation"></i> {error}</p>}
          {!completedIQ && !checkingIQ && (
            <button type="button" className="application-prereq-note prereq-link-button" onClick={continueToIQTest}>
              <i className="fas fa-brain"></i> Continue to IQ Test
            </button>
          )}

          <div className="upload-controls">
            <div className="role-select-group">
              <label className="input-label">Target job</label>
              <select
                className="modern-select"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                disabled={loadingJobs || applications.length === 0}
              >
                {applications.length === 0 ? (
                  <option value="">Select a job first</option>
                ) : (
                  applications.map((application) => (
                    <option key={application.id} value={application.id}>
                      {application.title} - {application.company}
                    </option>
                  ))
                )}
              </select>
            </div>
            <button
              className="btn btn-primary analyze-btn"
              disabled={!file || scanning || !selectedJobId || checkingIQ || !completedIQ}
              onClick={startScan}
            >
              <i className="fas fa-wand-magic-sparkles"></i>{' '}
              {checkingIQ ? 'Checking...' : scanning ? 'Submitting...' : 'Submit CV'}
            </button>
          </div>
        </div>

        {/* Side info */}
        <div className="upload-side">
          <div className="grid-card info-card">
            <h3><i className="fas fa-circle-info"></i> What we check</h3>
            <ul className="check-list">
              <li><i className="fas fa-cloud-arrow-up"></i> CV upload for your candidate profile</li>
              <li><i className="fas fa-clipboard-check"></i> CV review after upload</li>
              <li><i className="fas fa-circle-check"></i> Strengths from your resume</li>
              <li><i className="fas fa-lightbulb"></i> Areas to improve</li>
            </ul>
          </div>
          <div className="grid-card tip-card">
            <div className="tip-icon"><i className="fas fa-lightbulb"></i></div>
            <h4>Before uploading</h4>
            <p>Complete one IQ test before submitting a CV.</p>
          </div>
        </div>
      </div>

      {/* Scanning overlay */}
      {scanning && (
        <div className="scan-overlay">
          <div className="scan-modal">
            <div className="scan-radar">
              <div className="radar-sweep"></div>
              <div className="radar-ring r1"></div>
              <div className="radar-ring r2"></div>
              <div className="radar-doc"><i className="fas fa-file-lines"></i></div>
            </div>
            <h3>Submitting your CV...</h3>
            <p className="scan-file">{file?.name}</p>

            <div className="scan-progress">
              <div className="scan-progress-fill" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="scan-percent">{Math.round(progress)}%</span>

            <ul className="scan-stages">
              {CV_SCAN_STAGES.map((s, i) => (
                <li key={s.label} className={i < stage ? 'done' : i === stage ? 'active' : ''}>
                  <span className="stage-icon">
                    <i className={`fas ${i < stage ? 'fa-check' : s.icon}`}></i>
                  </span>
                  {s.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default Upload;
