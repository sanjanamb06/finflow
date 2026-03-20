import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import viteLogo from '../assets/vite.svg';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <NavLink to="/dashboard" className="navbar-brand" style={{ gap: '8px' }}>
        <img src={viteLogo} alt="FinFlow Logo" style={{ width: '28px', height: '28px' }} />
        FinFlow
      </NavLink>

      <div className="navbar-nav">
        <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Dashboard
        </NavLink>
        <NavLink to="/send" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Send
        </NavLink>
        <NavLink to="/request" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Request
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          History
        </NavLink>
        <NavLink to="/invoices" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Invoices
        </NavLink>
        <NavLink to="/loans" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Loans
        </NavLink>
      </div>

      <div className="navbar-user">
        {user && (
          <div className="navbar-user-info">
            <div className="navbar-user-name" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {user.full_name}
              <span style={{ 
                fontSize: '0.65rem', 
                padding: '2px 6px', 
                borderRadius: '4px', 
                background: user.account_type === 'BUSINESS' ? 'rgba(168,85,247,0.15)' : 'rgba(59,130,246,0.15)',
                color: user.account_type === 'BUSINESS' ? '#d8b4fe' : '#93c5fd',
                letterSpacing: '0.05em'
              }}>
                {user.account_type}
              </span>
            </div>
            <div className="navbar-user-email">{user.email}</div>
          </div>
        )}
        <button className="btn-logout" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  );
};

export default Navbar;
