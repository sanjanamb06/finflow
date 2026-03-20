import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute  from './components/ProtectedRoute';
import Layout          from './components/Layout';

import LandingPage       from './pages/LandingPage';
import LoginPage         from './pages/LoginPage';
import RegisterPage      from './pages/RegisterPage';
import DashboardPage     from './pages/DashboardPage';
import SendMoneyPage     from './pages/SendMoneyPage';
import RequestMoneyPage  from './pages/RequestMoneyPage';
import PayRequestPage    from './pages/PayRequestPage';
import PayUserPage       from './pages/PayUserPage';
import HistoryPage       from './pages/HistoryPage';
import InvoiceListPage   from './pages/InvoiceListPage';
import CreateInvoicePage from './pages/CreateInvoicePage';
import InvoiceViewPage   from './pages/InvoiceViewPage';
import LoanPage          from './pages/LoanPage';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/"                element={<LandingPage />} />
          <Route path="/login"           element={<LoginPage />} />
          <Route path="/register"        element={<RegisterPage />} />
          <Route path="/request/:token"  element={<PayRequestPage />} />
          <Route path="/pay/:username"   element={<PayUserPage />} />

          {/* Protected routes inside Layout (Navbar always visible) */}
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard"     element={<DashboardPage />} />
            <Route path="/send"          element={<SendMoneyPage />} />
            <Route path="/request"       element={<RequestMoneyPage />} />
            <Route path="/history"       element={<HistoryPage />} />
            <Route path="/invoices"      element={<InvoiceListPage />} />
            <Route path="/invoices/new"  element={<CreateInvoicePage />} />
            <Route path="/invoices/:id"  element={<InvoiceViewPage />} />
            <Route path="/loans"         element={<LoanPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;