import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Download,
  Copy,
  Check,
  AlertTriangle,
  ArrowRight,
  Receipt,
  Calendar,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { INITIAL_GST_TRANCHE_DISBURSALS } from '../../data/gstTrancheInitialData';

interface FiledReturnSummary {
  period: string;
  label: string;
  status: 'Filed' | 'Ready';
  arn?: string;
  filedDate?: string;
  b2bCount: number;
  b2bTaxable: number;
  b2bIgst: number;
  b2bCgst: number;
  b2bSgst: number;
  b2cCount: number;
  b2cRange: string;
  b2cTaxable: number;
  b2cCgst: number;
  b2cSgst: number;
  rcmPaidCash?: number;
  jsonPath: string;
}

const FILED_RETURNS: FiledReturnSummary[] = [
  {
    period: '102026',
    label: 'October 2026',
    status: 'Filed',
    filedDate: '26-12-2026',
    b2bCount: 4,
    b2bTaxable: 2878456.19,
    b2bIgst: 29044.50,
    b2bCgst: 60024.90,
    b2bSgst: 60024.90,
    b2cCount: 9,
    b2cRange: 'TBGELAP2627C1 – TBGELAP2627C9',
    b2cTaxable: 1644444.44,
    b2cCgst: 73177.78,
    b2cSgst: 73177.78,
    jsonPath: '/Users/durgajo/Desktop/Tejo Bharat/Customers/GST/Oct/GSTR1_37AAYFT4513H1ZO_102026.json',
  },
  {
    period: '112026',
    label: 'November 2026',
    status: 'Filed',
    arn: 'AA3711266322858',
    filedDate: '26-12-2026',
    b2bCount: 7,
    b2bTaxable: 2083164.48,
    b2bIgst: 3800.00,
    b2bCgst: 57596.91,
    b2bSgst: 57596.91,
    b2cCount: 5,
    b2cRange: 'TBGELAP2627C10 – TBGELAP2627C14',
    b2cTaxable: 914233.24,
    b2cCgst: 40683.38,
    b2cSgst: 40683.38,
    rcmPaidCash: 137.50,
    jsonPath: '/Users/durgajo/Desktop/Tejo Bharat/Customers/GST/Nov/GSTR1_37AAYFT4513H1ZO_112026.json',
  },
];

const FILED_INVOICES_OCT_NOV = [
  // October B2B
  { period: 'Oct 2026', type: 'B2B', invNo: 'TB262729042055', date: '15-10-2026', party: 'Eco Flash (33AODPR0796K3ZJ)', taxable: 580890.00, gst: 29044.50, gross: 609934.50 },
  { period: 'Oct 2026', type: 'B2B', invNo: 'TBGE26-27-OCT3', date: '16-10-2026', party: 'Eco Watts (37NNQPS4157C1ZA)', taxable: 1850220.00, gst: 92511.00, gross: 1942731.00 },
  { period: 'Oct 2026', type: 'B2B', invNo: 'TB262729042060', date: '22-10-2026', party: 'DSR Solar (37UKAPS6487R1ZH)', taxable: 223646.19, gst: 15494.40, gross: 239140.60 },
  { period: 'Oct 2026', type: 'B2B', invNo: '29042061', date: '30-10-2026', party: 'DSR Solar (37UKAPS6487R1ZH)', taxable: 223700.00, gst: 12966.00, gross: 236666.00 },
  // October B2C
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C1', date: '01-10-2026', party: 'THATHAJI NADIKATLA', taxable: 181818.18, gst: 16181.82, gross: 198000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C2', date: '08-10-2026', party: 'Gorakapudi Pavani', taxable: 182736.46, gst: 16263.54, gross: 199000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C3', date: '15-10-2026', party: 'Ankam Babji', taxable: 182736.46, gst: 16263.54, gross: 199000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C4', date: '16-10-2026', party: 'Velnati Chakrarao', taxable: 183654.73, gst: 16345.27, gross: 200000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C5', date: '16-10-2026', party: 'Nellipudi Srinu Venkata Satyanarayana', taxable: 183654.73, gst: 16345.27, gross: 200000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C6', date: '23-10-2026', party: 'Eluganti Lakshmi Ganesh', taxable: 183471.07, gst: 16328.93, gross: 199800.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C7', date: '31-10-2026', party: 'DUDA PREMA KUMARI', taxable: 181818.18, gst: 16181.82, gross: 198000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C8', date: '31-10-2026', party: 'Piradhi Manga', taxable: 182736.46, gst: 16263.54, gross: 199000.00 },
  { period: 'Oct 2026', type: 'B2C', invNo: 'TBGELAP2627C9', date: '31-10-2026', party: 'GANTA SRINU', taxable: 181818.18, gst: 16181.82, gross: 198000.00 },
  // November B2B
  { period: 'Nov 2026', type: 'B2B', invNo: 'TBGEL1105001', date: '05-11-2026', party: 'Eco Flash (33AODPR0796K3ZJ)', taxable: 76000.00, gst: 3800.00, gross: 79800.00 },
  { period: 'Nov 2026', type: 'B2B', invNo: 'TB262729042044', date: '08-11-2026', party: 'SunRay Solar (37EZIPS5914N1ZH)', taxable: 37500.00, gst: 6750.00, gross: 44250.00 },
  { period: 'Nov 2026', type: 'B2B', invNo: 'TBGEL121101', date: '12-11-2026', party: 'DSR Solar (37UKAPS6487R1ZH)', taxable: 315614.29, gst: 19667.72, gross: 335282.00 },
  { period: 'Nov 2026', type: 'B2B', invNo: 'TBGEL131101', date: '13-11-2026', party: 'Eco Watts (37NNQPS4157C1ZA)', taxable: 718794.00, gst: 35939.70, gross: 754733.70 },
  { period: 'Nov 2026', type: 'B2B', invNo: 'TBGEL131102', date: '13-11-2026', party: 'Eco Watts (37NNQPS4157C1ZA)', taxable: 511560.00, gst: 25578.00, gross: 537138.00 },
  { period: 'Nov 2026', type: 'B2B', invNo: 'TBGEL171101', date: '17-11-2026', party: 'DSR Solar (37UKAPS6487R1ZH)', taxable: 209396.19, gst: 12929.40, gross: 222325.60 },
  { period: 'Nov 2026', type: 'B2B', invNo: 'TBGEL262711002', date: '23-11-2026', party: 'DSR Solar (37UKAPS6487R1ZH)', taxable: 214300.00, gst: 14329.00, gross: 228629.00 },
  // November B2C
  { period: 'Nov 2026', type: 'B2C', invNo: 'TBGELAP2627C10', date: '03-11-2026', party: 'ADAPA LAKSHMI PRAKASH', taxable: 181818.18, gst: 16181.82, gross: 198000.00 },
  { period: 'Nov 2026', type: 'B2C', invNo: 'TBGELAP2627C11', date: '18-11-2026', party: 'ainavilli srinivasarao', taxable: 183471.07, gst: 16328.93, gross: 199800.00 },
  { period: 'Nov 2026', type: 'B2C', invNo: 'TBGELAP2627C12', date: '18-11-2026', party: 'thota jyothi', taxable: 183471.07, gst: 16328.93, gross: 199800.00 },
  { period: 'Nov 2026', type: 'B2C', invNo: 'TBGELAP2627C13', date: '20-11-2026', party: 'VENKATARAYULU', taxable: 182736.46, gst: 16263.54, gross: 199000.00 },
  { period: 'Nov 2026', type: 'B2C', invNo: 'TBGELAP2627C14', date: '30-11-2026', party: 'penumallu satya kumari', taxable: 182736.46, gst: 16263.54, gross: 199000.00 },
];

const HELD_BACK_NOV_ENTRIES = [
  {
    id: 'q3-cbs-cheque-199k',
    date: '23-11-2026',
    label: 'CBS CHEQUE PROCEEDS ACCOUNT (199K)',
    bank: 'Union Bank of India',
    utr: 'NEFTINW-1790494859',
    gross: 199000,
  },
  {
    id: 'q3-cbin-termloan-222k',
    date: '25-11-2026',
    label: 'TERM LOAN DISBURSAL ACCOUNT (CBINH)',
    bank: 'Central Bank of India',
    utr: 'T1: NEFTINW-1750297255 (1,55,400) | T2: NEFTINW-1792508020 (66,600)',
    gross: 222000,
  },
  {
    id: 'q3-rtgs-ubin-3011',
    date: '30-11-2026',
    label: 'INWARD RTGS UBIN080 (30-11)',
    bank: 'Union Bank of India',
    utr: 'RTGSINW-0117233532',
    gross: 222000,
  },
];

export default function GSTFilingTracker() {
  const [activeTab, setActiveTab] = useState<'next' | 'filed'>('next');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  // Next month (December 2026) B2C queue from gstTrancheInitialData
  const decB2cQueue = useMemo(() => {
    let seq = 15; // Continuing from TBGELAP2627C14
    return INITIAL_GST_TRANCHE_DISBURSALS.filter((r) => {
      if (r.is_gst_invoiced) return false;
      if (r.category !== 'both_tranches' && r.category !== 'lumpsum') return false;
      if (r.id.startsWith('b2b-')) return false;
      const dt = r.t2_date || r.t1_date || '';
      return dt.endsWith('-12-2026');
    }).map((r) => {
      const invNo = `TBGELAP2627C${seq++}`;
      const gross = r.total_amount || 0;
      const taxable = Math.round((gross / 1.089) * 100) / 100;
      const gst = Math.round((gross - taxable) * 100) / 100;
      const name = r.matched_customer?.name || r.customer_name;
      return {
        id: r.id,
        invNo,
        date: r.t2_date || r.t1_date || '',
        name,
        sc: r.matched_customer?.consumerNumber || '',
        utr: r.t2_utr || r.t1_utr || '',
        gross,
        taxable,
        gst,
      };
    });
  }, []);

  const decB2bList = [
    {
      invNo: 'TBGEL29042065',
      date: '03-12-2026',
      party: 'SVS SOLAR (36KYMPS1838A2Z2)',
      taxable: 25000.00,
      gst: 1250.00,
      gross: 26250.00,
      note: 'IGST 5% (Telangana)',
    },
  ];

  const decTotalGst =
    decB2bList.reduce((s, r) => s + r.gst, 0) +
    decB2cQueue.reduce((s, r) => s + r.gst, 0);

  const exportDecQueueExcel = () => {
    const rows = [
      ...decB2bList.map((r) => ({
        Type: 'B2B',
        'Invoice No': r.invNo,
        Date: r.date,
        Party: r.party,
        'SC No': '-',
        'Taxable (₹)': r.taxable,
        'GST (₹)': r.gst,
        'Gross (₹)': r.gross,
      })),
      ...decB2cQueue.map((r) => ({
        Type: 'B2C',
        'Invoice No': r.invNo,
        Date: r.date,
        Party: r.name,
        'SC No': r.sc || '-',
        'Taxable (₹)': r.taxable,
        'GST (₹)': r.gst,
        'Gross (₹)': r.gross,
      })),
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Dec 2026 To File');
    XLSX.writeFile(wb, `GST_Dec_2026_To_File_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const startingItc = 986802.00;
  const octFiledTax = 295449.86;
  const novFiledTax = 200360.58;
  const remainingItc = startingItc - octFiledTax - novFiledTax; // 490,991.56

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-emerald-600" />
            <span>GST Filing Tracker (AP — 37AAYFT4513H1ZO)</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Track filed GSTR-1 / GSTR-3B returns (Oct & Nov 2026) and upcoming December 2026 filings.
          </p>
        </div>

        <button
          onClick={exportDecQueueExcel}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Export Dec 2026 Queue (.xlsx)</span>
        </button>
      </div>

      {/* ITC & Liability Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">Electronic Credit Ledger (25-Dec)</p>
          <p className="text-xl font-black text-gray-900 font-mono mt-1">₹9,86,802.00</p>
          <p className="text-[11px] text-gray-500 mt-1">Starting AP ITC before Oct & Nov</p>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-emerald-800">Oct + Nov 2026 Filed Tax</p>
          <p className="text-xl font-black text-emerald-700 font-mono mt-1">₹4,95,810.44</p>
          <p className="text-[11px] text-emerald-700 mt-1">
            Oct: ₹2,95,449.86 • Nov: ₹2,00,360.58 (+₹137.50 RCM)
          </p>
        </div>

        <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-indigo-800">Remaining ITC for Dec 2026</p>
          <p className="text-xl font-black text-indigo-700 font-mono mt-1">
            ₹{remainingItc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-indigo-700 mt-1">100% covers Dec B2B + B2C</p>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-amber-800">Dec 2026 To Be Filed (Est.)</p>
          <p className="text-xl font-black text-amber-700 font-mono mt-1">
            ₹{decTotalGst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-amber-800 mt-1">
            1 B2B + {decB2cQueue.length} B2C (leaves ~₹{(remainingItc - decTotalGst).toLocaleString('en-IN', { maximumFractionDigits: 0 })} ITC)
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
        <button
          onClick={() => setActiveTab('next')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            activeTab === 'next'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Next to File: December 2026 ({1 + decB2cQueue.length} Invoices)</span>
        </button>
        <button
          onClick={() => setActiveTab('filed')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
            activeTab === 'filed'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Filed History: Oct & Nov 2026 ({FILED_INVOICES_OCT_NOV.length} Invoices)</span>
        </button>
      </div>

      {activeTab === 'next' ? (
        <div className="space-y-6">
          {/* Held-back Nov entries */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>3 November Unmatched Bank Credits (Held Back Until Customer Names Identified)</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {HELD_BACK_NOV_ENTRIES.map((h) => (
                <div key={h.id} className="bg-white border border-amber-200 rounded-xl p-3">
                  <div className="font-bold text-gray-900">{h.label}</div>
                  <div className="text-[11px] text-gray-600 mt-0.5">
                    {h.date} • {h.bank} • ₹{h.gross.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] font-mono text-gray-500 mt-1 break-all">{h.utr}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Dec B2B */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900">December 2026 — B2B Invoices (1)</h2>
              <span className="text-xs font-mono font-bold text-indigo-700">GST: ₹1,250.00</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 text-[10px] uppercase font-bold border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-4">Invoice No</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Party & GSTIN</th>
                    <th className="py-2.5 px-4 text-right">Taxable (₹)</th>
                    <th className="py-2.5 px-4 text-right">GST (₹)</th>
                    <th className="py-2.5 px-4 text-right">Gross (₹)</th>
                    <th className="py-2.5 px-4">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {decB2bList.map((r) => (
                    <tr key={r.invNo} className="border-b border-gray-100">
                      <td className="py-2.5 px-4 font-mono font-bold text-indigo-700">{r.invNo}</td>
                      <td className="py-2.5 px-4 font-mono">{r.date}</td>
                      <td className="py-2.5 px-4 font-semibold">{r.party}</td>
                      <td className="py-2.5 px-4 text-right font-mono">₹{r.taxable.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold">₹{r.gst.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-right font-mono">₹{r.gross.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-gray-600">{r.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dec B2C Queue */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900">
                December 2026 — B2C Queue (TBGELAP2627C15 onwards • {decB2cQueue.length} Invoices)
              </h2>
              <span className="text-xs font-mono font-bold text-emerald-700">
                Est. GST: ₹{decB2cQueue.reduce((s, r) => s + r.gst, 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 text-[10px] uppercase font-bold border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-4">Suggested Inv No</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Customer / Bank Ref</th>
                    <th className="py-2.5 px-4">SC No / UTR</th>
                    <th className="py-2.5 px-4 text-right">Taxable (₹)</th>
                    <th className="py-2.5 px-4 text-right">GST 8.9% (₹)</th>
                    <th className="py-2.5 px-4 text-right">Gross (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {decB2cQueue.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono font-bold text-indigo-700">{r.invNo}</td>
                      <td className="py-2.5 px-4 font-mono">{r.date}</td>
                      <td className="py-2.5 px-4 font-semibold text-gray-900">{r.name}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500">
                        {r.sc || r.utr || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        ₹{r.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-700">
                        ₹{r.gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        ₹{r.gross.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Filed Returns Summary Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {FILED_RETURNS.map((ret) => (
              <div key={ret.period} className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-base font-black text-gray-900">{ret.label}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      {ret.status}
                    </span>
                  </div>
                  {ret.arn && <span className="text-[11px] font-mono text-gray-500">ARN: {ret.arn}</span>}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl">
                  <div>
                    <div className="text-gray-500 font-semibold">B2B ({ret.b2bCount} Invoices)</div>
                    <div className="font-mono font-bold text-gray-900 mt-0.5">
                      Taxable: ₹{ret.b2bTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-gray-600 font-mono">
                      IGST ₹{ret.b2bIgst.toLocaleString('en-IN')} • C+S ₹{(ret.b2bCgst + ret.b2bSgst).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 font-semibold">B2C ({ret.b2cCount} Invoices)</div>
                    <div className="font-mono font-bold text-gray-900 mt-0.5">
                      Taxable: ₹{ret.b2cTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-gray-600 font-mono">
                      {ret.b2cRange}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-gray-600 pt-1">
                  <span className="font-mono truncate max-w-[360px]" title={ret.jsonPath}>
                    JSON: {ret.jsonPath}
                  </span>
                  <button
                    onClick={() => handleCopy(ret.jsonPath, ret.period)}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === ret.period ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>Copy Path</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* All Filed Invoices Table */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-gray-200">
              <h2 className="text-sm font-bold text-gray-900">
                All Filed Invoices — October & November 2026 ({FILED_INVOICES_OCT_NOV.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 text-[10px] uppercase font-bold border-b border-gray-200">
                  <tr>
                    <th className="py-2.5 px-4">Period</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Invoice No</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Customer / Party</th>
                    <th className="py-2.5 px-4 text-right">Taxable (₹)</th>
                    <th className="py-2.5 px-4 text-right">GST (₹)</th>
                    <th className="py-2.5 px-4 text-right">Gross (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {FILED_INVOICES_OCT_NOV.map((inv) => (
                    <tr key={inv.invNo} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-semibold">{inv.period}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            inv.type === 'B2B'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {inv.type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-gray-900">{inv.invNo}</td>
                      <td className="py-2.5 px-4 font-mono">{inv.date}</td>
                      <td className="py-2.5 px-4 font-medium">{inv.party}</td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        ₹{inv.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-emerald-700">
                        ₹{inv.gst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        ₹{inv.gross.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
