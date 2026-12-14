import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Import components
import Sidebar from './components/Sidebar';

// Import Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ShopSetup from './pages/ShopSetup';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import AddEditProduct from './pages/AddEditProduct';
import Invoices from './pages/Invoices';
import CreateInvoice from './pages/CreateInvoice';
import InvoiceDetail from './pages/InvoiceDetail';
import Customers from './pages/Customers';
import CustomerDetail from './pages/CustomerDetail';
import Payments from './pages/Payments';
import WhatsAppDrafts from './pages/WhatsAppDrafts';
import Deliveries from './pages/Deliveries';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import AiAdvice from './pages/AiAdvice';
import Alerts from './pages/Alerts';
import Settings from './pages/Settings';

const PrivateLayout = ({ children }) => {
  const { user, shop, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
          <p className="text-sm font-semibold text-slate-600">Loading VyaparFlow AI...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to shop setup if admin hasn't created a shop profile yet
  if (user.role === 'admin' && !shop && window.location.pathname !== '/shop-setup') {
    return <Navigate to="/shop-setup" replace />;
  }

  return (
    <div className="flex min-h-screen bg-slate-50/50">
      <Sidebar />
      <main className="flex-1 p-8 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected routes */}
          <Route path="/shop-setup" element={
            <PrivateLayout>
              <ShopSetup />
            </PrivateLayout>
          } />
          
          <Route path="/" element={
            <PrivateLayout>
              <Dashboard />
            </PrivateLayout>
          } />
          
          <Route path="/inventory" element={
            <PrivateLayout>
              <Inventory />
            </PrivateLayout>
          } />
          
          <Route path="/inventory/add" element={
            <PrivateLayout>
              <AddEditProduct />
            </PrivateLayout>
          } />
          
          <Route path="/inventory/edit/:id" element={
            <PrivateLayout>
              <AddEditProduct />
            </PrivateLayout>
          } />
          
          <Route path="/invoices" element={
            <PrivateLayout>
              <Invoices />
            </PrivateLayout>
          } />
          
          <Route path="/invoices/create" element={
            <PrivateLayout>
              <CreateInvoice />
            </PrivateLayout>
          } />
          
          <Route path="/invoices/:id" element={
            <PrivateLayout>
              <InvoiceDetail />
            </PrivateLayout>
          } />
          
          <Route path="/customers" element={
            <PrivateLayout>
              <Customers />
            </PrivateLayout>
          } />
          
          <Route path="/customers/:id" element={
            <PrivateLayout>
              <CustomerDetail />
            </PrivateLayout>
          } />
          
          <Route path="/payments" element={
            <PrivateLayout>
              <Payments />
            </PrivateLayout>
          } />
          
          <Route path="/whatsapp" element={
            <PrivateLayout>
              <WhatsAppDrafts />
            </PrivateLayout>
          } />
          
          <Route path="/deliveries" element={
            <PrivateLayout>
              <Deliveries />
            </PrivateLayout>
          } />
          
          <Route path="/expenses" element={
            <PrivateLayout>
              <Expenses />
            </PrivateLayout>
          } />
          
          <Route path="/reports" element={
            <PrivateLayout>
              <Reports />
            </PrivateLayout>
          } />
          
          <Route path="/ai-insights" element={
            <PrivateLayout>
              <AiAdvice />
            </PrivateLayout>
          } />
          
          <Route path="/alerts" element={
            <PrivateLayout>
              <Alerts />
            </PrivateLayout>
          } />
          
          <Route path="/settings" element={
            <PrivateLayout>
              <Settings />
            </PrivateLayout>
          } />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
