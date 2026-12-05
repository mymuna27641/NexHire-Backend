// Mock job listings for the NexHire job portal.
// `skills` powers search/filtering and the AI recommendation match score.

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];
export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
export const EXPERIENCE_LEVELS = ['Entry', 'Mid', 'Senior', 'Lead'];

export const jobs = [
  {
    id: 1,
    title: 'Senior Frontend Engineer',
    company: 'TechNova',
    logo: 'TN',
    logoBg: '#f0f5ff',
    logoColor: '#8aacef',
    location: 'San Francisco, CA',
    mode: 'Hybrid',
    type: 'Full-time',
    level: 'Senior',
    salary: '$140k – $180k',
    postedAgo: '2d ago',
    skills: ['React', 'TypeScript', 'GraphQL', 'CSS'],
    description:
      'Build delightful, high-performance interfaces used by millions. You will own the frontend architecture and mentor a small team of engineers.',
    responsibilities: [
      'Lead frontend architecture decisions across the product',
      'Collaborate with design to ship pixel-perfect UI',
      'Mentor mid-level engineers and review code',
    ],
    featured: true,
  },
  {
    id: 2,
    title: 'Product Designer',
    company: 'Lumen Labs',
    logo: 'LL',
    logoBg: '#fff7ed',
    logoColor: '#ea580c',
    location: 'Remote',
    mode: 'Remote',
    type: 'Full-time',
    level: 'Mid',
    salary: '$90k – $120k',
    postedAgo: '5h ago',
    skills: ['Figma', 'UX Research', 'Prototyping', 'Design Systems'],
    description:
      'Shape the end-to-end experience of our flagship product. Work closely with PMs and engineers to turn ideas into intuitive flows.',
    responsibilities: [
      'Own design from discovery to delivery',
      'Maintain and evolve our design system',
      'Run usability tests and synthesize insights',
    ],
    featured: false,
  },
  {
    id: 3,
    title: 'Backend Engineer (Node.js)',
    company: 'DataForge',
    logo: 'DF',
    logoBg: '#ecfdf5',
    logoColor: '#10b981',
    location: 'Austin, TX',
    mode: 'On-site',
    type: 'Full-time',
    level: 'Mid',
    salary: '$120k – $150k',
    postedAgo: '1d ago',
    skills: ['Node.js', 'PostgreSQL', 'AWS', 'Docker'],
    description:
      'Design and scale the APIs that power our analytics platform. You care about clean code, reliability, and observability.',
    responsibilities: [
      'Build and maintain RESTful and GraphQL APIs',
      'Optimize database queries and schema',
      'Set up monitoring and alerting',
    ],
    featured: true,
  },
  {
    id: 4,
    title: 'Data Scientist',
    company: 'Insightful',
    logo: 'IN',
    logoBg: '#fef2f2',
    logoColor: '#ef4444',
    location: 'Remote',
    mode: 'Remote',
    type: 'Contract',
    level: 'Senior',
    salary: '$70 – $95 /hr',
    postedAgo: '3d ago',
    skills: ['Python', 'PyTorch', 'SQL', 'Statistics'],
    description:
      'Turn raw data into models that drive product decisions. You will work across the full ML lifecycle from research to deployment.',
    responsibilities: [
      'Build predictive models and run experiments',
      'Communicate findings to stakeholders',
      'Productionize models with the engineering team',
    ],
    featured: false,
  },
  {
    id: 5,
    title: 'DevOps Engineer',
    company: 'CloudPeak',
    logo: 'CP',
    logoBg: '#eff6ff',
    logoColor: '#3b82f6',
    location: 'Seattle, WA',
    mode: 'Hybrid',
    type: 'Full-time',
    level: 'Senior',
    salary: '$130k – $165k',
    postedAgo: '6d ago',
    skills: ['Kubernetes', 'Terraform', 'AWS', 'CI/CD'],
    description:
      'Own our cloud infrastructure and developer tooling. Make deploys boring and infrastructure self-serve.',
    responsibilities: [
      'Manage Kubernetes clusters and IaC',
      'Improve CI/CD pipelines',
      'Drive reliability and cost efficiency',
    ],
    featured: false,
  },
  {
    id: 6,
    title: 'Junior React Developer',
    company: 'Brightside',
    logo: 'BS',
    logoBg: '#f5f3ff',
    logoColor: '#8b5cf6',
    location: 'Remote',
    mode: 'Remote',
    type: 'Full-time',
    level: 'Entry',
    salary: '$70k – $90k',
    postedAgo: '12h ago',
    skills: ['React', 'JavaScript', 'CSS', 'Git'],
    description:
      'Kickstart your career on a friendly, supportive team. You will ship real features from week one with plenty of mentorship.',
    responsibilities: [
      'Build UI components from designs',
      'Fix bugs and write tests',
      'Learn from senior engineers in code reviews',
    ],
    featured: false,
  },
  {
    id: 7,
    title: 'Mobile Engineer (React Native)',
    company: 'Wanderly',
    logo: 'WL',
    logoBg: '#fdf4ff',
    logoColor: '#c026d3',
    location: 'New York, NY',
    mode: 'Hybrid',
    type: 'Full-time',
    level: 'Mid',
    salary: '$115k – $145k',
    postedAgo: '4d ago',
    skills: ['React Native', 'TypeScript', 'iOS', 'Android'],
    description:
      'Build a travel app loved by a global community. Ship cross-platform features that feel native on every device.',
    responsibilities: [
      'Develop and maintain React Native features',
      'Integrate native modules where needed',
      'Optimize app performance and bundle size',
    ],
    featured: false,
  },
  {
    id: 8,
    title: 'UX Research Intern',
    company: 'Lumen Labs',
    logo: 'LL',
    logoBg: '#fff7ed',
    logoColor: '#ea580c',
    location: 'Remote',
    mode: 'Remote',
    type: 'Internship',
    level: 'Entry',
    salary: '$25 /hr',
    postedAgo: '1d ago',
    skills: ['UX Research', 'Interviewing', 'Surveys'],
    description:
      'A 3-month internship to learn the craft of research alongside a senior team. Great for students passionate about people.',
    responsibilities: [
      'Recruit and interview participants',
      'Analyze qualitative data',
      'Present insights to the product team',
    ],
    featured: false,
  },
];

// Skills the current user has — used to compute AI recommendation match scores.
export const userSkills = ['React', 'TypeScript', 'JavaScript', 'CSS', 'GraphQL', 'Git'];

const TYPE_LABELS = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  internship: 'Internship',
  remote: 'Full-time',
};

const LEVEL_LABELS = {
  entry: 'Entry',
  mid: 'Mid',
  senior: 'Senior',
  lead: 'Lead',
};

const STATUS_LABELS = {
  applied: 'Submitted',
  reviewing: 'In Review',
  shortlisted: 'Interview',
  hired: 'Interview',
  rejected: 'Rejected',
};

const LOGO_STYLES = [
  ['#f0f5ff', '#8aacef'],
  ['#fff7ed', '#ea580c'],
  ['#ecfdf5', '#10b981'],
  ['#fef2f2', '#ef4444'],
  ['#f5f3ff', '#8b5cf6'],
  ['#fdf4ff', '#c026d3'],
];

const hash = (value = '') => {
  let result = 0;
  for (let i = 0; i < String(value).length; i += 1) {
    result = (result << 5) - result + String(value).charCodeAt(i);
  }
  return Math.abs(result);
};

const initials = (value = '') =>
  String(value || 'NA')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

const labelFromValue = (value = '') =>
  String(value || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const relativeTime = (value) => {
  if (!value) return 'Recently';
  const created = new Date(value).getTime();
  if (Number.isNaN(created)) return 'Recently';
  const diff = Date.now() - created;
  const day = 86_400_000;
  if (diff < 3_600_000) return 'Just now';
  if (diff < day) return `${Math.floor(diff / 3_600_000)}h ago`;
  const days = Math.floor(diff / day);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
};

const splitTextList = (value, fallback) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  const parts = String(value || '')
    .split(/\n|(?<=\.)\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
  return parts.length ? parts : fallback;
};

const salaryLabel = (job = {}) => {
  const currency = job.salary_currency || 'USD';
  const min = job.salary_min;
  const max = job.salary_max;

  if (min && max) return `${currency} ${Number(min).toLocaleString()} - ${Number(max).toLocaleString()}`;
  if (min) return `From ${currency} ${Number(min).toLocaleString()}`;
  if (max) return `Up to ${currency} ${Number(max).toLocaleString()}`;
  return 'Salary undisclosed';
};

const workMode = (job = {}) => {
  const employment = String(job.employment_type || '').toLowerCase();
  const location = String(job.location || '').toLowerCase();
  if (employment === 'remote' || location.includes('remote')) return 'Remote';
  if (location.includes('hybrid')) return 'Hybrid';
  return 'On-site';
};

export function normalizeJobForPortal(job = {}) {
  const company = job.company_name || job.company || 'Unknown company';
  const seed = `${job.id || ''}-${company}`;
  const [logoBg, logoColor] = LOGO_STYLES[hash(seed) % LOGO_STYLES.length];

  return {
    id: job.id,
    title: job.title || 'Untitled job',
    company,
    logo: initials(company),
    logoBg,
    logoColor,
    location: job.location || 'Not specified',
    mode: workMode(job),
    type: TYPE_LABELS[job.employment_type] || labelFromValue(job.employment_type || job.type || 'full_time'),
    level: LEVEL_LABELS[job.experience_level] || labelFromValue(job.experience_level || 'mid'),
    salary: salaryLabel(job),
    postedAgo: relativeTime(job.created_at || job.posted_at || job.created),
    skills: Array.isArray(job.skills) ? job.skills : [],
    description: job.description || 'No description provided.',
    responsibilities: splitTextList(job.responsibilities, ['Review the full job description before applying.']),
    requirements: splitTextList(job.requirements, []),
    featured: Boolean(job.featured),
    hasApplied: Boolean(job.has_applied),
    _raw: job,
  };
}

export function normalizeApplicationForPortal(application = {}) {
  const rawJob = typeof application.job === 'object' ? application.job : null;
  const jobId = rawJob?.id ?? application.job;

  return {
    id: application.id,
    jobId,
    jobTitle: application.job_title || rawJob?.title || `Job #${jobId}`,
    company: application.company_name || rawJob?.company_name || 'Unknown company',
    location: application.job_location || rawJob?.location || 'Not specified',
    status: STATUS_LABELS[application.status] || labelFromValue(application.status || 'applied'),
    appliedAt: application.applied_at || application.created_at || application.updated_at || new Date().toISOString(),
    _raw: application,
  };
}

// Returns a 0–100 match score based on overlap between user skills and a job's skills.
export function getMatchScore(job) {
  if (!job.skills?.length) return 0;
  const overlap = job.skills.filter((s) =>
    userSkills.some((u) => u.toLowerCase() === s.toLowerCase())
  ).length;
  const ratio = overlap / job.skills.length;
  // Soften so partial matches still feel meaningful, cap at 99.
  return Math.min(99, Math.round(40 + ratio * 59));
}
