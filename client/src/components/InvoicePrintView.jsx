import React from 'react';
import { Printer, ArrowLeft } from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';

export default function InvoicePrintView({ invoice, liveSettings, onBack }) {
  if (!invoice) return null;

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

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-4 py-3">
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
        <div className="print-only-container bg-white border border-slate-300 shadow-sm mx-auto w-[210mm] min-w-[210mm] p-4 print:w-full print:min-w-0 print:max-w-full print:p-0 print:border-0 print:shadow-none text-black text-[11px] leading-snug">
          {/* Outer Invoice Frame */}
          <div className="border border-black">
            {/* Top Section: Business Details (Left) & Dealer Details (Right) */}
            <div className="grid grid-cols-2 border-b border-black">
              {/* Left: Personal Business Details */}
              <div className="p-2.5 border-r border-black space-y-0.5">
                <div className="text-base font-bold uppercase tracking-wide">
                  {biz.businessName}
                </div>
                <div className="text-[11px] uppercase whitespace-pre-line">
                  {biz.businessAddress}
                </div>
                <div className="text-[11px]">
                  <span className="font-semibold">Phone :</span> {biz.businessPhone}
                </div>
                {biz.fssaiNumber && (
                  <div className="text-[11px]">
                    <span className="font-semibold">FSSAI NO :</span> {biz.fssaiNumber}
                  </div>
                )}
                {biz.businessEmail && (
                  <div className="text-[11px]">
                    <span className="font-semibold">E-Mail :</span> {biz.businessEmail}
                  </div>
                )}
                {biz.gstNumber && (
                  <div className="text-[11px]">
                    <span className="font-semibold">GSTIN :</span> {biz.gstNumber}
                  </div>
                )}
              </div>

              {/* Right: Dealer (Buyer) Details */}
              <div className="p-2.5 space-y-0.5">
                <div className="text-sm font-bold uppercase">{dealer.name}</div>
                {dealer.address && (
                  <div className="text-[11px] uppercase whitespace-pre-line">
                    {dealer.address}
                  </div>
                )}
                <div className="text-[11px]">
                  <span className="font-semibold">Ph. No. :</span> {dealer.phone || '—'}
                </div>
                <div className="text-[11px]">
                  <span className="font-semibold">GST :</span> {dealer.gstNumber || '—'}
                </div>
              </div>
            </div>

            {/* Banner Row: GST INVOICE + Invoice No + Date/Time + Due Date */}
            <div className="grid grid-cols-12 border-b border-black bg-slate-50">
              <div className="col-span-5 flex items-center justify-center border-r border-black py-1.5">
                <span className="text-base font-bold tracking-wider uppercase">
                  GST INVOICE
                </span>
              </div>
              <div className="col-span-3 px-2.5 py-1.5 border-r border-black flex flex-col justify-center">
                <div className="text-[11px]">
                  <span className="font-semibold">Invoice No. :</span>{' '}
                  <span className="font-bold">{invoice.invoiceNumber}</span>
                </div>
              </div>
              <div className="col-span-4 px-2.5 py-1.5 text-[11px] space-y-0.5">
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
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-black bg-slate-50 font-bold">
                  <th className="py-1.5 px-1.5 border-r border-black text-center w-8">
                    Sn.
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-center w-14">
                    Qty.
                  </th>
                  {showFreeColumn && (
                    <th className="py-1.5 px-1.5 border-r border-black text-center w-12">
                      FREE
                    </th>
                  )}
                  <th className="py-1.5 px-2 border-r border-black text-left">
                    Product
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-right w-14">
                    MRP
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-center w-20">
                    HSN
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-right w-16">
                    Rate
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-right w-12">
                    Dis%
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-right w-12">
                    SGST
                  </th>
                  <th className="py-1.5 px-1.5 border-r border-black text-right w-12">
                    CGST
                  </th>
                  <th className="py-1.5 px-1.5 text-right w-20">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((line, index) => (
                  <tr key={index} className="border-b border-slate-300">
                    <td className="py-1.5 px-1.5 border-r border-black text-center">
                      {index + 1}.
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-center font-semibold tabular-nums">
                      {line.qty} {line.unit}
                    </td>
                    {showFreeColumn && (
                      <td className="py-1.5 px-1.5 border-r border-black text-center tabular-nums">
                        {Number(line.free || 0) > 0 ? Number(line.free) : ''}
                      </td>
                    )}
                    <td className="py-1.5 px-2 border-r border-black font-medium uppercase">
                      {line.name}
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-right tabular-nums">
                      {formatCurrency(line.mrp)}
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-center font-mono">
                      {line.hsn || ''}
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-right tabular-nums">
                      {formatCurrency(line.appliedRate)}
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-right tabular-nums">
                      {Number(line.discountPercent || 0).toFixed(2)}
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-right tabular-nums">
                      {Number(line.sgstPercent || 0).toFixed(2)}
                    </td>
                    <td className="py-1.5 px-1.5 border-r border-black text-right tabular-nums">
                      {Number(line.cgstPercent || 0).toFixed(2)}
                    </td>
                    <td className="py-1.5 px-1.5 text-right font-semibold tabular-nums">
                      {formatCurrency(line.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Bottom Section: Left = Words + Terms, Right = SubTotal / SGST / CGST / Grand Total */}
            <div className="grid grid-cols-12 border-t border-black break-inside-avoid">
              {/* Left Side */}
              <div className="col-span-7 border-r border-black flex flex-col justify-between">
                <div className="p-2.5 border-b border-black text-[11px] font-medium italic">
                  {invoice.amountInWords}
                </div>
                <div className="p-2.5 text-[11px]">
                  <div className="font-bold underline mb-1">Terms &amp; Conditions</div>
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

              {/* Right Side: ONLY Sub Total, SGST Payable, CGST Payable, Grand Total */}
              <div className="col-span-5 flex flex-col justify-between">
                <div className="p-2.5 space-y-1.5 text-[11px]">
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

                <div className="border-t border-black px-2.5 py-2 bg-slate-50 flex justify-between items-center text-[13px] font-bold">
                  <span>GRAND TOTAL</span>
                  <span className="tabular-nums">
                    ₹ {formatCurrency(invoice.grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Signature Footer */}
            <div className="grid grid-cols-2 border-t border-black text-[11px] pt-8 pb-2 px-3 break-inside-avoid">
              <div className="font-semibold">Receiver&apos;s Signature</div>
              <div className="text-right font-semibold uppercase">
                For {biz.businessName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
