'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';

interface SearchableSelectorProps {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  titleAsPlaceholder?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
}

export default function SearchableSelector({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = 'Select...',
  titleAsPlaceholder = false,
  searchPlaceholder = 'Search...',
  emptyText = 'No matching option found',
}: SearchableSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return options;
    return options.filter((opt) => opt.toLowerCase().includes(trimmed));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [open]);

  const showFloatingPlaceholderOnly = titleAsPlaceholder && !value;

  return (
    <div ref={containerRef} className="flex-1 relative min-w-0">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full text-left rounded-lg border bg-white px-3.5 transition-colors cursor-pointer focus:outline-none ${
          showFloatingPlaceholderOnly ? 'h-[58px] flex items-center justify-between gap-2' : 'pt-2 pb-2'
        } ${
          open
            ? 'border-[#2e6eb5] ring-2 ring-[#2e6eb5]/15'
            : 'border-[#e2e2dc] hover:border-[#c9c9c2]'
        }`}
      >
        {showFloatingPlaceholderOnly ? (
          <>
            <span className="text-sm font-normal text-[#8c8c86] truncate">{label}</span>
            <ChevronsUpDown
              aria-hidden="true"
              className={`w-3.5 h-3.5 shrink-0 transition-colors duration-150 ${
                open ? 'text-[#2e6eb5]' : 'text-[#787872]'
              }`}
            />
          </>
        ) : (
          <>
            <span className="block text-sm text-[#787872] leading-tight truncate">{label}</span>
            <span className="mt-0.5 flex items-center justify-between gap-2">
              <span
                className={`text-sm font-medium truncate ${
                  value ? 'text-[#1a1a1a]' : 'text-[#8c8c86]'
                }`}
              >
                {value || placeholder}
              </span>
              <ChevronsUpDown
                aria-hidden="true"
                className={`w-3.5 h-3.5 shrink-0 transition-colors duration-150 ${
                  open ? 'text-[#2e6eb5]' : 'text-[#787872]'
                }`}
              />
            </span>
          </>
        )}
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 z-30 mt-1.5 min-w-[200px] rounded-xl border border-[#e2e2dc] bg-white shadow-lg overflow-hidden"
        >
          <div className="flex items-center gap-2 border-b border-[#eeeeea] px-3 py-2 bg-[#fafaf8]">
            <Search aria-hidden="true" className="w-3.5 h-3.5 text-[#8c8c86] shrink-0" />
            <label htmlFor={`${id}-search`} className="sr-only">
              {searchPlaceholder}
            </label>
            <input
              id={`${id}-search`}
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={`Clear ${label} search`}
                className="text-[#8c8c86] hover:text-[#1a1a1a] cursor-pointer"
              >
                <X aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3.5 py-4 text-center text-sm text-[#787872]">
                {emptyText}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt === value;
                return (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#f0f5fb] text-[#2e6eb5] font-medium'
                        : 'text-[#1a1a1a] hover:bg-[#f6f6f3]'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#2e6eb5] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
