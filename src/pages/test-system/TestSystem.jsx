import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Trophy,
} from 'lucide-react';
import { getIQHistory, startIQTest, submitIQTest } from '../../api/aiApi';
import { isDemoSession } from '../../auth/demoAuth';
import { unwrapList } from '../../api/client';
import { getJob } from '../../api/jobsApi';
import { useJobs } from '../../context/job-portal/JobsContext';
import { normalizeJobForPortal } from '../../data/job-portal/jobs';
import {
  createDemoIQResult,
  createDemoIQTest,
  extractStartedIQTest,
  normalizeIQResult,
} from '../../utils/iqTest';
import '../../styles/test-system.css';

export default function TestSystem() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { jobs, applyToJob } = useJobs();

  const routeJobId = searchParams.get('jobId') || location.state?.jobId || '';
  const applicationDraft = location.state?.applicationDraft || null;
  const [remoteJob, setRemoteJob] = useState(null);
  const [jobLoading, setJobLoading] = useState(false);
  const [jobError, setJobError] = useState('');
  const [activeView, setActiveView] = useState('ready');
  const [questions, setQuestions] = useState([]);
  const [testId, setTestId] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [startingTest, setStartingTest] = useState(false);
  const [submittingTest, setSubmittingTest] = useState(false);
  const [apiError, setApiError] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [showAttempts, setShowAttempts] = useState(false);
  const [applicationSubmitting, setApplicationSubmitting] = useState(false);
  const [applicationError, setApplicationError] = useState('');

  const listedJob = useMemo(
    () => jobs.find((job) => String(job.id) === String(routeJobId)),
    [jobs, routeJobId],
  );
  const remoteTargetJob = String(remoteJob?.id || '') === String(routeJobId) ? remoteJob : null;
  const targetJob = routeJobId ? listedJob || remoteTargetJob : null;
  const completedIqTest = history.find((item) => item.status === 'completed' || item.score !== null);

  const jobTitle = targetJob?.title || location.state?.jobTitle || (routeJobId ? `Job #${routeJobId}` : 'Selected job');
  const companyName = targetJob?.company || 'Selected company';
  const canSubmitApplication = Boolean(routeJobId && applicationDraft);
  const unansweredCount = questions.filter((question) => !answers[question.id]).length;
  const answeredCount = questions.length - unansweredCount;
  const progressPercent = questions.length
    ? ((currentQuestionIndex + 1) / questions.length) * 100
    : 0;

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;

      if (!routeJobId || listedJob || remoteTargetJob) {
        setJobError('');
        setJobLoading(false);
        return;
      }

      setJobLoading(true);
      setJobError('');

      getJob(routeJobId)
        .then((data) => {
          if (active) setRemoteJob(normalizeJobForPortal(data?.data || data?.job || data));
        })
        .catch((error) => {
          if (active) setJobError(error.message || 'Could not load this job.');
        })
        .finally(() => {
          if (active) setJobLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [routeJobId, listedJob, remoteTargetJob]);

  useEffect(() => {
    let active = true;

    getIQHistory()
      .then((data) => {
        if (!active) return;
        setHistory(unwrapList(data).map(normalizeIQResult).filter((item) => item.id));
      })
      .catch(() => {
        if (active) setHistory([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const startJobIQTest = useCallback(async () => {
    if (!routeJobId) {
      setApiError('Choose a job from the job board before starting an IQ test.');
      return;
    }

    setStartingTest(true);
    setApiError('');
    setResult(null);
    setAnswers({});
    setQuestions([]);
    setTestId(null);
    setCurrentQuestionIndex(0);
    setShowAttempts(false);

    try {
      const started = isDemoSession()
        ? createDemoIQTest(routeJobId)
        : extractStartedIQTest(await startIQTest(routeJobId));
      const nextQuestions = started.questions;

      if (!started.testId) {
        throw new Error('The IQ test response did not include a test id.');
      }

      if (!nextQuestions.length) {
        throw new Error('No questions were returned for this IQ test.');
      }

      setTestId(started.testId);
      setQuestions(nextQuestions);
      setActiveView('mcq');
    } catch (error) {
      const alreadyCompleted = /already completed/i.test(error.message || '');
      if (alreadyCompleted) {
        try {
          const historyData = await getIQHistory();
          setHistory(unwrapList(historyData).map(normalizeIQResult).filter((item) => item.id));
        } catch {
          // Keep the existing history if refreshing attempts fails.
        }

        setApiError(canSubmitApplication ? '' : 'You have already completed the IQ test for this job.');
        setActiveView('ready');
        return;
      }

      setApiError(
        error.message || 'Could not start the IQ test.',
      );
      setActiveView('ready');
    } finally {
      setStartingTest(false);
    }
  }, [canSubmitApplication, routeJobId]);

  const submitTest = useCallback(async () => {
    if (submittingTest || !testId || !questions.length) return;

    setSubmittingTest(true);
    setShowSubmitModal(false);
    setApiError('');

    const answerPayload = questions
      .map((question) => ({
        question_id: question.id,
        selected_answer: answers[question.id],
      }))
      .filter((answer) => answer.selected_answer);

    try {
      const nextResult = isDemoSession()
        ? createDemoIQResult({ answers, jobId: routeJobId, testId })
        : {
            ...normalizeIQResult(await submitIQTest(testId, answerPayload), { testId, jobId: routeJobId }),
            answersSubmitted: answerPayload.length,
            totalQuestions: questions.length,
          };

      setResult(nextResult);
      setShowAttempts(false);
      setHistory((current) => [
        nextResult,
        ...current.filter((item) => String(item.id) !== String(nextResult.id)),
      ]);
      setActiveView('result');
    } catch (error) {
      setApiError(error.message || 'Could not submit IQ test answers.');
      setActiveView('mcq');
    } finally {
      setSubmittingTest(false);
    }
  }, [answers, questions, routeJobId, submittingTest, testId]);

  const handleOptionSelect = (questionId, letter) => {
    setAnswers((current) => ({ ...current, [questionId]: letter }));
  };

  const submitApplicationDraft = useCallback(async () => {
    if (!routeJobId || !applicationDraft || applicationSubmitting) return;

    setApplicationSubmitting(true);
    setApplicationError('');

    try {
      await applyToJob(routeJobId, applicationDraft);
      navigate('/applications');
    } catch (error) {
      setApplicationError(error.message || 'Could not submit this application.');
    } finally {
      setApplicationSubmitting(false);
    }
  }, [applicationDraft, applicationSubmitting, applyToJob, navigate, routeJobId]);

  const renderNoJobView = () => (
    <div className="empty-state">
      <i className="fas fa-briefcase"></i>
      <h3>Select a job first</h3>
      <p>Open a job from the job board to start the IQ test.</p>
      <Link to="/jobs" className="btn btn-primary btn-sm">
        <i className="fas fa-briefcase"></i> Browse Jobs
      </Link>
    </div>
  );

  const renderReadyView = () => (
    <div className="test-dashboard-wrapper job-iq-only-wrapper">
      <div className="glass-panel job-iq-hero-panel">
        <div className="job-iq-hero-main">
          <div className="test-module-icon-box">
            <Brain size={24} />
          </div>
          <div>
            <span className="job-iq-eyebrow">Job IQ assessment</span>
            <h2>{jobTitle}</h2>
            <p>{companyName}</p>
          </div>
        </div>
      </div>

      {location.state?.applicationSubmitted && (
        <div className="application-result-callout success">
          <Check size={18} />
          <span>Your application was submitted. Complete the IQ test next.</span>
        </div>
      )}

      {applicationError && (
        <div className="unanswered-warning-callout-box job-iq-error-row">
          <AlertCircle size={16} />
          <span>{applicationError}</span>
        </div>
      )}

      {(apiError || jobError) && (
        <div className="unanswered-warning-callout-box job-iq-error-row">
          <AlertCircle size={16} />
          <span>{apiError || jobError}</span>
        </div>
      )}

      <div className="test-split-content-layout test-dashboard-content-grid">
        <div className="test-main-cards-column">
          <div className="glass-panel job-iq-flow-card">
            <div className="job-iq-actions">
              {completedIqTest && canSubmitApplication ? (
                <button
                  className="btn-action-control btn-primary-action"
                  disabled={applicationSubmitting}
                  onClick={submitApplicationDraft}
                >
                  {applicationSubmitting ? <Loader2 size={16} className="spin-slow-node" /> : <Check size={16} />}
                  {applicationSubmitting ? 'Submitting...' : 'Submit Application'}
                </button>
              ) : completedIqTest ? (
                <button
                  className="btn-action-control btn-primary-action"
                  onClick={() => {
                    setResult(completedIqTest);
                    setActiveView('result');
                  }}
                >
                  <Trophy size={16} /> View IQ Result
                </button>
              ) : (
                <button
                  className="btn-action-control btn-primary-action"
                  disabled={startingTest || jobLoading}
                  onClick={startJobIQTest}
                >
                  {startingTest ? <Loader2 size={16} className="spin-slow-node" /> : <Brain size={16} />}
                  {startingTest ? 'Starting...' : 'Start IQ Test'}
                </button>
              )}
              <button className="btn-action-control btn-secondary-action" onClick={() => navigate(-1)}>
                <ArrowLeft size={16} /> Back
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );

  const renderMcqInterface = () => {
    const targetQuestion = questions[currentQuestionIndex];

    if (!targetQuestion) {
      return (
        <div className="test-execution-view-container">
          <div className="glass-panel active-question-workspace-card">
            <p>No questions are available for this assessment.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="test-execution-view-container">
        <div className="glass-panel execution-header-topbar">
          <div className="exam-identity-info">
            <h3>IQ Test</h3>
            <span>{jobTitle} - question {currentQuestionIndex + 1} of {questions.length}</span>
          </div>
          <div className="exam-timer-pill">
            <Brain size={18} />
            <strong>{answeredCount}/{questions.length}</strong>
          </div>
        </div>

        {apiError && (
          <div className="unanswered-warning-callout-box job-iq-error-row">
            <AlertCircle size={16} />
            <span>{apiError}</span>
          </div>
        )}

        <div className="question-navigation-matrix-panel glass-panel">
          {questions.map((question, index) => (
            <button
              key={question.id}
              className={`matrix-node-btn ${currentQuestionIndex === index ? 'node-active' : ''} ${answers[question.id] ? 'node-answered' : ''}`}
              onClick={() => setCurrentQuestionIndex(index)}
            >
              {index + 1}
            </button>
          ))}
        </div>

        <div
          className="test-progress-bar-track"
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          tabIndex={0}
        >
          <div className="test-progress-bar-fill-node" style={{ width: `${progressPercent}%` }}></div>
        </div>

        <div className="glass-panel active-question-workspace-card">
          <div className="question-text-statement-block">
            <span className={`difficulty-badge diff-${targetQuestion.difficulty.toLowerCase()}`}>
              {targetQuestion.difficulty}
            </span>
            <p>{targetQuestion.text}</p>
          </div>

          <div className="options-selection-stack-wrapper">
            {targetQuestion.options.map((option) => (
              <button
                key={option.letter}
                className={`option-row-selection-btn ${answers[targetQuestion.id] === option.letter ? 'row-selected' : ''}`}
                onClick={() => handleOptionSelect(targetQuestion.id, option.letter)}
              >
                <div className="option-checkbox-indicator-node">
                  {answers[targetQuestion.id] === option.letter && <Check size={12} color="white" />}
                </div>
                <strong className="option-letter-label">{option.letter}</strong>
                <span>{option.label}</span>
              </button>
            ))}
          </div>

          <div className="workspace-controls-action-footer">
            <button
              className="btn-action-control btn-secondary-action"
              disabled={currentQuestionIndex === 0 || submittingTest}
              onClick={() => setCurrentQuestionIndex((current) => current - 1)}
            >
              <ChevronLeft size={16} /> Prev
            </button>

            <div className="step-directional-button-group">
              {currentQuestionIndex < questions.length - 1 ? (
                <button
                  className="btn-action-control btn-primary-action"
                  disabled={submittingTest}
                  onClick={() => setCurrentQuestionIndex((current) => current + 1)}
                >
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  className="btn-action-control btn-submit-exam"
                  disabled={submittingTest}
                  onClick={() => setShowSubmitModal(true)}
                >
                  {submittingTest ? 'Submitting...' : 'Submit Answers'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderResultView = () => {
    if (!result) return null;

    const attemptRows = history.length ? history : [result];

    return (
      <div className="test-submitted-page">
        <div className="test-submitted-heading">
          <h1>Test Submitted</h1>
          <p>Here's how you did.</p>
          <button
            type="button"
            className="back-to-tests-btn"
            onClick={() => {
              setResult(null);
              setApplicationError('');
              setActiveView('ready');
            }}
          >
            <ArrowLeft size={16} /> Back to IQ Tests
          </button>
        </div>

        <div className="simple-score-panel">
          <div className="simple-score-title">
            <Trophy size={17} />
            <h2>Your Score</h2>
          </div>
          <div className="simple-score-value">{result.score ?? '-'}</div>
          <button
            type="button"
            className="past-attempts-btn"
            onClick={() => setShowAttempts((current) => !current)}
          >
            <i className="fas fa-clock-rotate-left"></i>
            View Past Attempts
          </button>
          {canSubmitApplication && (
            <button
              type="button"
              className="submit-application-after-test-btn"
              disabled={applicationSubmitting}
              onClick={submitApplicationDraft}
            >
              {applicationSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
        </div>

        {applicationError && (
          <div className="simple-result-error">
            <AlertCircle size={16} />
            <span>{applicationError}</span>
          </div>
        )}

        {showAttempts && (
          <div className="simple-attempts-panel">
            {attemptRows.slice(0, 5).map((attempt) => (
              <div className="simple-attempt-row" key={attempt.id || `${attempt.jobId}-${attempt.submittedAt}`}>
                <span>Job #{attempt.jobId || routeJobId || '-'}</span>
                <strong>{attempt.score ?? '-'}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="test-system-root-layout-canvas">
      {activeView !== 'result' && (
        <header className="test-system-view-main-header">
          <div className="view-sub-badge-row">
            <Brain size={18} />
            <span>NexHire IQ Test</span>
          </div>
          <h1>Job IQ Test</h1>
          <p>Start, answer, and submit the IQ test for a selected job.</p>
        </header>
      )}

      {!routeJobId && renderNoJobView()}
      {routeJobId && activeView === 'ready' && renderReadyView()}
      {routeJobId && activeView === 'mcq' && renderMcqInterface()}
      {routeJobId && activeView === 'result' && renderResultView()}

      {showSubmitModal && (
        <div className="modal-backdrop-blur-overlay">
          <div className="glass-panel modal-content-alert-box">
            <AlertCircle size={48} color="var(--primary-light)" style={{ marginBottom: '1rem' }} />
            <h3>Submit answers?</h3>

            {unansweredCount > 0 && (
              <div className="unanswered-warning-callout-box">
                <AlertCircle size={16} />
                <span>{unansweredCount} question{unansweredCount !== 1 ? 's are' : ' is'} unanswered.</span>
              </div>
            )}

            <p>
              You answered {answeredCount} of {questions.length} questions.
            </p>
            <div className="modal-actions-button-row">
              <button className="btn-action-control btn-secondary-action" onClick={() => setShowSubmitModal(false)}>
                Keep Working
              </button>
              <button className="btn-action-control btn-submit-exam" disabled={submittingTest} onClick={submitTest}>
                {submittingTest ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
