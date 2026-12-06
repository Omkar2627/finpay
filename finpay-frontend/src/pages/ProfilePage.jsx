import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import FormField from '../components/FormField.jsx'
import Icon from '../components/Icon.jsx'
import { api } from '../lib/api.js'
import { clearAuthToken } from '../lib/auth.js'
import { getApiErrorMessage } from '../lib/apiError.js'
import '../App.css'
import './AuthPages.css'

function getProfileForm(profile) {
  return {
    name: profile.name || '',
    email: profile.email || '',
    mobile: profile.mobile || '',
  }
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function validateProfile(form) {
  const errors = {}
  const name = form.name.trim()
  const email = form.email.trim()
  const mobile = form.mobile.trim()
  const digits = mobile.replace(/\D/g, '')

  if (!name) errors.name = 'Enter your name.'
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.'

  if (!email) errors.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!mobile) errors.mobile = 'Enter your mobile number.'
  else if (
    mobile.length < 10 ||
    mobile.length > 15 ||
    !/^[+\d\s()-]+$/.test(mobile) ||
    digits.length < 10 ||
    digits.length > 15
  ) {
    errors.mobile = 'Use 10–15 digits, with an optional country code.'
  }

  return errors
}

function ProfilePage() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', mobile: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    api.get('/api/users/me')
      .then((response) => {
        if (!active) return
        setProfile(response.data)
        setForm(getProfileForm(response.data))
      })
      .catch((error) => {
        if (!active) return
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          clearAuthToken()
          navigate('/login', {
            replace: true,
            state: { message: 'Your session expired. Please sign in again.' },
          })
          return
        }
        setErrorMessage(
          getApiErrorMessage(error, 'We could not load your profile. Please try again.'),
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [navigate])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
    setErrorMessage('')
    setSuccessMessage('')
  }

  function cancelEditing() {
    setForm(getProfileForm(profile))
    setFieldErrors({})
    setErrorMessage('')
    setIsEditing(false)
  }

  async function handleSave(event) {
    event.preventDefault()
    const validationErrors = validateProfile(form)
    setFieldErrors(validationErrors)
    setErrorMessage('')
    setSuccessMessage('')

    if (Object.keys(validationErrors).length > 0) return

    setIsSaving(true)
    try {
      const response = await api.put('/api/users/me', {
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      })
      const updatedProfile = response.data
      setProfile(updatedProfile)
      setForm(getProfileForm(updatedProfile))

      if (updatedProfile.email !== profile.email) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your email was updated. Sign in again with your new email address.' },
        })
        return
      }

      setIsEditing(false)
      setSuccessMessage('Your profile was updated.')
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      const data = axios.isAxiosError(error) ? error.response?.data : null
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        const apiFieldErrors = Object.fromEntries(
          Object.entries(data).filter(
            ([field, message]) =>
              ['name', 'email', 'mobile'].includes(field) &&
              typeof message === 'string',
          ),
        )
        if (Object.keys(apiFieldErrors).length > 0) {
          setFieldErrors(apiFieldErrors)
        }
      }

      setErrorMessage(
        getApiErrorMessage(error, 'We could not save your profile. Please try again.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  function handleLogout() {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const firstName = profile?.name?.trim().split(/\s+/)[0] || 'there'

  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to="/dashboard" aria-label="Finpay Digial Payment App">
          <span className="brand-mark"><span /></span>
          <span className="brand-wordmark"><strong>Finpay</strong><small>Digial Payment App</small></span>
        </Link>
        <p className="dashboard-nav-label">YOUR SPACE</p>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          <Link className="nav-item" to="/dashboard"><Icon name="activity" /> Overview</Link>
          <Link className="nav-item" to="/wallet"><Icon name="wallet" /> My wallet</Link>
          <Link className="nav-item" to="/dashboard#activity"><Icon name="transfer" /> Transactions</Link>
          <Link aria-current="page" className="nav-item active" to="/profile"><Icon name="user" /> My profile</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-secure"><Icon name="shield" /><span>Protected with<br />FinPay security</span></div>
          <button className="logout-button" onClick={handleLogout} type="button">
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header profile-page-header">
          <div>
            <p className="dashboard-date">YOUR FINPAY ACCOUNT</p>
            <h1>My profile</h1>
          </div>
          <Link className="wallet-back-link" to="/dashboard">Back to overview</Link>
        </header>

        {errorMessage && <div className="dashboard-alert" role="alert">{errorMessage}</div>}
        {successMessage && <div className="profile-success" role="status">{successMessage}</div>}

        {isLoading ? (
          <div className="dashboard-loading" role="status">
            <span className="spinner dashboard-spinner" /> Loading your profile…
          </div>
        ) : profile ? (
          <>
            <section className="profile-intro-card">
              <span className="profile-large-avatar">{firstName.charAt(0).toUpperCase()}</span>
              <div>
                <p className="dashboard-kicker">ACCOUNT PROFILE</p>
                <h2>{profile.name}</h2>
                <p>{profile.email}</p>
              </div>
              {!isEditing && (
                <button className="profile-edit-button" onClick={() => setIsEditing(true)} type="button">
                  Edit profile
                </button>
              )}
            </section>

            {isEditing ? (
              <form className="profile-form-card" onSubmit={handleSave} noValidate>
                <div className="profile-section-heading">
                  <div>
                    <p className="dashboard-kicker">PERSONAL INFORMATION</p>
                    <h2>Edit your details</h2>
                  </div>
                </div>
                <FormField id="profile-name" label="Full name" icon={<Icon name="user" />} error={fieldErrors.name}>
                  <input
                    autoComplete="name"
                    id="profile-name"
                    maxLength={100}
                    name="name"
                    onChange={updateField}
                    value={form.name}
                  />
                </FormField>
                <FormField id="profile-email" label="Email address" icon={<Icon name="mail" />} error={fieldErrors.email}>
                  <input
                    autoComplete="email"
                    id="profile-email"
                    name="email"
                    onChange={updateField}
                    type="email"
                    value={form.email}
                  />
                </FormField>
                <FormField id="profile-mobile" label="Mobile number" icon={<Icon name="phone" />} error={fieldErrors.mobile}>
                  <input
                    autoComplete="tel"
                    id="profile-mobile"
                    inputMode="tel"
                    maxLength={15}
                    name="mobile"
                    onChange={updateField}
                    type="tel"
                    value={form.mobile}
                  />
                </FormField>

                <p className="profile-edit-note">
                  Changing your email signs you out. Sign in again with your updated email.
                </p>
                <div className="profile-form-actions">
                  <button className="profile-cancel-button" disabled={isSaving} onClick={cancelEditing} type="button">
                    Cancel
                  </button>
                  <button className="create-wallet-button" disabled={isSaving} type="submit">
                    {isSaving ? <><span className="spinner" /> Saving…</> : 'Save changes'}
                  </button>
                </div>
              </form>
            ) : (
              <section className="profile-details-card" aria-label="Profile details">
                <div className="profile-section-heading">
                  <div>
                    <p className="dashboard-kicker">PERSONAL INFORMATION</p>
                    <h2>Your details</h2>
                  </div>
                </div>
                <dl className="profile-details-list">
                  <div><dt>Full name</dt><dd>{profile.name || '—'}</dd></div>
                  <div><dt>Email address</dt><dd>{profile.email || '—'}</dd></div>
                  <div><dt>Mobile number</dt><dd>{profile.mobile || '—'}</dd></div>
                  <div><dt>Account status</dt><dd><span className="profile-status">{profile.status || '—'}</span></dd></div>
                  <div><dt>Member since</dt><dd>{formatDate(profile.createdAt)}</dd></div>
                  <div><dt>Last updated</dt><dd>{formatDate(profile.updatedAt)}</dd></div>
                </dl>
              </section>
            )}
          </>
        ) : (
          <div className="wallet-empty-card">
            <span className="wallet-empty-icon"><Icon name="user" /></span>
            <h2>Profile unavailable</h2>
            <p>We could not load your profile information.</p>
            <button className="create-wallet-button" onClick={() => window.location.reload()} type="button">
              Reload profile
            </button>
          </div>
        )}

        <footer className="dashboard-footer">© 2025 FinPay <span>Here for your next chapter.</span></footer>
      </section>
    </main>
  )
}

export default ProfilePage
