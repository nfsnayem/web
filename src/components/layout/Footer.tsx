'use client';

import type { ActiveModalType } from '../ui/QuoteModals';

const LEGAL_LINKS: Array<{
  id: Exclude<ActiveModalType, null | 'help' | 'login'>;
  label: string;
  ariaLabel: string;
}> = [
  { id: 'terms', label: 'Terms', ariaLabel: 'Terms of Service' },
  { id: 'privacy', label: 'Privacy', ariaLabel: 'Privacy Policy' },
  { id: 'refunds', label: 'Refunds', ariaLabel: 'Refund and Revision Policy' },
  { id: 'security', label: 'Security', ariaLabel: 'Document Security Policy' },
];

export default function Footer({ pathname }: { pathname: string }) {
  const isQuotePage = pathname.startsWith('/quote');

  return (
    <footer className={isQuotePage ? 'w-full bg-[#f6f6f3]' : 'w-full bg-white'}>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#5a5a54]">
        <p suppressHydrationWarning className="tabular-nums">
          &copy; {new Date().getFullYear()} legaldocs.bd. All rights reserved.
        </p>

        <nav aria-label="Legal links" className="flex flex-wrap items-center gap-5">
          {LEGAL_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('open-modal', { detail: link.id }))
              }
              aria-label={link.ariaLabel}
              className="hover:text-[#1a1a1a] transition-colors whitespace-nowrap cursor-pointer"
            >
              {link.label}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}
