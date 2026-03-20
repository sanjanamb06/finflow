import { Link } from 'react-router-dom';
import viteLogo from '../assets/vite.svg';

const LandingPage = () => (
  <div style={{ minHeight: '100vh', background: 'var(--bg-main)', color: 'var(--text-main)' }}>
    {/* Navbar */}
    <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 'bold', fontSize: '1.3rem' }}>
        <img src={viteLogo} alt="FinFlow Logo" style={{ width: '32px', height: '32px' }} />
        FinFlow
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <Link to="/login" className="btn btn-secondary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>Sign In</Link>
        <Link to="/register" className="btn btn-primary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>Get Started</Link>
      </div>
    </nav>

    {/* Hero */}
    <section style={{ textAlign: 'center', padding: '6rem 2rem 4rem', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: '600', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '1rem' }}>
        India's Modern Digital Wallet
      </div>
      <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', fontWeight: '800', lineHeight: 1.15, marginBottom: '1.5rem' }}>
        Send, Receive & Manage <br />
        <span style={{ background: 'linear-gradient(135deg, var(--primary), #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Money Instantly</span>
      </h1>
      <p style={{ fontSize: '1.15rem', color: 'var(--text-muted)', maxWidth: '560px', margin: '0 auto 2.5rem', lineHeight: 1.7 }}>
        FinFlow is a peer-to-peer payment platform with business invoicing, capital loans, and real-time analytics — all secured by bank-grade atomic transactions.
      </p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <Link to="/register" className="btn btn-primary" style={{ padding: '0.6rem 1.4rem', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
          Create Free Account →
        </Link>
        <Link to="/login" className="btn btn-secondary" style={{ padding: '0.6rem 1.4rem', fontSize: '0.95rem', whiteSpace: 'nowrap' }}>
          Sign In
        </Link>
      </div>
    </section>

    {/* Feature Cards */}
    <section style={{ padding: '2rem 2rem 5rem', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        {[
          { icon: '💸', title: 'P2P Transfers', desc: 'Send money to anyone on FinFlow instantly. Atomic transactions guarantee your money is always safe.' },
          { icon: '📩', title: 'Payment Requests', desc: 'Request money via email. Share your personal pay link or send one-time tokenized requests.' },
          { icon: '📄', title: 'Business Invoicing', desc: 'Create itemized invoices, email them to clients, and get paid directly to your wallet.' },
          { icon: '🏦', title: 'Capital Loans', desc: 'Track loans with custom interest rates and lenders. Monitor EMI payments and remaining balance.' },
          { icon: '📊', title: 'Live Analytics', desc: 'Business accounts get real-time charts showing volume trends, cash flow, and outstanding invoices.' },
          { icon: '🔒', title: 'Bank-Grade Security', desc: 'Bcrypt hashing, JWT auth, row-level SQL locking, rate limiting, and CORS protection built in.' },
        ].map((f, i) => (
          <div key={i} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-color)',
            borderRadius: '12px', padding: '2rem', transition: 'transform 0.2s, border-color 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.borderColor = 'var(--primary)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--border-color)'; }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>{f.icon}</div>
            <h3 style={{ marginBottom: '0.5rem', fontSize: '1.1rem' }}>{f.title}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </div>
    </section>

    {/* Footer */}
    <footer style={{ textAlign: 'center', padding: '2rem', borderTop: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
      © 2026 FinFlow. Built with Node.js, React & MySQL.
    </footer>
  </div>
);

export default LandingPage;
