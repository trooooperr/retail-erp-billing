import React, { useState } from 'react';
import { Printer, ArrowLeft, Trash2 } from 'lucide-react';
import { api } from '../api';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';

export default function InvoicePrintView({ invoice, liveSettings, onBack, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  if (!invoice) return null;

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete invoice ${invoice.invoiceNumber}? This will restore the deducted stock back to inventory.`
      )
    ) {
      return;
    }
    try {
      setDeleting(true);
      await api.deleteInvoice(invoice._id);
      if (onDeleted) onDeleted();
    } catch (err) {
      alert(err.message);
      setDeleting(false);
    }
  }

  const biz = {
    businessName:
      liveSettings?.businessName || invoice.businessSnapshot?.businessName || '',
    businessAddress:
      liveSettings?.businessAddress || invoice.businessSnapshot?.businessAddress || '',
    businessPhone:
      liveSettings?.businessPhone || invoice.businessSnapshot?.businessPhone || '',
    fssaiNumber:
      liveSettings?.fssaiNumber || invoice.businessSnapshot?.fssaiNumber || '',
    businessEmail:
      liveSettings?.businessEmail || invoice.businessSnapshot?.businessEmail || '',
    gstNumber:
      liveSettings?.gstNumber || invoice.businessSnapshot?.gstNumber || '',
    termsAndConditions:
      liveSettings?.termsAndConditions ||
      invoice.businessSnapshot?.termsAndConditions ||
      '',
  };

  const dealer = invoice.dealer || {};
  const showFreeColumn = invoice.items.some((l) => Number(l.free || 0) > 0);
  const termsLines = (biz.termsAndConditions || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // Add subtle filler rows when fewer than 10 items so the A4 bill has balanced proportions
  const minRows = 10;
  const fillerCount = Math.max(0, minRows - invoice.items.length);

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 hidden sm:inline">
            Invoice <strong>{invoice.invoiceNumber}</strong>
          </span>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-sm font-medium rounded-lg disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? 'Deleting...' : 'Delete Bill'}
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Print A4 Invoice
          </button>
        </div>
      </div>

      {/* Responsive Scroll Wrapper on Mobile, Exact A4 on Print */}
      <div className="overflow-x-auto pb-4 print:overflow-visible print:pb-0">
        <div
          className="print-only-container bg-white border border-slate-300 shadow-sm mx-auto w-[210mm] min-w-[210mm] p-4 print:w-full print:min-w-0 print:max-w-full print:p-0 print:border-0 print:shadow-none text-black text-[11px] leading-snug"
          style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
        >
          {/* Outer Invoice Frame */}
          <div className="border-[1.5px] border-black">
            {/* Top Section: Business Details (Left) & Dealer Details (Right) */}
            <div className="grid grid-cols-2 border-b border-black">
              {/* Left: Business Name, Address, Phone */}
              <div className="p-2.5 border-r border-black flex flex-col justify-between space-y-1">
                <div>
                  <div className="text-[15px] font-bold uppercase tracking-wide">
                    {biz.businessName}
                  </div>
                  <div className="text-[11px] uppercase whitespace-pre-line mt-0.5 leading-tight">
                    {biz.businessAddress}
                  </div>
                </div>
                <div className="text-[11px] pt-1">
                  <span className="font-semibold">Phone :</span> {biz.businessPhone}
                </div>
              </div>

              {/* Right: Dealer (Buyer) Details */}
              <div className="p-2.5 space-y-0.5">
                <div className="text-[13px] font-bold uppercase">{dealer.name}</div>
                {dealer.address && (
                  <div className="text-[11px] uppercase whitespace-pre-line leading-tight">
                    {dealer.address}
                  </div>
                )}
                <div className="text-[11px] pt-0.5">
                  <span className="font-semibold">Ph. No. :</span> {dealer.phone || '—'}
                </div>
                <div className="text-[11px]">
                  <span className="font-semibold">GST :</span> {dealer.gstNumber || '—'}
                </div>
              </div>
            </div>

            {/* Middle Strip: FSSAI / Email / GSTIN (Left) + GST INVOICE (Center) + Invoice No / Date / Due Date (Right) */}
            <div className="grid grid-cols-12 border-b border-black bg-slate-100/80">
              <div className="col-span-4 px-2.5 py-1.5 border-r border-black text-[10px] space-y-0.5">
                {biz.fssaiNumber && (
                  <div>
                    <span className="font-semibold">FSSAI NO-</span>
                    {biz.fssaiNumber}
                  </div>
                )}
                {biz.businessEmail && (
                  <div className="truncate">
                    <span className="font-semibold">E-Mail :</span> {biz.businessEmail}
                  </div>
                )}
                {biz.gstNumber && (
                  <div>
                    <span className="font-semibold">GSTIN :</span> {biz.gstNumber}
                  </div>
                )}
              </div>

              <div className="col-span-4 flex items-center justify-center border-r border-black py-1.5">
                <span className="text-[16px] font-bold tracking-widest uppercase">
                  GST INVOICE
                </span>
              </div>

              <div className="col-span-4 px-2.5 py-1.5 text-[10.5px] space-y-0.5">
                <div>
                  <span className="font-semibold">Invoice No. :</span>{' '}
                  <span className="font-bold">{invoice.invoiceNumber}</span>
                </div>
                <div>
                  <span className="font-semibold">Date &amp; Time :</span>{' '}
                  {formatDateTime(invoice.invoiceDate)}
                </div>
                <div>
                  <span className="font-semibold">Due Date :</span>{' '}
                  {invoice.dueDate ? formatDate(invoice.dueDate) : '—'}
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="border-b border-black bg-slate-100/80 font-bold">
                  <th className="py-1.5 px-1 border-r border-black text-center w-[5%]">
                    Sn.
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[9%]">
                    Qty.
                  </th>
                  {showFreeColumn && (
                    <th className="py-1.5 px-1 border-r border-black text-center w-[6%]">
                      FREE
                    </th>
                  )}
                  <th className="py-1.5 px-2 border-r border-black text-left">
                    Product
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[8%]">
                    MRP
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[11%]">
                    HSN
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[9%]">
                    Rate
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[6%]">
                    Dis
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[6%]">
                    SGST
                  </th>
                  <th className="py-1.5 px-1 border-r border-black text-center w-[6%]">
                    CGST
                  </th>
                  <th className="py-1.5 px-1.5 text-center w-[11%]">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((line, index) => (
                  <tr key={index}>
                    <td className="py-1 px-1 border-r border-black text-center">
                      {index + 1}.
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center font-semibold tabular-nums whitespace-nowrap">
                      {line.qty} {line.unit === 'B' ? 'Box' : 'Piece'}
                    </td>
                    {showFreeColumn && (
                      <td className="py-1 px-1 border-r border-black text-center tabular-nums">
                        {Number(line.free || 0) > 0 ? Number(line.free) : ''}
                      </td>
                    )}
                    <td className="py-1 px-2 border-r border-black font-medium uppercase">
                      {line.name}
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center tabular-nums">
                      {formatCurrency(line.mrp)}
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center font-mono text-[10px]">
                      {line.hsn || ''}
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center tabular-nums">
                      {formatCurrency(line.boxRate ?? line.appliedRate)}
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center tabular-nums">
                      {Number(line.discountPercent || 0).toFixed(2)}
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center tabular-nums">
                      {Number(line.sgstPercent || 0).toFixed(2)}
                    </td>
                    <td className="py-1 px-1 border-r border-black text-center tabular-nums">
                      {Number(line.cgstPercent || 0).toFixed(2)}
                    </td>
                    <td className="py-1 px-1.5 text-center font-semibold tabular-nums">
                      {formatCurrency(line.lineTotal)}
                    </td>
                  </tr>
                ))}
                {/* Filler rows for clean vertical column lines */}
                {Array.from({ length: fillerCount }).map((_, idx) => (
                  <tr key={`filler-${idx}`} className="h-5">
                    <td className="border-r border-black">&nbsp;</td>
                    <td className="border-r border-black"></td>
                    {showFreeColumn && <td className="border-r border-black"></td>}
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bottom Summary: Left = Words + Terms, Right = SubTotal / SGST / CGST / Grand Total */}
            <div className="grid grid-cols-12 border-t border-black break-inside-avoid">
              {/* Left Side */}
              <div className="col-span-7 border-r border-black flex flex-col justify-between">
                <div className="px-2.5 py-2 border-b border-black text-[11px] font-medium italic">
                  {invoice.amountInWords}
                </div>
                <div className="px-2.5 py-2 text-[11px]">
                  <div className="font-bold italic underline mb-1">
                    Terms &amp; Conditions
                  </div>
                  {termsLines.length > 0 ? (
                    <ul className="space-y-0.5 text-[10px]">
                      {termsLines.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[10px]">—</p>
                  )}
                </div>
              </div>

              {/* Right Side: Sub Total, SGST Payable, CGST Payable, Grand Total */}
              <div className="col-span-5 flex flex-col justify-between">
                <div className="px-2.5 py-2 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="font-semibold">SUB TOTAL</span>
                    <span className="tabular-nums font-medium">
                      {formatCurrency(invoice.subTotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">SGST PAYABLE</span>
                    <span className="tabular-nums font-medium">
                      {formatCurrency(invoice.sgstPayable)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">CGST PAYABLE</span>
                    <span className="tabular-nums font-medium">
                      {formatCurrency(invoice.cgstPayable)}
                    </span>
                  </div>
                </div>

                <div className="border-t border-black px-2.5 py-2 bg-slate-100/80 flex justify-between items-center text-[13px] font-bold">
                  <span>GRAND TOTAL</span>
                  <span className="tabular-nums">
                    ₹ {formatCurrency(invoice.grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Signature Footer */}
            <div className="grid grid-cols-2 border-t border-black text-[11px] pt-8 pb-2 px-3 break-inside-avoid">
              <div className="font-bold">Receiver</div>
              <div className="text-right font-bold uppercase">
                For {biz.businessName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
