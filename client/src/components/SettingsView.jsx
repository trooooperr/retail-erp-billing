import React, { useEffect, useState } from 'react';
import { Save, Mail, KeyRound, UserCog } from 'lucide-react';
import { api, setStoredToken } from '../api';

export default function SettingsView({ user, onUserUpdated, onSettingsUpdated }) {
  const [form, setForm] = useState({
    businessName: '',
    businessAddress: '',
    businessPhone: '',
    fssaiNumber: '',
    businessEmail: '',
    alertEmail: '',
    gstNumber: '',
    invoicePrefix: 'A00',
    nextInvoiceNumber: 1001,
    invoiceNumberPadding: 4,
    termsAndConditions: '',
    lowStockAlertEnabled: true,
    defaultLowStockThreshold: 24,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwStatus, setPwStatus] = useState('');

  const [acctUsername, setAcctUsername] = useState(user?.username || '');
  const [acctName, setAcctName] = useState(user?.name || '');
  const [acctEmail, setAcctEmail] = useState(user?.email || '');
  const [acctStatus, setAcctStatus] = useState('');

  useEffect(() => {
    if (user) {
      setAcctUsername(user.username || '');
      setAcctName(user.name || '');
      setAcctEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    api
      .getSettings()
      .then((data) => {
        setForm({
          businessName: data.businessName || '',
          businessAddress: data.businessAddress || '',
          businessPhone: data.businessPhone || '',
          fssaiNumber: data.fssaiNumber || '',
          businessEmail: data.businessEmail || '',
          alertEmail: data.alertEmail || '',
          gstNumber: data.gstNumber || '',
          invoicePrefix: data.invoicePrefix || '',
          nextInvoiceNumber: data.nextInvoiceNumber ?? 1,
          invoiceNumberPadding: data.invoiceNumberPadding ?? 4,
          termsAndConditions: data.termsAndConditions || '',
          lowStockAlertEnabled: data.lowStockAlertEnabled ?? true,
          defaultLowStockThreshold: data.defaultLowStockThreshold ?? 24,
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage('');
      setError('');
      const updated = await api.updateSettings({
        ...form,
        nextInvoiceNumber: Number(form.nextInvoiceNumber),
        invoiceNumberPadding: Number(form.invoiceNumberPadding),
        defaultLowStockThreshold: Number(form.defaultLowStockThreshold),
      });
      setMessage('Settings saved successfully!');
      if (onSettingsUpdated) onSettingsUpdated(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleTestEmail() {
    try {
      setTestingEmail(true);
      setMessage('');
      setError('');
      const res = await api.sendTestEmail();
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setTestingEmail(false);
    }
  }

  if (loading) {
    return (
      <div className="w-full space-y-6 animate-pulse">
        <div className="space-y-2">
          <div className="h-6 w-56 bg-slate-200 rounded-lg" />
          <div className="h-4 w-80 bg-slate-200/70 rounded-lg" />
        </div>
        {[1, 2, 3].map((c) => (
          <div
            key={c}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="h-4 w-48 bg-slate-200 rounded" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-10 bg-slate-100 rounded-lg" />
              <div className="h-10 bg-slate-100 rounded-lg" />
            </div>
            <div className="h-16 bg-slate-100 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Business &amp; Invoice Settings</h1>
        <p className="text-sm text-slate-500">
          All business details, invoice prefix, terms &amp; conditions, and stock alert email are dynamically loaded from here.
        </p>
      </div>

      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Business Details */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Personal Business Details (Top-Left of Printed Bill)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Business Name *
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number (10 digits) *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                pattern="\d{10}"
                title="Phone number must be exactly 10 digits"
                value={form.businessPhone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    businessPhone: e.target.value.replace(/\D/g, '').slice(0, 10),
                  })
                }
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Business Address *
            </label>
            <textarea
              rows={2}
              required
              value={form.businessAddress}
              onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                FSSAI Number (14 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={14}
                pattern="\d{14}"
                title="FSSAI number must be 14 digits"
                value={form.fssaiNumber}
                onChange={(e) =>
                  setForm({
                    ...form,
                    fssaiNumber: e.target.value.replace(/\D/g, '').slice(0, 14),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Business Email
              </label>
              <input
                type="email"
                value={form.businessEmail}
                onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                GST Number (15 chars)
              </label>
              <input
                type="text"
                maxLength={15}
                pattern="[0-9A-Za-z]{15}"
                title="GSTIN must be 15 alphanumeric characters"
                value={form.gstNumber}
                onChange={(e) =>
                  setForm({
                    ...form,
                    gstNumber: e.target.value
                      .replace(/[^0-9a-zA-Z]/g, '')
                      .toUpperCase()
                      .slice(0, 15),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 uppercase"
              />
            </div>
          </div>
        </div>

        {/* Invoice Numbering & Terms */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
            Invoice Numbering &amp; Terms
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Invoice Prefix
              </label>
              <input
                type="text"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                placeholder="e.g. A00"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Next Invoice Number
              </label>
              <input
                type="number"
                min="1"
                value={form.nextInvoiceNumber}
                onChange={(e) =>
                  setForm({ ...form, nextInvoiceNumber: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Zero Padding (Digits)
              </label>
              <input
                type="number"
                min="1"
                max="10"
                value={form.invoiceNumberPadding}
                onChange={(e) =>
                  setForm({ ...form, invoiceNumberPadding: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Next Invoice Preview:{' '}
            <strong className="text-slate-900">
              {form.invoicePrefix}
              {String(form.nextInvoiceNumber || 1).padStart(
                Number(form.invoiceNumberPadding || 4),
                '0'
              )}
            </strong>
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Terms &amp; Conditions (Printed at bottom of invoice)
            </label>
            <textarea
              rows={3}
              value={form.termsAndConditions}
              onChange={(e) =>
                setForm({ ...form, termsAndConditions: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Low Stock Email Alerts */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Low Stock Email Alerts
            </h2>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.lowStockAlertEnabled}
                onChange={(e) =>
                  setForm({ ...form, lowStockAlertEnabled: e.target.checked })
                }
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              Enable Email Alerts
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alert Recipient Email (optional, defaults to Business Email)
              </label>
              <input
                type="email"
                value={form.alertEmail}
                onChange={(e) => setForm({ ...form, alertEmail: e.target.value })}
                placeholder={form.businessEmail || 'owner@example.com'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Low Stock Threshold (Pieces)
              </label>
              <input
                type="number"
                min="0"
                value={form.defaultLowStockThreshold}
                onChange={(e) =>
                  setForm({ ...form, defaultLowStockThreshold: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-slate-500">
              Alerts are sent to:{' '}
              <strong>{form.alertEmail || form.businessEmail || 'Not set'}</strong>
            </p>
            <button
              type="button"
              onClick={handleTestEmail}
              disabled={testingEmail}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              <Mail className="w-3.5 h-3.5" />
              {testingEmail ? 'Sending...' : 'Send Test Email'}
            </button>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save All Settings'}
          </button>
        </div>
      </form>

      {/* Account Username & Email */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setAcctStatus('');
          try {
            const res = await api.updateProfile({
              username: acctUsername,
              name: acctName,
              email: acctEmail,
            });
            if (res.token) setStoredToken(res.token);
            if (onUserUpdated && res.user) onUserUpdated(res.user);
            setAcctStatus(res.message);
          } catch (err) {
            setAcctStatus(`Error: ${err.message}`);
          }
        }}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <UserCog className="w-4 h-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Account Username &amp; Recovery Email
          </h2>
        </div>
        {acctStatus && (
          <div
            className={`text-xs px-3 py-2 rounded-lg border ${
              acctStatus.startsWith('Error:')
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {acctStatus}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Login Username *
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={acctUsername}
              onChange={(e) => setAcctUsername(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Display Name *
            </label>
            <input
              type="text"
              required
              value={acctName}
              onChange={(e) => setAcctName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Recovery Email (for Forgot Password) *
            </label>
            <input
              type="email"
              required
              value={acctEmail}
              onChange={(e) => setAcctEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Update Account
          </button>
        </div>
      </form>

      {/* Change Password */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setPwStatus('');
          try {
            const res = await api.changePassword({ currentPassword, newPassword });
            setPwStatus(res.message);
            setCurrentPassword('');
            setNewPassword('');
          } catch (err) {
            setPwStatus(`Error: ${err.message}`);
          }
        }}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <KeyRound className="w-4 h-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Change Login Password</h2>
        </div>
        {pwStatus && (
          <div
            className={`text-xs px-3 py-2 rounded-lg border ${
              pwStatus.startsWith('Error:')
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {pwStatus}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              New Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
}
