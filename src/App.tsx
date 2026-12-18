import { useEffect, useState } from 'react'
import {
  ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, Check, ChevronDown,
  CircleHelp, CreditCard, Download, Eye, EyeOff, Home, LockKeyhole, Menu, MoreHorizontal,
  Search, Settings, ShieldCheck, Sparkles, WalletCards, X,
} from 'lucide-react'

type Account = { id: number; name: string; account_type: string; account_number: string; balance: string; currency: string }
type Transaction = { id: number; counterparty: string; description: string; amount: string; direction: 'in' | 'out'; reference: string; created_at: string }
type BankCard = { id: number; account_name: string; cardholder: string; last_four: string; card_type: string; is_frozen: boolean }
type Dashboard = { customer: { name: string; email: string }; accounts: Account[]; transactions: Transaction[]; cards: BankCard[] }
type Page = 'Overview' | 'Activity' | 'Payments' | 'Cards' | 'Settings'

const API = import.meta.env.VITE_API_BASE ?? 'http://127.0.0.1:8000/api'
const money = (value: string | number, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(value))
const dateLabel = (value: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
const todayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()
const initials = (name: string) => name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  })
  const body = await response.json()
  if (!response.ok) {
    const message = typeof body.detail === 'string' ? body.detail : Object.values(body).flat().join(' ')
    throw new Error(message || 'The request could not be completed.')
  }
  return body as T
}

function categoryFor(transaction: Transaction) {
  const value = `${transaction.counterparty} ${transaction.description}`.toLowerCase()
  if (/coffee|market|grocery|food|restaurant|cafe/.test(value)) return 'Everyday'
  if (/salary|payroll|deposit|transfer from/.test(value)) return 'Income'
  if (/electric|water|internet|utility|rent/.test(value)) return 'Bills'
  return 'Transfer'
}

function exportTransactions(transactions: Transaction[]) {
  const fields = ['Date', 'Counterparty', 'Description', 'Direction', 'Amount USD', 'Reference']
  const quote = (value: string) => {
    const safeValue = /^[=+\-@]/.test(value.trim()) ? `'${value}` : value
    return `"${safeValue.replace(/"/g, '""')}"`
  }
  const rows = transactions.map((item) => [dateLabel(item.created_at), item.counterparty, item.description, item.direction, item.amount, item.reference])
  const csv = [fields, ...rows].map((row) => row.map((field) => quote(String(field))).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `ledgerline-activity-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showBalance, setShowBalance] = useState(true)
  const [mobileNav, setMobileNav] = useState(false)
  const [query, setQuery] = useState('')
  const [direction, setDirection] = useState('all')
  const [sourceId, setSourceId] = useState('')
  const [destinationId, setDestinationId] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [reviewTransfer, setReviewTransfer] = useState(false)
  const [transferBusy, setTransferBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [cardBusy, setCardBusy] = useState<number | null>(null)

  async function loadDashboard() {
    setError('')
    setLoading(true)
    try {
      const data = await request<Dashboard>('/dashboard/')
      setDashboard(data)
      setTransactions(data.transactions)
      setSourceId((current) => current || String(data.accounts[0]?.id ?? ''))
      setDestinationId((current) => current || String(data.accounts[1]?.id ?? ''))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not connect to Ledgerline.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadDashboard() }, [])

  useEffect(() => {
    if (!dashboard || page !== 'Activity') return
    const params = new URLSearchParams()
    if (query.trim()) params.set('search', query.trim())
    if (direction !== 'all') params.set('direction', direction)
    const timer = window.setTimeout(() => {
      void request<Transaction[]>(`/transactions/?${params.toString()}`)
        .then(setTransactions)
        .catch((reason: Error) => setError(reason.message))
    }, 180)
    return () => window.clearTimeout(timer)
  }, [dashboard, direction, page, query])

  const totalBalance = dashboard?.accounts.reduce((total, account) => total + Number(account.balance), 0) ?? 0

  async function submitTransfer() {
    setTransferBusy(true)
    setError('')
    try {
      await request<Transaction>('/transfers/', {
        method: 'POST',
        body: JSON.stringify({ source_id: Number(sourceId), destination_id: Number(destinationId), amount, description }),
      })
      setNotice('Transfer complete. Your account balances are up to date.')
      setAmount('')
      setDescription('')
      setReviewTransfer(false)
      await loadDashboard()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Transfer could not be completed.')
      setReviewTransfer(false)
    } finally {
      setTransferBusy(false)
    }
  }

  async function toggleFreeze(card: BankCard) {
    setCardBusy(card.id)
    try {
      const updated = await request<BankCard>(`/cards/${card.id}/toggle-freeze/`, { method: 'POST' })
      setDashboard((current) => current && ({ ...current, cards: current.cards.map((item) => item.id === card.id ? updated : item) }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Card setting could not be changed.')
    } finally {
      setCardBusy(null)
    }
  }

  function navigate(next: Page) {
    setPage(next)
    setMobileNav(false)
    setError('')
    setNotice('')
  }

  const navItems: { label: Page; icon: typeof Home }[] = [
    { label: 'Overview', icon: Home },
    { label: 'Activity', icon: ArrowLeftRight },
    { label: 'Payments', icon: ArrowUpRight },
    { label: 'Cards', icon: CreditCard },
  ]

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <button className="brand" onClick={() => navigate('Overview')} aria-label="Ledgerline home">
          <span className="brand-mark"><span /></span><span>ledgerline</span>
        </button>
        <div className="workspace-label">PERSONAL BANKING</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-link ${page === label ? 'active' : ''}`} onClick={() => navigate(label)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === 'Activity' && <span className="nav-count">12</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-box"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>We're here for you.</span></div><ArrowRight size={15} /></div>
          <button className={`nav-link ${page === 'Settings' ? 'active' : ''}`} onClick={() => navigate('Settings')}><Settings size={18} /><span>Settings</span></button>
          <div className="profile-row"><div className="avatar">{dashboard ? initials(dashboard.customer.name) : 'AM'}</div><div className="profile-copy"><strong>{dashboard?.customer.name ?? 'Alex Morgan'}</strong><span>Personal account</span></div><MoreHorizontal size={19} /></div>
        </div>
      </aside>

      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button>
          <div className="breadcrumb">Personal <span>/</span> <strong>{page}</strong></div>
          <div className="top-actions"><span className="environment-pill"><span /> Demo environment</span><button className="icon-button notification-button" aria-label="Notifications unavailable in demo" disabled><Bell size={18} /></button><button className="top-avatar" aria-label="Open settings" onClick={() => navigate('Settings')}>AM<ChevronDown size={13} /></button></div>
        </header>

        <div className="page-wrap">
          <div className="demo-notice"><ShieldCheck size={15} /><span>Practice environment</span><span className="notice-divider">·</span><span>No real money or personal data is used here.</span></div>
          {error && <div className="alert alert-error" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16} /></button></div>}
          {notice && <div className="alert alert-success" role="status"><Check size={16} /><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button></div>}

          {loading && !dashboard ? <LoadingState /> : !dashboard ? <ConnectionState onRetry={() => void loadDashboard()} /> : (
            <>
              {page === 'Overview' && <Overview dashboard={dashboard} transactions={dashboard.transactions} totalBalance={totalBalance} showBalance={showBalance} onToggleBalance={() => setShowBalance(!showBalance)} onNavigate={navigate} />}
              {page === 'Activity' && <Activity transactions={transactions} query={query} direction={direction} onQuery={setQuery} onDirection={setDirection} onExport={() => exportTransactions(transactions)} />}
              {page === 'Payments' && <Payments accounts={dashboard.accounts} sourceId={sourceId} destinationId={destinationId} amount={amount} description={description} review={reviewTransfer} busy={transferBusy} onSource={setSourceId} onDestination={setDestinationId} onAmount={setAmount} onDescription={setDescription} onReview={setReviewTransfer} onConfirm={() => void submitTransfer()} />}
              {page === 'Cards' && <Cards cards={dashboard.cards} busyId={cardBusy} onToggle={(card) => void toggleFreeze(card)} />}
              {page === 'Settings' && <SettingsPage customer={dashboard.customer} accounts={dashboard.accounts} />}
            </>
          )}
          <footer className="page-footer"><span>Ledgerline Financial, N.A.</span><span>Member FDIC · Equal Housing Lender</span><span>Demo account · Not a real financial institution</span></footer>
        </div>
      </main>
    </div>
  )
}

function LoadingState() {
  return <div className="loading-state"><span className="spinner" /><p>Opening your account…</p></div>
}

function ConnectionState({ onRetry }: { onRetry: () => void }) {
  return <section className="connection-state"><div className="connection-icon"><WalletCards size={24} /></div><h1>Your banking workspace is ready</h1><p>Start the Django API to load the seeded demo account.</p><code>python backend/manage.py runserver</code><button className="button button-primary" onClick={onRetry}>Try again <ArrowRight size={16} /></button></section>
}

function Overview({ dashboard, transactions, totalBalance, showBalance, onToggleBalance, onNavigate }: { dashboard: Dashboard; transactions: Transaction[]; totalBalance: number; showBalance: boolean; onToggleBalance: () => void; onNavigate: (page: Page) => void }) {
  const checking = dashboard.accounts.find((account) => account.account_type === 'checking')
  const savings = dashboard.accounts.find((account) => account.account_type === 'savings')
  const inbound = transactions.filter((item) => item.direction === 'in').reduce((sum, item) => sum + Number(item.amount), 0)
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'
  return <>
    <section className="welcome-row"><div><div className="eyebrow">{todayLabel}</div><h1>{greeting}, {dashboard.customer.name.split(' ')[0]}<span className="period">.</span></h1><p className="welcome-subtitle">Here’s what’s happening with your money.</p></div><button className="button button-outline" onClick={() => onNavigate('Activity')}>View activity <ArrowRight size={15} /></button></section>

    <section className="overview-grid">
      <div className="balance-panel">
        <div className="balance-top"><span>Total balance</span><button className="balance-visibility" onClick={onToggleBalance} aria-label={showBalance ? 'Hide balance' : 'Show balance'}>{showBalance ? <Eye size={16} /> : <EyeOff size={16} />}</button><span className="balance-period">All accounts <ChevronDown size={14} /></span></div>
        <div className="balance-amount">{showBalance ? money(totalBalance) : '••••••••'}</div>
        <div className="balance-change"><span className="change-indicator"><ArrowUpRight size={14} /> 2.4%</span><span>vs. last month</span></div>
        <BalanceChart />
        <div className="chart-axis"><span>Oct 14</span><span>Oct 16</span><span>Oct 18</span><span>Oct 20</span><span>Today</span></div>
        <div className="balance-footer"><span><i className="legend-dot dot-green" /> Checking</span><span><i className="legend-dot dot-orange" /> Savings</span><span className="footer-total">{showBalance ? money(totalBalance) : '••••••'}</span></div>
      </div>
      <div className="account-stack">
        <div className="section-heading compact-heading"><div><div className="eyebrow">YOUR ACCOUNTS</div><h2>Accounts</h2></div><button className="more-button" aria-label="More account options"><MoreHorizontal size={19} /></button></div>
        {[checking, savings].filter((account): account is Account => Boolean(account)).map((account, index) => <AccountCard key={account.id} account={account} index={index} showBalance={showBalance} />)}
        <button className="text-action" onClick={() => onNavigate('Settings')}>Manage accounts <ArrowRight size={15} /></button>
      </div>
    </section>

    <section className="quick-actions"><div className="quick-title"><Sparkles size={16} /><span>Quick actions</span></div><button onClick={() => onNavigate('Payments')}><span className="quick-icon quick-transfer"><ArrowUpRight size={17} /></span><span>Transfer</span></button><button onClick={() => onNavigate('Activity')}><span className="quick-icon quick-pay"><ArrowLeftRight size={17} /></span><span>Activity</span></button><button onClick={() => onNavigate('Cards')}><span className="quick-icon quick-card"><CreditCard size={17} /></span><span>Manage cards</span></button><button onClick={() => onNavigate('Settings')}><span className="quick-icon quick-deposit"><Settings size={17} /></span><span>Preferences</span></button></section>

    <section className="lower-grid"><div className="transactions-panel"><div className="section-heading"><div><div className="eyebrow">YOUR MONEY, IN MOTION</div><h2>Recent activity</h2></div><button className="text-action" onClick={() => onNavigate('Activity')}>View all <ArrowRight size={15} /></button></div><TransactionList transactions={transactions.slice(0, 5)} /></div>
      <div className="side-column"><div className="insight-panel"><div className="insight-top"><span className="insight-icon"><Sparkles size={17} /></span><span className="eyebrow">A LITTLE INSIGHT</span></div><h3>You’re building a nice cushion.</h3><p>Recent deposits total <strong>{money(inbound)}</strong>. Keep that momentum going.</p><button className="insight-link" onClick={() => onNavigate('Settings')}>Explore savings tools <ArrowRight size={14} /></button></div><div className="security-strip"><span className="security-shield"><LockKeyhole size={16} /></span><div><strong>Your security matters</strong><span>Demo interface · no real account protection</span></div><ShieldCheck size={17} className="security-check" /></div></div>
    </section>
  </>
}

function BalanceChart() {
  return <div className="chart-wrap" aria-label="Balance trend chart for the past week"><svg viewBox="0 0 640 130" preserveAspectRatio="none" role="img"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2c8268" stopOpacity=".18" /><stop offset="100%" stopColor="#2c8268" stopOpacity="0" /></linearGradient></defs><path className="chart-area" d="M0 94 C28 91 40 77 68 80 S112 98 136 73 S184 68 204 72 S248 55 274 64 S319 77 342 53 S387 49 409 57 S452 64 478 39 S520 44 546 30 S590 47 614 21 S632 18 640 13 V130 H0 Z" /><path className="chart-line" d="M0 94 C28 91 40 77 68 80 S112 98 136 73 S184 68 204 72 S248 55 274 64 S319 77 342 53 S387 49 409 57 S452 64 478 39 S520 44 546 30 S590 47 614 21 S632 18 640 13" /><circle cx="640" cy="13" r="4" /></svg></div>
}

function AccountCard({ account, index, showBalance }: { account: Account; index: number; showBalance: boolean }) {
  return <div className={`account-card ${index === 1 ? 'savings-card' : ''}`}><div className="account-card-top"><span className={`account-icon ${index === 1 ? 'savings-icon' : ''}`}>{index === 1 ? <Sparkles size={17} /> : <WalletCards size={17} />}</span><span className="account-type">{account.account_type}</span><MoreHorizontal size={18} className="account-more" /></div><div className="account-balance">{showBalance ? money(account.balance, account.currency) : '••••••'}</div><div className="account-meta"><span>{account.name}</span><span>•••• {account.account_number.slice(-4)}</span></div></div>
}

function TransactionList({ transactions }: { transactions: Transaction[] }) {
  if (!transactions.length) return <div className="empty-list">No activity yet. Transfers will appear here.</div>
  return <div className="transaction-list">{transactions.map((transaction) => {
    const incoming = transaction.direction === 'in'
    const category = categoryFor(transaction)
    return <div className="transaction-row" key={transaction.id}><div className={`merchant-mark merchant-${category.toLowerCase()}`}>{category === 'Income' ? <ArrowDownLeft size={17} /> : category === 'Transfer' ? <ArrowLeftRight size={17} /> : initials(transaction.counterparty)}</div><div className="transaction-main"><strong>{transaction.counterparty}</strong><span>{transaction.description}</span></div><div className="transaction-category">{category}</div><div className={`transaction-amount ${incoming ? 'incoming' : ''}`}>{incoming ? '+' : '−'}{money(transaction.amount)}</div><div className="transaction-date">{dateLabel(transaction.created_at)}</div></div>
  })}</div>
}

function Activity({ transactions, query, direction, onQuery, onDirection, onExport }: { transactions: Transaction[]; query: string; direction: string; onQuery: (value: string) => void; onDirection: (value: string) => void; onExport: () => void }) {
  return <><section className="page-title-row"><div><div className="eyebrow">YOUR MONEY, IN MOTION</div><h1>Activity<span className="period">.</span></h1><p className="welcome-subtitle">Every transaction, all in one place.</p></div><button className="button button-outline" onClick={onExport} disabled={!transactions.length}><Download size={16} /> Export CSV</button></section><section className="content-panel activity-panel"><div className="activity-toolbar"><label className="search-field"><Search size={17} /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Search transactions" aria-label="Search transactions" /></label><div className="segmented" aria-label="Filter by transaction direction">{[['all', 'All'], ['out', 'Money out'], ['in', 'Money in']].map(([value, label]) => <button key={value} className={direction === value ? 'selected' : ''} onClick={() => onDirection(value)}>{label}</button>)}</div></div><div className="activity-date-label">RECENT TRANSACTIONS</div><TransactionList transactions={transactions} /></section></>
}

function Payments({ accounts, sourceId, destinationId, amount, description, review, busy, onSource, onDestination, onAmount, onDescription, onReview, onConfirm }: { accounts: Account[]; sourceId: string; destinationId: string; amount: string; description: string; review: boolean; busy: boolean; onSource: (value: string) => void; onDestination: (value: string) => void; onAmount: (value: string) => void; onDescription: (value: string) => void; onReview: (value: boolean) => void; onConfirm: () => void }) {
  const source = accounts.find((account) => String(account.id) === sourceId)
  const destination = accounts.find((account) => String(account.id) === destinationId)
  const validAmount = Number(amount) > 0 && Number(amount) <= Number(source?.balance ?? 0)
  const sameAccount = sourceId === destinationId
  return <><section className="page-title-row"><div><div className="eyebrow">MOVE MONEY</div><h1>Transfers<span className="period">.</span></h1><p className="welcome-subtitle">Move money between your Ledgerline accounts.</p></div><div className="secure-label"><LockKeyhole size={15} /> Secure transfer</div></section><div className="payment-layout"><section className="content-panel transfer-panel"><div className="form-heading"><span className="step-number">01</span><div><h2>{review ? 'Review your transfer' : 'Transfer details'}</h2><p>{review ? 'Make sure everything looks right before sending.' : 'Transfers between your own accounts are instant.'}</p></div></div>{!review ? <div className="transfer-form"><label className="field-label">From account<select value={sourceId} onChange={(event) => onSource(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {money(account.balance, account.currency)}</option>)}</select></label><div className="swap-row"><div className="swap-rule" /><span className="swap-icon"><ArrowDownLeft size={16} /></span><div className="swap-rule" /></div><label className="field-label">To account<select value={destinationId} onChange={(event) => onDestination(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} ···· {account.account_number.slice(-4)}</option>)}</select></label><label className="field-label amount-field">Amount<div className="amount-input"><span>$</span><input inputMode="decimal" type="number" min="0.01" max={source?.balance} step="0.01" value={amount} onChange={(event) => onAmount(event.target.value)} placeholder="0.00" /><span>USD</span></div>{source && <small>Available balance: {money(source.balance, source.currency)}</small>}</label><label className="field-label">Note <span className="optional-label">Optional</span><input value={description} onChange={(event) => onDescription(event.target.value)} placeholder="What’s this transfer for?" maxLength={120} /></label><button className="button button-primary transfer-submit" disabled={!validAmount || sameAccount} onClick={() => onReview(true)}>Review transfer <ArrowRight size={16} /></button><p className="form-footnote"><ShieldCheck size={14} /> No fees for transfers between your accounts.</p></div> : <div className="review-panel"><div className="review-amount">{money(amount)}</div><span className="review-caption">Transfer amount</span><div className="review-line"><span>From</span><strong>{source?.name} ···· {source?.account_number.slice(-4)}</strong></div><div className="review-line"><span>To</span><strong>{destination?.name} ···· {destination?.account_number.slice(-4)}</strong></div><div className="review-line"><span>Note</span><strong>{description || 'Personal transfer'}</strong></div><div className="review-actions"><button className="button button-outline" onClick={() => onReview(false)} disabled={busy}>Back</button><button className="button button-primary" onClick={onConfirm} disabled={busy}>{busy ? 'Sending…' : 'Confirm transfer'} <ArrowRight size={16} /></button></div></div>}</section><aside className="transfer-aside"><div className="transfer-aside-icon"><ArrowLeftRight size={20} /></div><h3>Money where you need it.</h3><p>Transfers between Ledgerline accounts typically arrive right away. You’ll see the updated balances in your activity.</p><div className="transfer-aside-row"><Check size={15} /><span>Available 24 hours a day</span></div><div className="transfer-aside-row"><Check size={15} /><span>No transfer fees</span></div><div className="transfer-aside-row"><Check size={15} /><span>Confirmation saved to activity</span></div></aside></div></>
}

function Cards({ cards, busyId, onToggle }: { cards: BankCard[]; busyId: number | null; onToggle: (card: BankCard) => void }) {
  return <><section className="page-title-row"><div><div className="eyebrow">PAY WITH CONFIDENCE</div><h1>Your cards<span className="period">.</span></h1><p className="welcome-subtitle">Manage your demo debit and credit cards.</p></div><button className="button button-primary" disabled><CreditCard size={16} /> Request a card</button></section><section className="cards-grid">{cards.map((card, index) => <article className={`payment-card ${index % 2 ? 'card-copper' : ''}`} key={card.id}><div className="payment-card-top"><span className="card-brand"><span className="brand-mark mini"><span /></span> ledgerline</span><span className="card-type-label">{card.card_type}</span></div><div className="card-chip"><span /><span /><span /><span /></div><div className="card-number">•••• &nbsp;•••• &nbsp;•••• &nbsp;{card.last_four}</div><div className="payment-card-bottom"><div><span className="card-micro">CARDHOLDER</span><strong>{card.cardholder}</strong></div><div className="visa-mark">{card.card_type === 'debit' ? 'VISA' : 'MC'}</div></div><div className="card-account-link">Linked to {card.account_name}</div></article>)}{cards.map((card) => <article className="card-control" key={`control-${card.id}`}><div className="card-control-icon"><CreditCard size={18} /></div><div className="card-control-copy"><strong>{card.card_type === 'debit' ? 'Debit' : 'Credit'} card ···· {card.last_four}</strong><span>{card.is_frozen ? 'Temporarily frozen' : 'Active and ready to use'}</span></div><button className={`switch ${card.is_frozen ? 'switch-on' : ''}`} role="switch" aria-checked={card.is_frozen} aria-label={`${card.is_frozen ? 'Unfreeze' : 'Freeze'} card ending ${card.last_four}`} disabled={busyId === card.id} onClick={() => onToggle(card)}><span /></button></article>)}</section></>
}

function SettingsPage({ customer, accounts }: { customer: Dashboard['customer']; accounts: Account[] }) {
  return <><section className="page-title-row"><div><div className="eyebrow">MAKE IT YOURS</div><h1>Settings<span className="period">.</span></h1><p className="welcome-subtitle">Your profile and account preferences.</p></div></section><section className="content-panel settings-panel"><div className="settings-section"><div className="settings-section-title"><h2>Personal details</h2><span>DEMO PROFILE</span></div><div className="settings-item"><div className="settings-avatar">{initials(customer.name)}</div><div><strong>{customer.name}</strong><span>Account holder</span></div><button className="button button-outline" disabled>Edit</button></div><div className="settings-item"><div className="settings-item-icon"><Bell size={17} /></div><div><strong>Email address</strong><span>{customer.email}</span></div><span className="verified-tag"><Check size={13} /> Verified</span></div></div><div className="settings-section"><div className="settings-section-title"><h2>Accounts</h2><span>{accounts.length} ACCOUNTS</span></div>{accounts.map((account) => <div className="settings-item" key={account.id}><div className="settings-item-icon"><WalletCards size={17} /></div><div><strong>{account.name}</strong><span>{account.account_type} ···· {account.account_number.slice(-4)}</span></div><strong className="settings-balance">{money(account.balance, account.currency)}</strong></div>)}</div><div className="settings-section"><div className="security-strip settings-security"><span className="security-shield"><ShieldCheck size={16} /></span><div><strong>This is a practice profile</strong><span>Profile updates and real authentication are intentionally disabled.</span></div></div></div></section></>
}

export default App