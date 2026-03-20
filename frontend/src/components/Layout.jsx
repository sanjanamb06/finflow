import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

const Layout = () => (
  <div className="page">
    <Navbar />
    <div className="page-content">
      <Outlet />
    </div>
  </div>
);

export default Layout;
