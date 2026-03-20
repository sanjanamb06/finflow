import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const InvoiceListPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        const { data } = await api.get('/api/invoices');
        setInvoices(data.invoices);
      } catch (err) {
        setError('Failed to load invoices.');
      } finally {
        setLoading(false);
      }
    };
    fetchInvoices();
  }, []);

  const formatInr = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);
  const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const getStatusBadge = (status) => {
    const map = {
      DRAFT:     { bg: 'var(--bg-lighter)', color: 'var(--text-muted)', label: 'Draft' },
      SENT:      { bg: 'rgba(59,130,246,0.15)', color: '#93c5fd', label: 'Pending Payment' },
      PAID:      { bg: 'rgba(34,197,94,0.15)', color: '#86efac', label: 'Paid' },
      OVERDUE:   { bg: 'rgba(239,68,68,0.15)', color: '#fca5a5', label: 'Overdue' },
      CANCELLED: { bg: 'rgba(100,116,139,0.15)', color: '#cbd5e1', label: 'Cancelled' }
    };
    const s = map[status] || map.DRAFT;
    return (
      <span style={{ fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px', background: s.bg, color: s.color, fontWeight: '600', letterSpacing: '0.05em' }}>
        {s.label}
      </span>
    );
  };

  // Group invoices by Sent vs Received
  const sentInvoices = invoices.filter(i => i.owner_id === user.id);
  const receivedInvoices = invoices.filter(i => i.client_email === user.email);

  if (loading) {
    return <div className="container" style={{ display: 'flex', justifyContent: 'center', marginTop: '10vh' }}><span className="spinner" style={{ width: '40px', height: '40px', borderTopColor: 'var(--primary)' }} /></div>;
  }

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Invoices</h1>
          <p className="subtitle">Track money you owe and money owed to you</p>
        </div>
        {user.account_type === 'BUSINESS' && (
          <Link to="/invoices/new" className="btn btn-primary">+ Create Invoice</Link>
        )}
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}

      {/* Received Invoices (To Pay) */}
      <h3 style={{ marginBottom: '1rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '1.2rem' }}>📥</span> Inbox
      </h3>
      {receivedInvoices.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
          <div>No invoices received.</div>
        </div>
      ) : (
        <div className="card tx-table-wrapper" style={{ padding: 0, marginBottom: '3rem' }}>
          <table className="tx-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>From</th>
                <th>Due Date</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {receivedInvoices.map(inv => (
                <tr key={inv.id}>
                  <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>#{String(inv.id).padStart(5, '0')}</td>
                  <td style={{ fontWeight: '500' }}>{inv.owner_business_name}</td>
                  <td style={{ color: new Date(inv.due_date) < new Date() && inv.status !== 'PAID' ? 'var(--danger)' : 'inherit' }}>
                    {formatDate(inv.due_date)}
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatInr(inv.total_amount)}</td>
                  <td style={{ textAlign: 'center' }}>{getStatusBadge(inv.status)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Link to={`/invoices/${inv.id}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Sent Invoices (Business Accounts Only) */}
      {user.account_type === 'BUSINESS' && (
        <>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.2rem' }}>📤</span> Sent by You
          </h3>
          {sentInvoices.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
              <div>You haven't sent any invoices yet.</div>
            </div>
          ) : (
            <div className="card tx-table-wrapper" style={{ padding: 0 }}>
              <table className="tx-table">
                <thead>
                  <tr>
                    <th>Invoice #</th>
                    <th>Sent To</th>
                    <th>Due Date</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sentInvoices.map(inv => (
                    <tr key={inv.id}>
                      <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace' }}>#{String(inv.id).padStart(5, '0')}</td>
                      <td style={{ fontWeight: '500' }}>{inv.client_name}<br/><span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{inv.client_email}</span></td>
                      <td style={{ color: new Date(inv.due_date) < new Date() && inv.status !== 'PAID' ? 'var(--danger)' : 'inherit' }}>
                        {formatDate(inv.due_date)}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{formatInr(inv.total_amount)}</td>
                      <td style={{ textAlign: 'center' }}>{getStatusBadge(inv.status)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={`/invoices/${inv.id}`} className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>View</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

    </>
  );
};

export default InvoiceListPage;
