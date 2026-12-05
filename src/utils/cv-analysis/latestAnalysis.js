const LATEST_CV_ANALYSIS_KEY = 'nexhire_latest_cv_analysis';
const DASHBOARD_CV_KEY = 'nexhire_dashboard_resume';
const JOB_CV_UPLOADS_KEY = 'nexhire_cv_uploads_by_job';

const readCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user')) || null;
  } catch {
    return null;
  }
};

const currentUserKey = () => {
  const user = readCurrentUser();
  const key =
    user?.id ||
    user?.pk ||
    user?.user_id ||
    user?.userId ||
    user?.email ||
    user?.username ||
    '';

  return key ? String(key).trim().toLowerCase() : '';
};

const scopedKey = (baseKey) => {
  const userKey = currentUserKey();
  return userKey ? `${baseKey}:${userKey}` : baseKey;
};

const readStoredJSON = (key) => {
  try {
    const raw = localStorage.getItem(scopedKey(key));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeStoredJSON = (key, payload = {}) => {
  if (!payload.uploadId) return false;

  try {
    const userKey = currentUserKey();
    localStorage.setItem(
      scopedKey(key),
      JSON.stringify({
        ...payload,
        uploadId: String(payload.uploadId),
        userKey,
        context: {
          ...(payload.context || {}),
          userKey,
        },
        savedAt: new Date().toISOString(),
      }),
    );
    return true;
  } catch {
    return false;
  }
};

const jobKeyFor = (jobId) => {
  if (jobId === null || jobId === undefined || jobId === '') return '';
  return String(jobId);
};

const payloadJobId = (payload = {}) =>
  payload.context?.jobId || payload.jobId || payload.job_id || payload.job?.id || payload.job;

const normalizeCVPayload = (payload = {}, jobId) => {
  const userKey = currentUserKey();

  return {
    ...payload,
    uploadId: String(payload.uploadId),
    userKey,
    context: {
      ...(payload.context || {}),
      jobId,
      userKey,
    },
    savedAt: new Date().toISOString(),
  };
};

export function saveLatestCVAnalysis(payload = {}) {
  writeStoredJSON(LATEST_CV_ANALYSIS_KEY, payload);
}

export function getLatestCVAnalysis() {
  return readStoredJSON(LATEST_CV_ANALYSIS_KEY);
}

export function saveDashboardCV(payload = {}) {
  return writeStoredJSON(DASHBOARD_CV_KEY, payload);
}

export function getDashboardCV() {
  return readStoredJSON(DASHBOARD_CV_KEY);
}

export function saveCVForJob(jobId, payload = {}) {
  const key = jobKeyFor(jobId || payloadJobId(payload));
  if (!key || !payload.uploadId) return false;

  try {
    const uploadsByJob = readStoredJSON(JOB_CV_UPLOADS_KEY) || {};
    uploadsByJob[key] = normalizeCVPayload(payload, key);
    localStorage.setItem(scopedKey(JOB_CV_UPLOADS_KEY), JSON.stringify(uploadsByJob));
    return true;
  } catch {
    return false;
  }
}

export function getCVForJob(jobId) {
  const key = jobKeyFor(jobId);
  if (!key) return null;

  const uploadsByJob = readStoredJSON(JOB_CV_UPLOADS_KEY) || {};
  return uploadsByJob[key] || null;
}

export function clearStoredCVState() {
  [LATEST_CV_ANALYSIS_KEY, DASHBOARD_CV_KEY, JOB_CV_UPLOADS_KEY].forEach((key) => {
    localStorage.removeItem(scopedKey(key));
  });
}
