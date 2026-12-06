import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { api } from '../lib/api.js'
import { clearAuthToken } from '../lib/auth.js'
import { getApiErrorMessage } from '../lib/apiError.js'
import '../App.css'
import './AdminPage.css'

const pageSize = 10

const sections = {
  users: {
    label: 'Users',
    endpoint: '/api/admin/users',
    columns: [
      { key: 'name', label: 'User', render: (row) => <><strong>{row.name}</strong><small>{row.email}</small></> },
      { key: 'mobile', label: 'Mobile' },
      { key: 'role', label: 'Role' },
      { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
      { key: 'createdAt', label: 'Joined', render: (row) => formatDate(row.createdAt) },
    ],
  },
  merchants: {
    label: 'Merchants',
    endpoint: '/api/admin/merchants',
    columns: [
      { key: 'businessName', label: 'Business', render: (row) => <><strong>{row.businessName}</strong><small>{row.merchantNumber}</small></> },
      { key: 'ownerName', label: 'Owner', render: (row) => <><strong>{row.ownerName}</strong><small>{row.contactEmail}</small></> },
      { key: 'businessType', label: 'Type' },
      { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
      {
        key: 'walletBalance',
        label: 'Wallet',
        render: (row) => row.walletBalance === null || row.walletBalance === undefined
          ? '—'
          : formatMoney(row.walletBalance, row.currency),
      },
    ],
  },
  wallets: {
    label: 'Wallets',
    endpoint: '/api/admin/wallets',
    columns: [
      { key: 'walletNumber', label: 'Wallet', render: (row) => <><strong>{row.walletNumber}</strong><small>{row.currency}</small></> },
      { key: 'userName', label: 'Owner', render: (row) => <><strong>{row.userName}</strong><small>User #{row.userId}</small></> },
      { key: 'balance', label: 'Balance', render: (row) => formatMoney(row.balance, row.currency) },
      { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
      { key: 'createdAt', label: 'Created', render: (row) => formatDate(row.createdAt) },
    ],
  },
  transactions: {
    label: 'Transactions',
    endpoint: '/api/admin/transactions',
    columns: [
      { key: 'transactionReference', label: 'Reference', render: (row) => <><strong>{row.transactionReference}</strong><small>{row.walletNumber}</small></> },
      { key: 'transactionType', label: 'Type' },
      { key: 'amount', label: 'Amount', render: (row) => formatMoney(row.amount) },
      { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
      { key: 'createdAt', label: 'Date', render: (row) => formatDate(row.createdAt) },
    ],
  },
  payments: {
    label: 'Payments',
    endpoint: '/api/admin/payments',
    columns: [
      { key: 'paymentReference', label: 'Payment', render: (row) => <><strong>{row.paymentReference}</strong><small>{row.businessName || row.merchantNumber}</small></> },
      { key: 'customerWalletNumber', label: 'Customer wallet' },
      { key: 'amount', label: 'Amount', render: (row) => formatMoney(row.amount) },
      { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
      { key: 'createdAt', label: 'Date', render: (row) => formatDate(row.createdAt) },
    ],
  },
  refunds: {
    label: 'Refunds',
    endpoint: '/api/admin/refunds',
    columns: [
      { key: 'refundReference', label: 'Refund', render: (row) => <><strong>{row.refundReference}</strong><small>Payment: {row.paymentReference}</small></> },
      { key: 'merchantNumber', label: 'Merchant' },
      { key: 'amount', label: 'Amount', render: (row) => formatMoney(row.amount) },
      { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
      { key: 'createdAt', label: 'Date', render: (row) => formatDate(row.createdAt) },
    ],
  },
  'audit-logs': {
    label: 'Audit logs',
    endpoint: '/api/admin/audit-logs',
    columns: [
      { key: 'createdAt', label: 'Time', render: (row) => formatDate(row.createdAt) },
      { key: 'adminName', label: 'Admin', render: (row) => <><strong>{row.adminName}</strong><small>User #{row.adminUserId}</small></> },
      { key: 'actionType', label: 'Action' },
      { key: 'targetType', label: 'Target', render: (row) => `${row.targetType} #${row.targetId}` },
      { key: 'previousStatus', label: 'Change', render: (row) => `${row.previousStatus || '—'} → ${row.newStatus || '—'}` },
      { key: 'reason', label: 'Reason' },
    ],
  },
}

const navigation = [
  { id: 'overview', label: 'Overview', icon: 'activity' },
  { id: 'users', label: 'Users', icon: 'user' },
  { id: 'merchants', label: 'Merchants', icon: 'user' },
  { id: 'wallets', label: 'Wallets', icon: 'wallet' },
  { id: 'transactions', label: 'Transactions', icon: 'transfer' },
  { id: 'payments', label: 'Payments', icon: 'deposit' },
  { id: 'refunds', label: 'Refunds', icon: 'arrow' },
  { id: 'audit-logs', label: 'Audit logs', icon: 'shield' },
]

function formatMoney(value, currency = 'INR') {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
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

function StatusBadge({ value }) {
  const status = value || 'UNKNOWN'
  return <span className={`admin-status status-${status.toLowerCase()}`}>{status}</span>
}

function getRowActions(section, row) {
  if (section === 'users') {
    if (row.role === 'ROLE_ADMIN') return []
    if (row.status === 'ACTIVE') return [{ label: 'Block', endpoint: 'block', tone: 'danger' }]
    if (row.status === 'BLOCKED') return [{ label: 'Unblock', endpoint: 'unblock' }]
  }

  if (section === 'merchants') {
    if (!row.walletStatus) return []
    if (row.status === 'PENDING') {
      return [
        { label: 'Approve', endpoint: 'approve' },
        { label: 'Reject', endpoint: 'reject', tone: 'danger' },
      ]
    }
    if (row.status === 'ACTIVE') return [{ label: 'Suspend', endpoint: 'suspend', tone: 'danger' }]
    if (row.status === 'SUSPENDED') return [{ label: 'Reactivate', endpoint: 'reactivate' }]
  }

  if (section === 'wallets') {
    if (row.status === 'ACTIVE') return [{ label: 'Freeze', endpoint: 'freeze', tone: 'danger' }]
    if (row.status === 'BLOCKED') return [{ label: 'Unfreeze', endpoint: 'unfreeze' }]
  }

  return []
}

function getActionTitle(action, row, section) {
  const subject = section === 'users'
    ? row.name
    : section === 'merchants'
      ? row.businessName
      : row.walletNumber
  return `${action.label} ${subject || 'record'}`
}

function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const requestedSection = searchParams.get('view') || 'overview'
  const section = requestedSection === 'overview' || Object.prototype.hasOwnProperty.call(sections, requestedSection)
    ? requestedSection
    : 'overview'
  const page = Math.max(0, Number.parseInt(searchParams.get('page') || '0', 10) || 0)
  const dataKey = `${section}:${page}`
  const [loadedData, setLoadedData] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [actionDialog, setActionDialog] = useState(null)
  const [actionReason, setActionReason] = useState('')
  const [actionError, setActionError] = useState('')
  const [isActing, setIsActing] = useState(false)

  useEffect(() => {
    let active = true
    const request = section === 'overview'
      ? api.get('/api/admin/dashboard')
      : api.get(`${sections[section].endpoint}?page=${page}&size=${pageSize}`)

    request
      .then((response) => {
        if (active) setLoadedData({ key: dataKey, data: response.data })
      })
      .catch((error) => {
        if (!active) return
        if (error.response?.status === 401) {
          clearAuthToken()
          navigate('/login', {
            replace: true,
            state: { message: 'Your session expired. Please sign in again.' },
          })
          return
        }
        
        setLoadError({
          key: dataKey,
          status: error.response?.status,
          message: error.response?.status === 403
            ? 'Admin access is required to view this console.'
            : getApiErrorMessage(error, 'We could not load this admin view. Please try again.'),
        })
      })

    return () => {
      active = false
    }
  }, [dataKey, navigate, page, section])

  function openAction(row, action) {
    setActionDialog({ row, action })
    setActionReason('')
    setActionError('')
  }

  function closeAction() {
    if (isActing) return
    setActionDialog(null)
    setActionReason('')
    setActionError('')
  }

  async function confirmAction(event) {
    event.preventDefault()
    const reason = actionReason.trim()
    if (!reason) {
      setActionError('Enter a reason for this administrative action.')
      return
    }
    if (reason.length > 500) {
      setActionError('Reason must be 500 characters or fewer.')
      return
    }

    setIsActing(true)
    setActionError('')
    const endpoint = `${sections[section].endpoint}/${actionDialog.row.id}/${actionDialog.action.endpoint}`

    try {
      const response = await api.patch(endpoint, { reason })
      setLoadedData((current) => {
        if (current?.key !== dataKey || !Array.isArray(current.data.content)) return current
        return {
          ...current,
          data: {
            ...current.data,
            content: current.data.content.map((row) =>
              row.id === response.data.id ? response.data : row,
            ),
          },
        }
      })
      setActionDialog(null)
      setActionReason('')
    } catch (error) {
      if (error.response?.status === 401) {
        clearAuthToken()
        navigate('/login', {
          replace: true,
          state: { message: 'Your session expired. Please sign in again.' },
        })
        return
      }
      setActionError(
        getApiErrorMessage(error, 'The action could not be completed. Refresh and try again.'),
      )
    } finally {
      setIsActing(false)
    }
  }

  function selectSection(nextSection) {
    setSearchParams(nextSection === 'overview'
      ? {}
      : { view: nextSection, page: '0' })
  }

  function selectPage(nextPage) {
    setSearchParams({ view: section, page: String(nextPage) })
  }

  function handleLogout() {
    clearAuthToken()
    navigate('/login', { replace: true })
  }

  const dataIsCurrent = loadedData?.key === dataKey
  const errorIsCurrent = loadError?.key === dataKey
  const isLoading = !dataIsCurrent && !errorIsCurrent
  const data = dataIsCurrent ? loadedData.data : null
  const pageContent = section !== 'overview' && data?.content
  const columns = section !== 'overview' ? sections[section].columns : []

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/admin">
          <span className="brand-mark"><span /></span>
          <span><strong>Finpay</strong><small>ADMIN CONSOLE</small></span>
        </Link>
        <p className="admin-nav-caption">MANAGEMENT</p>
        <nav className="admin-navigation" aria-label="Admin sections">
          {navigation.map((item) => (
            <button
              aria-current={section === item.id ? 'page' : undefined}
              className={`admin-nav-item${section === item.id ? ' active' : ''}`}
              key={item.id}
              onClick={() => selectSection(item.id)}
              type="button"
            >
              <Icon name={item.icon} /> {item.label}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-footer">
          <Link className="admin-user-link" to="/dashboard">Back to user app</Link>
          <button className="admin-logout" onClick={handleLogout} type="button">
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-header">
          <div>
            <p className="admin-eyebrow">FINPAY OPERATIONS</p>
            <h1>{section === 'overview' ? 'Admin overview' : sections[section].label}</h1>
          </div>
          <span className="admin-secure-badge"><Icon name="shield" /> ADMIN ACCESS</span>
        </header>

        {errorIsCurrent ? (
          <section className={`admin-error-card${loadError.status === 403 ? ' forbidden' : ''}`} role="alert">
            <span className="admin-error-icon">!</span>
            <h2>{loadError.status === 403 ? 'Access denied' : 'Unable to load admin data'}</h2>
            <p>{loadError.message}</p>
            {loadError.status === 403 && <Link to="/dashboard">Return to user dashboard</Link>}
          </section>
        ) : isLoading ? (
          <div className="admin-loading" role="status"><span className="spinner" /> Loading admin data…</div>
        ) : section === 'overview' ? (
          <AdminOverview data={data} onSelect={selectSection} />
        ) : (
          <section className="admin-table-card">
            <div className="admin-table-heading">
              <div>
                <p className="admin-eyebrow">ADMINISTRATION</p>
                <h2>{sections[section].label}</h2>
              </div>
              <span className="admin-total">{Number(data?.totalElements || 0).toLocaleString('en-IN')} records</span>
            </div>
            {pageContent?.length > 0 ? (
              <>
                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        {columns.map((column) => <th key={column.key}>{column.label}</th>)}
                        {['users', 'merchants', 'wallets'].includes(section) && <th>Actions</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {pageContent.map((row) => {
                        const actions = getRowActions(section, row)
                        return (
                          <tr key={row.id}>
                            {columns.map((column) => (
                              <td key={column.key}>
                                {column.render
                                  ? column.render(row)
                                  : row[column.key] ?? '—'}
                              </td>
                            ))}
                            {['users', 'merchants', 'wallets'].includes(section) && (
                              <td>
                                <div className="admin-row-actions">
                                  {actions.length > 0
                                    ? actions.map((action) => (
                                      <button
                                        className={`admin-action-button${action.tone === 'danger' ? ' danger' : ''}`}
                                        key={action.endpoint}
                                        onClick={() => openAction(row, action)}
                                        type="button"
                                      >
                                        {action.label}
                                      </button>
                                    ))
                                    : <span className="no-action">—</span>}
                                </div>
                              </td>
                            )}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="admin-pagination">
                  <span>Page {Number(data.number || 0) + 1} of {Math.max(Number(data.totalPages || 0), 1)}</span>
                  <div>
                    <button
                      disabled={Boolean(data.first) || page <= 0}
                      onClick={() => selectPage(page - 1)}
                      type="button"
                    >Previous</button>
                    <button
                      disabled={Boolean(data.last) || page + 1 >= Number(data.totalPages || 0)}
                      onClick={() => selectPage(page + 1)}
                      type="button"
                    >Next</button>
                  </div>
                </div>
              </>
            ) : (
              <div className="admin-empty">No {sections[section].label.toLowerCase()} found.</div>
            )}
          </section>
        )}

        <footer className="admin-footer">FinPay administration <span>Actions are recorded in the audit log.</span></footer>
      </section>

      {actionDialog && (
        <div className="admin-modal-backdrop">
          <section
            aria-labelledby="admin-action-title"
            aria-modal="true"
            className="admin-action-modal"
            role="dialog"
          >
            <p className="admin-eyebrow">CONFIRM ADMIN ACTION</p>
            <h2 id="admin-action-title">{getActionTitle(actionDialog.action, actionDialog.row, section)}</h2>
            <p className="admin-modal-copy">
              Provide a reason. This action will be recorded in the admin audit log.
            </p>
            <form onSubmit={confirmAction}>
              <label htmlFor="admin-action-reason">Reason</label>
              <textarea
                autoFocus
                id="admin-action-reason"
                maxLength={500}
                onChange={(event) => {
                  setActionReason(event.target.value)
                  setActionError('')
                }}
                placeholder="Explain why this action is required"
                value={actionReason}
              />
              <span className="admin-character-count">{actionReason.length}/500</span>
              {actionError && <p className="admin-action-error" role="alert">{actionError}</p>}
              <div className="admin-modal-actions">
                <button className="admin-cancel-button" disabled={isActing} onClick={closeAction} type="button">
                  Cancel
                </button>
                <button className={`admin-confirm-button${actionDialog.action.tone === 'danger' ? ' danger' : ''}`} disabled={isActing} type="submit">
                  {isActing ? 'Applying…' : actionDialog.action.label}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}


function AdminOverview({ data, onSelect }) {
  const metrics = [
    { label: 'Total users', value: data.totalUsers, section: 'users', icon: 'user' },
    { label: 'Active users', value: data.activeUsers, section: 'users', icon: 'user' },
    { label: 'Blocked users', value: data.blockedUsers, section: 'users', icon: 'shield' },
    { label: 'Total merchants', value: data.totalMerchants, section: 'merchants', icon: 'activity' },
    { label: 'Pending merchants', value: data.pendingMerchants, section: 'merchants', icon: 'activity' },
    { label: 'Active merchants', value: data.activeMerchants, section: 'merchants', icon: 'activity' },
    { label: 'Total wallets', value: data.totalWallets, section: 'wallets', icon: 'wallet' },
    { label: 'Active wallets', value: data.activeWallets, section: 'wallets', icon: 'wallet' },
    { label: 'Transactions', value: data.totalTransactions, section: 'transactions', icon: 'transfer' },
    { label: 'Payments', value: data.totalPayments, section: 'payments', icon: 'deposit' },
    { label: 'Refunds', value: data.totalRefunds, section: 'refunds', icon: 'arrow' },
    { label: 'Suspended merchants', value: data.suspendedMerchants, section: 'merchants', icon: 'shield' },
    { label: 'Blocked wallets', value: data.blockedWallets, section: 'wallets', icon: 'shield' },
  ]

  return (
    <div className="admin-overview">
      <section className="admin-metric-grid" aria-label="Platform metrics">
        {metrics.map((metric) => (
          <button
            className="admin-metric-card"
            key={metric.label}
            onClick={() => onSelect(metric.section)}
            type="button"
          >
            <span className="admin-metric-icon"><Icon name={metric.icon} /></span>
            <span className="admin-metric-label">{metric.label}</span>
            <strong>{Number(metric.value || 0).toLocaleString('en-IN')}</strong>
          </button>
        ))}
      </section>
      <section className="admin-money-grid" aria-label="Financial totals">
        <article className="admin-money-card">
          <span>Total payment amount</span>
          <strong>{formatMoney(data.totalPaymentAmount)}</strong>
        </article>
        <article className="admin-money-card refund-total">
          <span>Total refund amount</span>
          <strong>{formatMoney(data.totalRefundAmount)}</strong>
        </article>
      </section>
      <button className="admin-audit-shortcut" onClick={() => onSelect('audit-logs')} type="button">
        <span><Icon name="shield" /> Review admin audit logs</span><Icon name="arrow" />
      </button>
    </div>
  )
}

export default AdminPage
