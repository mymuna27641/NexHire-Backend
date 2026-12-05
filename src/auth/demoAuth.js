export const DEMO_ACCESS_PREFIX = 'demo-access-';
export const DEMO_REFRESH_PREFIX = 'demo-refresh-';

const DEMO_USERS = {
  'demo.recruiter@example.com': {
    id: 'demo-recruiter',
    email: 'demo.recruiter@example.com',
    full_name: 'Demo Recruiter',
    name: 'Demo Recruiter',
    role: 'recruiter',
  },
  'demo.applicant@example.com': {
    id: 'demo-applicant',
    email: 'demo.applicant@example.com',
    full_name: 'Demo Applicant',
    name: 'Demo Applicant',
    role: 'candidate',
  },
};

const titleFromEmail = (email = '') => {
  const local = String(email).split('@')[0] || 'Demo User';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ') || 'Demo User';
};

const roleFromEmail = (email = '') => {
  const local = String(email).split('@')[0].toLowerCase();
  return /recruiter|hr|hiring|talent|company/.test(local) ? 'recruiter' : 'candidate';
};

export function getDemoUserForCredentials({ email, username, password } = {}) {
  const key = String(email || username || '').trim().toLowerCase();
  if (!key || !password) return null;
  if (DEMO_USERS[key]) return DEMO_USERS[key];

  if (key.endsWith('@example.com')) {
    const role = roleFromEmail(key);
    const name = titleFromEmail(key);

    return {
      id: `demo-${role}-${key.split('@')[0].replace(/[^a-z0-9]+/g, '-')}`,
      email: key,
      full_name: name,
      name,
      role,
    };
  }

  return null;
}

export function createDemoSession(user) {
  return {
    accessToken: `${DEMO_ACCESS_PREFIX}${user.role}`,
    refreshToken: `${DEMO_REFRESH_PREFIX}${user.role}`,
    user: {
      ...user,
      demoMode: true,
    },
  };
}

export function isDemoToken(token = '') {
  return String(token).startsWith(DEMO_ACCESS_PREFIX) || String(token).startsWith(DEMO_REFRESH_PREFIX);
}

export function isDemoSession() {
  try {
    const user = JSON.parse(localStorage.getItem('user')) || null;
    const accessToken = localStorage.getItem('accessToken') || '';
    return Boolean(user?.demoMode || isDemoToken(accessToken));
  } catch {
    return false;
  }
}
