import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);

const PayUserPage = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [amount, setAmount]   = useState('');
  const [note, setNote]       = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast]     = useState(null);

  const cleanUsername = username?.replace(/^@/, '');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get(`/api/users/profile/${cleanUsername}`);
        setProfile(data.user);
      } catch {
        setError('User not found.');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [cleanUsername]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!token) {
      // Redirect to login, then back here
      navigate(`/login?redirect=/pay/@${cleanUsername}`);
      return;
    }
    if (!amount || parseFloat(amount) <= 0) return;
    setSending(true);
    try {
      const { data } = await api.post('/api/payments/send', {
        receiver_username: profile.username,
        amount: parseFloat(amount),
        description: note || `Payment via @${profile.username} link`,
      });
      setToast({ msg: data.message, type: 'success' });
      setAmount('');
      setNote('');
      setTimeout(() => navigate('/dashboard'), 2500);
    } catch (err) {
      setToast({ msg: err.response?.data?.error || 'Payment failed.', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  // We need profile email for the backend. Fetch it if missing:
  useEffect(() => {
    if (profile && !profile.email) {
      // profile from public endpoint doesn't include email for privacy
      // We'll handle this via the username lookup in the send endpoint
    }
  }, [profile]);

  const getInitials = (name) => name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)' }}>
      <span className="spinner" style={{ width: '40px', height: '40px' }} />
    </div>
  );

  if (error) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', color: 'var(--text-main)', flexDirection: 'column', gap: '1rem' }}>
      <h2>😕 {error}</h2>
      <Link to="/" className="btn btn-primary">Go Home</Link>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-main)', padding: '2rem' }}>
      <div style={{ maxWidth: '420px', width: '100%' }}>
        {/* Profile Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '80px', height: '80px', borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--primary), #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 'bold', fontSize: '1.5rem', color: 'white',
            margin: '0 auto 1rem', boxShadow: '0 4px 20px rgba(59,130,246,0.3)'
          }}>
            {getInitials(profile.full_name)}
          </div>
          <h2 style={{ color: 'var(--text-main)', marginBottom: '0.25rem' }}>{profile.full_name}</h2>
          <div style={{ color: 'var(--primary)', fontSize: '0.9rem' }}>@{profile.username}</div>
          {profile.business_name && (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.25rem' }}>{profile.business_name}</div>
          )}
        </div>

        {/* Pay Form */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', textAlign: 'center' }}>Send Payment</h3>
          <form onSubmit={handleSend}>
            <div className="form-group">
              <label>Amount (₹)</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontWeight: 600, fontSize: '1.1rem' }}>₹</span>
                <input
                  type="number" min="1" step="0.01" placeholder="0.00"
                  value={amount} onChange={(e) => setAmount(e.target.value)}
                  style={{ paddingLeft: '32px', fontSize: '1.2rem', textAlign: 'center' }}
                />
              </div>
              {amount > 0 && (
                <div style={{ textAlign: 'center', color: 'var(--primary)', fontWeight: '600', marginTop: '0.5rem' }}>
                  {inr(parseFloat(amount))}
                </div>
              )}
            </div>
            <div className="form-group">
              <label>Note (optional)</label>
              <input type="text" placeholder="What's this for?" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={sending} style={{ width: '100%', padding: '0.85rem', fontSize: '1.05rem' }}>
              {sending ? <><span className="spinner" /> Sending…</> : `💸 Pay @${profile.username}`}
            </button>
          </form>

          {!token && (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '1rem' }}>
              You'll need to <Link to="/login" style={{ color: 'var(--primary)' }}>sign in</Link> to send money.
            </p>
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
      </div>
    </div>
  );
};

export default PayUserPage;
