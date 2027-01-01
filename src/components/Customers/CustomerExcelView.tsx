import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Download,
  Paintbrush,
  Undo2,
  ArrowUpDown,
  ExternalLink,
  Check,
  Loader2,
  Plus,
  Search,
  Columns,
  SlidersHorizontal,
  X,
  ChevronDown,
  Sparkles,
  Rows,
  Copy,
  MessageCircle,
} from 'lucide-react';
import * as XLSX from 'xlsx/xlsx.mjs';
import { supabase, Customer } from '../../lib/supabase';

export interface CustomerExcelViewProps {
  customers: Customer[];
  disbursementData: Record<string, { total: number; pending: number; tranche1Received?: boolean; tranche2Received?: boolean; hasTranche2Pending?: boolean }>;
  onCustomerUpdated: (updated: Customer) => void;
  onOpenCustomer: (customerId: string) => void;
  onAddCustomer: () => void;
  toolbarLeftSlot?: React.ReactNode;
  filterPopoverContent?: React.ReactNode;
  activeFilterCount?: number;
}

type ColType = 'text' | 'number' | 'currency' | 'select' | 'readonly';

interface ColumnDef {
  key: string;
  letter: string;
  label: string;
  width: number;
  type: ColType;
  align?: 'left' | 'right' | 'center';
  options?: { value: string; label: string }[];
  editable?: boolean;
  isExtraField?: boolean;
  isCustom?: boolean;
}

const BASE_COLUMNS: ColumnDef[] = [
  { key: 'customer_name', letter: 'A', label: 'Customer Name', width: 200, type: 'text', align: 'left', editable: true },
  { key: 'phone', letter: 'B', label: 'Phone', width: 115, type: 'text', align: 'left', editable: true },
  { key: 'consumer_number', letter: 'C', label: 'Consumer No.', width: 145, type: 'text', align: 'left', editable: true },
  { key: 'proposed_capacity_kw', letter: 'D', label: 'kW', width: 65, type: 'number', align: 'right', editable: true },
  { key: 'total_project_cost', letter: 'E', label: 'Project Cost', width: 110, type: 'currency', align: 'right', editable: true },
  { key: 'loan_sanctioned_amount', letter: 'F', label: 'Loan Sanct.', width: 105, type: 'currency', align: 'right', editable: true },
  { key: 'received_amt', letter: 'G', label: 'Received', width: 100, type: 'currency', align: 'right', editable: false },
  { key: 'pending_amt', letter: 'H', label: 'Pending', width: 100, type: 'currency', align: 'right', editable: false },
  { key: 'extras', letter: 'I', label: 'Extras', width: 95, type: 'currency', align: 'right', editable: true, isExtraField: true },
  { key: 'advance', letter: 'J', label: 'Advance', width: 95, type: 'currency', align: 'right', editable: true, isExtraField: true },
  {
    key: 'overall_status',
    letter: 'K',
    label: 'Overall Status',
    width: 120,
    type: 'select',
    align: 'left',
    editable: true,
    options: [
      { value: 'new', label: 'New' },
      { value: 'in_progress', label: 'In Progress' },
      { value: 'pending_docs', label: 'Pending Docs' },
      { value: 'completed', label: 'Completed' },
      { value: 'on_hold', label: 'On Hold' },
    ],
  },
  {
    key: 'loan_status',
    letter: 'L',
    label: 'Loan Status',
    width: 115,
    type: 'select',
    align: 'left',
    editable: true,
    options: [
      { value: 'pending', label: 'Pending' },
      { value: 'approved', label: 'Approved' },
      { value: 'rejected', label: 'Rejected' },
      { value: 'not_applicable', label: 'N/A' },
    ],
  },
  {
    key: 'installation_status',
    letter: 'M',
    label: 'Installation',
    width: 115,
    type: 'select',
    align: 'left',
    editable: true,
    options: [
      { value: 'not_started', label: 'Not Started' },
      { value: 'scheduled', label: 'Scheduled' },
      { value: 'in_progress', label: 'In Progress' },
      { value: 'completed', label: 'Completed' },
    ],
  },
  {
    key: 'subsidy_status',
    letter: 'N',
    label: 'Subsidy',
    width: 110,
    type: 'select',
    align: 'left',
    editable: true,
    options: [
      { value: 'not_claimed', label: 'Not Claimed' },
      { value: 'claimed', label: 'Claimed' },
      { value: 'received', label: 'Received' },
      { value: 'rejected', label: 'Rejected' },
    ],
  },
  { key: 'discom_name', letter: 'O', label: 'DISCOM', width: 130, type: 'text', align: 'left', editable: true },
  { key: 'address', letter: 'P', label: 'Address', width: 220, type: 'text', align: 'left', editable: true },
  { key: 'remarks', letter: 'Q', label: 'Remarks', width: 220, type: 'text', align: 'left', editable: true },
];

const ROW_HIGHLIGHT_COLORS = [
  { name: 'None', bg: '' },
  { name: 'Bright Green', bg: '#00FF00' },
  { name: 'Soft Green', bg: '#D9EAD3' },
  { name: 'Yellow', bg: '#FFF59D' },
  { name: 'Orange', bg: '#FFE0B2' },
  { name: 'Red', bg: '#FFCDD2' },
  { name: 'Blue', bg: '#BBDEFB' },
];

const SHEET_TABS = [
  { id: 'all', label: 'All Customers' },
  { id: 'tranche2', label: '2nd Tranche Pending' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'pending_docs', label: 'Pending Docs' },
  { id: 'completed', label: 'Completed' },
  { id: 'lost', label: 'Lost / Churned' },
] as const;

type SheetTabId = (typeof SHEET_TABS)[number]['id'];

const STORAGE_WIDTHS_KEY = 'tb_customer_sheet_widths_v1';
const STORAGE_ROW_COLORS_KEY = 'tb_customer_sheet_row_colors_v1';
const STORAGE_EXTRAS_KEY = 'tb_customer_sheet_extras_v1';
const STORAGE_HIDDEN_COLS_KEY = 'tb_customer_sheet_hidden_cols_v1';
const STORAGE_CUSTOM_COLS_KEY = 'tb_customer_sheet_custom_cols_v1';
const STORAGE_DENSITY_KEY = 'tb_customer_sheet_density_v1';

function toColLetter(idx: number): string {
  let n = idx + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Evaluates simple arithmetic expressions like "51*800", "=20000+6000", or "=SUM(E1:E10)". */
function evaluateFormula(
  raw: string,
  rows: Customer[],
  columns: ColumnDef[],
  getRawNumeric: (rowIdx: number, colKey: string) => number
): number | string {
  const s = raw.trim();
  const expr = s.startsWith('=') ? s.slice(1).trim() : s;

  const sumMatch = expr.match(/^SUM\(\s*([A-Z]+)(\d+)\s*:\s*([A-Z]+)(\d+)\s*\)$/i);
  if (sumMatch) {
    const colLetter = sumMatch[1].toUpperCase();
    const r1 = Math.max(1, parseInt(sumMatch[2], 10)) - 1;
    const r2 = Math.min(rows.length, parseInt(sumMatch[4], 10)) - 1;
    const col = columns.find((c) => c.letter === colLetter);
    if (!col) return raw;
    let total = 0;
    for (let i = Math.min(r1, r2); i <= Math.max(r1, r2); i++) {
      total += getRawNumeric(i, col.key);
    }
    return total;
  }

  if (/^[0-9+\-*/().\s]+$/.test(expr) && /[+\-*/]/.test(expr)) {
    try {
      const fn = new Function(`"use strict"; return (${expr});`);
      const res = fn();
      if (typeof res === 'number' && Number.isFinite(res)) {
        return Math.round(res * 100) / 100;
      }
    } catch {
      return raw;
    }
  }

  const num = Number(expr.replace(/,/g, ''));
  if (!Number.isNaN(num) && expr !== '') return num;
  return raw;
}

export default function CustomerExcelView({
  customers,
  disbursementData,
  onCustomerUpdated,
  onOpenCustomer,
  onAddCustomer,
  toolbarLeftSlot,
  filterPopoverContent,
  activeFilterCount = 0,
}: CustomerExcelViewProps) {
  const [colWidths, setColWidths] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WIDTHS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return Object.fromEntries(BASE_COLUMNS.map((c) => [c.key, c.width]));
  });

  const [hiddenCols, setHiddenCols] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HIDDEN_COLS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [customCols, setCustomCols] = useState<{ key: string; label: string }[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CUSTOM_COLS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [rowColors, setRowColors] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ROW_COLORS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [extrasMap, setExtrasMap] = useState<Record<string, Record<string, any>>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_EXTRAS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [rowDensity, setRowDensity] = useState<'compact' | 'normal' | 'tall'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_DENSITY_KEY) as any;
      return saved === 'normal' || saved === 'tall' ? saved : 'compact';
    } catch {
      return 'compact';
    }
  });

  const [activeSheetTab, setActiveSheetTab] = useState<SheetTabId>('all');
  const [autoColorEnabled, setAutoColorEnabled] = useState(false);

  // Selection & Range state
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({ row: 0, col: 0 });
  const [rangeEnd, setRangeEnd] = useState<{ row: number; col: number } | null>(null);
  const [isDraggingSelect, setIsDraggingSelect] = useState(false);
  const [fillDragEndRow, setFillDragEndRow] = useState<number | null>(null);
  const isFillDraggingRef = useRef(false);

  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [formulaBarValue, setFormulaBarValue] = useState<string>('');
  const [savingCell, setSavingCell] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Popovers & Menus
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [showColsMenu, setShowColsMenu] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [colFilterMenu, setColFilterMenu] = useState<{ colKey: string; search: string } | null>(null);
  const [colValueFilters, setColValueFilters] = useState<Record<string, Set<string>>>({});
  const [sortConfig, setSortConfig] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [quickFilter, setQuickFilter] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; rowIdx: number; colIdx: number } | null>(null);

  const [undoStack, setUndoStack] = useState<
    Array<{ customerId: string; field: string; oldVal: any; isExtra?: boolean }>
  >([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resizingRef = useRef<{ key: string; startX: number; startW: number } | null>(null);

  // Build visible columns list with dynamic letters
  const allColumns = useMemo<ColumnDef[]>(() => {
    const combined = [
      ...BASE_COLUMNS,
      ...customCols.map((cc) => ({
        key: cc.key,
        letter: '',
        label: cc.label,
        width: 115,
        type: 'text' as ColType,
        align: 'left' as const,
        editable: true,
        isExtraField: true,
        isCustom: true,
      })),
    ];
    return combined.map((c, idx) => ({ ...c, letter: toColLetter(idx) }));
  }, [customCols]);

  const visibleColumns = useMemo(
    () => allColumns.filter((c) => !hiddenCols.includes(c.key)),
    [allColumns, hiddenCols]
  );

  useEffect(() => {
    try { localStorage.setItem(STORAGE_WIDTHS_KEY, JSON.stringify(colWidths)); } catch {}
  }, [colWidths]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_ROW_COLORS_KEY, JSON.stringify(rowColors)); } catch {}
  }, [rowColors]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_EXTRAS_KEY, JSON.stringify(extrasMap)); } catch {}
  }, [extrasMap]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_HIDDEN_COLS_KEY, JSON.stringify(hiddenCols)); } catch {}
  }, [hiddenCols]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_CUSTOM_COLS_KEY, JSON.stringify(customCols)); } catch {}
  }, [customCols]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_DENSITY_KEY, rowDensity); } catch {}
  }, [rowDensity]);

  const getCellRawValue = useCallback(
    (c: Customer, colKey: string): any => {
      if (colKey === 'received_amt') return disbursementData[c.id]?.total ?? 0;
      if (colKey === 'pending_amt') return disbursementData[c.id]?.pending ?? 0;
      if (colKey === 'extras' || colKey === 'advance' || colKey.startsWith('custom_')) {
        return extrasMap[c.id]?.[colKey] ?? (colKey.startsWith('custom_') ? '' : 0);
      }
      return (c as any)[colKey] ?? '';
    },
    [disbursementData, extrasMap]
  );

  const displayedRows = useMemo(() => {
    let list = customers;

    // Sheet tab filter
    if (activeSheetTab === 'tranche2') {
      list = list.filter((c) => {
        const d = disbursementData[c.id];
        return d && (d.hasTranche2Pending || (d.tranche1Received && !d.tranche2Received && d.pending > 0));
      });
    } else if (activeSheetTab === 'in_progress') {
      list = list.filter((c) => c.overall_status === 'in_progress' && (c as any).customer_lifecycle_status !== 'lost');
    } else if (activeSheetTab === 'pending_docs') {
      list = list.filter((c) => c.overall_status === 'pending_docs' && (c as any).customer_lifecycle_status !== 'lost');
    } else if (activeSheetTab === 'completed') {
      list = list.filter((c) => c.overall_status === 'completed' && (c as any).customer_lifecycle_status !== 'lost');
    } else if (activeSheetTab === 'lost') {
      list = list.filter((c) => (c as any).customer_lifecycle_status === 'lost');
    }

    if (quickFilter.trim()) {
      const q = quickFilter.toLowerCase();
      list = list.filter(
        (c) =>
          (c.customer_name || '').toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q) ||
          ((c as any).consumer_number || '').toLowerCase().includes(q) ||
          (c.address || '').toLowerCase().includes(q) ||
          (c.remarks || '').toLowerCase().includes(q)
      );
    }

    // Per-column AutoFilters
    const activeColFilters = Object.entries(colValueFilters);
    if (activeColFilters.length > 0) {
      list = list.filter((c) =>
        activeColFilters.every(([colKey, allowedSet]) => {
          const val = String(getCellRawValue(c, colKey) ?? '');
          return allowedSet.has(val);
        })
      );
    }

    if (sortConfig) {
      const { key, dir } = sortConfig;
      list = [...list].sort((a, b) => {
        const va = getCellRawValue(a, key);
        const vb = getCellRawValue(b, key);
        const na = Number(va);
        const nb = Number(vb);
        if (!Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '') {
          return dir === 'asc' ? na - nb : nb - na;
        }
        return dir === 'asc'
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
    }
    return list;
  }, [customers, activeSheetTab, disbursementData, quickFilter, colValueFilters, sortConfig, getCellRawValue]);

  const getNumericAt = useCallback(
    (rowIdx: number, colKey: string) => {
      const row = displayedRows[rowIdx];
      if (!row) return 0;
      const v = Number(getCellRawValue(row, colKey));
      return Number.isNaN(v) ? 0 : v;
    },
    [displayedRows, getCellRawValue]
  );

  // Active selection bounds
  const selBounds = useMemo(() => {
    const r2 = rangeEnd ? rangeEnd.row : selectedCell.row;
    const c2 = rangeEnd ? rangeEnd.col : selectedCell.col;
    return {
      minR: Math.min(selectedCell.row, r2),
      maxR: Math.max(selectedCell.row, r2),
      minC: Math.min(selectedCell.col, c2),
      maxC: Math.max(selectedCell.col, c2),
    };
  }, [selectedCell, rangeEnd]);

  // Live selection stats (SUM / AVG / COUNT / MIN / MAX)
  const selectionStats = useMemo(() => {
    const nums: number[] = [];
    let count = 0;
    for (let r = selBounds.minR; r <= selBounds.maxR; r++) {
      const cust = displayedRows[r];
      if (!cust) continue;
      for (let c = selBounds.minC; c <= selBounds.maxC; c++) {
        const col = visibleColumns[c];
        if (!col) continue;
        const v = getCellRawValue(cust, col.key);
        if (v !== '' && v !== null && v !== undefined) count++;
        const n = Number(v);
        if (!Number.isNaN(n) && v !== '' && (col.type === 'currency' || col.type === 'number')) {
          nums.push(n);
        }
      }
    }
    if (nums.length === 0) return { count, numCount: 0, sum: 0, avg: 0, min: 0, max: 0 };
    const sum = nums.reduce((a, b) => a + b, 0);
    return {
      count,
      numCount: nums.length,
      sum,
      avg: sum / nums.length,
      min: Math.min(...nums),
      max: Math.max(...nums),
    };
  }, [selBounds, displayedRows, visibleColumns, getCellRawValue]);

  useEffect(() => {
    const row = displayedRows[selectedCell.row];
    const col = visibleColumns[selectedCell.col];
    if (row && col) {
      const val = getCellRawValue(row, col.key);
      setFormulaBarValue(val === null || val === undefined ? '' : String(val));
    } else {
      setFormulaBarValue('');
    }
  }, [selectedCell, displayedRows, visibleColumns, getCellRawValue]);

  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCell]);

  const commitCellValue = useCallback(
    async (rowIdx: number, colIdx: number, rawInput: string) => {
      const customer = displayedRows[rowIdx];
      const col = visibleColumns[colIdx];
      if (!customer || !col || !col.editable) return;

      const oldVal = getCellRawValue(customer, col.key);
      let nextVal: any = rawInput;

      if (col.type === 'number' || col.type === 'currency') {
        const evaluated = evaluateFormula(rawInput, displayedRows, visibleColumns, getNumericAt);
        if (typeof evaluated === 'number') {
          nextVal = evaluated;
        } else if (rawInput.trim() === '') {
          nextVal = 0;
        } else {
          const parsed = Number(rawInput.replace(/,/g, ''));
          if (Number.isNaN(parsed)) return;
          nextVal = parsed;
        }
      }

      if (String(oldVal ?? '') === String(nextVal ?? '')) return;

      setUndoStack((prev) => [
        ...prev.slice(-29),
        { customerId: customer.id, field: col.key, oldVal, isExtra: col.isExtraField },
      ]);

      if (col.isExtraField) {
        setExtrasMap((prev) => ({
          ...prev,
          [customer.id]: { ...prev[customer.id], [col.key]: col.type === 'text' ? nextVal : Number(nextVal) || 0 },
        }));
        setSavedBanner(`${col.label} saved`);
        setTimeout(() => setSavedBanner(null), 1500);
        return;
      }

      setSavingCell(`${customer.id}-${col.key}`);
      try {
        const { data, error } = await supabase
          .from('customers')
          .update({ [col.key]: nextVal, updated_at: new Date().toISOString() })
          .eq('id', customer.id)
          .select()
          .single();

        if (error) throw error;
        onCustomerUpdated(data || ({ ...customer, [col.key]: nextVal } as Customer));
        setSavedBanner('Saved');
        setTimeout(() => setSavedBanner(null), 1500);
      } catch (err: any) {
        console.error('Excel cell update error:', err);
        alert(`Failed to save ${col.label}: ${err.message || err}`);
      } finally {
        setSavingCell(null);
      }
    },
    [displayedRows, visibleColumns, getCellRawValue, getNumericAt, onCustomerUpdated]
  );

  // Mouse-up global handler for column resize, range drag, and fill-handle drag
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (resizingRef.current) {
        const { key, startX, startW } = resizingRef.current;
        const nextW = Math.max(48, Math.min(500, startW + (e.clientX - startX)));
        setColWidths((prev) => ({ ...prev, [key]: nextW }));
      }
    };
    const onUp = () => {
      resizingRef.current = null;
      setIsDraggingSelect(false);
      if (isFillDraggingRef.current && fillDragEndRow !== null && fillDragEndRow > selectedCell.row) {
        const sourceCust = displayedRows[selectedCell.row];
        const col = visibleColumns[selectedCell.col];
        if (sourceCust && col && col.editable) {
          const val = String(getCellRawValue(sourceCust, col.key) ?? '');
          for (let r = selectedCell.row + 1; r <= fillDragEndRow; r++) {
            commitCellValue(r, selectedCell.col, val);
          }
          setRangeEnd({ row: fillDragEndRow, col: selectedCell.col });
        }
      }
      isFillDraggingRef.current = false;
      setFillDragEndRow(null);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [fillDragEndRow, selectedCell, displayedRows, visibleColumns, getCellRawValue, commitCellValue]);

  const handleUndo = async () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setUndoStack((prev) => prev.slice(0, -1));
    if (last.isExtra) {
      setExtrasMap((prev) => ({
        ...prev,
        [last.customerId]: { ...prev[last.customerId], [last.field]: last.oldVal },
      }));
      return;
    }
    const { data, error } = await supabase
      .from('customers')
      .update({ [last.field]: last.oldVal })
      .eq('id', last.customerId)
      .select()
      .single();
    if (!error && data) onCustomerUpdated(data);
  };

  const startEditing = (row: number, col: number, initialChar?: string) => {
    const cDef = visibleColumns[col];
    const cust = displayedRows[row];
    if (!cDef || !cust || !cDef.editable) return;
    const currentVal = getCellRawValue(cust, cDef.key);
    setEditingCell({ row, col });
    setEditValue(initialChar !== undefined ? initialChar : currentVal === null || currentVal === undefined ? '' : String(currentVal));
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    if (editingCell) return;
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    e.preventDefault();
    const lines = text.replace(/\r/g, '').split('\n').filter((l, i, arr) => !(i === arr.length - 1 && l === ''));
    for (let rOff = 0; rOff < lines.length; rOff++) {
      const cells = lines[rOff].split('\t');
      for (let cOff = 0; cOff < cells.length; cOff++) {
        const r = selectedCell.row + rOff;
        const c = selectedCell.col + cOff;
        if (r < displayedRows.length && c < visibleColumns.length) {
          await commitCellValue(r, c, cells[cOff]);
        }
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (editingCell) {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitCellValue(editingCell.row, editingCell.col, editValue);
        setEditingCell(null);
        setRangeEnd(null);
        setSelectedCell((prev) => ({ row: Math.min(displayedRows.length - 1, prev.row + 1), col: prev.col }));
      } else if (e.key === 'Tab') {
        e.preventDefault();
        commitCellValue(editingCell.row, editingCell.col, editValue);
        setEditingCell(null);
        setRangeEnd(null);
        setSelectedCell((prev) => ({
          row: prev.row,
          col: e.shiftKey ? Math.max(0, prev.col - 1) : Math.min(visibleColumns.length - 1, prev.col + 1),
        }));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setEditingCell(null);
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
      const lines: string[] = [];
      for (let r = selBounds.minR; r <= selBounds.maxR; r++) {
        const cust = displayedRows[r];
        if (!cust) continue;
        const rowVals: string[] = [];
        for (let c = selBounds.minC; c <= selBounds.maxC; c++) {
          const col = visibleColumns[c];
          if (col) rowVals.push(String(getCellRawValue(cust, col.key) ?? ''));
        }
        lines.push(rowVals.join('\t'));
      }
      if (lines.length) {
        navigator.clipboard.writeText(lines.join('\n'));
        setSavedBanner(`Copied ${selBounds.maxR - selBounds.minR + 1}×${selBounds.maxC - selBounds.minC + 1}`);
        setTimeout(() => setSavedBanner(null), 1200);
      }
      return;
    }

    if (e.shiftKey && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const base = rangeEnd || selectedCell;
      let nr = base.row;
      let nc = base.col;
      if (e.key === 'ArrowDown') nr = Math.min(displayedRows.length - 1, nr + 1);
      if (e.key === 'ArrowUp') nr = Math.max(0, nr - 1);
      if (e.key === 'ArrowRight') nc = Math.min(visibleColumns.length - 1, nc + 1);
      if (e.key === 'ArrowLeft') nc = Math.max(0, nc - 1);
      setRangeEnd({ row: nr, col: nc });
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setRangeEnd(null);
      setSelectedCell((p) => ({ ...p, row: Math.min(displayedRows.length - 1, p.row + 1) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setRangeEnd(null);
      setSelectedCell((p) => ({ ...p, row: Math.max(0, p.row - 1) }));
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      setRangeEnd(null);
      setSelectedCell((p) => ({ ...p, col: Math.min(visibleColumns.length - 1, p.col + 1) }));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setRangeEnd(null);
      setSelectedCell((p) => ({ ...p, col: Math.max(0, p.col - 1) }));
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startEditing(selectedCell.row, selectedCell.col);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      for (let r = selBounds.minR; r <= selBounds.maxR; r++) {
        for (let c = selBounds.minC; c <= selBounds.maxC; c++) {
          commitCellValue(r, c, '');
        }
      }
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      startEditing(selectedCell.row, selectedCell.col, e.key);
    }
  };

  const handleExportXlsx = () => {
    const data = displayedRows.map((c, i) => {
      const rowObj: Record<string, any> = { 'S.No': i + 1 };
      visibleColumns.forEach((col) => {
        rowObj[col.label] = getCellRawValue(c, col.key);
      });
      return rowObj;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Customers');
    XLSX.writeFile(wb, `Customers_Sheet_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const columnTotals = useMemo(() => {
    const sums: Record<string, number> = {};
    visibleColumns.forEach((col) => {
      if (col.type === 'currency' || col.type === 'number') {
        sums[col.key] = displayedRows.reduce((acc, c) => acc + (Number(getCellRawValue(c, col.key)) || 0), 0);
      }
    });
    return sums;
  }, [displayedRows, visibleColumns, getCellRawValue]);

  const getAutoRowBg = (customer: Customer): string => {
    if (rowColors[customer.id]) return rowColors[customer.id];
    if (!autoColorEnabled) return '';
    if ((customer as any).customer_lifecycle_status === 'lost' || customer.loan_status === 'rejected') return '#FFCDD2';
    const d = disbursementData[customer.id];
    if (d && (d.hasTranche2Pending || (d.tranche1Received && !d.tranche2Received && d.pending > 0))) return '#FFE0B2';
    if (customer.overall_status === 'completed') return '#D9EAD3';
    return '';
  };

  const rowHeightPx = rowDensity === 'compact' ? 23 : rowDensity === 'normal' ? 27 : 33;
  const activeColDef = visibleColumns[selectedCell.col];
  const activeCustomer = displayedRows[selectedCell.row];
  const activeCellRef = activeColDef
    ? rangeEnd && (rangeEnd.row !== selectedCell.row || rangeEnd.col !== selectedCell.col)
      ? `${visibleColumns[selBounds.minC]?.letter}${selBounds.minR + 1}:${visibleColumns[selBounds.maxC]?.letter}${selBounds.maxR + 1}`
      : `${activeColDef.letter}${selectedCell.row + 1}`
    : 'A1';

  const formatCellDisplay = (val: any, col: ColumnDef) => {
    if (val === null || val === undefined || val === '') return '';
    if (col.type === 'currency') {
      const n = Number(val);
      return Number.isNaN(n) ? val : n === 0 ? '' : n.toLocaleString('en-IN');
    }
    if (col.type === 'select' && col.options) {
      return col.options.find((o) => o.value === val)?.label || val;
    }
    return String(val);
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onClick={() => setContextMenu(null)}
      className="bg-white border border-gray-300 rounded-lg shadow-sm flex flex-col overflow-hidden focus:outline-none select-none relative"
      style={{ height: 'calc(100vh - 88px)', minHeight: '520px' }}
    >
      {/* EXCEL RIBBON / TOOLBAR */}
      <div className="bg-[#f8f9fa] border-b border-gray-300 px-2 py-1 flex flex-wrap items-center justify-between gap-1.5 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {toolbarLeftSlot}
          {filterPopoverContent && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowFilterMenu((s) => !s)}
                className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium transition-colors ${
                  showFilterMenu || activeFilterCount > 0
                    ? 'bg-blue-50 border-blue-400 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                }`}
                title="Filters & Search"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0 text-[10px] font-bold bg-blue-600 text-white rounded-full">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              {showFilterMenu && (
                <div
                  onKeyDown={(e) => e.stopPropagation()}
                  className="absolute left-0 top-8 z-50 w-[340px] sm:w-[540px] max-w-[92vw] bg-white border border-gray-300 rounded-xl shadow-2xl p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-gray-200 pb-1.5">
                    <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                      Filters ({customers.length} rows)
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowFilterMenu(false)}
                      className="p-0.5 text-gray-400 hover:text-gray-700 rounded"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {filterPopoverContent}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="p-1.5 rounded hover:bg-gray-200 disabled:opacity-40 text-gray-700"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>

          {/* Row Fill Color Picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColorMenu((s) => !s)}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-200 text-gray-700 border border-gray-300 bg-white"
              title="Highlight Selected Row(s)"
            >
              <Paintbrush className="w-3.5 h-3.5" />
            </button>
            {showColorMenu && (
              <div className="absolute left-0 top-8 z-50 bg-white border border-gray-300 rounded-lg shadow-lg p-2 flex items-center gap-1.5">
                {ROW_HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setRowColors((prev) => {
                        const next = { ...prev };
                        for (let r = selBounds.minR; r <= selBounds.maxR; r++) {
                          const cust = displayedRows[r];
                          if (!cust) continue;
                          if (!c.bg) delete next[cust.id];
                          else next[cust.id] = c.bg;
                        }
                        return next;
                      });
                      setShowColorMenu(false);
                    }}
                    className="w-5 h-5 rounded border border-gray-400 hover:scale-110 transition-transform"
                    style={{ backgroundColor: c.bg || '#ffffff' }}
                    title={c.name}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Auto Conditional Formatting */}
          <button
            type="button"
            onClick={() => setAutoColorEnabled((v) => !v)}
            className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium transition-colors ${
              autoColorEnabled ? 'bg-amber-50 border-amber-400 text-amber-800' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
            }`}
            title="Auto-Color Rows (Completed=Green, 2nd Tranche Pending=Amber, Lost=Red)"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Auto-Color</span>
          </button>

          {/* Columns Visibility & Custom Column */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowColsMenu((s) => !s)}
              className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-200 text-gray-700 border border-gray-300 bg-white"
              title="Show/Hide Columns & Add Custom Column"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Columns</span>
            </button>
            {showColsMenu && (
              <div
                onKeyDown={(e) => e.stopPropagation()}
                className="absolute left-0 top-8 z-50 w-64 bg-white border border-gray-300 rounded-xl shadow-2xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between border-b border-gray-200 pb-1">
                  <span className="text-xs font-bold text-gray-800">Columns</span>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem(STORAGE_WIDTHS_KEY);
                      setColWidths(Object.fromEntries(BASE_COLUMNS.map((c) => [c.key, c.width])));
                      setHiddenCols([]);
                    }}
                    className="text-[11px] text-blue-600 hover:underline"
                  >
                    Reset All
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {allColumns.map((col) => (
                    <label key={col.key} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-gray-50 px-1 py-0.5 rounded">
                      <input
                        type="checkbox"
                        checked={!hiddenCols.includes(col.key)}
                        onChange={(e) => {
                          setHiddenCols((prev) =>
                            e.target.checked ? prev.filter((k) => k !== col.key) : [...prev, col.key]
                          );
                        }}
                      />
                      <span className="font-mono text-gray-400 w-4">{col.letter}</span>
                      <span className="truncate flex-1">{col.label}</span>
                    </label>
                  ))}
                </div>
                <div className="pt-2 border-t border-gray-200 flex gap-1">
                  <input
                    type="text"
                    value={newColName}
                    onChange={(e) => setNewColName(e.target.value)}
                    placeholder="New column name..."
                    className="flex-1 px-2 py-1 text-xs border border-gray-300 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newColName.trim()) return;
                      const key = `custom_${Date.now()}`;
                      setCustomCols((prev) => [...prev, { key, label: newColName.trim() }]);
                      setNewColName('');
                    }}
                    className="px-2 py-1 bg-blue-600 text-white rounded text-xs font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Row Density */}
          <button
            type="button"
            onClick={() =>
              setRowDensity((d) => (d === 'compact' ? 'normal' : d === 'normal' ? 'tall' : 'compact'))
            }
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-200 text-gray-700 border border-gray-300 bg-white"
            title={`Row Height: ${rowDensity}`}
          >
            <Rows className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onAddCustomer}
            className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            title="Add Customer Row"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Row</span>
          </button>

          <button
            type="button"
            onClick={handleExportXlsx}
            className="flex items-center gap-1 px-2 py-1 rounded bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 font-medium"
            title="Export to Excel (.xlsx)"
          >
            <Download className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">.xlsx</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Find in sheet..."
              className="pl-7 pr-2 py-1 text-xs border border-gray-300 rounded bg-white w-32 sm:w-40 focus:outline-none focus:border-blue-500"
            />
          </div>
          {savingCell && (
            <span className="flex items-center gap-1 text-blue-600 font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            </span>
          )}
          {savedBanner && !savingCell && (
            <span className="flex items-center gap-1 text-emerald-700 font-semibold">
              <Check className="w-3.5 h-3.5" /> {savedBanner}
            </span>
          )}
        </div>
      </div>

      {/* FORMULA BAR (Name Box + fx) */}
      <div className="bg-white border-b border-gray-300 flex items-center h-7 text-xs">
        <div className="w-20 h-full border-r border-gray-300 flex items-center justify-center font-mono font-semibold text-gray-700 bg-[#f8f9fa] truncate px-1">
          {activeCellRef}
        </div>
        <div className="px-2 h-full border-r border-gray-200 flex items-center text-gray-400 italic font-serif select-none">
          fx
        </div>
        <input
          type="text"
          value={editingCell ? editValue : formulaBarValue}
          disabled={!activeColDef?.editable}
          onChange={(e) => {
            if (editingCell) setEditValue(e.target.value);
            else setFormulaBarValue(e.target.value);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
              commitCellValue(selectedCell.row, selectedCell.col, e.currentTarget.value);
              setEditingCell(null);
              containerRef.current?.focus();
            }
          }}
          placeholder={activeColDef?.editable ? 'Type value or formula (e.g. =51*800 or =SUM(E1:E10))' : 'Read-only calculated column'}
          className="flex-1 h-full px-2 font-mono text-xs text-gray-900 focus:outline-none disabled:bg-gray-50 disabled:text-gray-500"
        />
      </div>

      {/* SPREADSHEET GRID */}
      <div className="flex-1 overflow-auto relative bg-white">
        <table className="border-collapse table-fixed" style={{ width: 'max-content' }}>
          <thead className="sticky top-0 z-20">
            {/* Column Letters Row */}
            <tr className="bg-[#f1f3f4] text-[11px] text-gray-600 font-medium h-5">
              <th className="sticky left-0 z-30 w-11 bg-[#f1f3f4] border-b border-r border-gray-300 text-center" />
              {visibleColumns.map((col) => (
                <th
                  key={`letter-${col.key}`}
                  style={{ width: colWidths[col.key] || col.width }}
                  className="border-b border-r border-gray-300 text-center font-normal relative select-none"
                >
                  {col.letter}
                  <div
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      resizingRef.current = {
                        key: col.key,
                        startX: e.clientX,
                        startW: colWidths[col.key] || col.width,
                      };
                    }}
                    className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-blue-500"
                  />
                </th>
              ))}
            </tr>

            {/* Column Headers Row with AutoFilter Dropdown */}
            <tr className="bg-[#f8f9fa] text-[11px] text-gray-800 font-bold h-6">
              <th className="sticky left-0 z-30 w-11 bg-[#f8f9fa] border-b border-r border-gray-300 text-center">
                #
              </th>
              {visibleColumns.map((col, cIdx) => {
                const isFrozenA = cIdx === 0;
                const hasColFilter = Boolean(colValueFilters[col.key]);
                return (
                  <th
                    key={col.key}
                    style={{ width: colWidths[col.key] || col.width }}
                    className={`${
                      isFrozenA ? 'sticky left-11 z-30 bg-[#f8f9fa]' : 'bg-[#f8f9fa]'
                    } border-b border-r border-gray-300 px-1.5 text-left relative`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        onClick={() =>
                          setSortConfig((prev) =>
                            prev?.key === col.key
                              ? { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
                              : { key: col.key, dir: 'asc' }
                          )
                        }
                        className="truncate cursor-pointer hover:text-blue-700 flex-1"
                        title={`Sort by ${col.label}`}
                      >
                        {col.label}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setColFilterMenu((prev) =>
                            prev?.colKey === col.key ? null : { colKey: col.key, search: '' }
                          );
                        }}
                        className={`p-0.5 rounded hover:bg-gray-200 ${hasColFilter ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
                        title="Filter column"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Per-Column AutoFilter Popover */}
                    {colFilterMenu?.colKey === col.key && (() => {
                      const uniqueVals = Array.from(
                        new Set(customers.map((c) => String(getCellRawValue(c, col.key) ?? '')))
                      ).sort();
                      const filteredVals = uniqueVals.filter((v) =>
                        v.toLowerCase().includes(colFilterMenu.search.toLowerCase())
                      );
                      const currentSet = colValueFilters[col.key];
                      return (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                          className="absolute left-0 top-6 z-50 w-56 bg-white border border-gray-300 rounded-lg shadow-xl p-2 font-normal text-xs space-y-1.5"
                        >
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSortConfig({ key: col.key, dir: 'asc' });
                                setColFilterMenu(null);
                              }}
                              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-[11px] font-medium"
                            >
                              Sort A→Z
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSortConfig({ key: col.key, dir: 'desc' });
                                setColFilterMenu(null);
                              }}
                              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-[11px] font-medium"
                            >
                              Sort Z→A
                            </button>
                          </div>
                          <input
                            type="text"
                            value={colFilterMenu.search}
                            onChange={(e) => setColFilterMenu({ colKey: col.key, search: e.target.value })}
                            placeholder="Search values..."
                            className="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                          />
                          <div className="flex justify-between text-[11px] text-blue-600 px-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                setColValueFilters((prev) => {
                                  const next = { ...prev };
                                  delete next[col.key];
                                  return next;
                                })
                              }
                            >
                              Select All
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setColValueFilters((prev) => ({ ...prev, [col.key]: new Set() }))
                              }
                            >
                              Clear
                            </button>
                          </div>
                          <div className="max-h-40 overflow-y-auto space-y-0.5 border-t border-gray-100 pt-1">
                            {filteredVals.slice(0, 80).map((val) => {
                              const checked = !currentSet || currentSet.has(val);
                              return (
                                <label key={val} className="flex items-center gap-1.5 px-1 py-0.5 hover:bg-gray-50 rounded cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      setColValueFilters((prev) => {
                                        const base = prev[col.key] ? new Set(prev[col.key]) : new Set(uniqueVals);
                                        if (e.target.checked) base.add(val);
                                        else base.delete(val);
                                        if (base.size === uniqueVals.length) {
                                          const copy = { ...prev };
                                          delete copy[col.key];
                                          return copy;
                                        }
                                        return { ...prev, [col.key]: base };
                                      });
                                    }}
                                  />
                                  <span className="truncate">{val || '(Blank)'}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {displayedRows.map((customer, rIdx) => {
              const rowBg = getAutoRowBg(customer);
              return (
                <tr
                  key={customer.id}
                  style={{ height: `${rowHeightPx}px`, backgroundColor: rowBg || '#ffffff' }}
                  className="text-[12px] text-gray-900"
                >
                  {/* Row Number Cell */}
                  <td
                    onDoubleClick={() => onOpenCustomer(customer.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setContextMenu({ x: e.clientX, y: e.clientY, rowIdx: rIdx, colIdx: 0 });
                    }}
                    className="sticky left-0 z-10 w-11 bg-[#f8f9fa] border-b border-r border-gray-300 text-center text-[11px] text-gray-500 font-mono cursor-pointer hover:bg-blue-50 hover:text-blue-700"
                    title="Double-click to open Customer Profile"
                  >
                    <div className="flex items-center justify-center gap-0.5">
                      <span>{rIdx + 1}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenCustomer(customer.id);
                        }}
                        className="opacity-40 hover:opacity-100"
                        title="Open Customer"
                      >
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </td>

                  {visibleColumns.map((col, cIdx) => {
                    const isActive = selectedCell.row === rIdx && selectedCell.col === cIdx;
                    const inRange =
                      rIdx >= selBounds.minR &&
                      rIdx <= selBounds.maxR &&
                      cIdx >= selBounds.minC &&
                      cIdx <= selBounds.maxC;
                    const isFillPreview =
                      fillDragEndRow !== null &&
                      cIdx === selectedCell.col &&
                      rIdx > selectedCell.row &&
                      rIdx <= fillDragEndRow;
                    const isEditing = editingCell?.row === rIdx && editingCell?.col === cIdx;
                    const rawVal = getCellRawValue(customer, col.key);
                    const isFrozenA = cIdx === 0;

                    return (
                      <td
                        key={`${customer.id}-${col.key}`}
                        style={{
                          width: colWidths[col.key] || col.width,
                          backgroundColor:
                            inRange && !isActive
                              ? 'rgba(26, 115, 232, 0.10)'
                              : rowBg || (isFrozenA ? '#ffffff' : undefined),
                        }}
                        onMouseDown={(e) => {
                          if (e.button !== 0 || isEditing) return;
                          if (editingCell && (editingCell.row !== rIdx || editingCell.col !== cIdx)) {
                            commitCellValue(editingCell.row, editingCell.col, editValue);
                            setEditingCell(null);
                          }
                          if (e.shiftKey) {
                            setRangeEnd({ row: rIdx, col: cIdx });
                          } else {
                            setSelectedCell({ row: rIdx, col: cIdx });
                            setRangeEnd(null);
                            setIsDraggingSelect(true);
                          }
                        }}
                        onMouseEnter={() => {
                          if (isFillDraggingRef.current) {
                            setFillDragEndRow(rIdx);
                          } else if (isDraggingSelect) {
                            setRangeEnd({ row: rIdx, col: cIdx });
                          }
                        }}
                        onDoubleClick={() => startEditing(rIdx, cIdx)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setSelectedCell({ row: rIdx, col: cIdx });
                          setContextMenu({ x: e.clientX, y: e.clientY, rowIdx: rIdx, colIdx: cIdx });
                        }}
                        className={`${
                          isFrozenA ? 'sticky left-11 z-10' : ''
                        } border-b border-r border-gray-300 px-1.5 py-0 truncate relative ${
                          col.align === 'right' ? 'text-right font-mono tabular-nums' : 'text-left'
                        } ${isActive ? 'outline outline-2 outline-[#1a73e8] -outline-offset-2 z-20' : ''} ${
                          isFillPreview ? 'outline outline-1 outline-dashed outline-[#1a73e8] -outline-offset-1' : ''
                        }`}
                      >
                        {isEditing ? (
                          col.type === 'select' && col.options ? (
                            <select
                              autoFocus
                              value={editValue}
                              onChange={(e) => {
                                commitCellValue(rIdx, cIdx, e.target.value);
                                setEditingCell(null);
                              }}
                              onBlur={() => setEditingCell(null)}
                              onKeyDown={(e) => e.stopPropagation()}
                              className="w-full h-full bg-white text-[12px] focus:outline-none"
                            >
                              {col.options.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              ref={inputRef}
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={() => {
                                commitCellValue(rIdx, cIdx, editValue);
                                setEditingCell(null);
                              }}
                              className={`w-full h-full bg-white text-[12px] focus:outline-none ${
                                col.align === 'right' ? 'text-right font-mono' : 'text-left'
                              }`}
                            />
                          )
                        ) : (
                          <span>{formatCellDisplay(rawVal, col)}</span>
                        )}

                        {/* Draggable Excel Fill Handle Dot */}
                        {isActive && !isEditing && col.editable && (
                          <div
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              isFillDraggingRef.current = true;
                              setFillDragEndRow(rIdx);
                            }}
                            className="w-2 h-2 bg-[#1a73e8] border border-white absolute -right-[2px] -bottom-[2px] cursor-crosshair z-30"
                            title="Drag down to fill cells"
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}

            {/* TOTALS SUMMARY ROW */}
            <tr className="bg-[#f8f9fa] font-bold text-[12px] h-6 border-t-2 border-gray-400">
              <td className="sticky left-0 z-10 bg-[#f8f9fa] border-b border-r border-gray-300 text-center text-[11px]">
                Σ
              </td>
              {visibleColumns.map((col, cIdx) => {
                const isFrozenA = cIdx === 0;
                const sumVal = columnTotals[col.key];
                return (
                  <td
                    key={`total-${col.key}`}
                    className={`${
                      isFrozenA ? 'sticky left-11 z-10 bg-[#f8f9fa]' : 'bg-[#f8f9fa]'
                    } border-b border-r border-gray-300 px-1.5 truncate ${
                      col.align === 'right' ? 'text-right font-mono tabular-nums text-gray-900' : 'text-left text-gray-600'
                    }`}
                  >
                    {cIdx === 0
                      ? `Total (${displayedRows.length} rows)`
                      : sumVal !== undefined
                      ? sumVal.toLocaleString('en-IN')
                      : ''}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {/* BOTTOM EXCEL SHEET TABS + LIVE SELECTION STATS BAR */}
      <div className="bg-[#f1f3f4] border-t border-gray-300 px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {SHEET_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveSheetTab(tab.id);
                setSelectedCell({ row: 0, col: 0 });
                setRangeEnd(null);
              }}
              className={`px-2.5 py-0.5 rounded-t border text-[11px] font-medium whitespace-nowrap transition-colors ${
                activeSheetTab === tab.id
                  ? 'bg-white text-emerald-700 border-gray-300 font-bold shadow-sm'
                  : 'bg-transparent text-gray-600 border-transparent hover:bg-gray-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-gray-700 font-mono">
          <span>Count: {selectionStats.count}</span>
          {selectionStats.numCount > 0 && (
            <>
              <span className="font-bold text-emerald-800">Sum: ₹{selectionStats.sum.toLocaleString('en-IN')}</span>
              <span className="hidden sm:inline">Avg: ₹{Math.round(selectionStats.avg).toLocaleString('en-IN')}</span>
              <span className="hidden md:inline">Min: ₹{selectionStats.min.toLocaleString('en-IN')}</span>
              <span className="hidden md:inline">Max: ₹{selectionStats.max.toLocaleString('en-IN')}</span>
            </>
          )}
        </div>
      </div>

      {/* RIGHT-CLICK CONTEXT MENU */}
      {contextMenu && displayedRows[contextMenu.rowIdx] && (
        <div
          style={{ left: Math.min(contextMenu.x, window.innerWidth - 200), top: Math.min(contextMenu.y, window.innerHeight - 220) }}
          className="fixed z-50 w-48 bg-white border border-gray-300 rounded-lg shadow-xl py-1 text-xs text-gray-800"
        >
          <button
            type="button"
            onClick={() => {
              onOpenCustomer(displayedRows[contextMenu.rowIdx].id);
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-blue-50 flex items-center gap-2 font-semibold"
          >
            <ExternalLink className="w-3.5 h-3.5 text-blue-600" /> Open Profile
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(displayedRows[contextMenu.rowIdx].phone || '');
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-gray-100 flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5 text-gray-500" /> Copy Phone
          </button>
          <button
            type="button"
            onClick={() => {
              const phone = (displayedRows[contextMenu.rowIdx].phone || '').replace(/\D/g, '');
              if (phone) window.open(`https://wa.me/91${phone.slice(-10)}`, '_blank');
              setContextMenu(null);
            }}
            className="w-full px-3 py-1.5 text-left hover:bg-emerald-50 flex items-center gap-2"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp Customer
          </button>
          <div className="border-t border-gray-200 my-1" />
          <div className="px-3 py-1 flex items-center gap-1.5">
            <span className="text-[11px] text-gray-500 mr-1">Fill:</span>
            {ROW_HIGHLIGHT_COLORS.slice(0, 6).map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  const id = displayedRows[contextMenu.rowIdx].id;
                  setRowColors((prev) => {
                    const next = { ...prev };
                    if (!c.bg) delete next[id];
                    else next[id] = c.bg;
                    return next;
                  });
                  setContextMenu(null);
                }}
                className="w-4 h-4 rounded border border-gray-400"
                style={{ backgroundColor: c.bg || '#ffffff' }}
                title={c.name}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
