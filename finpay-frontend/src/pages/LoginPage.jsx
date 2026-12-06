import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiError.js'
import FormField from '../components/FormField.jsx'
import Icon from '../components/Icon.jsx'

import {
    setAuthToken,
    setUserRole,
    normalizeRole,
    clearAuthToken,
    isTokenExpired
} from '../lib/auth.js'

import '../App.css'
import './AuthPages.css'

  function LoginPage() {
    const [form, setForm] = useState({ email: '', password: '' })
    const [errors, setErrors] = useState({})
    const [submitError, setSubmitError] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()

    function updateField(event) {
      const { name, value } = event.target
      setForm((current) => ({ ...current, [name]: value }))
      setErrors((current) => ({ ...current, [name]: '' }))
      setSubmitError('')
    }

  
  // async function handleSubmit(event) {

  //     event.preventDefault()

  //     const nextErrors = {}
  //     const email = form.email.trim()

  //     if (!email) {
  //         nextErrors.email = 'Enter your email address.'
  //     } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  //         nextErrors.email = 'Enter a valid email address.'
  //     }

  //     if (!form.password) {
  //         nextErrors.password = 'Enter your password.'
  //     }

  //     setErrors(nextErrors)
  //     setSubmitError('')

  //     if (Object.keys(nextErrors).length > 0) {
  //         return
  //     }

  //     setIsSubmitting(true)

  //     try {

  //         clearAuthToken()

  //         const response = await api.post(
  //             '/api/auth/login',
  //             {
  //                 email,
  //                 password: form.password
  //             }
  //         )

  //         const token = response.data?.token

  //         if (typeof token !== 'string' || !token) {
  //             throw new Error(
  //                 'Authentication token is missing.'
  //             )
  //         }

  //         if (isTokenExpired(token)) {
  //             throw new Error(
  //                 'The authentication token is invalid or expired.'
  //             )
  //         }

  //         const backendRole = response.data?.role

  //         const role = normalizeRole(backendRole)

  //         if (!role) {
  //             throw new Error(
  //                 'Backend did not return a valid user role.'
  //             )
  //         }

  //         setAuthToken(token)
  //         setUserRole(role)

  //         navigate(
  //             role === 'ADMIN' ? '/admin' : '/dashboard',
  //             { replace: true }
  //         )

  //     } catch (error) {

  //         clearAuthToken()

  //         setSubmitError(
  //             getApiErrorMessage(
  //                 error,
  //                 'Unable to sign in. Please check your credentials.'
  //             )
  //         )

  //     } finally {

  //         setIsSubmitting(false)
  //     }
  // }

async function handleSubmit(event) {

    event.preventDefault()

    if (isSubmitting) return

    const nextErrors = {}
    const email = form.email.trim()

    // 1. Validate email

    if (!email) {
        nextErrors.email = 'Enter your email address.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        nextErrors.email = 'Enter a valid email address.'
    }

    // 2. Validate password

    if (!form.password) {
        nextErrors.password = 'Enter your password.'
    }

    setErrors(nextErrors)
    setSubmitError('')

    if (Object.keys(nextErrors).length > 0) {
        return
    }

    setIsSubmitting(true)

    try {

        // 3. Clear previous authentication

        clearAuthToken()

        // 4. Call Spring Boot login API

        const response = await api.post(
            '/api/auth/login',
            {
                email,
                password: form.password
            }
        )

        // 5. Extract token and role from API response

        const token = response.data?.token
        const backendRole = response.data?.role

        // 6. Validate token

        if (typeof token !== 'string' || !token) {
            throw new Error(
                'Authentication token is missing.'
            )
        }

        if (isTokenExpired(token)) {
            throw new Error(
                'The authentication token is invalid or expired.'
            )
        }

        // 7. Normalize backend role

        const role = normalizeRole(backendRole)

        if (!role) {
            throw new Error(
                'Backend did not return a valid user role.'
            )
        }

        // 8. Store authentication details

        setAuthToken(token)
        setUserRole(role)

        // 9. Navigate based on role

        navigate(
            role === 'ADMIN' ? '/admin' : '/dashboard',
            { replace: true }
        )

    } catch (error) {

        // 10. Clear authentication on failure

        clearAuthToken()

        setSubmitError(
            getApiErrorMessage(
                error,
                'Unable to sign in. Please check your credentials.'
            )
        )

    } finally {

        setIsSubmitting(false)
    }
}




    return (
      <main className="auth-page">
        <section className="auth-card">
          <aside className="auth-aside">
            <Link className="auth-brand" to="/register" aria-label="Finpay Digial Payment App">
              <span className="brand-mark"><span /></span>
              <span className="brand-wordmark"><strong>Finpay</strong><small>Digial Payment App</small></span>
            </Link>
            <div className="auth-aside-copy">
              <span className="brand-kicker"><Icon name="spark" /> YOUR MONEY, IN SYNC</span>
              <h1>Good to have<br />you back.</h1>
              <p>Pick up right where you left off. Your financial life, all in one place.</p>
            </div>
            <div className="auth-aside-foot"><Icon name="shield" /> Secure access to your account</div>
          </aside>

          <section className="auth-main">
            <div className="auth-topline">
              <span className="auth-mobile-brand"><span className="brand-mark"><span /></span> finpay</span>
              <p>New to FinPay? <Link to="/register">Create account</Link></p>
            </div>

            <div className="auth-form-wrap">
              <p className="eyebrow">WELCOME BACK</p>
              <h2>Sign in to FinPay</h2>
              <p className="auth-intro">Enter your details to access your account.</p>

              {location.state?.message && (
                <div className="auth-info" role="status">{location.state.message}</div>
              )}

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <FormField id="login-email" label="Email address" icon={<Icon name="mail" />} error={errors.email}>
                  <input
                    autoComplete="email"
                    id="login-email"
                    name="email"
                    onChange={updateField}
                    placeholder="you@example.com"
                    type="email"
                    value={form.email}
                  />
                </FormField>

                <FormField id="login-password" label="Password" icon={<Icon name="lock" />} error={errors.password}>
                  <input
                    autoComplete="current-password"
                    id="login-password"
                    name="password"
                    onChange={updateField}
                    placeholder="Your password"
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

                {submitError && <div className="form-alert" role="alert">{submitError}</div>}

                <button className="submit-button auth-submit" disabled={isSubmitting} type="submit">
                  {isSubmitting ? <><span className="spinner" /> Signing in…</> : <>Sign in <Icon name="arrow" /></>}
                </button>
              </form>

              <p className="auth-security"><Icon name="shield" /> Your connection is protected</p>
            </div>
            <footer className="auth-footer">© 2025 FinPay <span>Money, made clear.</span></footer>
          </section>
        </section>
      </main>
    )
  }

  export default LoginPage
