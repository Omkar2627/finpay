import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api.js'
import { clearAuthToken } from '../lib/auth.js'
import { getApiErrorMessage } from '../lib/apiError.js'
import Icon from '../components/Icon.jsx'
import '../App.css'
import './AuthPages.css'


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

function isOutgoing(type) {
  return ['WITHDRAWAL', 'TRANSFER_SENT', 'MERCHANT_PAYMENT'].includes(type)
}

async function fetchDashboardData() {
  const [userResponse, walletResponse] = await Promise.all([
    api.get('/api/users/me'),
    api.get('/api/wallets/me').catch((error) => {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null
      }
      throw error
    }),
  ])
  const wallet = walletResponse?.data ?? null
  const transactionResponse = wallet ? await api.get('/api/transactions/me') : null

  return {
    user: userResponse.data,
    wallet,
    transactions: transactionResponse?.data ?? [],
  }
}

function DashboardPage() {
  const [user, setUser] = useState(null)
  const [wallet, setWallet] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreatingWallet, setIsCreatingWallet] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [transactionDetails, setTransactionDetails] = useState(null)
  const [transactionDetailError, setTransactionDetailError] = useState('')
  const [loadingTransactionReference, setLoadingTransactionReference] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    fetchDashboardData()
      .then((data) => {
        if (!active) return
        setUser(data.user)
        setWallet(data.wallet)
        setTransactions(data.transactions)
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
          getApiErrorMessage(error, 'We could not load your account. Please try again.'),
        )
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [navigate])

  async function handleRetry() {
    setIsLoading(true)
    setErrorMessage('')
    try {
      const data = await fetchDashboardData()
      setUser(data.user)
      setWallet(data.wallet)
      setTransactions(data.transactions)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }
      setErrorMessage(
        getApiErrorMessage(error, 'We could not load your account. Please try again.'),
      )
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreateWallet() {
    setIsCreatingWallet(true)
    setErrorMessage('')
    try {
      const response = await api.post('/api/wallets')
      setWallet(response.data)
      setTransactions([])
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'We could not create your wallet. Please try again.'),
      )
    } finally {
      setIsCreatingWallet(false)
    }
  }

  async function handleTransactionDetails(transactionReference) {
    setLoadingTransactionReference(transactionReference)
    setTransactionDetails(null)
    setTransactionDetailError('')

    try {
      const response = await api.get(
        `/api/transactions/${encodeURIComponent(transactionReference)}`,
      )
      setTransactionDetails(response.data)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }

      setTransactionDetailError(
        getApiErrorMessage(error, 'We could not load this transaction. Please try again.'),
      )
    } finally {
      setLoadingTransactionReference('')
    }
  }

  function handleLogout() {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'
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
          <a className="nav-item active" href="#overview"><Icon name="activity" /> Overview</a>
          <Link className="nav-item" to="/wallet"><Icon name="wallet" /> My wallet</Link>
          <a className="nav-item" href="#activity"><Icon name="transfer" /> Transactions</a>
          <Link className="nav-item" to="/merchant"><Icon name="user" /> Merchant portal</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-secure"><Icon name="shield" /><span>Protected with<br />FinPay security</span></div>
          <button className="logout-button" onClick={handleLogout} type="button">
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </aside>

      <section className="dashboard-main" id="overview">
        <header className="dashboard-header">
          <div>
            <p className="dashboard-date">YOUR FINPAY ACCOUNT</p>
            <h1>Good to see you, {firstName}.</h1>
          </div>
          <Link className="profile-chip" to="/profile" aria-label="Open your profile">
            <span className="profile-avatar">{firstName.charAt(0).toUpperCase()}</span>
            <span><strong>{user?.name || 'Loading account'}</strong><small>{user?.email || ' '}</small></span>
          </Link>
        </header>

        {errorMessage && (
          <div className="dashboard-alert" role="alert">
            <span>{errorMessage}</span>
            <button onClick={handleRetry} type="button">Retry</button>
          </div>
        )}

        {isLoading ? (
          <div className="dashboard-loading" role="status">
            <span className="spinner dashboard-spinner" /> Loading your account…
          </div>
        ) : (
          <>
            <section className="dashboard-welcome">
              <div>
                <p className="dashboard-kicker">YOUR MONEY, AT A GLANCE</p>
                <h2>A clearer view starts here.</h2>
                <p>Check your balance and keep track of what’s moving.</p>
              </div>
              <div className="welcome-orbit" aria-hidden="true"><span>f</span></div>
            </section>

            <section className="dashboard-stats" aria-label="Account overview">
              <article className="stat-card balance-card" id="wallet">
                <div className="stat-top">
                  <span className="stat-icon"><Icon name="wallet" /></span>
                  <span className="stat-label">WALLET BALANCE</span>
                  {wallet && <span className="wallet-status">{wallet.status}</span>}
                </div>
                {wallet ? (
                  <>
                    <p className="balance-amount">{formatMoney(wallet.balance, currency)}</p>
                    <p className="stat-caption">Wallet ending {wallet.walletNumber?.slice(-4) || '—'}</p>
                  </>
                ) : (
                  <>
                    <p className="empty-wallet-title">Your wallet is ready when you are</p>
                    <p className="stat-caption">Create a wallet to start using FinPay.</p>
                    <button
                      className="create-wallet-button"
                      disabled={isCreatingWallet}
                      onClick={handleCreateWallet}
                      type="button"
                    >
                      {isCreatingWallet ? <><span className="spinner" /> Creating…</> : <><Icon name="plus" /> Create wallet</>}
                    </button>
                  </>
                )}
              </article>

              <article className="stat-card">
                <div className="stat-top">
                  <span className="stat-icon muted-icon"><Icon name="user" /></span>
                  <span className="stat-label">ACCOUNT STATUS</span>
                </div>
                <p className="account-status">{user?.status || 'Active'}</p>
                <p className="stat-caption">Member since {user?.createdAt ? formatDate(user.createdAt).split(',')[0] : 'today'}</p>
              </article>
            </section>

            <section className="activity-section" id="activity">
              <div className="section-heading">
                <div>
                  <p className="dashboard-kicker">YOUR ACCOUNT</p>
                  <h2>Recent activity</h2>
                </div>
                <span className="activity-count">{transactions.length} transactions</span>
              </div>

              {!wallet ? (
                <div className="activity-empty">
                  <span className="empty-icon"><Icon name="activity" /></span>
                  <strong>Activity will appear here</strong>
                  <p>Create your wallet to start seeing your transactions.</p>
                </div>
              ) : transactions.length === 0 ? (
                <div className="activity-empty">
                  <span className="empty-icon"><Icon name="activity" /></span>
                  <strong>No transactions yet</strong>
                  <p>Your recent wallet activity will show up here.</p>
                </div>
              ) : (
                <div className="transaction-list">
                  {transactions.slice(0, 6).map((transaction) => {
                    const outgoing = isOutgoing(transaction.transactionType)
                    return (
                      <article className="transaction-row" key={transaction.id}>
                        <span className={`transaction-icon${outgoing ? ' outgoing' : ''}`}>
                          <Icon name={outgoing ? 'transfer' : 'deposit'} />
                        </span>
                        <div className="transaction-info">
                          <strong>{transaction.description || transaction.transactionType.replaceAll('_', ' ')}</strong>
                          <span>{formatDate(transaction.createdAt)}</span>
                          <button
                            className="profile-edit-button"
                            disabled={loadingTransactionReference !== ''}
                            onClick={() => handleTransactionDetails(transaction.transactionReference)}
                            type="button"
                          >
                            {loadingTransactionReference === transaction.transactionReference
                              ? 'Loading…'
                              : 'View details'}
                          </button>
                        </div>
                        <span className={`transaction-amount${outgoing ? ' outgoing' : ''}`}>
                          {outgoing ? '−' : '+'}{formatMoney(transaction.amount, currency)}
                        </span>
                        <span className={`transaction-status status-${transaction.transactionStatus?.toLowerCase()}`}>
                          {transaction.transactionStatus}
                        </span>
                      </article>
                    )
                  })}
                </div>
              )}
              {transactionDetailError && (
                <div className="dashboard-alert" role="alert">{transactionDetailError}</div>
              )}
              {transactionDetails && (
                <section className="profile-details-card" aria-label="Transaction details">
                  <div className="profile-section-heading">
                    <p className="dashboard-kicker">TRANSACTION DETAILS</p>
                    <h2>{transactionDetails.transactionType?.replaceAll('_', ' ')}</h2>
                  </div>
                  <dl className="profile-details-list">
                    <div><dt>Reference</dt><dd>{transactionDetails.transactionReference}</dd></div>
                    <div><dt>Wallet number</dt><dd>{transactionDetails.walletNumber || '—'}</dd></div>
                    <div><dt>Amount</dt><dd>{formatMoney(transactionDetails.amount, currency)}</dd></div>
                    <div><dt>Status</dt><dd>{transactionDetails.transactionStatus || '—'}</dd></div>
                    <div><dt>Description</dt><dd>{transactionDetails.description || '—'}</dd></div>
                    <div><dt>Created</dt><dd>{formatDate(transactionDetails.createdAt)}</dd></div>
                  </dl>
                  <div className="profile-form-actions">
                    <button
                      className="profile-edit-button"
                      onClick={() => setTransactionDetails(null)}
                      type="button"
                    >
                      Close details
                    </button>
                  </div>
                </section>
              )}
            </section>
          </>
        )}
        <footer className="dashboard-footer">© 2025 FinPay <span>Here for your next chapter.</span></footer>
      </section>
    </main>
  )
}

export default DashboardPage
