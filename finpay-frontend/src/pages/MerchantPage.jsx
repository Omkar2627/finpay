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

const REFUND_IDEMPOTENCY_KEY = 'finpay_pending_refund_idempotency_key'

function getMerchantForm(merchant) {
  return {
    businessName: merchant?.businessName || '',
    businessType: merchant?.businessType || '',
    contactEmail: merchant?.contactEmail || '',
    contactMobile: merchant?.contactMobile || '',
  }
}

function validateMerchantForm(form) {
  const errors = {}
  const businessName = form.businessName.trim()
  const businessType = form.businessType.trim()
  const contactEmail = form.contactEmail.trim()
  const contactMobile = form.contactMobile.trim()

  if (!businessName) errors.businessName = 'Enter your business name.'
  else if (businessName.length > 150) errors.businessName = 'Business name must be 150 characters or fewer.'

  if (!businessType) errors.businessType = 'Enter your business type.'
  else if (businessType.length > 50) errors.businessType = 'Business type must be 50 characters or fewer.'

  if (!contactEmail) errors.contactEmail = 'Enter a contact email.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    errors.contactEmail = 'Enter a valid contact email.'
  } else if (contactEmail.length > 150) {
    errors.contactEmail = 'Contact email must be 150 characters or fewer.'
  }

  if (!/^[0-9]{10,15}$/.test(contactMobile)) {
    errors.contactMobile = 'Enter 10 to 15 digits, without spaces or symbols.'
  }

  return errors
}

function getStatusMessage(status) {
  if (status === 'PENDING') return 'Your application is waiting for admin review.'
  if (status === 'ACTIVE') return 'Your merchant account is approved.'
  if (status === 'SUSPENDED') return 'Your merchant account is suspended. Contact an administrator for help.'
  if (status === 'REJECTED') return 'Your merchant application was rejected. Contact an administrator for details.'
  return 'Your merchant account status is shown below.'
}

function MerchantRefundForm({ navigate }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const paymentReference = String(formData.get('paymentReference') || '').trim()
    const amount = String(formData.get('amount') || '').trim()
    const reason = String(formData.get('reason') || '').trim()

    if (!paymentReference || paymentReference.length > 100) {
      setErrorMessage('Enter a valid payment reference.')
      setSuccessMessage('')
      return
    }

    if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(amount) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setErrorMessage('Enter a refund amount greater than zero with no more than 2 decimal places.')
      setSuccessMessage('')
      return
    }

    if (!reason) {
      setErrorMessage('Enter a reason for the refund.')
      setSuccessMessage('')
      return
    }

    if (reason.length > 255) {
      setErrorMessage('Refund reason must be 255 characters or fewer.')
      setSuccessMessage('')
      return
    }

    if (!globalThis.crypto?.randomUUID) {
      setErrorMessage('This browser cannot create a secure refund request. Please use an updated browser.')
      setSuccessMessage('')
      return
    }

    let idempotencyKey
    try {
      idempotencyKey = sessionStorage.getItem(REFUND_IDEMPOTENCY_KEY) || crypto.randomUUID()
      sessionStorage.setItem(REFUND_IDEMPOTENCY_KEY, idempotencyKey)
    } catch {
      setErrorMessage('Could not prepare a safe refund retry. Check your browser storage settings and try again.')
      setSuccessMessage('')
      return
    }

    setIsSubmitting(true)
    setErrorMessage('')
    setSuccessMessage('')

    try {
      const response = await api.post(
        `/api/merchant-payments/${encodeURIComponent(paymentReference)}/refunds`,
        { amount, reason },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      )

      sessionStorage.removeItem(REFUND_IDEMPOTENCY_KEY)
      setSuccessMessage(
        `Refund completed for payment ${response.data.paymentReference}. Refund reference: ${response.data.refundReference}`,
      )
      form.reset()
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      if (axios.isAxiosError(error) && error.response && error.response.status < 500) {
        sessionStorage.removeItem(REFUND_IDEMPOTENCY_KEY)
      }

      setErrorMessage(
        getApiErrorMessage(error, 'We could not complete the refund. If the result is uncertain, retry with the same details.'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="profile-form-card">
      <div className="profile-section-heading">
        <p className="dashboard-kicker">REFUND A PAYMENT</p>
        <h2>Issue a merchant refund</h2>
      </div>
      <p className="profile-edit-note">
        The backend immediately credits the original customer’s FinPay wallet and deducts your merchant wallet. This does not reverse a bank or card payment.
      </p>
      {errorMessage && <div className="form-alert" role="alert">{errorMessage}</div>}
      {successMessage && <div className="profile-success" role="status">{successMessage}</div>}
      <form className="profile-form" onSubmit={handleSubmit}>
        <FormField
          id="refund-payment-reference"
          label="Original payment reference"
          icon={<Icon name="activity" />}
          hint="Enter the reference from the original payment."
        >
          <input
            autoComplete="off"
            id="refund-payment-reference"
            maxLength={100}
            name="paymentReference"
            onChange={() => {
              setErrorMessage('')
              setSuccessMessage('')
            }}
            placeholder="For example, PAY-…"
            required
            type="text"
          />
        </FormField>
        <FormField
          id="refund-amount"
          label="Refund amount (INR)"
          icon={<Icon name="arrow" />}
          hint="Cannot exceed the payment’s remaining refundable amount."
        >
          <input
            autoComplete="off"
            id="refund-amount"
            inputMode="decimal"
            name="amount"
            onChange={() => {
              setErrorMessage('')
              setSuccessMessage('')
            }}
            placeholder="0.00"
            required
            type="text"
          />
        </FormField>
        <FormField
          id="refund-reason"
          label="Refund reason"
          icon={<Icon name="activity" />}
          hint="Required; up to 255 characters."
        >
          <input
            autoComplete="off"
            id="refund-reason"
            maxLength={255}
            name="reason"
            onChange={() => {
              setErrorMessage('')
              setSuccessMessage('')
            }}
            placeholder="Explain why you are issuing this refund"
            required
            type="text"
          />
        </FormField>
        <div className="profile-form-actions">
          <button className="create-wallet-button" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? <><span className="spinner" /> Processing…</>
              : 'Issue refund'}
          </button>
        </div>
      </form>
    </section>
  )
}

function MerchantPage() {
  const [merchant, setMerchant] = useState(null)
  const [form, setForm] = useState(getMerchantForm(null))
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadFailed, setIsLoadFailed] = useState(false)
  const [merchantMissing, setMerchantMissing] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    api.get('/api/merchants/me')
      .then((response) => {
        if (!active) return
        setMerchant(response.data)
        setForm(getMerchantForm(response.data))
        setMerchantMissing(false)
        setIsLoadFailed(false)
        setErrorMessage('')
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

        if (axios.isAxiosError(error) && error.response?.status === 404) {
          setMerchant(null)
          setForm(getMerchantForm(null))
          setMerchantMissing(true)
          setIsLoadFailed(false)
          setErrorMessage('')
          return
        }

        setIsLoadFailed(true)
        setErrorMessage(
          getApiErrorMessage(error, 'We could not load your merchant profile. Please try again.'),
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [loadAttempt, navigate])

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
    setErrorMessage('')
    setSuccessMessage('')
  }

  function cancelEditing() {
    setForm(getMerchantForm(merchant))
    setFieldErrors({})
    setErrorMessage('')
    setIsEditing(false)
  }

  function handleRetry() {
    setIsLoading(true)
    setIsLoadFailed(false)
    setErrorMessage('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  async function handleSave(event) {
    event.preventDefault()
    const validationErrors = validateMerchantForm(form)
    setFieldErrors(validationErrors)
    setErrorMessage('')
    setSuccessMessage('')

    if (Object.keys(validationErrors).length > 0) return

    setIsSaving(true)
    try {
      const request = {
        businessName: form.businessName.trim(),
        businessType: form.businessType.trim(),
        contactEmail: form.contactEmail.trim(),
        contactMobile: form.contactMobile.trim(),
      }
      const response = merchant
        ? await api.put('/api/merchants/me', request)
        : await api.post('/api/merchants', request)

      setMerchant(response.data)
      setForm(getMerchantForm(response.data))
      setMerchantMissing(false)
      setIsEditing(false)
      setSuccessMessage(merchant ? 'Your merchant profile was updated.' : 'Your merchant application was submitted.')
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
              ['businessName', 'businessType', 'contactEmail', 'contactMobile'].includes(field) &&
              typeof message === 'string',
          ),
        )
        if (Object.keys(apiFieldErrors).length > 0) {
          setFieldErrors(apiFieldErrors)
        }
      }

      setErrorMessage(
        getApiErrorMessage(error, 'We could not save your merchant profile. Please try again.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  function handleLogout() {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const formTitle = merchant ? 'Update business details' : 'Register your business'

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
          <Link aria-current="page" className="nav-item active" to="/merchant"><Icon name="user" /> Merchant portal</Link>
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
            <p className="dashboard-date">BUSINESS ACCOUNT</p>
            <h1>Merchant portal</h1>
          </div>
          <Link className="wallet-back-link" to="/dashboard">Back to overview</Link>
        </header>

        {errorMessage && (
          <div className="dashboard-alert" role="alert">
            <span>{errorMessage}</span>
            {isLoadFailed && <button onClick={handleRetry} type="button">Retry</button>}
          </div>
        )}
        {successMessage && <div className="profile-success" role="status">{successMessage}</div>}

        {isLoading ? (
          <div className="dashboard-loading" role="status">
            <span className="spinner dashboard-spinner" /> Loading your merchant profile…
          </div>
        ) : isLoadFailed ? (
          <section className="profile-details-card">
            <h2>Merchant profile unavailable</h2>
            <p className="profile-edit-note">Retry loading your profile before making changes.</p>
          </section>
        ) : merchantMissing || isEditing ? (
          <section className="profile-form-card">
            <div className="profile-section-heading">
              <p className="dashboard-kicker">{merchantMissing ? 'GET STARTED' : 'BUSINESS DETAILS'}</p>
              <h2>{formTitle}</h2>
            </div>
            {merchantMissing && (
              <p className="profile-edit-note">
                New merchant accounts start as pending and require administrator approval before merchant operations are available.
              </p>
            )}
            <form className="profile-form" onSubmit={handleSave} noValidate>
              <FormField
                id="merchant-business-name"
                label="Business name"
                icon={<Icon name="user" />}
                error={fieldErrors.businessName}
              >
                <input
                  autoComplete="organization"
                  id="merchant-business-name"
                  maxLength={150}
                  name="businessName"
                  onChange={updateField}
                  type="text"
                  value={form.businessName}
                />
              </FormField>
              <FormField
                id="merchant-business-type"
                label="Business type"
                icon={<Icon name="activity" />}
                error={fieldErrors.businessType}
              >
                <input
                  id="merchant-business-type"
                  maxLength={50}
                  name="businessType"
                  onChange={updateField}
                  placeholder="For example, retail"
                  type="text"
                  value={form.businessType}
                />
              </FormField>
              <FormField
                id="merchant-contact-email"
                label="Business contact email"
                icon={<Icon name="mail" />}
                error={fieldErrors.contactEmail}
              >
                <input
                  autoComplete="email"
                  id="merchant-contact-email"
                  maxLength={150}
                  name="contactEmail"
                  onChange={updateField}
                  type="email"
                  value={form.contactEmail}
                />
              </FormField>
              <FormField
                id="merchant-contact-mobile"
                label="Business contact mobile"
                icon={<Icon name="phone" />}
                error={fieldErrors.contactMobile}
                hint="Enter 10 to 15 digits without spaces or symbols."
              >
                <input
                  autoComplete="tel"
                  id="merchant-contact-mobile"
                  maxLength={15}
                  name="contactMobile"
                  onChange={updateField}
                  type="tel"
                  value={form.contactMobile}
                />
              </FormField>
              <div className="profile-form-actions">
                {merchant && (
                  <button
                    className="profile-cancel-button"
                    disabled={isSaving}
                    onClick={cancelEditing}
                    type="button"
                  >
                    Cancel
                  </button>
                )}
                <button className="create-wallet-button" disabled={isSaving} type="submit">
                  {isSaving
                    ? <><span className="spinner" /> Saving…</>
                    : merchant ? 'Save changes' : 'Submit application'}
                </button>
              </div>
            </form>
          </section>
        ) : merchant ? (
          <section className="profile-details-card">
            <div className="profile-section-heading">
              <p className="dashboard-kicker">BUSINESS PROFILE</p>
              <h2>{merchant.businessName}</h2>
            </div>
            <p className="profile-edit-note">{getStatusMessage(merchant.status)}</p>
            <dl className="profile-details-list">
              <div><dt>Merchant number</dt><dd>{merchant.merchantNumber || '—'}</dd></div>
              <div><dt>Status</dt><dd><span className="profile-status">{merchant.status}</span></dd></div>
              <div><dt>Business type</dt><dd>{merchant.businessType || '—'}</dd></div>
              <div><dt>Contact email</dt><dd>{merchant.contactEmail || '—'}</dd></div>
              <div><dt>Contact mobile</dt><dd>{merchant.contactMobile || '—'}</dd></div>
            </dl>
            <div className="profile-form-actions">
              <button
                className="create-wallet-button"
                onClick={() => {
                  setForm(getMerchantForm(merchant))
                  setFieldErrors({})
                  setErrorMessage('')
                  setSuccessMessage('')
                  setIsEditing(true)
                }}
                type="button"
              >
                Edit business details
              </button>
            </div>
          </section>
        ) : null}

        {merchant?.status === 'ACTIVE' && <MerchantRefundForm navigate={navigate} />}

        <footer className="dashboard-footer">© 2025 FinPay <span>Here for your business.</span></footer>
      </section>
    </main>
  )
}

export default MerchantPage
