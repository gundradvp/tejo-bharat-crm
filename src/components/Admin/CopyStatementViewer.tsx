import React, { useMemo, useState } from 'react';
import {
  Search,
  FileSpreadsheet,
  CheckCircle2,
  Landmark,
  Receipt,
  Sun,
  Filter,
} from 'lucide-react';
import {
  COPY_STATEMENT_ROWS,
  COPY_GST_COMPLETED_ROWS,
  COPY_THIRTY_PERCENT_DATA,
  COPY_PORTAL_SUBSIDY_ROWS,
} from '../../data/copyStatementData';

type SubTab = 'ledger' | 'gst' | 'thirty' | 'subsidy';

export default function CopyStatementViewer() {
  const [subTab, setSubTab] = useState<SubTab>('ledger');
  const [search, setSearch] = useState('');
  const [drCrFilter, setDrCrFilter] = useState<'ALL' | 'CR' | 'DR'>('ALL');
  const [annotatedOnly, setAnnotatedOnly] = useState(false);
  const [gstSection, setGstSection] = useState<string>('ALL');
  const [subsidyStatus, setSubsidyStatus] = useState<string>('ALL');

  const q = search.trim().toLowerCase();

  const filteredLedger = useMemo(() => {
    return COPY_STATEMENT_ROWS.filter((r) => {
      if (drCrFilter !== 'ALL' && r.drCr !== drCrFilter) return false;
      if (
        annotatedOnly &&
        !r.category &&
        !r.subNote &&
        !r.status &&
        !r.customerName &&
        !r.dueStatus &&
        r.projectAmount === null
      ) {
        return false;
      }
      if (!q) return true;
      return (
        r.desc.toLowerCase().includes(q) ||
        r.refNo.toLowerCase().includes(q) ||
        r.date.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q) ||
        r.subNote.toLowerCase().includes(q)
      );
    });
  }, [q, drCrFilter, annotatedOnly]);

  const gstSections = useMemo(() => {
    const set = new Set(COPY_GST_COMPLETED_ROWS.map((r) => r.section));
    return ['ALL', ...Array.from(set)];
  }, []);

  const filteredGst = useMemo(() => {
    return COPY_GST_COMPLETED_ROWS.filter((r) => {
      if (gstSection !== 'ALL' && r.section !== gstSection) return false;
      if (!q) return true;
      return (
        r.customerName.toLowerCase().includes(q) ||
        r.invoiceOrRef.toLowerCase().includes(q) ||
        r.invoiceColG.toLowerCase().includes(q) ||
        r.amountOrDate.toLowerCase().includes(q)
      );
    });
  }, [q, gstSection]);

  const subsidyStatuses = useMemo(() => {
    const set = new Set(COPY_PORTAL_SUBSIDY_ROWS.map((r) => r.subsidyStatus).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, []);

  const filteredSubsidy = useMemo(() => {
    return COPY_PORTAL_SUBSIDY_ROWS.filter((r) => {
      if (subsidyStatus !== 'ALL' && r.subsidyStatus !== subsidyStatus) return false;
      if (!q) return true;
      return (
        r.consumerName.toLowerCase().includes(q) ||
        r.consumerNumber.toLowerCase().includes(q) ||
        r.subsidyStatus.toLowerCase().includes(q) ||
        r.remark.toLowerCase().includes(q)
      );
    });
  }, [q, subsidyStatus]);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-800 to-emerald-900 text-white rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Archived Copy of Statement of Account</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold mt-0.5">
            Copy of Statement — Annotated Ledger, GST Completed, 30% & Portal Subsidy
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Source file saved at <code className="bg-white/10 px-1.5 py-0.5 rounded">data/statements/Copy of Statement of account.xlsx</code>
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 bg-white/10 rounded-lg">{COPY_STATEMENT_ROWS.length} Bank Rows</span>
          <span className="px-2.5 py-1 bg-white/10 rounded-lg">{COPY_GST_COMPLETED_ROWS.length} GST Rows</span>
          <span className="px-2.5 py-1 bg-white/10 rounded-lg">{COPY_PORTAL_SUBSIDY_ROWS.length} Subsidy Rows</span>
        </div>
      </div>

      {/* Sub-tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-gray-200 rounded-2xl p-3 shadow-sm">
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSubTab('ledger')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
              subTab === 'ledger' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Annotated Ledger ({COPY_STATEMENT_ROWS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('gst')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
              subTab === 'gst' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>GST Completed ({COPY_GST_COMPLETED_ROWS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('thirty')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
              subTab === 'thirty' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>30% & Settlements</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('subsidy')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
              subTab === 'subsidy' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Portal Subsidy ({COPY_PORTAL_SUBSIDY_ROWS.length})</span>
          </button>
        </div>

        {subTab !== 'thirty' && (
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ref, description, invoice..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        )}
      </div>

      {/* Sub-tab 1: Annotated Ledger */}
      {subTab === 'ledger' && (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-gray-500" />
              {(['ALL', 'CR', 'DR'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDrCrFilter(t)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    drCrFilter === t ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {t}
                </button>
              ))}
              <label className="flex items-center gap-1.5 ml-2 cursor-pointer select-none text-gray-700 font-medium">
                <input
                  type="checkbox"
                  checked={annotatedOnly}
                  onChange={(e) => setAnnotatedOnly(e.target.checked)}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                Annotated rows only
              </label>
            </div>
            <span className="text-gray-500 font-mono">Showing {filteredLedger.length} rows</span>
          </div>

          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-[11px] sticky top-0 z-10 border-b border-gray-200">
                <tr>
                  <th className="px-3 py-2.5">Sl</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="px-3 py-2.5">Ref No</th>
                  <th className="px-3 py-2.5 text-right">Amount</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Category / Note</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Due</th>
                  <th className="px-3 py-2.5 text-right">Project Amt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredLedger.map((r) => (
                  <tr key={r.row} className="hover:bg-gray-50/80">
                    <td className="px-3 py-2 font-mono text-gray-500">{r.sl}</td>
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-gray-700">{r.date}</td>
                    <td className="px-3 py-2 max-w-[280px] truncate" title={r.desc}>{r.desc}</td>
                    <td className="px-3 py-2 font-mono text-gray-500 whitespace-nowrap">{r.refNo}</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold whitespace-nowrap">
                      ₹{r.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.drCr === 'CR' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {r.drCr}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-indigo-700 font-medium">
                      {r.category}
                      {r.subNote ? <span className="text-gray-500 ml-1">({r.subNote})</span> : null}
                    </td>
                    <td className="px-3 py-2 font-medium text-gray-900">{r.customerName}</td>
                    <td className="px-3 py-2">
                      {r.status && (
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-[10px] font-semibold">
                          {r.status}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{r.dueStatus}</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {r.projectAmount !== null ? `₹${r.projectAmount.toLocaleString('en-IN')}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 2: GST Completed */}
      {subTab === 'gst' && (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {gstSections.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setGstSection(sec)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    gstSection === sec ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
            <span className="text-gray-500 font-mono">Showing {filteredGst.length} rows</span>
          </div>
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-[11px] sticky top-0 z-10 border-b border-gray-200">
                <tr>
                  <th className="px-3 py-2.5">Section</th>
                  <th className="px-3 py-2.5">Sl</th>
                  <th className="px-3 py-2.5">Customer Name</th>
                  <th className="px-3 py-2.5">Amount / Date</th>
                  <th className="px-3 py-2.5">Invoice / Ref (Col D)</th>
                  <th className="px-3 py-2.5">Date (Col E)</th>
                  <th className="px-3 py-2.5">Invoice (Col G)</th>
                  <th className="px-3 py-2.5">Amount (Col H)</th>
                  <th className="px-3 py-2.5">Amount (Col I)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredGst.map((r) => (
                  <tr key={r.row} className="hover:bg-gray-50/80">
                    <td className="px-3 py-2 font-semibold text-emerald-700">{r.section}</td>
                    <td className="px-3 py-2 font-mono text-gray-500">{r.sl}</td>
                    <td className="px-3 py-2 font-medium text-gray-900">{r.customerName}</td>
                    <td className="px-3 py-2 font-mono">{r.amountOrDate}</td>
                    <td className="px-3 py-2 font-mono text-blue-700">{r.invoiceOrRef}</td>
                    <td className="px-3 py-2 font-mono text-gray-600">{r.extraDate}</td>
                    <td className="px-3 py-2 font-mono text-blue-700">{r.invoiceColG}</td>
                    <td className="px-3 py-2 font-mono">{r.amountColH}</td>
                    <td className="px-3 py-2 font-mono">{r.amountColI}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 3: 30% & Settlements */}
      {subTab === 'thirty' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(COPY_THIRTY_PERCENT_DATA.banks).map(([bank, names]) => (
              <div key={bank} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-100">
                  <span className="font-bold text-sm text-gray-900 uppercase">{bank}</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[11px] font-mono">
                    {names.length}
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-gray-700">
                  {names.map((n, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="text-gray-400 font-mono w-4">{idx + 1}.</span>
                      <span className="capitalize">{n}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-3">Settlements & Totals (30% Sheet)</h3>
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-[11px] border-b border-gray-200">
                <tr>
                  <th className="px-3 py-2">Party / Label</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {COPY_THIRTY_PERCENT_DATA.settlements.map((s) => (
                  <tr key={s.row}>
                    <td className="px-3 py-2 font-medium capitalize text-gray-900">{s.name || 'Summary Total'}</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {s.amount !== null ? `₹${s.amount.toLocaleString('en-IN')}` : ''}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-emerald-700">
                      {s.total !== null ? `₹${s.total.toLocaleString('en-IN')}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-tab 4: Portal Subsidy Status (Sheet4) */}
      {subTab === 'subsidy' && (
        <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="p-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {subsidyStatuses.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSubsidyStatus(st)}
                  className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                    subsidyStatus === st ? 'bg-slate-800 text-white' : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <span className="text-gray-500 font-mono">Showing {filteredSubsidy.length} records</span>
          </div>
          <div className="overflow-x-auto max-h-[600px]">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-[11px] sticky top-0 z-10 border-b border-gray-200">
                <tr>
                  <th className="px-3 py-2.5">Sl</th>
                  <th className="px-3 py-2.5">Consumer Number</th>
                  <th className="px-3 py-2.5">Consumer Name</th>
                  <th className="px-3 py-2.5 text-right">Capacity (kWp)</th>
                  <th className="px-3 py-2.5 text-right">Subsidy (INR)</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Remark</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSubsidy.map((r) => (
                  <tr key={r.sl} className="hover:bg-gray-50/80">
                    <td className="px-3 py-2 font-mono text-gray-500">{r.sl}</td>
                    <td className="px-3 py-2 font-mono text-gray-700">{r.consumerNumber}</td>
                    <td className="px-3 py-2 font-medium text-gray-900">{r.consumerName}</td>
                    <td className="px-3 py-2 text-right font-mono">{r.capacityKwp.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">₹{r.subsidyAmount.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          r.subsidyStatus === 'Disbursed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.subsidyStatus === 'Redeemed'
                            ? 'bg-blue-100 text-blue-800'
                            : r.subsidyStatus === 'Pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {r.subsidyStatus}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-rose-600 font-medium">{r.remark}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
