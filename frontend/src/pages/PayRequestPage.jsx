import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const PayRequestPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth(); // Could be null if they aren't logged in

  const [reqData, setReqData] = useState(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingPay, setLoadingPay] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 1. Fetch public request data based on the token in the URL
  useEffect(() => {
    const fetchReq = async () => {
      try {
        const { data } = await api.get(`/api/payment-requests/pay/${token}`);
        setReqData(data.request);
      } catch (err) {
        setError(err.response?.data?.error || 'Invalid or expired payment link.');
      } finally {
        setLoadingInitial(false);
      }
    };
    fetchReq();
  }, [token]);

  // 2. Handle the "Pay Now" click
  const handlePay = async () => {
    // If they aren't logged in, send them to login, then they can come back
    if (!user) {
      sessionStorage.setItem('redirectAfterLogin', `/request/${token}`);
      navigate('/login');
      return;
    }

    if (user.id === reqData.requester_id) {
      return setError('You cannot fulfill your own payment request.');
    }

    setLoadingPay(true);
    setError('');
    
    try {
      const { data } = await api.post(`/api/payment-requests/pay/${token}`);
      setSuccess(data.message);
      // Mark local state as paid so the UI updates to show success state
      setReqData(prev => ({ ...prev, status: 'PAID' }));
      setTimeout(() => navigate('/dashboard'), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to process payment.');
    } finally {
      setLoadingPay(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="container" style={{ display: 'flex', justifyContent: 'center', marginTop: '10vh' }}>
        <div className="spinner" style={{ width: '40px', height: '40px', borderTopColor: 'var(--primary)' }} />
      </div>
    );
  }

  // Formatting helpers
  const formatInr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div className="container" style={{ animation: 'fade-in 0.4s ease' }}>
      <div className="card" style={{ maxWidth: '480px', margin: '6vh auto', textAlign: 'center' }}>
        
        {/* Fatal Errors (Link doesn't exist) */}
        {!reqData && error && (
          <div style={{ padding: '2rem 1rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
            <h2 style={{ marginBottom: '1rem', color: 'var(--text-main)' }}>Link Invalid</h2>
            <p style={{ color: 'var(--text-muted)' }}>{error}</p>
          </div>
        )}

        {/* Valid Request Data Received */}
        {reqData && (
          <>
            <div style={{ display: 'inline-flex', padding: '12px', borderRadius: '50%', background: 'var(--bg-lighter)', marginBottom: '1rem' }}>
              <span style={{ fontSize: '2.5rem' }}>👋</span>
            </div>
            
            <h2 style={{ marginBottom: '0.25rem', color: 'var(--text-main)' }}>Payment Request</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
              <strong>{reqData.requester_name}</strong> is requesting money from you.
            </p>

            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '1.5rem' }}>
              {formatInr(reqData.amount)}
            </div>

            {reqData.description && (
              <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                "{reqData.description}"
              </div>
            )}

            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
              Expires on {formatDate(reqData.expires_at)}
            </div>

            {/* Error handling for attempting to pay */}
            {error && <div className="alert alert-error" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>⚠ {error}</div>}
            
            {/* Success message after paying */}
            {success && <div className="alert alert-success" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>✓ {success}</div>}

            {/* State-based UI Buttons */}
            {reqData.status === 'PAID' ? (
              <div style={{ padding: '1rem', background: 'rgba(34,197,94,0.1)', color: 'var(--success)', borderRadius: '8px', fontWeight: '600' }}>
                🎉 This request has already been paid.
              </div>
            ) : reqData.status === 'EXPIRED' ? (
              <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', borderRadius: '8px', fontWeight: '600' }}>
                🕰️ This request has expired.
              </div>
            ) : reqData.status === 'CANCELLED' ? (
               <div style={{ padding: '1rem', background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', borderRadius: '8px', fontWeight: '600' }}>
                🚫 This request was cancelled by the requester.
              </div>
            ) : (
              // Active PENDING request
              <div>
                {!user && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    You will be asked to log in or create an account to process this payment securely.
                  </p>
                )}
                <button 
                  onClick={handlePay} 
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }} 
                  disabled={loadingPay}
                >
                  {loadingPay ? <><span className="spinner" /> Processing…</> : `Pay ${formatInr(reqData.amount)} Now`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default PayRequestPage;
