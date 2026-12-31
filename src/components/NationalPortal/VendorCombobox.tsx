import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

export interface VendorOption {
  name: string;
  count?: number | null;
}

interface VendorComboboxProps {
  vendors: VendorOption[];
  value: string;
  onChange: (vendorName: string) => void;
  placeholder?: string;
  allLabel?: string;
  entityLabel?: string;
  allowCustomValue?: boolean;
}

type ComboboxItem =
  | { kind: 'all'; name: 'ALL'; label: string; count: number }
  | { kind: 'vendor'; name: string; count?: number | null };

const MAX_UNFILTERED_ITEMS = 250;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedName(name: string, query: string) {
  const q = query.trim();
  if (!q) return name;

  const idx = name.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return name;

  const before = name.slice(0, idx);
  const match = name.slice(idx, idx + q.length);
  const after = name.slice(idx + q.length);

  return (
    <>
      {before}
      <span className="bg-teal-100 text-teal-900 font-semibold rounded-xs px-0.5">{match}</span>
      {after}
    </>
  );
}

/**
 * Searchable vendor dropdown combobox allowing direct typing to filter vendor names
 * (prioritizing prefix matches, then word-boundary matches, then substring matches).
 */
export function VendorCombobox({
  vendors,
  value,
  onChange,
  placeholder,
  allLabel = 'All Vendors',
  entityLabel = 'vendors',
  allowCustomValue = false,
}: VendorComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const listboxId = useId();
  const inputId = useId();

  // Keep local edit text in sync when vendorFilter is reset externally (e.g. Clear All Filters)
  useEffect(() => {
    setIsEditing(false);
    setQuery('');
  }, [value]);

  // Close on outside pointer down
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsEditing(false);
        setQuery('');
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const trimmedQuery = isEditing ? query.trim() : '';

  const items: ComboboxItem[] = useMemo(() => {
    if (!trimmedQuery) {
      const topVendors = vendors.slice(0, MAX_UNFILTERED_ITEMS);
      const hasSelectedInTop =
        value === 'ALL' || topVendors.some((v) => v.name === value);
      const selectedVendor =
        !hasSelectedInTop ? vendors.find((v) => v.name === value) : undefined;

      const list: ComboboxItem[] = [
        { kind: 'all', name: 'ALL', label: allLabel, count: vendors.length },
      ];
      if (selectedVendor) {
        list.push({
          kind: 'vendor',
          name: selectedVendor.name,
          count: selectedVendor.count,
        });
      }
      for (const v of topVendors) {
        list.push({ kind: 'vendor', name: v.name, count: v.count });
      }
      return list;
    }

    const qLower = trimmedQuery.toLowerCase();
    const wordBoundaryRegex = new RegExp(`\\b${escapeRegExp(qLower)}`, 'i');

    const prefixMatches: VendorOption[] = [];
    const wordMatches: VendorOption[] = [];
    const substringMatches: VendorOption[] = [];

    for (const vendor of vendors) {
      const nameLower = vendor.name.toLowerCase();
      if (nameLower.startsWith(qLower)) {
        prefixMatches.push(vendor);
      } else if (wordBoundaryRegex.test(vendor.name)) {
        wordMatches.push(vendor);
      } else if (nameLower.includes(qLower)) {
        substringMatches.push(vendor);
      }
    }

    const matched: ComboboxItem[] = [...prefixMatches, ...wordMatches, ...substringMatches].map((v) => ({
      kind: 'vendor',
      name: v.name,
      count: v.count,
    }));

    if (
      allowCustomValue &&
      trimmedQuery &&
      !matched.some((m) => m.name.toLowerCase() === qLower)
    ) {
      matched.push({ kind: 'vendor', name: trimmedQuery, count: null });
    }

    return matched;
  }, [vendors, trimmedQuery, value, allLabel, allowCustomValue]);

  // Reset highlighted index when filter results change
  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(-1);
      return;
    }

    if (trimmedQuery) {
      setActiveIndex(items.length > 0 ? 0 : -1);
      return;
    }

    const selectedIdx = items.findIndex((item) => item.name === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
  }, [isOpen, trimmedQuery, items, value]);

  // Scroll highlighted option into view during keyboard navigation
  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  const selectValue = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
    setIsEditing(false);
    setQuery('');
  };

  const handleClear = () => {
    onChange('ALL');
    setIsEditing(false);
    setQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const displayValue = isEditing ? query : value === 'ALL' ? '' : value;
  const resolvedPlaceholder = placeholder ?? `${allLabel} (${vendors.length})`;
  const activeOptionId =
    isOpen && activeIndex >= 0 && items[activeIndex]
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        id={inputId}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        value={displayValue}
        title={value !== 'ALL' && !isEditing ? value : undefined}
        placeholder={resolvedPlaceholder}
        onFocus={(e) => {
          setIsOpen(true);
          if (!isEditing && value !== 'ALL') {
            e.currentTarget.select();
          }
        }}
        onClick={(e) => {
          if (!isOpen) setIsOpen(true);
          if (!isEditing && value !== 'ALL') {
            e.currentTarget.select();
          }
        }}
        onChange={(e) => {
          setIsEditing(true);
          setQuery(e.target.value);
          if (!isOpen) setIsOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!isOpen) {
              setIsOpen(true);
              return;
            }
            if (items.length > 0) {
              setActiveIndex((prev) => (prev + 1) % items.length);
            }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (!isOpen) {
              setIsOpen(true);
              return;
            }
            if (items.length > 0) {
              setActiveIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
            }
          } else if (e.key === 'Enter') {
            if (isOpen && activeIndex >= 0 && items[activeIndex]) {
              e.preventDefault();
              selectValue(items[activeIndex].name);
            }
          } else if (e.key === 'Escape') {
            if (isOpen || isEditing) {
              e.preventDefault();
              setIsOpen(false);
              setIsEditing(false);
              setQuery('');
            }
          } else if (e.key === 'Tab') {
            setIsOpen(false);
            setIsEditing(false);
            setQuery('');
          }
        }}
        className={`w-full text-xs py-2 pl-2.5 pr-11 rounded-lg border bg-white focus:ring-2 focus:ring-teal-600 focus:outline-none font-medium transition-colors truncate ${
          value !== 'ALL'
            ? 'border-teal-400 text-teal-900 bg-teal-50/20'
            : 'border-gray-300 text-gray-800 placeholder:text-gray-700'
        }`}
      />

      {/* Right controls: Clear button + Dropdown Chevron */}
      <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
        {(value !== 'ALL' || (isEditing && query)) && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear selected vendor"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            className="p-0.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            title="Show all vendors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle vendor dropdown"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (isOpen) {
              setIsOpen(false);
              setIsEditing(false);
              setQuery('');
            } else {
              setIsEditing(false);
              setQuery('');
              setIsOpen(true);
              inputRef.current?.focus();
            }
          }}
          className="p-0.5 rounded text-gray-500 hover:text-gray-800"
        >
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Dropdown Listbox */}
      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Vendors"
          className="absolute left-0 z-30 mt-1 w-full min-w-[260px] sm:w-[340px] max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl py-1 text-xs"
        >
          {items.length === 0 ? (
            <li className="px-3 py-3 text-center text-gray-500">
              No {entityLabel} matching <span className="font-semibold text-gray-700">"{trimmedQuery}"</span>
            </li>
          ) : (
            items.map((item, idx) => {
              const isSelected = item.name === value;
              const isHighlighted = idx === activeIndex;

              return (
                <li
                  key={item.name}
                  id={`${listboxId}-opt-${idx}`}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectValue(item.name)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 cursor-pointer transition-colors ${
                    isHighlighted
                      ? 'bg-teal-50 text-teal-900'
                      : isSelected
                        ? 'bg-teal-50/50 text-teal-800'
                        : 'text-gray-800 hover:bg-gray-50'
                  } ${item.kind === 'all' ? 'border-b border-gray-100 font-semibold' : ''}`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    ) : (
                      <span className="w-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {item.kind === 'all'
                        ? item.label
                        : renderHighlightedName(item.name, trimmedQuery)}
                    </span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="text-[11px] text-gray-400 font-medium tabular-nums shrink-0">
                      ({item.count.toLocaleString()})
                    </span>
                  )}
                </li>
              );
            })
          )}
          {!trimmedQuery && vendors.length > MAX_UNFILTERED_ITEMS && (
            <li className="px-3 py-1.5 text-[11px] text-center text-gray-400 border-t border-gray-100 bg-gray-50/70">
              Showing top {MAX_UNFILTERED_ITEMS} of {vendors.length.toLocaleString()} {entityLabel} — type to search all
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
