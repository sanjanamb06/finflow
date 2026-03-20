import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import viteLogo from '../assets/vite.svg';

const RegisterPage = () => {
  const [form, setForm]     = useState({ 
    full_name: '', email: '', username: '', password: '', confirm: '', 
    account_type: 'PERSONAL', business_name: '' 
  });
  const [error, setError]   = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.full_name || !form.email || !form.password || !form.confirm) {
      return setError('All core fields are required.');
    }
    if (form.account_type === 'BUSINESS' && !form.business_name) {
      return setError('Business name is required for Business accounts.');
    }
    if (form.password.length < 8) {
      return setError('Password must be at least 8 characters.');
    }
    if (form.password !== form.confirm) {
      return setError('Passwords do not match.');
    }

    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/register', {
        full_name: form.full_name,
        email: form.email,
        username: form.username || undefined,
        password: form.password,
        account_type: form.account_type,
        business_name: form.account_type === 'BUSINESS' ? form.business_name : null,
      });
      setSuccess(data.message || 'Account created! Redirecting to login…');
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.errors?.[0]?.msg ||
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '1.5rem' }}>
          <img src={viteLogo} alt="FinFlow Logo" style={{ width: '40px', height: '40px' }} />
          FinFlow
        </div>

        <h2>Create account</h2>
        <p className="auth-subtitle">Your digital wallet is one step away</p>

        <form onSubmit={handleSubmit} style={{ marginTop: '1.75rem' }}>
          {error   && <div className="alert alert-error">⚠ {error}</div>}
          {success && <div className="alert alert-success">✓ {success}</div>}

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
            <button
              type="button"
              className={`btn ${form.account_type === 'PERSONAL' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.6rem' }}
              onClick={() => setForm(prev => ({ ...prev, account_type: 'PERSONAL' }))}
            >
              👤 Personal
            </button>
            <button
              type="button"
              className={`btn ${form.account_type === 'BUSINESS' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ flex: 1, padding: '0.6rem' }}
              onClick={() => setForm(prev => ({ ...prev, account_type: 'BUSINESS' }))}
            >
              🏢 Business
            </button>
          </div>

          <div className="form-group">
            <label htmlFor="full_name">Full Name</label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              placeholder="Rahul Sharma"
              value={form.full_name}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="username">Username (optional)</label>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>@</span>
              <input
                id="username"
                name="username"
                type="text"
                placeholder="Auto-generated if empty"
                value={form.username}
                onChange={handleChange}
                style={{ paddingLeft: '28px' }}
                maxLength={30}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Min 8 characters"
              value={form.password}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm">Confirm Password</label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              placeholder="Repeat password"
              value={form.confirm}
              onChange={handleChange}
            />
          </div>

          {form.account_type === 'BUSINESS' && (
            <div className="form-group" style={{ animation: 'slide-in 0.3s ease' }}>
              <label htmlFor="business_name">Business Name</label>
              <input
                id="business_name"
                name="business_name"
                type="text"
                placeholder="Acme Corp"
                value={form.business_name}
                onChange={handleChange}
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <><span className="spinner" /> Creating account…</> : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
