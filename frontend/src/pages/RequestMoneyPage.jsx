import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const RequestMoneyPage = () => {
  const [form, setForm] = useState({ payer_email: '', amount: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth(); // just to double check

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.payer_email || !form.amount) {
      return setError('Email and Amount are required.');
    }
    if (parseFloat(form.amount) <= 0) {
      return setError('Amount must be greater than zero.');
    }
    if (form.payer_email.toLowerCase() === user.email.toLowerCase()) {
      return setError('You cannot request money from yourself.');
    }

    setLoading(true);
    try {
      const { data } = await api.post('/api/payment-requests', {
        payer_email: form.payer_email,
        amount: parseFloat(form.amount),
        description: form.description
      });
      setSuccess(data.message);
      setForm({ payer_email: '', amount: '', description: '' });
      setTimeout(() => navigate('/dashboard'), 2500);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.errors?.[0]?.msg ||
        'Failed to send request.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Request Payment</h1>
        <p className="subtitle">Send an email link requesting funds</p>
      </div>

      <div className="card" style={{ maxWidth: '480px', margin: '0 auto' }}>
        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">⚠ {error}</div>}
          {success && <div className="alert alert-success">✓ {success}</div>}

          <div className="form-group">
            <label htmlFor="payer_email">Request From (Email)</label>
            <input
              id="payer_email"
              name="payer_email"
              type="email"
              placeholder="client@example.com"
              value={form.payer_email}
              onChange={handleChange}
              autoComplete="off"
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount (₹)</label>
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
            {form.amount && parseFloat(form.amount) > 0 && (
              <div style={{ fontSize: '0.875rem', color: 'var(--success)', marginTop: '0.5rem', fontWeight: '500' }}>
                Preview: {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(form.amount)}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">Note (Optional)</label>
            <input
              id="description"
              name="description"
              type="text"
              placeholder="e.g. Website redesign 50% deposit"
              value={form.description}
              onChange={handleChange}
              maxLength="200"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? <><span className="spinner" /> Generating Request…</> : 'Send Request Email'}
          </button>
        </form>
      </div>
    </>
  );
};

export default RequestMoneyPage;
