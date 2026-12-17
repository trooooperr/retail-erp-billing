import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  Users,
  Package,
  Boxes,
  Settings as SettingsIcon,
  LogOut,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'invoices', label: 'Sales Invoices', icon: FileText },
  { id: 'dealers', label: 'Dealers', icon: Users },
  { id: 'items', label: 'Items', icon: Package },
  { id: 'stock', label: 'Stock & Daily Logs', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function Sidebar({
  activeTab,
  onNavigate,
  businessName,
  businessPhone,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  function handleNav(id) {
    onNavigate(id);
    if (onCloseMobile) onCloseMobile();
  }

  const content = (
    <div className="w-64 bg-[#0F172A] text-slate-300 flex flex-col h-full select-none">
      {/* Business Header */}
      <div className="px-4 py-4 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-rose-500 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
              {(businessName || 'B').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {businessName || 'My Business'}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {businessPhone || 'GST Billing'}
              </p>
            </div>
          </div>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1 text-slate-400 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <button
          onClick={() => handleNav('create-invoice')}
          className="mt-4 w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-900 text-sm font-semibold py-2.5 px-3 rounded-lg transition-colors shadow-sm"
        >
          <FilePlus2 className="w-4 h-4 text-blue-600" />
          <span>Create Sales Invoice</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
          General
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-500'}`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User & Logout Footer */}
      <div className="px-3 py-3 border-t border-slate-800">
        {user && (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-800/50">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">{user.name}</p>
              <p className="text-[11px] text-slate-400 truncate">
                @{user.username || user.email}
              </p>
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-800 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:block shrink-0 min-h-screen">
        {content}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
