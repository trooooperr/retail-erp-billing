import React, { useState } from 'react';
import { Printer, ArrowLeft, Trash2, Scissors } from 'lucide-react';
import { api } from '../api';
import { formatCurrency, formatDate, formatDateTime } from '../utils/format';

export default function InvoicePrintView({ invoice, liveSettings, onBack, onDeleted }) {
  const [deleting, setDeleting] = useState(false);
  // 'half' = Compact Half-A4 (saves paper), 'two' = 2 Copies on 1 A4, 'full' = Full A4
  const [printMode, setPrintMode] = useState('half');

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

  const isCompact = printMode === 'half' || printMode === 'two';
  const minRows = printMode === 'full' ? 10 : 0;
  const fillerCount = Math.max(0, minRows - invoice.items.length);

  function renderBillCopy(copyLabel = '') {
    return (
      <div className="border-[1.5px] border-black">
        {/* Top Section: Business Details (Left) & Dealer Details (Right) */}
        <div className="grid grid-cols-2 border-b border-black">
          <div
            className={`${
              isCompact ? 'p-1.5 space-y-0.5' : 'p-2.5 space-y-1'
            } border-r border-black flex flex-col justify-between`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`${
                    isCompact ? 'text-[13px]' : 'text-[15px]'
                  } font-bold uppercase tracking-wide`}
                >
                  {biz.businessName}
                </span>
                {copyLabel && (
                  <span className="text-[9px] font-bold uppercase border border-black px-1 py-0.5">
                    {copyLabel}
                  </span>
                )}
              </div>
              <div
                className={`${
                  isCompact ? 'text-[10px]' : 'text-[11px]'
                } uppercase whitespace-pre-line mt-0.5 leading-tight`}
              >
                {biz.businessAddress}
              </div>
            </div>
            <div className={`${isCompact ? 'text-[10px]' : 'text-[11px]'} pt-0.5`}>
              <span className="font-semibold">Phone :</span> {biz.businessPhone}
            </div>
          </div>

          <div className={`${isCompact ? 'p-1.5' : 'p-2.5'} space-y-0.5`}>
            <div className={`${isCompact ? 'text-[12px]' : 'text-[13px]'} font-bold uppercase`}>
              {dealer.name}
            </div>
            {dealer.address && (
              <div
                className={`${
                  isCompact ? 'text-[10px]' : 'text-[11px]'
                } uppercase whitespace-pre-line leading-tight`}
              >
                {dealer.address}
              </div>
            )}
            <div className={`${isCompact ? 'text-[10px]' : 'text-[11px]'} pt-0.5`}>
              <span className="font-semibold">Ph. No. :</span> {dealer.phone || '—'}
            </div>
            <div className={`${isCompact ? 'text-[10px]' : 'text-[11px]'}`}>
              <span className="font-semibold">GST :</span> {dealer.gstNumber || '—'}
            </div>
          </div>
        </div>

        {/* Middle Strip: FSSAI / Email / GSTIN + GST INVOICE + Invoice No / Date */}
        <div className="grid grid-cols-12 border-b border-black bg-slate-100/80">
          <div
            className={`col-span-4 px-2 ${
              isCompact ? 'py-1 text-[9.5px]' : 'py-1.5 text-[10px]'
            } border-r border-black space-y-0.5`}
          >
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

          <div className="col-span-4 flex items-center justify-center border-r border-black py-1">
            <span
              className={`${
                isCompact ? 'text-[14px]' : 'text-[16px]'
              } font-bold tracking-widest uppercase`}
            >
              GST INVOICE
            </span>
          </div>

          <div
            className={`col-span-4 px-2 ${
              isCompact ? 'py-1 text-[9.5px]' : 'py-1.5 text-[10.5px]'
            } space-y-0.5`}
          >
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
        <table
          className={`w-full border-collapse ${
            isCompact ? 'text-[10px]' : 'text-[10.5px]'
          }`}
        >
          <thead>
            <tr className="border-b border-black bg-slate-100/80 font-bold">
              <th className="py-1 px-1 border-r border-black text-center w-[5%]">
                Sn.
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[9%]">
                Qty.
              </th>
              {showFreeColumn && (
                <th className="py-1 px-1 border-r border-black text-center w-[6%]">
                  FREE
                </th>
              )}
              <th className="py-1 px-2 border-r border-black text-left">
                Product
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[8%]">
                MRP
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[11%]">
                HSN
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[9%]">
                Rate
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[6%]">
                Dis
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[6%]">
                SGST
              </th>
              <th className="py-1 px-1 border-r border-black text-center w-[6%]">
                CGST
              </th>
              <th className="py-1 px-1.5 text-center w-[11%]">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((line, index) => (
              <tr key={index}>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center`}
                >
                  {index + 1}.
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center font-semibold tabular-nums whitespace-nowrap`}
                >
                  {line.qty} {line.unit === 'B' ? 'Box' : 'Piece'}
                </td>
                {showFreeColumn && (
                  <td
                    className={`${
                      isCompact ? 'py-0.5' : 'py-1'
                    } px-1 border-r border-black text-center tabular-nums`}
                  >
                    {Number(line.free || 0) > 0 ? Number(line.free) : ''}
                  </td>
                )}
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-2 border-r border-black font-medium uppercase`}
                >
                  {line.name}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center tabular-nums`}
                >
                  {formatCurrency(line.mrp)}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center font-mono text-[9.5px]`}
                >
                  {line.hsn || ''}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center tabular-nums`}
                >
                  {formatCurrency(line.boxRate ?? line.appliedRate)}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center tabular-nums`}
                >
                  {Number(line.discountPercent || 0).toFixed(2)}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center tabular-nums`}
                >
                  {Number(line.sgstPercent || 0).toFixed(2)}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1 border-r border-black text-center tabular-nums`}
                >
                  {Number(line.cgstPercent || 0).toFixed(2)}
                </td>
                <td
                  className={`${
                    isCompact ? 'py-0.5' : 'py-1'
                  } px-1.5 text-center font-semibold tabular-nums`}
                >
                  {formatCurrency(line.lineTotal)}
                </td>
              </tr>
            ))}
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

        {/* Bottom Summary */}
        <div className="grid grid-cols-12 border-t border-black break-inside-avoid">
          <div className="col-span-7 border-r border-black flex flex-col justify-between">
            <div
              className={`px-2 ${
                isCompact ? 'py-1 text-[10px]' : 'py-2 text-[11px]'
              } border-b border-black font-medium italic`}
            >
              {invoice.amountInWords}
            </div>
            <div className={`px-2 ${isCompact ? 'py-1' : 'py-2'}`}>
              <div
                className={`font-bold italic underline ${
                  isCompact ? 'text-[10px] mb-0.5' : 'text-[11px] mb-1'
                }`}
              >
                Terms &amp; Conditions
              </div>
              {termsLines.length > 0 ? (
                <ul className="space-y-0.5 text-[9.5px]">
                  {termsLines.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[9.5px]">—</p>
              )}
            </div>
          </div>

          <div className="col-span-5 flex flex-col justify-between">
            <div
              className={`px-2.5 ${
                isCompact ? 'py-1 space-y-0.5 text-[10px]' : 'py-2 space-y-1 text-[11px]'
              }`}
            >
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

            <div
              className={`border-t border-black px-2.5 ${
                isCompact ? 'py-1 text-[12px]' : 'py-2 text-[13px]'
              } bg-slate-100/80 flex justify-between items-center font-bold`}
            >
              <span>GRAND TOTAL</span>
              <span className="tabular-nums">
                ₹ {formatCurrency(invoice.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Signature Footer */}
        <div
          className={`grid grid-cols-2 border-t border-black ${
            isCompact ? 'text-[10px] pt-4 pb-1' : 'text-[11px] pt-8 pb-2'
          } px-3 break-inside-avoid`}
        >
          <div className="font-bold">Receiver</div>
          <div className="text-right font-bold uppercase">
            For {biz.businessName}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Paper-Saving Print Mode Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {[
              { id: 'half', label: 'Half A4 (Save Paper)' },
              { id: 'two', label: '2 Copies / 1 A4' },
              { id: 'full', label: 'Full A4' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPrintMode(m.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  printMode === m.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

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
            Print
          </button>
        </div>
      </div>

      {/* Paper-saving tip for normal A4 printers */}
      {printMode === 'half' && (
        <div className="no-print bg-blue-50 border border-blue-200 text-blue-800 px-4 py-2 rounded-lg text-xs">
          <strong>Tip for normal A4 printers:</strong> Cut an A4 sheet in half (A5) and feed it, or print on the top half, cut the bottom blank half off, and reuse the blank half for your next bill.
        </div>
      )}

      {/* Responsive Scroll Wrapper on Mobile, Exact A4 on Print */}
      <div className="overflow-x-auto pb-4 print:overflow-visible print:pb-0">
        <div
          className="print-only-container bg-white border border-slate-300 shadow-sm mx-auto w-[210mm] min-w-[210mm] p-4 print:w-full print:min-w-0 print:max-w-full print:p-0 print:border-0 print:shadow-none text-black leading-snug"
          style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
        >
          {printMode === 'two' ? (
            <div className="space-y-3">
              {renderBillCopy('Original')}
              <div className="border-t border-dashed border-slate-400 my-2 flex items-center justify-center">
                <span className="bg-white px-2 text-[9px] text-slate-500 inline-flex items-center gap-1 -mt-2.5">
                  <Scissors className="w-3 h-3" /> Cut Here
                </span>
              </div>
              {renderBillCopy('Duplicate')}
            </div>
          ) : (
            renderBillCopy()
          )}
        </div>
      </div>
    </div>
  );
}
