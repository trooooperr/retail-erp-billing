import React, { useEffect, useState } from 'react';
import { Menu, FilePlus2, LogOut } from 'lucide-react';
import {
  api,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from './api';
import Sidebar from './components/Sidebar';
import LoginView from './components/LoginView';
import DashboardView from './components/DashboardView';
import DealersView from './components/DealersView';
import ItemsView from './components/ItemsView';
import StockView from './components/StockView';
import SettingsView from './components/SettingsView';
import InvoicesView from './components/InvoicesView';
import CreateInvoiceView from './components/CreateInvoiceView';
import InvoicePrintView from './components/InvoicePrintView';

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [settings, setSettings] = useState(null);
  const [printingInvoice, setPrintingInvoice] = useState(null);
  const [lowStockNotice, setLowStockNotice] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    setSettings(null);
    setPrintingInvoice(null);
    setActiveTab('dashboard');
  }

  useEffect(() => {
    setUnauthorizedHandler(handleLogout);

    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }

    api
      .getMe()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        setStoredToken('');
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  async function loadSettings() {
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch (err) {
      console.error('Failed to load settings:', err.message);
    }
  }

  useEffect(() => {
    if (user) {
      loadSettings();
    }
  }, [user]);

  async function handleViewInvoice(id) {
    try {
      const inv = await api.getInvoice(id);
      setPrintingInvoice(inv);
      setActiveTab('print-invoice');
    } catch (err) {
      alert(err.message);
    }
  }

  function handleInvoiceCreated(invoice, lowStockTriggered = []) {
    setPrintingInvoice(invoice);
    setLowStockNotice(lowStockTriggered || []);
    setActiveTab('print-invoice');
    loadSettings();
  }

  function handleNavigate(tab) {
    setLowStockNotice([]);
    if (tab !== 'print-invoice') {
      setPrintingInvoice(null);
    }
    setActiveTab(tab);
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-bold text-base tracking-wider flex items-center justify-center shadow-sm animate-pulse">
          DE
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
          <span>Loading Dhairya Enterprises...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView onAuthenticated={(u) => setUser(u)} />;
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900">
      {/* Mobile Top Header */}
      <header className="no-print lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-semibold text-sm text-slate-900 truncate">
            {settings?.businessName || 'GST Billing'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleNavigate('create-invoice')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg shadow-sm"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            New Bill
          </button>
          <button
            onClick={handleLogout}
            className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-slate-100"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <Sidebar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        businessName={settings?.businessName}
        businessPhone={settings?.businessPhone}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 min-w-0 p-3 sm:p-6 lg:p-8 overflow-y-auto print:p-0 print:overflow-visible">
        {lowStockNotice.length > 0 && activeTab === 'print-invoice' && (
          <div className="no-print mb-4 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg text-sm">
            <strong>Low Stock Alert:</strong> The following item(s) dropped below
            their minimum stock threshold: {lowStockNotice.join(', ')}.
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            onNavigate={handleNavigate}
            onViewInvoice={handleViewInvoice}
          />
        )}
        {activeTab === 'invoices' && (
          <InvoicesView
            onNavigate={handleNavigate}
            onViewInvoice={handleViewInvoice}
          />
        )}
        {activeTab === 'create-invoice' && (
          <CreateInvoiceView
            settings={settings}
            onInvoiceCreated={handleInvoiceCreated}
            onCancel={() => handleNavigate('dashboard')}
          />
        )}
        {activeTab === 'print-invoice' && (
          <InvoicePrintView
            invoice={printingInvoice}
            liveSettings={settings}
            onBack={() => handleNavigate('invoices')}
            onDeleted={() => handleNavigate('invoices')}
          />
        )}
        {activeTab === 'dealers' && <DealersView />}
        {activeTab === 'items' && <ItemsView />}
        {activeTab === 'stock' && <StockView />}
        {activeTab === 'settings' && (
          <SettingsView
            user={user}
            onUserUpdated={(u) => setUser(u)}
            onSettingsUpdated={(s) => setSettings(s)}
          />
        )}
      </main>
    </div>
  );
}
