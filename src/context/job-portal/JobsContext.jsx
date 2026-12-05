/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isDemoSession } from '../../auth/demoAuth';
import {
  listJobs,
} from '../../api/jobsApi';
import {
  applyToJob as applyToJobApi,
  listMyApplications,
} from '../../api/applicationsApi';
import { unwrapList } from '../../api/client';
import {
  jobs as fallbackJobs,
  normalizeApplicationForPortal,
  normalizeJobForPortal,
} from '../../data/job-portal/jobs';

const JobsContext = createContext(null);

const APPLIED_KEY = 'nexhire_applications';
const SAVED_JOBS_KEY = 'nexhire_saved_jobs';

function currentUserKey() {
  try {
    const user = JSON.parse(localStorage.getItem('user')) || null;
    const key =
      user?.id ||
      user?.pk ||
      user?.user_id ||
      user?.userId ||
      user?.email ||
      user?.username ||
      '';

    return key ? String(key).trim().toLowerCase() : '';
  } catch {
    return '';
  }
}

function scopedStorageKey(key) {
  const userKey = currentUserKey();
  return userKey ? `${key}:${userKey}` : key;
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(scopedStorageKey(key));
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function JobsProvider({ children }) {
  const [applications, setApplications] = useState(() =>
    isDemoSession() ? loadJSON(APPLIED_KEY, []) : [],
  );
  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState(() => loadJSON(SAVED_JOBS_KEY, []));
  const [jobsLoading, setJobsLoading] = useState(true);
  const [savedJobsLoading, setSavedJobsLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [savedJobsError, setSavedJobsError] = useState('');
  const [applicationsError, setApplicationsError] = useState('');

  useEffect(() => {
    if (isDemoSession()) {
      localStorage.setItem(scopedStorageKey(APPLIED_KEY), JSON.stringify(applications));
    }
  }, [applications]);

  useEffect(() => {
    localStorage.setItem(scopedStorageKey(SAVED_JOBS_KEY), JSON.stringify(savedJobs));
  }, [savedJobs]);

  const savedIds = savedJobs.map((job) => job.id);

  const refreshJobs = useCallback(async () => {
    setJobsLoading(true);
    setJobsError('');
    if (isDemoSession()) {
      setJobs(fallbackJobs);
      setJobsLoading(false);
      return;
    }

    try {
      const data = await listJobs();
      setJobs(unwrapList(data).map(normalizeJobForPortal));
    } catch (error) {
      setJobsError(error.message || 'Failed to load jobs.');
      setJobs([]);
    } finally {
      setJobsLoading(false);
    }
  }, []);

  const refreshApplications = useCallback(async () => {
    setApplicationsLoading(true);
    setApplicationsError('');
    if (isDemoSession()) {
      setApplications(loadJSON(APPLIED_KEY, []));
      setApplicationsLoading(false);
      return;
    }

    try {
      const data = await listMyApplications();
      setApplications(unwrapList(data).map(normalizeApplicationForPortal));
    } catch (error) {
      setApplicationsError(error.message || 'Failed to load applications.');
      setApplications([]);
    } finally {
      setApplicationsLoading(false);
    }
  }, []);

  const refreshSavedJobs = useCallback(async () => {
    setSavedJobsLoading(true);
    setSavedJobsError('');
    setSavedJobs(loadJSON(SAVED_JOBS_KEY, []));
    setSavedJobsLoading(false);
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      refreshJobs();
      refreshSavedJobs();
      refreshApplications();
    });
  }, [refreshJobs, refreshSavedJobs, refreshApplications]);

  const isSaved = (id) => savedIds.some((savedId) => String(savedId) === String(id));

  const toggleSave = async (id) => {
    const currentlySaved = isSaved(id);
    const previousSavedJobs = savedJobs;
    const currentJob = jobs.find((job) => String(job.id) === String(id));
    setSavedJobsError('');

    setSavedJobs((prev) =>
      currentlySaved
        ? prev.filter((job) => String(job.id) !== String(id))
        : currentJob
          ? [currentJob, ...prev.filter((job) => String(job.id) !== String(id))]
          : prev,
    );

    if (!currentJob && !currentlySaved) {
      setSavedJobs(previousSavedJobs);
      setSavedJobsError('Could not find this job to save.');
    }
  };

  const hasApplied = (id) =>
    applications.some((application) => String(application.jobId) === String(id));

  const applyToJob = async (jobId, details = {}) => {
    if (isDemoSession()) {
      const job = jobs.find((item) => String(item.id) === String(jobId));
      const normalized = normalizeApplicationForPortal({
        id: `demo-application-${Date.now()}`,
        job: job?._raw || {
          id: jobId,
          title: job?.title,
          company_name: job?.company,
          location: job?.location,
        },
        cover_letter: details.coverLetter || '',
        status: 'applied',
        created_at: new Date().toISOString(),
      });

      setApplications((prev) => [normalized, ...prev]);
      return normalized;
    }

    const payload = {
      job: jobId,
      cover_letter: details.coverLetter || '',
    };

    if (details.expectedSalary) {
      payload.expected_salary = Number(details.expectedSalary);
    }

    const response = await applyToJobApi(payload);
    const normalized = normalizeApplicationForPortal(response?.data || response);

    if (normalized?.id) {
      setApplications((prev) => [
        normalized,
        ...prev.filter((app) => app.id !== normalized.id),
      ]);
    }

    await refreshApplications();

    return response;
  };

  const value = {
    jobs,
    jobsLoading,
    jobsError,
    savedJobs,
    savedJobsLoading,
    savedJobsError,
    applicationsLoading,
    applicationsError,
    savedIds,
    applications,
    isSaved,
    toggleSave,
    hasApplied,
    applyToJob,
    refreshJobs,
    refreshSavedJobs,
    refreshApplications,
  };

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

export function useJobs() {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error('useJobs must be used within a JobsProvider');
  return ctx;
}
