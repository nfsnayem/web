'use client';

import { useState } from 'react';
import { ArrowLeft, Menu, X } from 'lucide-react';

const HOME_NAV_LINKS = [
  { href: '/#services', label: 'Services' },
  { href: '/#languages', label: 'Languages' },
  { href: '/#documents', label: 'Documents' },
];

interface HeaderProps {
  pathname: string;
}

export default function Header({ pathname }: HeaderProps) {
  const isQuotePage = pathname.startsWith('/quote');
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className={
        isQuotePage
          ? 'w-full bg-[#f6f6f3]'
          : 'sticky top-0 z-40 w-full bg-white/95 backdrop-blur-xs'
      }
    >
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-6 h-16 flex items-center justify-between gap-8">
        {/* Brand Wordmark */}
        <a
          href="/"
          aria-label="legaldocs.bd home"
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 select-none focus:outline-none group"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="currentColor"
            viewBox="0 0 256 256"
            aria-hidden="true"
            className="w-6 h-6 text-[#1a1a1a] shrink-0"
          >
            <path d="M247.15,212.42l-56-112a8,8,0,0,0-14.31,0l-21.71,43.43A88,88,0,0,1,108,126.93,103.65,103.65,0,0,0,135.69,64H160a8,8,0,0,0,0-16H104V32a8,8,0,0,0-16,0V48H32a8,8,0,0,0,0,16h87.63A87.76,87.76,0,0,1,96,116.35a87.74,87.74,0,0,1-19-31,8,8,0,1,0-15.08,5.34A103.63,103.63,0,0,0,84,127a87.55,87.55,0,0,1-52,17,8,8,0,0,0,0,16,103.46,103.46,0,0,0,64-22.08,104.18,104.18,0,0,0,51.44,21.31l-26.6,53.19a8,8,0,0,0,14.31,7.16L148.94,192h70.11l13.79,27.58A8,8,0,0,0,240,224a8,8,0,0,0,7.15-11.58ZM156.94,176,184,121.89,211.05,176Z" />
          </svg>
          <span className="inline-flex items-baseline text-xl text-[#1a1a1a] leading-none">
            <span className="font-sans font-normal tracking-[-0.02em]">legal</span>
            <span className="font-serif italic font-bold tracking-[-0.015em] pl-[1px] pr-[1.5px]">
              docs
            </span>
            <span className="font-sans font-normal tracking-[-0.01em] text-[#5a5a54]">
              .bd
            </span>
          </span>
        </a>

        {isQuotePage ? (
          <nav aria-label="Quote navigation" className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(new CustomEvent('open-modal', { detail: 'help' }))
              }
              aria-label="Open translation quote help"
              className="text-sm font-medium text-[#5a5a54] hover:text-[#1a1a1a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Help
            </button>

            <a
              href="/"
              aria-label="Back to home page"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e0e0da] bg-white px-3.5 py-1.5 text-sm font-medium text-[#1a1a1a] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:bg-[#fafaf8] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#5a5a54]" aria-hidden="true" />
              <span>Back</span>
            </a>
          </nav>
        ) : (
          <>
            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
              {HOME_NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-[#5a5a54] hover:text-[#1a1a1a] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href="/quote"
                aria-label="Get a translation quote"
                className="rounded-full bg-[#2e6eb5] hover:bg-[#255b99] px-5 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
              >
                Get a quote
              </a>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#e2e2dc] text-[#1a1a1a] hover:bg-[#fafaf8] transition-colors cursor-pointer"
              >
                {mobileOpen ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Menu className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {!isQuotePage && mobileOpen && (
        <div className="md:hidden border-t border-[#eeeeea] bg-white px-4 sm:px-5 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {HOME_NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#4a4a46] hover:text-[#1a1a1a] hover:bg-[#fafaf8] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
