import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const CreateInvoicePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [form, setForm] = useState({ client_name: '', client_email: '', due_date: '', notes: '' });
  const [items, setItems] = useState([{ description: '', quantity: 1, unit_price: '' }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Protect route just in case
  if (user?.account_type !== 'BUSINESS') {
    return (
      <div className="container" style={{ textAlign: 'center', marginTop: '10vh' }}>
        <h2>Business Account Required</h2>
        <p>You must have a Business account to create invoices.</p>
        <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ marginTop: '1rem' }}>
          Return to Dashboard
        </button>
      </div>
    );
  }

  const handleFormChange = (e) =>
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const addItem = () => setItems(prev => [...prev, { description: '', quantity: 1, unit_price: '' }]);
  const removeItem = (index) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Basic Validation
    if (!form.client_name || !form.client_email || !form.due_date) {
      return setError('Client name, email, and due date are required.');
    }
    for (let i = 0; i < items.length; i++) {
      if (!items[i].description || !items[i].unit_price) {
        return setError(`Item row ${i + 1} is missing description or price.`);
      }
    }

    setLoading(true);
    try {
      await api.post('/api/invoices', {
        ...form,
        items: items.map(item => ({
          ...item,
          quantity: parseFloat(item.quantity) || 1,
          unit_price: parseFloat(item.unit_price)
        }))
      });
      // Redirect to list
      navigate('/invoices');
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed to create invoice.');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = () => {
    return items.reduce((sum, item) => {
      const q = parseFloat(item.quantity) || 0;
      const p = parseFloat(item.unit_price) || 0;
      return sum + (q * p);
    }, 0);
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Create Invoice</h1>
          <p className="subtitle">Bill a client via email</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/invoices')}>View Invoices</button>
      </div>

      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <form onSubmit={handleSubmit}>
          {error && <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>⚠ {error}</div>}

          {/* Client Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="client_name">Client Name</label>
              <input id="client_name" name="client_name" value={form.client_name} onChange={handleFormChange} placeholder="Acme Corp" />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="client_email">Client Email</label>
              <input id="client_email" name="client_email" type="email" value={form.client_email} onChange={handleFormChange} placeholder="client@example.com" />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="due_date">Due Date</label>
              <input id="due_date" name="due_date" type="date" value={form.due_date} onChange={handleFormChange} />
            </div>
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '2rem 0' }} />

          {/* Line Items */}
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-main)', fontSize: '1.1rem' }}>Line Items</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
            {items.map((item, index) => (
              <div key={index} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div className="form-group" style={{ flex: 3, marginBottom: 0 }}>
                  <input placeholder="Item Description" value={item.description} onChange={(e) => handleItemChange(index, 'description', e.target.value)} />
                </div>
                <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                  <input type="number" min="0.1" step="0.1" placeholder="Qty" value={item.quantity} onChange={(e) => handleItemChange(index, 'quantity', e.target.value)} />
                </div>
                <div className="form-group" style={{ flex: 1.5, marginBottom: 0 }}>
                  <input type="number" min="0" step="0.01" placeholder="Price (₹)" value={item.unit_price} onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)} />
                </div>
                {items.length > 1 && (
                  <button type="button" className="btn btn-secondary" style={{ padding: '0.75rem', color: 'var(--danger)', background: 'rgba(239,68,68,0.1)' }} onClick={() => removeItem(index)}>✕</button>
                )}
              </div>
            ))}
          </div>

          <button type="button" className="btn btn-secondary" onClick={addItem} style={{ marginBottom: '2rem', fontSize: '0.875rem' }}>
            + Add Another Item
          </button>

          {/* Totals & Notes */}
          <div style={{ display: 'flex', gap: '2rem' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label htmlFor="notes">Notes to Client (Optional)</label>
              <textarea id="notes" name="notes" value={form.notes} onChange={handleFormChange} placeholder="Thank you for your business!" rows="3" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-lighter)', color: 'var(--text-main)' }} />
            </div>

            <div style={{ flex: 1, background: 'var(--bg-lighter)', padding: '1.5rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-end', border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Total Amount</div>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
                {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(calculateTotal())}
              </div>
            </div>
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '2rem 0' }} />

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }} disabled={loading}>
            {loading ? <><span className="spinner" /> Generating & Sending Invoice…</> : 'Send Invoice to Client'}
          </button>
        </form>
      </div>
    </>
  );
};

export default CreateInvoicePage;
