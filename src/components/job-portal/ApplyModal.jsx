import { useEffect, useMemo, useRef, useState } from 'react';
import { analyzeCV, getIQHistory, startIQTest, submitIQTest, uploadCV } from '../../api/aiApi';
import { isDemoSession } from '../../auth/demoAuth';
import { unwrapList } from '../../api/client';
import { useJobs } from '../../context/job-portal/JobsContext';
import {
  getCVForJob,
  getDashboardCV,
  getLatestCVAnalysis,
  saveCVForJob,
  saveDashboardCV,
  saveLatestCVAnalysis,
} from '../../utils/cv-analysis/latestAnalysis';
import {
  clampIQScore as clampScore,
  createDemoIQResult,
  createDemoIQTest,
  extractStartedIQTest,
  isCompletedIQ,
  normalizeIQResult,
} from '../../utils/iqTest';

const ACCEPTED_CV_TYPES = ['.pdf', '.docx'];
const MAX_CV_SIZE = 5 * 1024 * 1024;

const APPLY_STEPS = [
  { key: 'iq', label: 'IQ Test', icon: 'fa-brain' },
  { key: 'cv', label: 'CV Upload', icon: 'fa-file-arrow-up' },
  { key: 'apply', label: 'Apply', icon: 'fa-paper-plane' },
];

const CV_UPLOAD_STAGES = ['Uploading CV', 'Saving to profile', 'Finalizing submission'];
const extractUploadId = (upload = {}) =>
  upload.id ||
  upload.upload_id ||
  upload.cv_upload_id ||
  upload.data?.id ||
  upload.data?.upload_id ||
  upload.data?.cv_upload_id ||
  upload.cv_upload?.id ||
  upload.data?.cv_upload?.id;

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

const fileNameFromUrl = (url = '') => {
  if (!url) return '';

  try {
    const pathname = new URL(url, window.location.origin).pathname;
    return decodeURIComponent(pathname.split('/').filter(Boolean).pop() || '');
  } catch {
    return decodeURIComponent(String(url).split(/[\\/]/).filter(Boolean).pop() || '');
  }
};

const extractUploadFileName = (upload = {}, fallback = '') =>
  upload.file_name ||
  upload.fileName ||
  upload.name ||
  upload.data?.file_name ||
  upload.data?.fileName ||
  upload.cv_upload?.file_name ||
  upload.data?.cv_upload?.file_name ||
  fileNameFromUrl(extractUploadFileUrl(upload)) ||
  fallback;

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

const savedCVForJob = (jobId) => {
  const saved = getCVForJob(jobId);
  if (saved) return saved;

  const legacySaved = [getLatestCVAnalysis(), getDashboardCV()].find(
    (item) => item?.context?.jobId && String(item.context.jobId) === String(jobId),
  );

  if (legacySaved) saveCVForJob(jobId, legacySaved);
  return legacySaved || null;
};

const cvUploadFromSaved = (saved = {}) => {
  const uploadId = saved.uploadId || saved.id || saved.cv_upload_id || saved.upload_id;
  if (!uploadId) return null;

  const context = saved.context || {};
  return {
    uploadId,
    analysisId: saved.analysisId || saved.analysis_id || '',
    fileUrl: context.fileUrl || saved.fileUrl || '',
    fileName: context.fileName || saved.fileName || 'Uploaded CV',
    fileSize: context.fileSize || saved.fileSize || 'Previously',
  };
};

const ApplyModal = ({ job, onClose }) => {
  const inputRef = useRef(null);
  const { applyToJob } = useJobs();

  const [currentStep, setCurrentStep] = useState('iq');
  const [form, setForm] = useState({
    coverLetter: '',
    strongestSkills: '',
    learningFocus: '',
    expectedSalary: '',
  });
  const [checkingHistory, setCheckingHistory] = useState(false);
  const [iqError, setIqError] = useState('');
  const [startingTest, setStartingTest] = useState(false);
  const [submittingTest, setSubmittingTest] = useState(false);
  const [testId, setTestId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [iqResult, setIqResult] = useState(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [cvError, setCvError] = useState('');
  const [cvUploading, setCvUploading] = useState(false);
  const [cvStage, setCvStage] = useState(0);
  const [cvProgress, setCvProgress] = useState(0);
  const [cvUpload, setCvUpload] = useState(null);
  const [applicationError, setApplicationError] = useState('');
  const [applicationSubmitting, setApplicationSubmitting] = useState(false);
  const [applicationSubmitted, setApplicationSubmitted] = useState(false);

  const answeredCount = useMemo(
    () => questions.filter((question) => answers[question.id]).length,
    [answers, questions],
  );
  const unansweredCount = questions.length - answeredCount;
  const activeQuestion = questions[currentQuestionIndex];
  const completedCount = [iqResult, cvUpload, applicationSubmitted].filter(Boolean).length;
  const progressPercent = Math.round((completedCount / APPLY_STEPS.length) * 100);
  const currentStepIndex = APPLY_STEPS.findIndex((step) => step.key === currentStep);
  const fileExt = file ? file.name.split('.').pop().toUpperCase() : '';
  const cvBusy = cvUploading;

  useEffect(() => {
    if (!job?.id) return;

    let active = true;

    Promise.resolve().then(async () => {
      setCheckingHistory(true);
      try {
        const history = await getIQHistory();
        if (!active) return;

        const completed = unwrapList(history)
          .map((test, index) => normalizeIQResult(test, { testId: `history-${index}` }))
          .find((test) => String(test.jobId) === String(job.id) && isCompletedIQ(test));

        if (completed) setIqResult(completed);
      } catch {
        if (active) setIqResult(null);
      } finally {
        if (active) setCheckingHistory(false);
      }
    });

    return () => {
      active = false;
    };
  }, [job?.id]);

  useEffect(() => {
    if (!job?.id) return;

    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;

      const restoredUpload = cvUploadFromSaved(savedCVForJob(job.id));
      setCvUpload(restoredUpload);
      setFile(null);
      setCvError('');
      setCvProgress(restoredUpload ? 100 : 0);
      setCvStage(restoredUpload ? CV_UPLOAD_STAGES.length - 1 : 0);
    });

    return () => {
      active = false;
    };
  }, [job?.id]);

  if (!job) return null;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const candidateNote = () => {
    const main = form.coverLetter.trim();
    const skills = form.strongestSkills.trim();
    const learning = form.learningFocus.trim();
    const sections = [main];

    if (skills) sections.push(`Strongest skills:\n${skills}`);
    if (learning) sections.push(`Currently learning or improving:\n${learning}`);

    return sections.filter(Boolean).join('\n\n');
  };

  const canOpenStep = (index) => {
    if (index === 0) return true;
    if (index === 1) return Boolean(iqResult);
    if (index === 2) return Boolean(cvUpload);
    return false;
  };

  const goToStep = (step, index) => {
    if (canOpenStep(index)) {
      setCurrentStep(step.key);
      setIqError('');
      setCvError('');
      setApplicationError('');
    }
  };

  const startInlineIQTest = async () => {
    if (!job.id) {
      setIqError('This job is missing required details.');
      return;
    }

    setStartingTest(true);
    setIqError('');
    setQuestions([]);
    setAnswers({});
    setTestId(null);
    setCurrentQuestionIndex(0);

    try {
      const started = isDemoSession()
        ? createDemoIQTest(job.id)
        : extractStartedIQTest(await startIQTest(job.id));

      if (!started.testId) throw new Error('The IQ test response did not include a test id.');
      if (!started.questions.length) throw new Error('No questions were returned for this IQ test.');

      setTestId(started.testId);
      setQuestions(started.questions);
    } catch (error) {
      const message = error.message || '';
      if (/already completed/i.test(error.message || '')) {
        try {
          const history = await getIQHistory();
          const completed = unwrapList(history)
            .map((test, index) => normalizeIQResult(test, { testId: `history-${index}` }))
            .find((test) => String(test.jobId) === String(job.id) && isCompletedIQ(test));
          if (completed) {
            setIqResult(completed);
            return;
          }
        } catch {
          // Fall through to the normal error message.
        }
      }

      setIqError(message || 'Could not start the IQ test.');
    } finally {
      setStartingTest(false);
    }
  };

  const submitInlineIQTest = async () => {
    if (!testId || submittingTest || unansweredCount > 0) return;

    setSubmittingTest(true);
    setIqError('');

    const answerPayload = questions.map((question) => ({
      question_id: question.id,
      selected_answer: answers[question.id],
    }));

    try {
      const nextResult = isDemoSession()
        ? createDemoIQResult({ answers, jobId: job.id, testId })
        : {
            ...normalizeIQResult(await submitIQTest(testId, answerPayload), { testId, jobId: job.id }),
            answersSubmitted: answerPayload.length,
            totalQuestions: questions.length,
          };

      setIqResult(nextResult);
      setQuestions([]);
      setAnswers({});
      setTestId(null);
    } catch (error) {
      setIqError(error.message || 'Could not submit IQ test answers.');
    } finally {
      setSubmittingTest(false);
    }
  };

  const validateCV = (selectedFile) => {
    if (!selectedFile) return false;
    const ext = `.${selectedFile.name.split('.').pop().toLowerCase()}`;

    if (!ACCEPTED_CV_TYPES.includes(ext)) {
      setCvError(`Unsupported file type. Use ${ACCEPTED_CV_TYPES.join(', ')}.`);
      return false;
    }

    if (selectedFile.size > MAX_CV_SIZE) {
      setCvError('File is larger than 5 MB.');
      return false;
    }

    setCvError('');
    return true;
  };

  const onFiles = (files) => {
    const selectedFile = files?.[0];
    if (validateCV(selectedFile)) setFile(selectedFile);
  };

  const finalizeCVUpload = async (upload, metadata = {}) => {
      const uploadId = extractUploadId(upload);
      const fileUrl = extractUploadFileUrl(upload);
      if (!uploadId) throw new Error('CV uploaded, but upload id was not returned.');

      const analysis = await analyzeCV(uploadId);
      const analysisPayload = extractAnalysisPayload(analysis);
      const analysisId =
        analysisPayload?.id ||
        analysisPayload?.analysisId ||
        analysisPayload?.cvAnalysisId ||
        analysis.id ||
        analysis.analysisId ||
        analysis.cvAnalysisId ||
        analysis.data?.id ||
        analysis.result?.id ||
        '';
      const analysisScore = extractAnalysisScore(analysisPayload);
      const fileName = metadata.fileName || extractUploadFileName(upload, 'Saved CV');
      const fileSize = metadata.fileSize || 'Saved CV';
      const context = {
        fileName,
        fileSize,
        fileUrl,
        role: `${job.title} at ${job.company}`,
        jobId: job.id,
      };
      const savedPayload = {
        uploadId,
        analysisId,
        fileName,
        fileSize: context.fileSize,
        fileUrl,
        jobId: job.id,
        role: context.role,
        cvScore: analysisScore,
        score: analysisScore,
        analysis: analysisPayload,
        context,
      };

      saveLatestCVAnalysis(savedPayload);
      saveDashboardCV(savedPayload);
      saveCVForJob(job.id, savedPayload);

      setCvProgress(100);
      setCvStage(CV_UPLOAD_STAGES.length - 1);
      setCvUpload({
        uploadId,
        analysisId,
        fileUrl,
        fileName,
        fileSize: context.fileSize,
      });
  };

  const uploadCandidateCV = async () => {
    if (!iqResult) {
      setCvError('Complete the IQ test before uploading your CV.');
      return;
    }

    if (!file || cvBusy) return;

    setCvUploading(true);
    setCvError('');
    setCvStage(0);
    setCvProgress(0);

    let progress = 0;
    const progressTimer = setInterval(() => {
      progress = Math.min(92, progress + Math.random() * 7 + 3);
      setCvProgress(progress);
    }, 140);
    const stageTimer = setInterval(() => {
      setCvStage((stage) => Math.min(CV_UPLOAD_STAGES.length - 1, stage + 1));
    }, 850);

    try {
      const upload = await uploadCV(job.id, file);
      await finalizeCVUpload(upload, {
        fileName: file.name,
        fileSize: `${(file.size / 1024).toFixed(0)} KB`,
      });
    } catch (error) {
      setCvError(error.message || 'CV upload failed.');
    } finally {
      clearInterval(progressTimer);
      clearInterval(stageTimer);
      setCvUploading(false);
    }
  };

  const submitApplication = async (e) => {
    e.preventDefault();
    setApplicationError('');

    if (!iqResult) {
      setApplicationError('Complete the IQ test before submitting.');
      setCurrentStep('iq');
      return;
    }

    if (!cvUpload) {
      setApplicationError('Upload your CV before submitting.');
      setCurrentStep('cv');
      return;
    }

    setApplicationSubmitting(true);

    try {
      await applyToJob(job.id, {
        coverLetter: candidateNote(),
        expectedSalary: form.expectedSalary,
      });
      setApplicationSubmitted(true);
      setCurrentStep('apply');
    } catch (error) {
      setApplicationError(error.message || 'Could not submit this application.');
    } finally {
      setApplicationSubmitting(false);
    }
  };

  const renderProgress = () => (
    <div className="apply-progress-panel">
      <div className="apply-progress-summary">
        <span>{progressPercent}% complete</span>
        <strong>{completedCount} of {APPLY_STEPS.length} steps</strong>
      </div>
      <div className="apply-progress-track" aria-label="Application progress">
        <div className="apply-progress-fill" style={{ width: `${progressPercent}%` }}></div>
      </div>
      <div className="apply-stepper">
        {APPLY_STEPS.map((step, index) => {
          const complete =
            (step.key === 'iq' && iqResult) ||
            (step.key === 'cv' && cvUpload) ||
            (step.key === 'apply' && applicationSubmitted);
          const active = index === currentStepIndex;
          const locked = !canOpenStep(index);

          return (
            <button
              key={step.key}
              type="button"
              className={`apply-step-node ${active ? 'active' : ''} ${complete ? 'complete' : ''}`}
              disabled={locked}
              onClick={() => goToStep(step, index)}
            >
              <span>
                <i className={`fas ${complete ? 'fa-check' : step.icon}`}></i>
              </span>
              <strong>Step {String(index + 1).padStart(2, '0')}</strong>
              <small>{step.label}</small>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderIQStep = () => {
    if (checkingHistory) {
      return (
        <div className="apply-inline-state">
          <i className="fas fa-spinner"></i>
          <h3>Checking IQ test status</h3>
          <p>We are checking whether you already completed this step.</p>
        </div>
      );
    }

    if (iqResult) {
      return (
        <div className="apply-result-panel">
          <div className="apply-result-icon">
            <i className="fas fa-trophy"></i>
          </div>
          <h3>IQ test complete</h3>
          <p>Your score has been recorded for this application.</p>
          <div className="apply-score-pill">{iqResult.score ?? '-'}%</div>
          <button type="button" className="btn btn-primary" onClick={() => setCurrentStep('cv')}>
            Continue
          </button>
        </div>
      );
    }

    if (questions.length && activeQuestion) {
      const questionProgress = Math.round(((currentQuestionIndex + 1) / questions.length) * 100);

      return (
        <div className="apply-iq-workspace">
          <div className="apply-question-topline">
            <div>
              <strong>Question {currentQuestionIndex + 1} of {questions.length}</strong>
              <span>{answeredCount}/{questions.length} answered</span>
            </div>
            <span className="apply-difficulty-chip">{activeQuestion.difficulty}</span>
          </div>
          <div className="apply-question-progress">
            <div style={{ width: `${questionProgress}%` }}></div>
          </div>

          <div className="apply-question-card">
            <p>{activeQuestion.text}</p>
            <div className="apply-options-stack">
              {activeQuestion.options.map((option) => (
                <button
                  key={option.letter}
                  type="button"
                  className={`apply-option ${answers[activeQuestion.id] === option.letter ? 'selected' : ''}`}
                  onClick={() => setAnswers((current) => ({ ...current, [activeQuestion.id]: option.letter }))}
                >
                  <span>{option.letter}</span>
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {iqError && (
            <p className="upload-error">
              <i className="fas fa-circle-exclamation"></i> {iqError}
            </p>
          )}

          <div className="apply-inline-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentQuestionIndex === 0 || submittingTest}
              onClick={() => setCurrentQuestionIndex((current) => current - 1)}
            >
              <i className="fas fa-arrow-left"></i> Back
            </button>
            {currentQuestionIndex < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={submittingTest}
                onClick={() => setCurrentQuestionIndex((current) => current + 1)}
              >
                Next <i className="fas fa-arrow-right"></i>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={submittingTest || unansweredCount > 0}
                onClick={submitInlineIQTest}
              >
                <i className="fas fa-check"></i>{' '}
                {submittingTest ? 'Submitting...' : unansweredCount > 0 ? `${unansweredCount} unanswered` : 'Submit Test'}
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="apply-step-card">
        <div className="apply-step-hero-icon">
          <i className="fas fa-brain"></i>
        </div>
        <h3>Take the IQ test</h3>
        <p>Start the assessment here. You will stay in this application flow from start to finish.</p>
        {iqError && (
          <p className="upload-error">
            <i className="fas fa-circle-exclamation"></i> {iqError}
          </p>
        )}
        <button type="button" className="btn btn-primary" disabled={startingTest} onClick={startInlineIQTest}>
          <i className="fas fa-brain"></i> {startingTest ? 'Starting...' : 'Start IQ Test'}
        </button>
      </div>
    );
  };

  const renderCVStep = () => {
    if (!iqResult) {
      return (
        <div className="apply-inline-state">
          <i className="fas fa-lock"></i>
          <h3>Complete the IQ test first</h3>
          <p>The CV upload unlocks after your score is recorded.</p>
        </div>
      );
    }

    if (cvUpload) {
      return (
        <div className="apply-result-panel">
          <div className="apply-result-icon">
            <i className="fas fa-file-circle-check"></i>
          </div>
          <h3>CV uploaded successfully</h3>
          <p>Your CV is saved to your candidate profile.</p>
          <div className="resume-attach apply-uploaded-file">
            <i className="fas fa-file-lines"></i>
            <div>
              <strong>{cvUpload.fileName}</strong>
              <span>{cvUpload.fileSize} uploaded</span>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setCurrentStep('apply')}>
            Continue to Apply
          </button>
        </div>
      );
    }

    return (
      <div className="apply-cv-workspace">
        <div
          className={`apply-dropzone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onFiles(e.dataTransfer.files);
          }}
          onClick={() => !file && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_CV_TYPES.join(',')}
            hidden
            onChange={(e) => onFiles(e.target.files)}
          />
          {!file ? (
            <>
              <div className="apply-step-hero-icon">
                <i className="fas fa-file-arrow-up"></i>
              </div>
              <h3>Upload your CV</h3>
              <p>Drag and drop your resume or browse files from your computer.</p>
              <div className="apply-file-types">
                {ACCEPTED_CV_TYPES.map((type) => (
                  <span key={type}>{type.replace('.', '').toUpperCase()}</span>
                ))}
              </div>
              <small>Max 5 MB</small>
            </>
          ) : (
            <div className="file-preview apply-file-preview">
              <div className="file-thumb">
                <i className="fas fa-file-lines"></i>
                <span className="file-ext">{fileExt}</span>
              </div>
              <div className="file-info">
                <h4>{file.name}</h4>
                <p>{(file.size / 1024).toFixed(0)} KB ready to upload</p>
              </div>
              <button
                type="button"
                className="btn-icon-only file-remove"
                onClick={(e) => {
                  e.stopPropagation();
                  setFile(null);
                  setCvError('');
                }}
                title="Remove file"
              >
                <i className="fas fa-trash-can"></i>
              </button>
            </div>
          )}
        </div>

        {cvError && (
          <p className="upload-error">
            <i className="fas fa-circle-exclamation"></i> {cvError}
          </p>
        )}

        {cvBusy && (
          <div className="apply-cv-upload-status">
            <div className="apply-cv-upload-row">
              <strong>{CV_UPLOAD_STAGES[cvStage]}</strong>
              <span>{Math.round(cvProgress)}%</span>
            </div>
            <div className="apply-question-progress">
              <div style={{ width: `${cvProgress}%` }}></div>
            </div>
          </div>
        )}

        <div className="apply-inline-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setCurrentStep('iq')}>
            <i className="fas fa-arrow-left"></i> Back
          </button>
          <button type="button" className="btn btn-primary" disabled={!file || cvBusy} onClick={uploadCandidateCV}>
            <i className="fas fa-cloud-arrow-up"></i> {cvUploading ? 'Uploading...' : 'Upload CV'}
          </button>
        </div>
      </div>
    );
  };

  const renderApplyStep = () => {
    if (!cvUpload) {
      return (
        <div className="apply-inline-state">
          <i className="fas fa-lock"></i>
          <h3>Upload your CV first</h3>
          <p>The final application button unlocks once your CV is saved.</p>
        </div>
      );
    }

    if (applicationSubmitted) {
      return (
        <div className="apply-result-panel">
          <div className="success-check">
            <i className="fas fa-check"></i>
          </div>
          <h3>Application submitted</h3>
          <p>Your application for {job.title} has been sent.</p>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      );
    }

    return (
      <form className="apply-final-form" onSubmit={submitApplication}>
        <div className="apply-ready-summary">
          <div>
            <i className="fas fa-circle-check"></i>
            <span>IQ score recorded</span>
          </div>
          <div>
            <i className="fas fa-circle-check"></i>
            <span>CV uploaded</span>
          </div>
        </div>

        <div className="modal-form-group">
          <label>Why are you a good fit for this role?</label>
          <p className="modal-field-helper">
            Briefly describe your frontend skills, projects, and why you want to join this company.
          </p>
          <textarea
            name="coverLetter"
            value={form.coverLetter}
            onChange={handleChange}
            rows={5}
            placeholder="Example: I have experience with HTML, CSS, JavaScript, React, and responsive web design. I enjoy building clean, user-friendly websites and converting UI designs into functional pages."
          />
        </div>

        <div className="modal-form-group">
          <label>
            What are your strongest skills?{' '}
            <span className="modal-optional-label">(optional)</span>
          </label>
          <textarea
            name="strongestSkills"
            value={form.strongestSkills}
            onChange={handleChange}
            rows={3}
            placeholder="Example: HTML, CSS, JavaScript, React, responsive design, Tailwind CSS, Figma to HTML."
          />
        </div>

        <div className="modal-form-group">
          <label>
            What are you currently learning or improving?{' '}
            <span className="modal-optional-label">(optional)</span>
          </label>
          <textarea
            name="learningFocus"
            value={form.learningFocus}
            onChange={handleChange}
            rows={3}
            placeholder="Example: I am currently improving my React.js skills, API integration, and writing cleaner reusable components."
          />
        </div>

        <div className="modal-form-group">
          <label>
            Expected Salary <span className="modal-optional-label">(optional)</span>
          </label>
          <input
            type="number"
            name="expectedSalary"
            value={form.expectedSalary}
            onChange={handleChange}
            placeholder="95000"
            min="0"
          />
        </div>

        {applicationError && (
          <p className="upload-error">
            <i className="fas fa-circle-exclamation"></i> {applicationError}
          </p>
        )}

        <div className="apply-inline-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setCurrentStep('cv')}>
            <i className="fas fa-arrow-left"></i> Back
          </button>
          <button type="submit" className="btn btn-primary" disabled={applicationSubmitting}>
            <i className="fas fa-paper-plane"></i> {applicationSubmitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </form>
    );
  };

  return (
    <div className="modal-overlay active" onClick={onClose}>
      <div className="modal-container apply-progress-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Apply to {job.title}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              {job.company} - {job.location}
            </p>
          </div>
          <button type="button" className="btn-icon-only" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="modal-body apply-flow-body">
          {renderProgress()}
          <div className="apply-current-step">
            {currentStep === 'iq' && renderIQStep()}
            {currentStep === 'cv' && renderCVStep()}
            {currentStep === 'apply' && renderApplyStep()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplyModal;
