import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle,
  Globe,
  Mail,
  MapPin,
  Monitor,
  Moon,
  Phone,
  RotateCcw,
  Save,
  Sun,
  UserRound,
} from 'lucide-react'
import {
  createRecruiterProfile,
  getRecruiterProfile,
  updateRecruiterProfile,
} from '../../api/profileApi'
import {
  DEFAULT_THEME_PREFERENCE,
  getStoredThemePreference,
  saveThemePreference,
} from '../../utils/themePreference'

const emptyForm = {
  company_name: '',
  company_website: '',
  company_description: '',
  designation: '',
  phone: '',
  location: '',
}

const themeChoices = [
  {
    id: 'light',
    label: 'Light Mode',
    description: 'Bright recruiter workspace',
    icon: Sun,
  },
  {
    id: 'dark',
    label: 'Dark Mode',
    description: 'Lower-light dashboard view',
    icon: Moon,
  },
  {
    id: 'system',
    label: 'System',
    description: 'Follow this device setting',
    icon: Monitor,
  },
]

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user')) || null
  } catch {
    return null
  }
}

function displayAccountName(user = {}) {
  const name = user.full_name || user.name || ''
  if (name.trim().toLowerCase() === 'seed recruiter') return 'Demo Recruiter'
  return name || 'Recruiter'
}

function pick(profile = {}, keys = []) {
  for (const key of keys) {
    if (profile[key] !== undefined && profile[key] !== null && profile[key] !== '') {
      return profile[key]
    }
  }
  return ''
}

function toForm(profile = {}) {
  return {
    company_name: pick(profile, ['company_name', 'company', 'organization']),
    company_website: pick(profile, ['company_website', 'website']),
    company_description: pick(profile, ['company_description', 'description', 'about']),
    designation: pick(profile, ['designation', 'position', 'title']),
    phone: pick(profile, ['phone', 'phone_number', 'contact_number']),
    location: pick(profile, ['location', 'address']),
  }
}

function toPayload(form) {
  return {
    company_name: form.company_name.trim(),
    company_website: form.company_website.trim(),
    company_description: form.company_description.trim(),
    designation: form.designation.trim(),
    phone: form.phone.trim(),
    location: form.location.trim(),
  }
}

export default function Profile() {
  const user = useMemo(() => getStoredUser(), [])
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [themePreference, setThemePreference] = useState(getStoredThemePreference)

  useEffect(() => {
    let active = true

    Promise.resolve().then(async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getRecruiterProfile()
        if (!active) return
        const nextProfile = data?.data || data
        setProfile(nextProfile)
        setForm(toForm(nextProfile))
      } catch (e) {
        if (!active) return
        if (e.status === 404) {
          setProfile(null)
          setForm(emptyForm)
        } else {
          setError(e.message || 'Could not load recruiter profile.')
        }
      } finally {
        if (active) setLoading(false)
      }
    })

    return () => {
      active = false
    }
  }, [])

  const set = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setNotice('')
    setError('')
  }

  const handleThemeSelect = (nextTheme) => {
    setThemePreference(saveThemePreference(nextTheme))
  }

  const resetTheme = () => {
    setThemePreference(saveThemePreference(DEFAULT_THEME_PREFERENCE))
  }

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    setNotice('')
    setError('')
    try {
      const payload = toPayload(form)
      const response = profile
        ? await updateRecruiterProfile(payload)
        : await createRecruiterProfile(payload)
      const nextProfile = response?.data || response || payload
      setProfile(nextProfile)
      setForm(toForm(nextProfile))
      setNotice('Recruiter profile saved.')
    } catch (err) {
      setError(err.message || 'Could not save recruiter profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h3>Recruiter Profile</h3>
          <p>Keep your company details ready for job posts and applicant communication.</p>
        </div>
      </div>

      {notice && (
        <div className="toast-banner">
          <CheckCircle size={16} /> {notice}
        </div>
      )}

      {error && (
        <div className="toast-banner" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="grid cols-2 profile-grid">
        <form className="card panel profile-form" onSubmit={save}>
          <div className="panel-head">
            <h4>{profile ? 'Edit Profile' : 'Create Profile'}</h4>
            <span className="pill violet">{loading ? 'Loading' : profile ? 'Active' : 'New'}</span>
          </div>

          <div className="field-row">
            <label className="field">
              <span><Building2 size={13} /> Company Name</span>
              <input
                value={form.company_name}
                onChange={(e) => set('company_name', e.target.value)}
                placeholder="NexHire Ltd."
                required
                disabled={loading || saving}
              />
            </label>
            <label className="field">
              <span><UserRound size={13} /> Your Position</span>
              <input
                value={form.designation}
                onChange={(e) => set('designation', e.target.value)}
                placeholder="Talent Acquisition Lead"
                disabled={loading || saving}
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span><Globe size={13} /> Website</span>
              <input
                value={form.company_website}
                onChange={(e) => set('company_website', e.target.value)}
                placeholder="https://company.com"
                disabled={loading || saving}
              />
            </label>
            <label className="field">
              <span><Phone size={13} /> Phone</span>
              <input
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                placeholder="+880..."
                disabled={loading || saving}
              />
            </label>
          </div>

          <label className="field">
            <span><MapPin size={13} /> Location</span>
            <input
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              placeholder="Dhaka, Bangladesh"
              disabled={loading || saving}
            />
          </label>

          <label className="field">
            <span>Company Description</span>
            <textarea
              value={form.company_description}
              onChange={(e) => set('company_description', e.target.value)}
              placeholder="Briefly describe the company, hiring focus, and culture."
              rows={5}
              disabled={loading || saving}
            />
          </label>

          <button className="btn btn-primary" type="submit" disabled={loading || saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <aside className="profile-side-stack">
          <section className="card panel profile-summary">
            <div className="panel-head">
              <h4>Account Summary</h4>
            </div>
            <div className="profile-summary-list">
              <div>
                <span className="muted">Name</span>
                <strong>{displayAccountName(user)}</strong>
              </div>
              <div>
                <span className="muted">Email</span>
                <strong><Mail size={13} /> {user?.email || 'Not available'}</strong>
              </div>
              <div>
                <span className="muted">Company</span>
                <strong>{form.company_name || 'Not set yet'}</strong>
              </div>
              <div>
                <span className="muted">Location</span>
                <strong>{form.location || 'Not set yet'}</strong>
              </div>
            </div>
          </section>

          <section className="card panel recruiter-theme-card">
            <div className="panel-head recruiter-theme-head">
              <div>
                <h4>Preferences</h4>
                <p className="muted">Interface Theme</p>
              </div>
              <button
                type="button"
                className={`theme-reset-button ${themePreference === DEFAULT_THEME_PREFERENCE ? 'active' : ''}`}
                onClick={resetTheme}
              >
                <RotateCcw size={13} />
                Reset
              </button>
            </div>

            <div className="recruiter-theme-options">
              {themeChoices.map(({ id, label, description, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`recruiter-theme-option ${themePreference === id ? 'active' : ''}`}
                  onClick={() => handleThemeSelect(id)}
                >
                  <span className="recruiter-theme-icon">
                    <Icon size={17} />
                  </span>
                  <span>
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </span>
                  {themePreference === id && <CheckCircle size={16} />}
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  )
}
