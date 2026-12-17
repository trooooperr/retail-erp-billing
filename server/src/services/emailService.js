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
  });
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

  const transporter = createTransporter();
  if (!transporter) {
    console.warn(
      `[Low Stock Alert] SMTP not configured. Would have emailed ${recipient} for ${lowStockItems.length} item(s).`
    );
    return {
      sent: false,
      reason: 'SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) not configured on server',
    };
  }

  const rowsHtml = lowStockItems
    .map((item) => {
      const boxes = Math.floor(item.stockPieces / Math.max(1, item.piecesPerBox));
      const remPieces = item.stockPieces % Math.max(1, item.piecesPerBox);
      return `
        <tr>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;">${item.name}</td>
          <td style="padding:8px 12px;border:1px solid #e2e8f0;">${item.hsn}</td>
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

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to: recipient,
    subject: `[Low Stock Alert] ${lowStockItems.length} item(s) need restocking — ${settings.businessName}`,
    html,
  });

  return { sent: true, recipient };
}

export async function sendTestEmail() {
  const settings = await getOrCreateSettings();
  const recipient = (settings.alertEmail || settings.businessEmail || '').trim();
  if (!recipient) {
    throw new Error('Please configure a Business Email or Alert Email in Settings first.');
  }

  const transporter = createTransporter();
  if (!transporter) {
    throw new Error(
      'SMTP environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured on the server.'
    );
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await transporter.sendMail({
    from,
    to: recipient,
    subject: `Test Stock Alert — ${settings.businessName}`,
    html: `<p>Your low-stock email alert configuration for <strong>${settings.businessName}</strong> is working correctly.</p>`,
  });

  return { sent: true, recipient };
}
