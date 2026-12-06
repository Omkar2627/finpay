import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api.js'
import { clearAuthToken } from '../lib/auth.js'
import { getApiErrorMessage } from '../lib/apiError.js'
import FormField from '../components/FormField.jsx'
import Icon from '../components/Icon.jsx'
import '../App.css'
import './AuthPages.css'
import {
    prepareOperation,
    completeOperation
} from '../lib/idempotency.js'

function formatMoney(value, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))
}

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function WalletPage() {
  const [wallet, setWallet] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [processingAction, setProcessingAction] = useState('')
  const [operationError, setOperationError] = useState('')
  const [operationSuccess, setOperationSuccess] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true

    api.get('/api/wallets/me')
      .then((response) => {
        if (active) setWallet(response.data)
      })
      .catch((error) => {
        if (!active) return

        if (axios.isAxiosError(error) && error.response?.status === 404) {
          setWallet(null)
          return
        }

        if (axios.isAxiosError(error) && error.response?.status === 401) {
          clearAuthToken()
          navigate('/login', {
            replace: true,
            state: { message: 'Your session expired. Please sign in again.' },
          })
          return
        }

        setErrorMessage(
          getApiErrorMessage(error, 'We could not load your wallet. Please try again.'),
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [navigate])

  async function handleCreateWallet() {
    setIsCreating(true)
    setErrorMessage('')

    try {
      const response = await api.post('/api/wallets')
      setWallet(response.data)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      if (axios.isAxiosError(error) && error.response?.status === 409) {
        try {
          const walletResponse = await api.get('/api/wallets/me')
          setWallet(walletResponse.data)
          return
        } catch (refreshError) {
          setErrorMessage(
            getApiErrorMessage(
              refreshError,
              'A wallet already exists, but we could not load it. Please retry.',
            ),
          )
          return
        }
      }

      setErrorMessage(
        getApiErrorMessage(error, 'We could not create your wallet. Please try again.'),
      )
    } finally {
      setIsCreating(false)
    }
  }

  async function handleRetry() {
    setIsLoading(true)
    setErrorMessage('')

    try {
      const response = await api.get('/api/wallets/me')
      setWallet(response.data)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        setWallet(null)
        return
      }

      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      setErrorMessage(
        getApiErrorMessage(error, 'We could not load your wallet. Please try again.'),
      )
    } finally {
      setIsLoading(false)
    }
  }

  async function handleWalletAction(event, action) {
    event.preventDefault()
    if (processingAction !== '') return
    const form = event.currentTarget
    const formData = new FormData(form)
    const amount = String(formData.get('amount') || '').trim()
    const description = String(formData.get('description') || '').trim()

    if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(amount) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setOperationError('Enter an amount greater than zero with no more than 2 decimal places.')
      setOperationSuccess('')
      return
    }

    if (description.length > 255) {
      setOperationError('Description must be 255 characters or fewer.')
      setOperationSuccess('')
      return
    }

    if (wallet?.status !== 'ACTIVE') {
      setOperationError('Your wallet must be active to make this transaction.')
      setOperationSuccess('')
      return
    }

    setProcessingAction(action)
    setOperationError('')
    setOperationSuccess('')

    try {
      const endpoint = action === 'deposit'
        ? '/api/wallets/me/deposit'
        : '/api/wallets/me/withdraw'
      const response = await api.post(endpoint, {
        amount,
        description: description || null,
      })

      setWallet((currentWallet) => currentWallet
        ? { ...currentWallet, balance: response.data.balanceAfter }
        : currentWallet)
      setOperationSuccess(
        `${action === 'deposit' ? 'Deposit' : 'Withdrawal'} completed. Transaction reference: ${response.data.transactionReference}`,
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

      setOperationError(
        getApiErrorMessage(
          error,
          `We could not complete the ${action}. Please try again.`,
        ),
      )
    } finally {
      setProcessingAction('')
    }
  }

  async function handleTransfer(event) {
    event.preventDefault()
    if (processingAction !== '') return
    const form = event.currentTarget
    const formData = new FormData(form)
    const receiverWalletNumber = String(formData.get('receiverWalletNumber') || '').trim()
    const amount = String(formData.get('amount') || '').trim()
    const description = String(formData.get('description') || '').trim()

    if (!receiverWalletNumber || receiverWalletNumber.length > 20) {
      setOperationError('Enter a valid receiver wallet number (20 characters or fewer).')
      setOperationSuccess('')
      return
    }

    if (receiverWalletNumber === wallet?.walletNumber) {
      setOperationError('You cannot transfer money to your own wallet.')
      setOperationSuccess('')
      return
    }

    if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(amount) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setOperationError('Enter an amount greater than zero with no more than 2 decimal places.')
      setOperationSuccess('')
      return
    }

    if (description.length > 255) {
      setOperationError('Description must be 255 characters or fewer.')
      setOperationSuccess('')
      return
    }

    if (wallet?.status !== 'ACTIVE') {
      setOperationError('Your wallet must be active to make this transfer.')
      setOperationSuccess('')
      return
    }

    if (!globalThis.crypto?.randomUUID) {
      setOperationError('This browser cannot create a secure transfer request. Please use an updated browser.')
      setOperationSuccess('')
      return
    }

    const payload = { receiverWalletNumber, amount, description: description || null }
    let pendingTransfer
    try {
      pendingTransfer = prepareOperation('TRANSFER', payload)
    } catch (error) {
      setOperationError(error.message)
      setOperationSuccess('')
      return
    }

    setProcessingAction('transfer')
    setOperationError('')
    setOperationSuccess('')

    try {
      const response = await api.post(
        '/api/transfers',
        JSON.parse(pendingTransfer.payload),
        { headers: { 'Idempotency-Key': pendingTransfer.idempotencyKey } },
      )
      if (!response.data?.transferReference) {
        throw new Error('Transfer result could not be confirmed. Retry with the same details.')
      }
      try {
        completeOperation(pendingTransfer)
      } catch {
        setOperationError('Transfer completed, but pending operation storage could not be updated.')
      }
      setOperationSuccess(
        `Transfer completed. Reference: ${response.data.transferReference}`,
      )
      form.reset()

      try {
        const walletResponse = await api.get('/api/wallets/me')
        setWallet(walletResponse.data)
      } catch (refreshError) {
        if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
          clearAuthToken()
          navigate('/login', {
            replace: true,
            state: { message: 'Your session expired. Please sign in again.' },
          })
          return
        }

        setOperationError('Transfer completed, but your latest wallet balance could not be loaded. Refresh the page to update it.')
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      setOperationError(
        getApiErrorMessage(error, 'We could not complete the transfer. If the result is uncertain, retry with the same details.'),
      )
    } finally {
      setProcessingAction('')
    }
  }

  async function handleMerchantPayment(event) {
    event.preventDefault()
    if (processingAction !== '') return
    const form = event.currentTarget
    const formData = new FormData(form)
    const merchantNumber = String(formData.get('merchantNumber') || '').trim()
    const amount = String(formData.get('amount') || '').trim()
    const description = String(formData.get('description') || '').trim()

    if (!merchantNumber || merchantNumber.length > 20) {
      setOperationError('Enter a valid merchant number (20 characters or fewer).')
      setOperationSuccess('')
      return
    }

    if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(amount) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setOperationError('Enter an amount greater than zero with no more than 2 decimal places.')
      setOperationSuccess('')
      return
    }

    if (description.length > 255) {
      setOperationError('Description must be 255 characters or fewer.')
      setOperationSuccess('')
      return
    }

    if (wallet?.status !== 'ACTIVE') {
      setOperationError('Your wallet must be active to make this payment.')
      setOperationSuccess('')
      return
    }

    if (!globalThis.crypto?.randomUUID) {
      setOperationError('This browser cannot create a secure payment request. Please use an updated browser.')
      setOperationSuccess('')
      return
    }

    const payload = { merchantNumber, amount, description: description || null }
    let pendingPayment
    try {
      pendingPayment = prepareOperation('MERCHANT_PAYMENT', payload)
    } catch (error) {
      setOperationError(error.message)
      setOperationSuccess('')
      return
    }

    setProcessingAction('merchant-payment')
    setOperationError('')
    setOperationSuccess('')

    try {
      const storedPayload = JSON.parse(pendingPayment.payload)
      const response = await api.post(
        `/api/merchants/${encodeURIComponent(storedPayload.merchantNumber)}/payments`,
        { amount: storedPayload.amount, description: storedPayload.description },
        { headers: { 'Idempotency-Key': pendingPayment.idempotencyKey } },
      )
      if (!response.data?.paymentReference) {
        throw new Error('Payment result could not be confirmed. Retry with the same details.')
      }
      try {
        completeOperation(pendingPayment)
      } catch {
        setOperationError('Payment completed, but pending operation storage could not be updated.')
      }
      setOperationSuccess(
        `Payment to ${response.data.businessName} completed. Reference: ${response.data.paymentReference}`,
      )
      form.reset()

      try {
        const walletResponse = await api.get('/api/wallets/me')
        setWallet(walletResponse.data)
      } catch (refreshError) {
        if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
          clearAuthToken()
          navigate('/login', {
            replace: true,
            state: { message: 'Your session expired. Please sign in again.' },
          })
          return
        }

        setOperationError('Payment completed, but your latest wallet balance could not be loaded. Refresh the page to update it.')
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      setOperationError(
        getApiErrorMessage(error, 'We could not complete the payment. If the result is uncertain, retry with the same details.'),
      )
    } finally {
      setProcessingAction('')
    }
  }

  function handleLogout() {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const currency = wallet?.currency || 'INR'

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
          <Link aria-current="page" className="nav-item active" to="/wallet"><Icon name="wallet" /> My wallet</Link>
          <Link className="nav-item" to="/dashboard#activity"><Icon name="transfer" /> Transactions</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-secure"><Icon name="shield" /><span>Protected with<br />FinPay security</span></div>
          <button className="logout-button" onClick={handleLogout} type="button">
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header wallet-page-header">
          <div>
            <p className="dashboard-date">YOUR FINPAY ACCOUNT</p>
            <h1>My wallet</h1>
          </div>
          <Link className="wallet-back-link" to="/dashboard">Back to overview</Link>
        </header>

        {errorMessage && (
          <div className="dashboard-alert" role="alert">
            <span>{errorMessage}</span>
            <button onClick={handleRetry} type="button">Retry</button>
          </div>
        )}

        {isLoading ? (
          <div className="dashboard-loading" role="status">
            <span className="spinner dashboard-spinner" /> Loading your wallet…
          </div>
        ) : wallet ? (
          <>
            <section className="dashboard-welcome wallet-welcome">
              <div>
                <p className="dashboard-kicker">WALLET OVERVIEW</p>
                <h2>Your balance, all in one place.</h2>
                <p>Review your wallet details and current balance.</p>
              </div>
              <div className="welcome-orbit" aria-hidden="true"><span>f</span></div>
            </section>

            <section className="dashboard-stats wallet-stats" aria-label="Wallet details">
              <article className="stat-card balance-card">
                <div className="stat-top">
                  <span className="stat-icon"><Icon name="wallet" /></span>
                  <span className="stat-label">AVAILABLE BALANCE</span>
                  <span className="wallet-status">{wallet.status}</span>
                </div>
                <p className="balance-amount">{formatMoney(wallet.balance, currency)}</p>
                <p className="stat-caption">Current balance in your FinPay wallet</p>
              </article>

              <article className="stat-card wallet-details-card">
                <div className="stat-top">
                  <span className="stat-icon muted-icon"><Icon name="shield" /></span>
                  <span className="stat-label">WALLET DETAILS</span>
                </div>
                <dl className="wallet-detail-list">
                  <div><dt>Wallet number</dt><dd>{wallet.walletNumber || '—'}</dd></div>
                  <div><dt>Currency</dt><dd>{currency}</dd></div>
                  <div><dt>Created</dt><dd>{wallet.createdAt ? formatDate(wallet.createdAt) : '—'}</dd></div>
                </dl>
              </article>
            </section>

            {operationSuccess && (
              <div className="profile-success" role="status">{operationSuccess}</div>
            )}
            {operationError && (
              <div className="form-alert" role="alert">{operationError}</div>
            )}
            <div className="auth-info" role="note">
              These operations update your FinPay wallet balance directly. The current backend does not connect to a bank or card provider.
            </div>
            {wallet.status !== 'ACTIVE' && (
              <div className="dashboard-alert" role="status">
                Deposits and withdrawals are available only while your wallet is active.
              </div>
            )}

            <section className="dashboard-stats wallet-stats" aria-label="Wallet transactions">
              <article className="stat-card" aria-busy={processingAction === 'deposit'}>
                <div className="profile-section-heading">
                  <p className="dashboard-kicker">ADD FUNDS</p>
                  <h2>Deposit to wallet</h2>
                </div>
                <p className="profile-edit-note">The amount is added to your current wallet balance.</p>
                <form onSubmit={(event) => handleWalletAction(event, 'deposit')}>
                  <FormField
                    id="wallet-deposit-amount"
                    label={`Amount (${currency})`}
                    icon={<Icon name="plus" />}
                    hint="Use up to 2 decimal places."
                  >
                    <input
                      autoComplete="off"
                      id="wallet-deposit-amount"
                      inputMode="decimal"
                      name="amount"
                      onChange={() => {
                        setOperationError('')
                        setOperationSuccess('')
                      }}
                      placeholder="0.00"
                      required
                      type="text"
                    />
                  </FormField>
                  <div className="form-field">
                    <label htmlFor="wallet-deposit-description">Description (optional)</label>
                    <div className="field-control">
                      <span className="field-icon"><Icon name="activity" /></span>
                      <input
                        autoComplete="off"
                        id="wallet-deposit-description"
                        maxLength={255}
                        name="description"
                        onChange={() => {
                          setOperationError('')
                          setOperationSuccess('')
                        }}
                        placeholder="What is this deposit for?"
                        type="text"
                      />
                    </div>
                  </div>
                  <button
                    className="create-wallet-button"
                    disabled={processingAction !== '' || wallet.status !== 'ACTIVE'}
                    type="submit"
                  >
                    {processingAction === 'deposit'
                      ? <><span className="spinner" /> Processing…</>
                      : <><Icon name="plus" /> Deposit</>}
                  </button>
                </form>
              </article>

              <article className="stat-card" aria-busy={processingAction === 'withdrawal'}>
                <div className="profile-section-heading">
                  <p className="dashboard-kicker">USE YOUR FUNDS</p>
                  <h2>Withdraw from wallet</h2>
                </div>
                <p className="profile-edit-note">The amount is deducted from your current wallet balance.</p>
                <form onSubmit={(event) => handleWalletAction(event, 'withdrawal')}>
                  <FormField
                    id="wallet-withdrawal-amount"
                    label={`Amount (${currency})`}
                    icon={<Icon name="arrow" />}
                    hint="Cannot exceed your available balance."
                  >
                    <input
                      autoComplete="off"
                      id="wallet-withdrawal-amount"
                      inputMode="decimal"
                      name="amount"
                      onChange={() => {
                        setOperationError('')
                        setOperationSuccess('')
                      }}
                      placeholder="0.00"
                      required
                      type="text"
                    />
                  </FormField>
                  <div className="form-field">
                    <label htmlFor="wallet-withdrawal-description">Description (optional)</label>
                    <div className="field-control">
                      <span className="field-icon"><Icon name="activity" /></span>
                      <input
                        autoComplete="off"
                        id="wallet-withdrawal-description"
                        maxLength={255}
                        name="description"
                        onChange={() => {
                          setOperationError('')
                          setOperationSuccess('')
                        }}
                        placeholder="What is this withdrawal for?"
                        type="text"
                      />
                    </div>
                  </div>
                  <button
                    className="create-wallet-button"
                    disabled={processingAction !== '' || wallet.status !== 'ACTIVE'}
                    type="submit"
                  >
                    {processingAction === 'withdrawal'
                      ? <><span className="spinner" /> Processing…</>
                      : <><Icon name="arrow" /> Withdraw</>}
                  </button>
                </form>
              </article>
            </section>

            <section className="dashboard-stats wallet-stats" aria-label="Wallet transfer">
              <article
                className="stat-card"
                aria-busy={processingAction === 'transfer'}
                style={{ gridColumn: '1 / -1' }}
              >
                <div className="profile-section-heading">
                  <p className="dashboard-kicker">SEND MONEY</p>
                  <h2>Transfer to another wallet</h2>
                </div>
                <p className="profile-edit-note">
                  Transfers require an active receiver wallet with the same currency. Ask the receiver for their wallet number.
                </p>
                <form onSubmit={handleTransfer}>
                  <FormField
                    id="transfer-receiver-wallet"
                    label="Receiver wallet number"
                    icon={<Icon name="wallet" />}
                    hint="You cannot transfer to your own wallet."
                  >
                    <input
                      autoComplete="off"
                      id="transfer-receiver-wallet"
                      maxLength={20}
                      name="receiverWalletNumber"
                      onChange={() => {
                        setOperationError('')
                        setOperationSuccess('')
                      }}
                      placeholder="Enter wallet number"
                      required
                      type="text"
                    />
                  </FormField>
                  <FormField
                    id="transfer-amount"
                    label={`Amount (${currency})`}
                    icon={<Icon name="arrow" />}
                    hint="Cannot exceed your available balance."
                  >
                    <input
                      autoComplete="off"
                      id="transfer-amount"
                      inputMode="decimal"
                      name="amount"
                      onChange={() => {
                        setOperationError('')
                        setOperationSuccess('')
                      }}
                      placeholder="0.00"
                      required
                      type="text"
                    />
                  </FormField>
                  <div className="form-field">
                    <label htmlFor="transfer-description">Description (optional)</label>
                    <div className="field-control">
                      <span className="field-icon"><Icon name="activity" /></span>
                      <input
                        autoComplete="off"
                        id="transfer-description"
                        maxLength={255}
                        name="description"
                        onChange={() => {
                          setOperationError('')
                          setOperationSuccess('')
                        }}
                        placeholder="What is this transfer for?"
                        type="text"
                      />
                    </div>
                  </div>
                  <button
                    className="create-wallet-button"
                    disabled={processingAction !== '' || wallet.status !== 'ACTIVE'}
                    type="submit"
                  >
                    {processingAction === 'transfer'
                      ? <><span className="spinner" /> Processing…</>
                      : <><Icon name="arrow" /> Transfer</>}
                  </button>
                </form>
              </article>
            </section>

            <section className="dashboard-stats wallet-stats" aria-label="Merchant payment">
              <article
                className="stat-card"
                aria-busy={processingAction === 'merchant-payment'}
                style={{ gridColumn: '1 / -1' }}
              >
                <div className="profile-section-heading">
                  <p className="dashboard-kicker">PAY A BUSINESS</p>
                  <h2>Merchant payment</h2>
                </div>
                <p className="profile-edit-note">
                  Pay an approved merchant using their merchant number. This moves funds between FinPay wallets and does not charge a bank or card.
                </p>
                <form onSubmit={handleMerchantPayment}>
                  <FormField
                    id="merchant-payment-number"
                    label="Merchant number"
                    icon={<Icon name="user" />}
                    hint="The merchant must be approved and active."
                  >
                    <input
                      autoComplete="off"
                      id="merchant-payment-number"
                      maxLength={20}
                      name="merchantNumber"
                      onChange={() => {
                        setOperationError('')
                        setOperationSuccess('')
                      }}
                      placeholder="Enter merchant number"
                      required
                      type="text"
                    />
                  </FormField>
                  <FormField
                    id="merchant-payment-amount"
                    label={`Amount (${currency})`}
                    icon={<Icon name="arrow" />}
                    hint="Cannot exceed your available balance."
                  >
                    <input
                      autoComplete="off"
                      id="merchant-payment-amount"
                      inputMode="decimal"
                      name="amount"
                      onChange={() => {
                        setOperationError('')
                        setOperationSuccess('')
                      }}
                      placeholder="0.00"
                      required
                      type="text"
                    />
                  </FormField>
                  <div className="form-field">
                    <label htmlFor="merchant-payment-description">Description (optional)</label>
                    <div className="field-control">
                      <span className="field-icon"><Icon name="activity" /></span>
                      <input
                        autoComplete="off"
                        id="merchant-payment-description"
                        maxLength={255}
                        name="description"
                        onChange={() => {
                          setOperationError('')
                          setOperationSuccess('')
                        }}
                        placeholder="What is this payment for?"
                        type="text"
                      />
                    </div>
                  </div>
                  <button
                    className="create-wallet-button"
                    disabled={processingAction !== '' || wallet.status !== 'ACTIVE'}
                    type="submit"
                  >
                    {processingAction === 'merchant-payment'
                      ? <><span className="spinner" /> Processing…</>
                      : <><Icon name="arrow" /> Pay merchant</>}
                  </button>
                </form>
              </article>
            </section>
          </>
        ) : (
          <section className="wallet-empty-card">
            <span className="wallet-empty-icon"><Icon name="wallet" /></span>
            <p className="dashboard-kicker">GET STARTED</p>
            <h2>You don’t have a wallet yet</h2>
            <p>Create your personal FinPay wallet to view your balance and account details here.</p>
            <button
              className="create-wallet-button"
              disabled={isCreating}
              onClick={handleCreateWallet}
              type="button"
            >
              {isCreating ? <><span className="spinner" /> Creating wallet…</> : <><Icon name="plus" /> Create my wallet</>}
            </button>
          </section>
        )}

        <footer className="dashboard-footer">© 2025 FinPay <span>Here for your next chapter.</span></footer>
      </section>
    </main>
  )
}

export default WalletPage
