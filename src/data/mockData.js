// Pure UI helpers shared across pages (avatars, initials, status tones).
// All real data now comes from the API layer (src/api/*) via AppContext.

export const avatarColors = [
  '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#0ea5e9', '#ef4444', '#14b8a6',
]

function hash(str = '') {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i)
  return h
}

export const colorFor = (seed = '') =>
  avatarColors[Math.abs(hash(seed)) % avatarColors.length]

export const initials = (name = '') =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export const statusTone = {
  Shortlisted: 'green',
  Hired: 'green',
  'Under Review': 'amber',
  Reviewing: 'amber',
  New: 'blue',
  Rejected: 'red',
  Open: 'green',
  Closed: 'gray',
  Draft: 'gray',
}

export const matchTone = {
  Excellent: 'green',
  Strong: 'violet',
  Good: 'blue',
  Fair: 'amber',
}
