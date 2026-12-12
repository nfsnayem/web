'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Search, X } from 'lucide-react';
import { type Country, getCountryCallingCode } from 'react-phone-number-input';

export interface PhoneCountryOption {
  value?: Country;
  label: string;
  divider?: boolean;
}

export interface PhoneCountrySelectorProps {
  name?: string;
  value?: Country;
  onChange: (value?: Country) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  options: PhoneCountryOption[];
  iconComponent: React.ComponentType<{
    country?: Country;
    label: string;
    aspectRatio?: number;
  }>;
  disabled?: boolean;
  readOnly?: boolean;
  'aria-label'?: string;
}

function getSafeCallingCode(country?: Country): string {
  if (!country) return '';
  try {
    return `+${getCountryCallingCode(country)}`;
  } catch {
    return '';
  }
}

export default function PhoneCountrySelector({
  value,
  onChange,
  onFocus,
  onBlur,
  options,
  iconComponent: Icon,
  disabled,
  readOnly,
  'aria-label': ariaLabel = 'Country',
}: PhoneCountrySelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isDisabled = Boolean(disabled || readOnly);

  const selectableOptions = useMemo(
    () =>
      options
        .filter((opt) => !opt.divider && Boolean(opt.value))
        .map((opt) => ({
          ...opt,
          callingCode: getSafeCallingCode(opt.value),
        })),
    [options]
  );

  const selectedOption = useMemo(
    () =>
      selectableOptions.find((opt) => (opt.value ?? undefined) === (value ?? undefined)) ?? {
        value,
        label: 'International',
        callingCode: getSafeCallingCode(value),
      },
    [selectableOptions, value]
  );

  const filteredOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return selectableOptions;
    const normalized = trimmed.replace(/^\+/, '');
    return selectableOptions.filter((opt) => {
      const labelMatch = opt.label.toLowerCase().includes(trimmed);
      const codeMatch = opt.value ? opt.value.toLowerCase().includes(trimmed) : false;
      const dialMatch = opt.callingCode
        ? opt.callingCode.toLowerCase().includes(trimmed) ||
          opt.callingCode.slice(1).includes(normalized)
        : false;
      return labelMatch || codeMatch || dialMatch;
    });
  }, [selectableOptions, query]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
        onBlur?.();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
        onBlur?.();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onBlur]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [open]);

  return (
    <div ref={containerRef} className="PhoneInputCountry static flex items-center shrink-0">
      <button
        type="button"
        disabled={isDisabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (isDisabled) return;
          setOpen((prev) => {
            const next = !prev;
            if (next) {
              onFocus?.();
            } else {
              setQuery('');
              onBlur?.();
            }
            return next;
          });
        }}
        className={`flex items-center gap-1.5 py-2 focus:outline-none ${
          isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
        }`}
      >
        <Icon country={value} label={selectedOption.label} />
        <ChevronsUpDown
          aria-hidden="true"
          className={`w-3.5 h-3.5 shrink-0 transition-colors duration-150 ${
            open ? 'text-[#2e6eb5]' : 'text-[#787872]'
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-full z-30 mt-1.5 min-w-[200px] rounded-xl border border-[#e2e2dc] bg-white shadow-lg overflow-hidden"
        >
          <div className="flex items-center gap-2 border-b border-[#eeeeea] px-3 py-2 bg-[#fafaf8]">
            <Search aria-hidden="true" className="w-3.5 h-3.5 text-[#8c8c86] shrink-0" />
            <label htmlFor="phone-country-search" className="sr-only">
              Search countries
            </label>
            <input
              id="phone-country-search"
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search countries..."
              className="w-full bg-transparent text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear country search"
                className="text-[#8c8c86] hover:text-[#1a1a1a] cursor-pointer"
              >
                <X aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3.5 py-4 text-center text-sm text-[#787872]">
                No matching country found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = (opt.value ?? undefined) === (value ?? undefined);
                const key = opt.value || 'ZZ';
                return (
                  <button
                    key={key}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      setQuery('');
                      onBlur?.();
                    }}
                    className={`w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#f0f5fb] text-[#2e6eb5] font-medium'
                        : 'text-[#1a1a1a] hover:bg-[#f6f6f3]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon country={opt.value} label={opt.label} />
                      <span className="truncate">{opt.label}</span>
                      {opt.callingCode && (
                        <span
                          className={`text-sm tabular-nums shrink-0 ${
                            isSelected ? 'text-[#2e6eb5]/80' : 'text-[#787872]'
                          }`}
                        >
                          {opt.callingCode}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#2e6eb5] shrink-0" />}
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
