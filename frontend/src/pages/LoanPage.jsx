import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const LoanPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Apply Form State
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({ amount_requested: 50000, tenure_months: 12, purpose: '', interest_rate: 12.5, lender_name: '' });
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');
  
  // Repay State
  const [repayLoanId, setRepayLoanId] = useState(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [repaying, setRepaying] = useState(false);
  const [repayError, setRepayError] = useState('');

  const fetchLoans = async () => {
    try {
      const { data } = await api.get('/api/loans');
      setLoans(data.loans);
    } catch (err) {
      setError('Failed to load loans.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLoans();
  }, []);

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplyError('');
    setApplying(true);
    try {
      await api.post('/api/loans/apply', {
        amount_requested: parseFloat(form.amount_requested),
        tenure_months: parseInt(form.tenure_months, 10),
        purpose: form.purpose,
        interest_rate: parseFloat(form.interest_rate) || 12.5,
        lender_name: form.lender_name || undefined
      });
      setShowApply(false);
      setForm({ amount_requested: 50000, tenure_months: 12, purpose: '', interest_rate: 12.5, lender_name: '' });
      fetchLoans(); // Refresh list
    } catch (err) {
      setApplyError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Application failed.');
    } finally {
      setApplying(false);
    }
  };

  const handleRepaySubmit = async (e) => {
    e.preventDefault();
    setRepayError('');
    setRepaying(true);
    try {
      await api.post(`/api/loans/${repayLoanId}/repay`, {
        amount: parseFloat(repayAmount)
      });
      setRepayLoanId(null);
      setRepayAmount('');
      fetchLoans(); // Refresh data
    } catch (err) {
      setRepayError(err.response?.data?.error || 'Repayment failed. Check your wallet balance.');
    } finally {
      setRepaying(false);
    }
  };

  const formatInr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  if (loading) return <div className="container" style={{ display: 'flex', justifyContent: 'center', marginTop: '10vh' }}><span className="spinner" style={{ width: '40px', height: '40px', borderTopColor: 'var(--primary)' }} /></div>;

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Loan Tracker</h1>
          <p className="subtitle">Track and manage your loans</p>
        </div>
        {!showApply && (
          <button className="btn btn-primary" onClick={() => setShowApply(true)}>+ Apply for Loan</button>
        )}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}

      {/* Apply Form */}
      {showApply && (
        <div className="card" style={{ marginBottom: '2rem', border: '1px solid var(--primary)', position: 'relative' }}>
          <button onClick={() => setShowApply(false)} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
          <h2 style={{ marginBottom: '0.5rem', color: 'var(--primary)' }}>New Loan</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Add a loan to track with custom terms</p>
          
          <form onSubmit={handleApplySubmit}>
            {applyError && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>⚠ {applyError}</div>}
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Amount Required (₹)</label>
                <input type="number" min="1000" step="100" value={form.amount_requested} onChange={e => setForm({...form, amount_requested: e.target.value})} required />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Tenure (Months)</label>
                <select value={form.tenure_months} onChange={e => setForm({...form, tenure_months: e.target.value})} style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-lighter)', color: 'var(--text-main)', fontSize: '1rem' }}>
                  <option value="3">3 Months</option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months</option>
                  <option value="24">24 Months</option>
                  <option value="36">36 Months</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Interest Rate (% p.a.)</label>
                <input type="number" min="0" max="40" step="0.1" value={form.interest_rate} onChange={e => setForm({...form, interest_rate: e.target.value})} />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Lender / Source</label>
                <input type="text" placeholder="e.g. HDFC Bank, Uncle Ravi" value={form.lender_name} onChange={e => setForm({...form, lender_name: e.target.value})} />
              </div>
            </div>

            <div className="form-group">
              <label>Purpose</label>
              <input type="text" placeholder="e.g. Working Capital, Equipment Purchase" value={form.purpose} onChange={e => setForm({...form, purpose: e.target.value})} required />
            </div>

            {/* Live EMI Preview */}
            <div style={{ background: 'rgba(59,130,246,0.05)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', border: '1px solid rgba(59,130,246,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ color: 'var(--primary)', fontWeight: 'bold' }}>Estimated Monthly EMI</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>At {form.interest_rate}% annual interest</div>
              </div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                {form.amount_requested ? formatInr((form.amount_requested * (form.interest_rate/12/100) * Math.pow(1+(form.interest_rate/12/100), form.tenure_months)) / (Math.pow(1+(form.interest_rate/12/100), form.tenure_months) - 1)) : '₹0.00'}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={applying}>
              {applying ? <><span className="spinner" /> Processing...</> : 'Submit Application'}
            </button>
          </form>
        </div>
      )}

      {/* Active Loans */}
      <h3 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>Your Loans</h3>
      {loans.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
          <div>You do not have any active or past loans.</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
          {loans.map(loan => (
            <div key={loan.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <div>
                  <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{loan.lender_name || loan.purpose || 'Loan'}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{loan.purpose && loan.lender_name ? loan.purpose + ' · ' : ''}Applied {formatDate(loan.applied_at)}</div>
                </div>
                <div style={{ 
                  fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', letterSpacing: '0.05em',
                  background: loan.status === 'ACTIVE' ? 'rgba(34,197,94,0.15)' : loan.status === 'CLOSED' ? 'rgba(100,116,139,0.15)' : 'rgba(239,68,68,0.15)',
                  color: loan.status === 'ACTIVE' ? '#86efac' : loan.status === 'CLOSED' ? '#cbd5e1' : '#fca5a5'
                }}>
                  {loan.status}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Principal Amount</span>
                <span style={{ fontWeight: '500' }}>{formatInr(loan.amount_approved || loan.amount_requested)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Tenure</span>
                <span style={{ fontWeight: '500' }}>{loan.tenure_months} months @ {parseFloat(loan.interest_rate)}%</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Monthly EMI</span>
                <span style={{ fontWeight: '500', color: 'var(--primary)' }}>{loan.emi_amount ? formatInr(loan.emi_amount) : 'TBD'}</span>
              </div>

              <hr style={{ border: 0, borderTop: '1px dotted var(--border-color)', margin: '1rem 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Total Due: {formatInr(loan.total_due)}</span>
                <span style={{ color: 'var(--success)', fontSize: '0.875rem' }}>Repaid: {formatInr(loan.total_repaid)}</span>
              </div>
              
              {/* Progress Bar */}
              <div style={{ height: '8px', background: 'var(--bg-lighter)', borderRadius: '4px', overflow: 'hidden', marginBottom: '1.5rem' }}>
                <div style={{ height: '100%', background: 'var(--success)', width: `${loan.total_due > 0 ? (loan.total_repaid / loan.total_due) * 100 : 0}%` }} />
              </div>

              <div style={{ marginTop: 'auto' }}>
                {loan.status === 'ACTIVE' && repayLoanId !== loan.id && (
                  <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => setRepayLoanId(loan.id)}>
                    Make Repayment
                  </button>
                )}
                
                {loan.status === 'ACTIVE' && repayLoanId === loan.id && (
                  <form onSubmit={handleRepaySubmit} style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Remaining:</span>
                      <span style={{ color: 'var(--danger)', fontWeight: 'bold' }}>{formatInr(loan.remaining_balance)}</span>
                    </div>
                    {repayError && <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>{repayError}</div>}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input 
                        type="number" 
                        step="0.01" 
                        max={loan.remaining_balance} 
                        placeholder="Amount" 
                        value={repayAmount} 
                        onChange={e => setRepayAmount(e.target.value)} 
                        required 
                        style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'white' }} 
                      />
                      <button type="submit" className="btn btn-primary" disabled={repaying} style={{ padding: '0.5rem 1rem' }}>
                        {repaying ? '...' : 'Pay'}
                      </button>
                    </div>
                    <button type="button" onClick={() => {setRepayLoanId(null); setRepayError('')}} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.5rem', cursor: 'pointer', textDecoration: 'underline' }}>Cancel</button>
                  </form>
                )}

                {loan.status === 'CLOSED' && (
                  <div style={{ textAlign: 'center', color: 'var(--success)', fontWeight: '500', padding: '0.5rem', background: 'rgba(34,197,94,0.1)', borderRadius: '8px' }}>
                    Fully Repaid ✓
                  </div>
                )}
              </div>

            </div>
          ))}
        </div>
      )}

    </>
  );
};

export default LoanPage;
