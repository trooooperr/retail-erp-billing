import nodemailer from 'nodemailer';
import { getOrCreateSettings } from '../models/Settings.js';

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}

async function deliverEmail({ to, subject, html }) {
  const webhookUrl = (process.env.EMAIL_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, subject, html }),
      signal: AbortSignal.timeout(12000),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      throw new Error(`Email webhook failed (${res.status}): ${text.slice(0, 200)}`);
    }
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(
        `Apps Script returned non-JSON response (check Apps Script permissions/code): ${text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 220)}`
      );
    }
    if (!parsed?.ok) {
      throw new Error(`Email webhook error: ${parsed?.error || text.slice(0, 200)}`);
    }
    return { sent: true, recipient: to, via: 'webhook' };
  }

  const transporter = createTransporter();
  if (!transporter) {
    throw new Error(
      'Email service is not configured. Set EMAIL_WEBHOOK_URL or SMTP_* variables.'
    );
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await transporter.sendMail({ from, to, subject, html });
  return { sent: true, recipient: to, via: 'smtp' };
}

export async function sendLowStockEmailAlert(lowStockItems) {
  if (!lowStockItems || lowStockItems.length === 0) {
    return { sent: false, reason: 'No low stock items' };
  }

  const settings = await getOrCreateSettings();
  if (!settings.lowStockAlertEnabled) {
    return { sent: false, reason: 'Low stock alerts are disabled in settings' };
  }

  const recipient = (settings.alertEmail || settings.businessEmail || '').trim();
  if (!recipient) {
    return { sent: false, reason: 'No alert or business email configured in settings' };
  }

  const rowsHtml = lowStockItems
    .map((item) => {
      const boxes = Math.floor(item.stockPieces / Math.max(1, item.piecesPerBox));
      const remPieces = item.stockPieces % Math.max(1, item.piecesPerBox);
      return `
        <tr>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;">${item.name}</td>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;">${item.hsn || '—'}</td>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;color:#b91c1c;font-weight:600;">
            ${item.stockPieces} P (${boxes} B, ${remPieces} P)
          </td>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;">${item.lowStockThresholdPieces} P</td>
        </tr>`;
    })
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#0f172a;">
      <h2 style="margin-bottom:4px;color:#0f172a;">Low Stock Alert — ${settings.businessName}</h2>
      <p style="margin-top:0;color:#475569;font-size:14px;">
        The following item(s) have fallen at or below their minimum stock threshold:
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0;">
        <thead>
          <tr style="background:#f8fafc;text-align:left;">
            <th style="padding:8px 12px;border:1px solid #e2e8f0;">Product</th>
            <th style="padding:8px 12px;border:1px solid #e2e8f0;">HSN</th>
            <th style="padding:8px 12px;border:1px solid #e2e8f0;">Current Stock</th>
            <th style="padding:8px 12px;border:1px solid #e2e8f0;">Threshold</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <p style="font-size:12px;color:#64748b;">
        Sent automatically by your GST Billing & Stock Management System.
      </p>
    </div>
  `;

  try {
    return await deliverEmail({
      to: recipient,
      subject: `[Low Stock Alert] ${lowStockItems.length} item(s) need restocking — ${settings.businessName}`,
      html,
    });
  } catch (err) {
    console.warn('[Low Stock Alert]', err.message);
    return { sent: false, reason: err.message };
  }
}

export async function sendTestEmail() {
  const settings = await getOrCreateSettings();
  const recipient = (settings.alertEmail || settings.businessEmail || '').trim();
  if (!recipient) {
    throw new Error('Please configure a Business Email or Alert Email in Settings first.');
  }

  return await deliverEmail({
    to: recipient,
    subject: `Test Stock Alert — ${settings.businessName}`,
    html: `<p>Your low-stock email alert configuration for <strong>${settings.businessName}</strong> is working correctly.</p>`,
  });
}

export async function sendPasswordResetOtpEmail({ toEmail, username, otp }) {
  const settings = await getOrCreateSettings();
  return await deliverEmail({
    to: toEmail,
    subject: `Password Reset OTP — ${settings.businessName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#0f172a;">
        <h2 style="margin-bottom:8px;">Password Reset Request</h2>
        <p style="font-size:14px;color:#475569;">
          Use the following 6-digit OTP to reset the password for account <strong>${username}</strong>:
        </p>
        <div style="margin:20px 0;padding:14px 20px;background:#f1f5f9;border-radius:8px;text-align:center;font-size:28px;font-weight:bold;letter-spacing:6px;color:#0f172a;">
          ${otp}
        </div>
        <p style="font-size:12px;color:#64748b;">
          This OTP expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}
