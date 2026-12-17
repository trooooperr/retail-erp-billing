export function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates a single invoice line where `boxRate` is inclusive of GST.
 * If unit === 'P', appliedRate = boxRate / piecesPerBox.
 * If unit === 'B', appliedRate = boxRate.
 */
export function calculateLineItem({
  itemDoc,
  qty,
  unit,
  free = 0,
  discountPercent = 0,
}) {
  const safeQty = Math.max(0, Number(qty) || 0);
  const safeFree = Math.max(0, Number(free) || 0);
  const safeDiscountPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const piecesPerBox = Math.max(1, Number(itemDoc.piecesPerBox) || 1);
  const boxRate = Math.max(0, Number(itemDoc.boxRate) || 0);
  const gstRate = Math.max(0, Number(itemDoc.gstRate) || 0);

  const appliedRate = unit === 'B' ? boxRate : boxRate / piecesPerBox;
  const grossTotal = appliedRate * safeQty;
  const discountAmount = round2(grossTotal * (safeDiscountPct / 100));
  const lineTotal = round2(grossTotal - discountAmount); // Final amount inclusive of GST

  const sgstPercent = round2(gstRate / 2);
  const cgstPercent = round2(gstRate / 2);

  // Back-calculate taxable value from GST-inclusive lineTotal
  const divisor = 1 + gstRate / 100;
  const taxableAmount = round2(lineTotal / divisor);
  const totalTax = round2(lineTotal - taxableAmount);
  const sgstAmount = round2(totalTax / 2);
  const cgstAmount = round2(totalTax - sgstAmount);

  const soldPieces = unit === 'B' ? safeQty * piecesPerBox : safeQty;
  const totalPiecesDeducted = Math.round(soldPieces + safeFree);

  return {
    itemId: itemDoc._id,
    name: itemDoc.name,
    hsn: itemDoc.hsn || '',
    mrp: Number(itemDoc.mrp),
    qty: safeQty,
    unit,
    piecesPerBox,
    totalPiecesDeducted,
    free: safeFree,
    boxRate,
    appliedRate: round2(appliedRate),
    discountPercent: safeDiscountPct,
    discountAmount,
    sgstPercent,
    cgstPercent,
    taxableAmount,
    sgstAmount,
    cgstAmount,
    lineTotal,
  };
}
