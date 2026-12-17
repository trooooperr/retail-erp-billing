export function formatCurrency(num) {
  const n = Number(num || 0);
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatStock(stockPieces, piecesPerBox = 1) {
  const total = Math.max(0, Math.round(Number(stockPieces) || 0));
  const ppb = Math.max(1, Number(piecesPerBox) || 1);
  if (ppb === 1) return `${total} P`;
  const boxes = Math.floor(total / ppb);
  const rem = total % ppb;
  if (boxes === 0) return `${rem} P`;
  if (rem === 0) return `${boxes} B (${total} P)`;
  return `${boxes} B + ${rem} P (${total} P)`;
}

export function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

export function computeLinePreview({ item, qty, unit, free = 0, discountPercent = 0 }) {
  if (!item) {
    return {
      appliedRate: 0,
      discountAmount: 0,
      sgstPercent: 0,
      cgstPercent: 0,
      taxableAmount: 0,
      sgstAmount: 0,
      cgstAmount: 0,
      lineTotal: 0,
    };
  }
  const safeQty = Math.max(0, Number(qty) || 0);
  const safeDiscountPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const ppb = Math.max(1, Number(item.piecesPerBox) || 1);
  const boxRate = Math.max(0, Number(item.boxRate) || 0);
  const gstRate = Math.max(0, Number(item.gstRate) || 0);

  const appliedRate = unit === 'B' ? boxRate : boxRate / ppb;
  const gross = appliedRate * safeQty;
  const discountAmount = round2(gross * (safeDiscountPct / 100));
  const lineTotal = round2(gross - discountAmount);

  const sgstPercent = round2(gstRate / 2);
  const cgstPercent = round2(gstRate / 2);

  const taxableAmount = round2(lineTotal / (1 + gstRate / 100));
  const totalTax = round2(lineTotal - taxableAmount);
  const sgstAmount = round2(totalTax / 2);
  const cgstAmount = round2(totalTax - sgstAmount);

  return {
    appliedRate: round2(appliedRate),
    discountAmount,
    sgstPercent,
    cgstPercent,
    taxableAmount,
    sgstAmount,
    cgstAmount,
    lineTotal,
  };
}
