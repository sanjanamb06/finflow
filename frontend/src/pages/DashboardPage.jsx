import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [balance, setBalance]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [depositing, setDepositing] = useState(false);
  const [depositAmt, setDepositAmt] = useState('');
  const [toast, setToast]       = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [copied, setCopied]     = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDashData = useCallback(async () => {
    try {
      const { data } = await api.get('/api/wallet');
      setBalance(data.balance);
      if (user?.account_type === 'BUSINESS') {
        const { data: a } = await api.get('/api/analytics');
        setAnalytics(a);
      }
    } catch {
      showToast('Could not load dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchDashData(); }, [fetchDashData]);

  const handleDeposit = async () => {
    const amt = parseFloat(depositAmt);
    if (!amt || amt <= 0) return showToast('Enter a valid amount.', 'error');
    setDepositing(true);
    try {
      const { data } = await api.post('/api/wallet/deposit', { amount: amt });
      setBalance(data.balance);
      showToast(data.message);
      setDepositAmt('');
    } catch {
      showToast('Deposit failed. Try again.', 'error');
    } finally {
      setDepositing(false);
    }
  };

  const copyLink = () => {
    const link = `${window.location.origin}/pay/@${user?.username || user?.email}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="page-header">
        <h1>Good day, {user?.full_name?.split(' ')[0]} 👋</h1>
        <p>Here's your financial overview</p>
      </div>

      <div className="dashboard-grid">
        {/* Balance Card */}
        <div className="balance-card">
          <div className="balance-label">💳 &nbsp;Available Balance</div>
          <div className="balance-amount">
            {loading ? '—' : inr(balance ?? 0)}
          </div>

          {/* Custom Deposit */}
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontWeight: 600 }}>₹</span>
              <input
                type="number"
                min="1"
                step="0.01"
                placeholder="Enter amount"
                value={depositAmt}
                onChange={(e) => setDepositAmt(e.target.value)}
                style={{ paddingLeft: '28px', width: '100%' }}
              />
            </div>
            <button
              className="btn btn-success"
              onClick={handleDeposit}
              disabled={depositing}
              style={{ whiteSpace: 'nowrap', padding: '0.65rem 1.25rem', fontSize: '0.9rem' }}
            >
              {depositing ? <><span className="spinner" /> Adding…</> : '+ Add Funds'}
            </button>
          </div>
        </div>

        {/* Your FinFlow Pay Link */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h3>💰 Your FinFlow Pay Link</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Share this link to receive money from anyone</p>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <code
              style={{
                flex: 1, padding: '0.6rem 0.8rem', borderRadius: '6px',
                background: 'var(--bg-lighter)', border: '1px solid var(--border-color)',
                color: 'var(--primary)', fontSize: '0.85rem', wordBreak: 'break-all'
              }}
            >
              {window.location.origin}/pay/@{user?.username || user?.email}
            </code>
            <button className="btn btn-secondary" onClick={copyLink} style={{ padding: '0.6rem 1rem', whiteSpace: 'nowrap' }}>
              {copied ? '✓ Copied' : '📋 Copy'}
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3>Quick Actions</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
            <button onClick={() => navigate('/send')} className="btn btn-secondary" style={{ textAlign: 'center' }}>💸 Send Money</button>
            <button onClick={() => navigate('/request')} className="btn btn-secondary" style={{ textAlign: 'center' }}>📩 Request</button>
            <button onClick={() => navigate('/history')} className="btn btn-secondary" style={{ textAlign: 'center' }}>📋 History</button>
            {user?.account_type === 'BUSINESS' && (
              <button onClick={() => navigate('/invoices/new')} className="btn btn-secondary" style={{ textAlign: 'center', borderColor: 'var(--primary)', color: 'var(--primary)' }}>📄 Invoice</button>
            )}
          </div>
        </div>

        {/* Business Analytics */}
        {user?.account_type === 'BUSINESS' && analytics && (
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              📊 Business Analytics
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
              <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>Total Sent</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--danger)' }}>{inr(analytics.summary.total_sent)}</div>
              </div>
              <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>Total Received</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--success)' }}>{inr(analytics.summary.total_received)}</div>
              </div>
              <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>Net Cash Flow</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: (analytics.summary.total_received - analytics.summary.total_sent) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                  {inr(analytics.summary.total_received - analytics.summary.total_sent)}
                </div>
              </div>
              <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>Unpaid Invoices</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--primary)' }}>{inr(analytics.summary.outstanding_invoices)}</div>
              </div>
              {analytics.summary.transaction_count !== undefined && (
                <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.4rem' }}>Transactions</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--text-main)' }}>{analytics.summary.transaction_count}</div>
                </div>
              )}
            </div>

            <h4 style={{ marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>6-Month Volume (In vs Out)</h4>
            {analytics.monthly.length > 0 ? (
              <div style={{ display: 'flex', alignItems: 'flex-end', height: '140px', gap: '8px', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.5rem' }}>
                {analytics.monthly.map((m, i) => {
                  const maxVol = Math.max(...analytics.monthly.map(x => Math.max(x.volume_in, x.volume_out, 1)));
                  const inH = Math.max((m.volume_in / maxVol) * 100, 2);
                  const outH = Math.max((m.volume_out / maxVol) * 100, 2);
                  return (
                    <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%', gap: '2px', width: '100%', justifyContent: 'center' }}>
                        <div style={{ width: '40%', height: `${inH}%`, background: 'var(--success)', borderRadius: '2px 2px 0 0', minHeight: '4px' }} title={`In: ${inr(m.volume_in)}`} />
                        <div style={{ width: '40%', height: `${outH}%`, background: 'var(--danger)', borderRadius: '2px 2px 0 0', minHeight: '4px' }} title={`Out: ${inr(m.volume_out)}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No data yet.</div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 4px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {analytics.monthly.map((m, i) => <div key={i}>{new Date(m.month + '-01').toLocaleDateString('en-IN', { month: 'short' })}</div>)}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', background: 'var(--success)', borderRadius: '50%', display: 'inline-block' }}></span> In</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><span style={{ width: '8px', height: '8px', background: 'var(--danger)', borderRadius: '50%', display: 'inline-block' }}></span> Out</div>
            </div>
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            <span>{toast.type === 'success' ? '✓' : '⚠'}</span>
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
    </>
  );
};

export default DashboardPage;
