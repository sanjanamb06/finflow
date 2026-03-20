import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);

const SendMoneyPage = () => {
  const { user } = useAuth();
  const [form, setForm]     = useState({ receiver_email: '', amount: '', description: '' });
  const [error, setError]   = useState('');
  const [toast, setToast]   = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Search / Autocomplete
  const [query, setQuery]         = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentContacts, setRecentContacts] = useState([]);
  const debounceRef = useRef(null);

  // Fetch recent contacts on mount
  useEffect(() => {
    const fetchRecent = async () => {
      try {
        const { data } = await api.get('/api/users/recent-contacts');
        setRecentContacts(data.contacts || []);
      } catch { /* silent */ }
    };
    fetchRecent();
  }, []);

  // Debounced search
  const handleSearchChange = (val) => {
    setQuery(val);
    setForm(prev => ({ ...prev, receiver_email: val }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/api/users/search?q=${encodeURIComponent(val)}`);
        setSuggestions(data.users || []);
        setShowSuggestions(true);
      } catch { setSuggestions([]); }
    }, 300);
  };

  const selectUser = (u) => {
    setForm(prev => ({ ...prev, receiver_email: u.email }));
    setQuery(u.email);
    setShowSuggestions(false);
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.receiver_email) return setError('Recipient email is required.');
    if (!form.amount || parseFloat(form.amount) <= 0)
      return setError('Enter a valid amount greater than ₹0.');

    setLoading(true);
    try {
      const { data } = await api.post('/api/payments/send', {
        receiver_email: form.receiver_email,
        amount: parseFloat(form.amount),
        description: form.description || undefined,
      });
      showToast(data.message);
      setForm({ receiver_email: '', amount: '', description: '' });
      setQuery('');
      setTimeout(() => navigate('/dashboard'), 2200);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Transfer failed.');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <>
      <div className="page-header">
        <h1>Send Money</h1>
        <p>Transfer funds instantly to any FinFlow user</p>
      </div>

      {/* Recent Contacts */}
      {recentContacts.length > 0 && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Recent Contacts</h3>
          <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
            {recentContacts.map((c, i) => (
              <button
                key={i}
                onClick={() => { setForm(prev => ({...prev, receiver_email: c.email})); setQuery(c.email); }}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem',
                  background: 'none', border: 'none', cursor: 'pointer', minWidth: '64px', color: 'var(--text-main)',
                }}
              >
                <div style={{
                  width: '48px', height: '48px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--primary), #6366f1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 'bold', fontSize: '0.8rem', color: 'white'
                }}>
                  {getInitials(c.full_name)}
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', maxWidth: '70px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.full_name?.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card send-card">
        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">⚠ {error}</div>}

          <div className="form-group" style={{ position: 'relative' }}>
            <label htmlFor="receiver_email">Recipient</label>
            <input
              id="receiver_email"
              type="text"
              placeholder="Search by name or email…"
              value={query}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => { if (suggestions.length) setShowSuggestions(true); }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              autoComplete="off"
            />
            {/* Autocomplete Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div style={{
                position: 'absolute', left: 0, right: 0, top: '100%', zIndex: 50,
                background: 'var(--bg-card)', border: '1px solid var(--border-color)',
                borderRadius: '0 0 8px 8px', maxHeight: '200px', overflowY: 'auto',
                boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
              }}>
                {suggestions.map(u => (
                  <div
                    key={u.id}
                    onMouseDown={() => selectUser(u)}
                    style={{
                      padding: '0.6rem 1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.75rem',
                      borderBottom: '1px solid var(--border-color)',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-lighter)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--primary), #6366f1)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 'bold', fontSize: '0.7rem', color: 'white', flexShrink: 0
                    }}>
                      {getInitials(u.full_name)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{u.full_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{u.email}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount (₹)</label>
            <div className="amount-input-wrapper">
              <span className="amount-prefix">₹</span>
              <input
                id="amount"
                name="amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={handleChange}
              />
            </div>
            {form.amount > 0 && (
              <small style={{ color: 'var(--text-muted)', marginTop: '0.3rem', display: 'block' }}>
                Sending {inr(parseFloat(form.amount) || 0)}
              </small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">Note (optional)</label>
            <input
              id="description"
              name="description"
              type="text"
              placeholder="e.g. Rent, Dinner split…"
              value={form.description}
              onChange={handleChange}
              maxLength={255}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <><span className="spinner" /> Sending…</> : '💸  Send Money'}
          </button>
        </form>
      </div>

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

export default SendMoneyPage;
