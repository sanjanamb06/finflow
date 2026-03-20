import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const InvoiceViewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const { data } = await api.get(`/api/invoices/${id}`);
        setInvoice(data.invoice);
      } catch (err) {
        setError('Failed to load invoice details or unauthorized.');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [id]);

  const handlePay = async () => {
    setPaying(true);
    setError('');
    try {
      const { data } = await api.post(`/api/invoices/${id}/pay`);
      setSuccess(data.message);
      setInvoice(prev => ({ ...prev, status: 'PAID' }));
      setTimeout(() => navigate('/invoices'), 2500);
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed.');
    } finally {
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this invoice?')) return;
    try {
      await api.patch(`/api/invoices/${id}/status`, { status: 'CANCELLED' });
      setInvoice(prev => ({ ...prev, status: 'CANCELLED' }));
    } catch (err) {
      setError('Failed to cancel invoice.');
    }
  };

  if (loading) return <div className="container" style={{ display: 'flex', justifyContent: 'center', marginTop: '10vh' }}><span className="spinner" style={{ width: '40px', height: '40px', borderTopColor: 'var(--primary)' }} /></div>;
  if (error && !invoice) return <div className="container"><div className="alert alert-error">⚠ {error}</div></div>;

  const formatInr  = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
  const isOwner    = user.id === invoice.owner_id;

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Invoice #{String(invoice.id).padStart(5, '0')}</h1>
          <p className="subtitle">From {invoice.owner_business_name}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/invoices')}>&larr; Back</button>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '0 auto', position: 'relative', overflow: 'hidden' }}>
        
        {/* Status Ribbon */}
        {invoice.status === 'PAID' && (
          <div style={{ position: 'absolute', top: 20, right: -30, background: 'var(--success)', color: 'white', padding: '4px 40px', transform: 'rotate(45deg)', fontWeight: 'bold', fontSize: '0.8rem', letterSpacing: '2px', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
            PAID
          </div>
        )}
        {invoice.status === 'CANCELLED' && (
          <div style={{ position: 'absolute', top: 20, right: -30, background: 'var(--text-muted)', color: 'white', padding: '4px 40px', transform: 'rotate(45deg)', fontWeight: 'bold', fontSize: '0.8rem', letterSpacing: '2px' }}>
            CANCELLED
          </div>
        )}

        {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}
        {success && <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>✓ {success}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
          <div>
            <h3 style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Billed To</h3>
            <p style={{ fontWeight: '600', fontSize: '1.1rem', marginTop: '0.25rem' }}>{invoice.client_name}</p>
            <p style={{ color: 'var(--text-muted)' }}>{invoice.client_email}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h3 style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Invoice Details</h3>
            <p style={{ marginTop: '0.25rem' }}><strong>Issue Date:</strong> {formatDate(invoice.created_at)}</p>
            <p style={{ color: new Date(invoice.due_date) < new Date() && invoice.status !== 'PAID' ? 'var(--danger)' : 'inherit' }}>
              <strong>Due Date:</strong> {formatDate(invoice.due_date)}
            </p>
          </div>
        </div>

        <table className="data-table" style={{ marginBottom: '2rem' }}>
          <thead>
            <tr>
              <th>Description</th>
              <th style={{ textAlign: 'center' }}>Qty</th>
              <th style={{ textAlign: 'right' }}>Unit Price</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map(item => (
              <tr key={item.id}>
                <td>{item.description}</td>
                <td style={{ textAlign: 'center' }}>{parseFloat(item.quantity)}</td>
                <td style={{ textAlign: 'right' }}>{formatInr(item.unit_price)}</td>
                <td style={{ textAlign: 'right', fontWeight: '500' }}>{formatInr(item.quantity * item.unit_price)}</td>
              </tr>
            ))}
            <tr style={{ background: 'var(--bg-lighter)' }}>
              <td colSpan="3" style={{ textAlign: 'right', fontWeight: 'bold', padding: '1.5rem 1rem' }}>Total Due</td>
              <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary)', fontSize: '1.2rem', padding: '1.5rem 1rem' }}>
                {formatInr(invoice.total_amount)}
              </td>
            </tr>
          </tbody>
        </table>

        {invoice.notes && (
          <div style={{ background: 'var(--bg-lighter)', padding: '1rem', borderRadius: '8px', marginBottom: '2rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>
            <strong>Note:</strong> {invoice.notes}
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          {isOwner && invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
            <button className="btn btn-secondary" onClick={handleCancel} style={{ color: 'var(--danger)' }}>Cancel Invoice</button>
          )}

          {!isOwner && invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && (
            <button className="btn btn-primary" onClick={handlePay} disabled={paying} style={{ padding: '0.8rem 2rem', fontSize: '1.1rem' }}>
              {paying ? <><span className="spinner" /> Processing...</> : `Pay ${formatInr(invoice.total_amount)}`}
            </button>
          )}

          {invoice.status === 'PAID' && (
            <div style={{ padding: '0.8rem 2rem', background: 'rgba(34,197,94,0.1)', color: 'var(--success)', borderRadius: '8px', fontWeight: '600' }}>
              ✓ Paid in Full
            </div>
          )}
        </div>

      </div>
    </>
  );
};

export default InvoiceViewPage;
