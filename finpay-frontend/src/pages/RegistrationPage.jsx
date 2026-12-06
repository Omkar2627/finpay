import { useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import { api } from '../lib/api.js'
import FormField from '../components/FormField.jsx'
import Icon from '../components/Icon.jsx'
import '../App.css'

const initialForm = {
  name: '',
  email: '',
  mobile: '',
  password: '',
  confirmPassword: '',
}

function validateForm(form) {
  const errors = {}
  const name = form.name.trim()
  const email = form.email.trim()
  const mobile = form.mobile.trim()
  const password = form.password

  if (!name) errors.name = 'Enter your full name.'
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.'

  if (!email) errors.email = 'Enter your email address.'
  else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  const digits = mobile.replace(/\D/g, '')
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

  if (!password) errors.password = 'Create a password.'
  else if (password.length < 8 || password.length > 100) {
    errors.password = 'Password must be between 8 and 100 characters.'
  }

  if (!form.confirmPassword) errors.confirmPassword = 'Confirm your password.'
  else if (form.confirmPassword !== password) {
    errors.confirmPassword = 'Your passwords do not match.'
  }

  return errors
}

function getApiError(error) {
  if (!axios.isAxiosError(error)) {
    return 'Something went wrong. Please try again.'
  }

  if (!error.response) {
    return 'We couldn’t connect to FinPay. Check your connection and try again.'
  }

  const { data } = error.response
  if (typeof data === 'string' && data.trim()) return data
  if (data && typeof data.message === 'string') return data.message
  if (error.response.status >= 500) {
    return 'Our service is temporarily unavailable. Please try again shortly.'
  }

  return 'We couldn’t create your account. Review your details and try again.'
}

function RegistrationPage() {
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [created, setCreated] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setSubmitError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const validationErrors = validateForm(form)
    setErrors(validationErrors)
    setSubmitError('')

    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await api.post('/api/auth/register', {
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        password: form.password,
      })
      setCreated(true)
    } catch (error) {
      const responseData = axios.isAxiosError(error) ? error.response?.data : null
      if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
        const fieldErrors = Object.fromEntries(
          Object.entries(responseData).filter(
            ([field, message]) =>
              Object.prototype.hasOwnProperty.call(initialForm, field) &&
              typeof message === 'string',
          ),
        )
        if (Object.keys(fieldErrors).length > 0) {
          setErrors((current) => ({ ...current, ...fieldErrors }))
          setSubmitError(
            typeof responseData.message === 'string' ? responseData.message : '',
          )
        } else {
          setSubmitError(getApiError(error))
        }
      } else {
        setSubmitError(getApiError(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (created) {
    return (
      <main className="page-shell">
        <section className="success-card" aria-live="polite">
          <div className="success-icon"><Icon name="check" /></div>
          <p className="eyebrow">WELCOME TO FINPAY</p>
          <h1>Your account is ready.</h1>
          <p className="success-copy">
            Thanks for joining us, {form.name.trim().split(/\s+/)[0]}. Your registration is complete.
          </p>
          <Link className="secondary-button" to="/login">
            Continue to sign in <Icon name="arrow" />
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="page-shell">
      <section className="signup-layout" aria-label="Create a FinPay account">
        <aside className="brand-panel">
          <Link className="brand" to="/register" aria-label="Finpay Digial Payment App">
            <span className="brand-mark"><span /></span>
            <span className="brand-wordmark"><strong>Finpay</strong><small>Digial Payment App</small></span>
          </Link>

          <div className="brand-message">
            <span className="brand-kicker"><Icon name="spark" /> MONEY, MADE CLEAR</span>
            <h1>Make room for<br />what matters.</h1>
            <p>A simpler way to manage your money, built around you.</p>
          </div>

          <div className="orbit-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="orbit-center"><span>f</span></div>
            <span className="orbit-dot dot-one" />
            <span className="orbit-dot dot-two" />
            <span className="orbit-dot dot-three" />
          </div>

          <div className="trust-note">
            <span className="trust-icon"><Icon name="shield" /></span>
            <span><strong>Your money, protected.</strong><small>Security that’s built in from day one.</small></span>
          </div>
          <span className="panel-caption">A little more you. A lot less worry.</span>
        </aside>

        <section className="form-panel">
          <div className="form-topline">
            <span className="mobile-brand"><span className="brand-mark"><span /></span> finpay</span>
            <p>Already with us? <Link to="/login">Sign in</Link></p>
          </div>

          <div className="form-content">
            <div className="form-heading">
              <p className="eyebrow">GET STARTED — IT’S FREE</p>
              <h2>Create your account</h2>
              <p className="form-intro">Your better money experience starts here.</p>
            </div>

            <form className="signup-form" onSubmit={handleSubmit} noValidate>
              <FormField id="name" label="Full name" icon={<Icon name="user" />} error={errors.name}>
                <input
                  autoComplete="name"
                  id="name"
                  maxLength={100}
                  name="name"
                  onChange={updateField}
                  placeholder="e.g. Alex Morgan"
                  value={form.name}
                />
              </FormField>

              <FormField id="email" label="Email address" icon={<Icon name="mail" />} error={errors.email}>
                <input
                  autoComplete="email"
                  id="email"
                  name="email"
                  onChange={updateField}
                  placeholder="you@example.com"
                  type="email"
                  value={form.email}
                />
              </FormField>

              <FormField id="mobile" label="Mobile number" icon={<Icon name="phone" />} error={errors.mobile}>
                <input
                  autoComplete="tel"
                  id="mobile"
                  inputMode="tel"
                  maxLength={15}
                  name="mobile"
                  onChange={updateField}
                  placeholder="Your mobile number"
                  type="tel"
                  value={form.mobile}
                />
              </FormField>

              <FormField id="password" label="Password" icon={<Icon name="lock" />} error={errors.password} hint="Use at least 8 characters.">
                <input
                  autoComplete="new-password"
                  id="password"
                  maxLength={100}
                  name="password"
                  onChange={updateField}
                  placeholder="At least 8 characters"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                />
                <button
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  type="button"
                >
                  <Icon name="eye" />
                </button>
              </FormField>

              <FormField id="confirmPassword" label="Confirm password" icon={<Icon name="lock" />} error={errors.confirmPassword}>
                <input
                  autoComplete="new-password"
                  id="confirmPassword"
                  name="confirmPassword"
                  onChange={updateField}
                  placeholder="Enter your password again"
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                />
              </FormField>

              {submitError && (
                <div className="form-alert" role="alert">
                  <span className="alert-mark">!</span>
                  <span>{submitError}</span>
                </div>
              )}

              <button className="submit-button" disabled={isSubmitting} type="submit">
                {isSubmitting ? <><span className="spinner" /> Creating your account…</> : <>Create account <Icon name="arrow" /></>}
              </button>
              <p className="terms">
                By creating an account, you agree to our <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.
              </p>
            </form>

            <div className="secure-caption"><Icon name="shield" /> Your information is encrypted and secure</div>
          </div>
          <footer className="form-footer"><span>© 2025 FinPay</span><span>Made for your next chapter.</span></footer>
        </section>
      </section>
    </main>
  )
}

export default RegistrationPage
