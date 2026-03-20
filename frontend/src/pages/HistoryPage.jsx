import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

const inr = (n) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(n);

const formatDate = (ts) => {
  const d = new Date(ts);
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

const HistoryPage = () => {
  const { user } = useAuth();
  const [txList, setTxList]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const { data } = await api.get('/api/transactions');
        setTxList(data.transactions);
      } catch {
        setError('Could not load transaction history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <>
      <div className="page-header">
        <h1>Transaction History</h1>
        <p>All your money movements, most recent first</p>
      </div>

        {error && <div className="alert alert-error">⚠ {error}</div>}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3 }} />
            <p style={{ marginTop: '1rem' }}>Loading…</p>
          </div>
        ) : (
          <div className="tx-table-wrapper">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Counterparty</th>
                  <th>Note</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {txList.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="tx-empty">
                        <div style={{ fontSize: '2rem' }}>📭</div>
                        <p>No transactions yet.</p>
                        <Link to="/send" style={{ marginTop: '0.5rem', display: 'inline-block' }}>
                          Send your first payment →
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  txList.map((tx) => {
                    const isCredit = tx.direction === 'CREDIT';
                    return (
                      <tr key={tx.id}>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                          {formatDate(tx.timestamp)}
                        </td>
                        <td>
                          <span className={`tx-badge ${isCredit ? 'credit' : 'debit'}`}>
                            {isCredit ? '↓' : '↑'} {tx.type === 'DEPOSIT' ? 'Deposit' : isCredit ? 'Received' : 'Sent'}
                          </span>
                        </td>
                        <td>
                          {tx.counterparty ? (
                            <div className="tx-counterparty">
                              {tx.counterparty.name}
                              <span>{tx.counterparty.email}</span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          {tx.description || '—'}
                        </td>
                        <td>
                          <span className={`tx-amount ${isCredit ? 'credit' : 'debit'}`}>
                            {isCredit ? '+' : '-'}{inr(tx.amount)}
                          </span>
                        </td>
                        <td>
                          <span style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: tx.status === 'COMPLETED'
                              ? 'var(--success)'
                              : tx.status === 'FAILED'
                              ? 'var(--danger)'
                              : 'var(--warning)',
                          }}>
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
    </>
  );
};

export default HistoryPage;
