'use client';

import { useState, type SubmitEvent } from 'react';
import { X, CheckCircle2, HelpCircle, ShieldCheck, Lock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export type ActiveModalType =
  | null
  | 'help'
  | 'login'
  | 'terms'
  | 'privacy'
  | 'refunds'
  | 'security';

interface QuoteModalsProps {
  activeModal: ActiveModalType;
  onClose: () => void;
  onLoginSuccess: (email: string, name: string) => void;
}

const LEGAL_CONTENT: Record<
  'terms' | 'privacy' | 'refunds' | 'security',
  { title: string; summary: string; points: string[] }
> = {
  terms: {
    title: 'Terms of Service',
    summary:
      'Quotes are prepared without obligation and remain valid for 30 days from delivery. Work begins only after you review and approve your quote.',
    points: [
      'Certified translations include a signed Certificate of Translation Accuracy on company letterhead.',
      'Standard translations are delivered in an editable format matching your source structure where possible.',
      'Turnaround estimates reflect business hours and begin once quote approval and payment are confirmed.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    summary:
      'Your uploaded documents and contact details are used solely to evaluate your project, prepare an accurate quote, and complete approved translations.',
    points: [
      'Files are never shared with third-party advertisers or used for public model training.',
      'Only vetted linguists bound by strict non-disclosure agreements may access project files.',
      'You may request permanent file deletion at any time after quote review or order completion.',
    ],
  },
  refunds: {
    title: 'Refund & Revision Guarantee',
    summary:
      'We stand behind the accuracy and acceptance of every translation delivered through our platform.',
    points: [
      'Free revisions are included for any formatting, spelling, or terminology adjustments.',
      'Certified translations carry an acceptance guarantee for official government and institutional submissions.',
      'Orders canceled prior to translator assignment receive a full refund.',
    ],
  },
  security: {
    title: 'Document Security',
    summary:
      'All document transfers and storage are protected with end-to-end TLS encryption in transit and AES-256 encryption at rest.',
    points: [
      'Strict role-based access controls limit document visibility to assigned project personnel.',
      'Automated malware scanning verifies every uploaded PDF, Word document, and image file.',
      'Optional NDA execution is available prior to file review upon request in Special Instructions.',
    ],
  },
};

export default function QuoteModals({
  activeModal,
  onClose,
  onLoginSuccess,
}: QuoteModalsProps) {
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const handleLoginSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginEmail.includes('@')) {
      setLoginError('Please enter a valid email address.');
      return;
    }
    if (loginPassword.length < 4) {
      setLoginError('Please enter your password.');
      return;
    }
    setLoginError('');
    const derivedName = loginEmail
      .split('@')[0]
      .replace(/[._-]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    onLoginSuccess(loginEmail.trim(), derivedName);
    setLoginPassword('');
    onClose();
  };

  return (
    <AnimatePresence>
      {activeModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.985 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-2xl bg-white border border-[#e6e6e0] p-6 shadow-xl"
          >
            {activeModal === 'help' && (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#f0f5fb] flex items-center justify-center text-[#2e6eb5]">
                      <HelpCircle aria-hidden="true" className="w-4 h-4" />
                    </div>
                    <h2 id="quote-modal-title" className="text-lg font-semibold text-[#1a1a1a]">
                      Translation Quote Help
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close help modal"
                    className="p-1.5 rounded-lg text-[#73736e] hover:text-[#1a1a1a] hover:bg-[#f5f5f2] transition-colors cursor-pointer"
                  >
                    <X aria-hidden="true" className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#4f4f4a]">
                  <div className="rounded-xl border border-[#ecece6] p-3.5 bg-[#fafaf8]">
                    <p className="font-medium text-[#1a1a1a]">Certified vs. Standard Translation</p>
                    <p className="mt-1 text-[#666660]">
                      Choose <strong>Certified</strong> for official submissions (USCIS, courts,
                      universities, banks) requiring a signed certification letter. Choose{' '}
                      <strong>Standard</strong> for business, marketing, or personal documents
                      delivered in an editable format.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#ecece6] p-3.5 bg-[#fafaf8]">
                    <p className="font-medium text-[#1a1a1a]">How Quote Pricing Works</p>
                    <p className="mt-1 text-[#666660]">
                      Our project managers review uploaded files and send a formal quote with exact
                      pricing and turnaround within ~15 minutes. No payment is required to submit a
                      quote request.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#ecece6] p-3.5 bg-[#fafaf8]">
                    <p className="font-medium text-[#1a1a1a]">Supported File Formats</p>
                    <p className="mt-1 text-[#666660]">
                      PDF, DOCX, XLSX, PPTX, JPG, PNG, TXT, RTF, and scanned documents up to 100 MB
                      per file.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-5 w-full rounded-full bg-[#2e6eb5] hover:bg-[#255b99] text-white text-sm font-medium py-2.5 transition-colors cursor-pointer"
                >
                  Got it
                </button>
              </div>
            )}

            {activeModal === 'login' && (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#f0f5fb] flex items-center justify-center text-[#2e6eb5]">
                      <Lock aria-hidden="true" className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 id="quote-modal-title" className="text-lg font-semibold text-[#1a1a1a]">
                        Log in to legaldocs.bd
                      </h2>
                      <p className="text-sm text-[#73736e]">
                        Pre-fill your contact details and track quotes.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close login modal"
                    className="p-1.5 rounded-lg text-[#73736e] hover:text-[#1a1a1a] hover:bg-[#f5f5f2] transition-colors cursor-pointer"
                  >
                    <X aria-hidden="true" className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleLoginSubmit} className="mt-5 space-y-3.5">
                  <div>
                    <label
                      htmlFor="quote-login-email"
                      className="block text-sm font-medium text-[#4f4f4a] mb-1"
                    >
                      Email address
                    </label>
                    <input
                      id="quote-login-email"
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-lg border border-[#e2e2dc] px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] focus:outline-none focus:border-[#2e6eb5] focus:ring-2 focus:ring-[#2e6eb5]/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quote-login-password"
                      className="block text-sm font-medium text-[#4f4f4a] mb-1"
                    >
                      Password
                    </label>
                    <input
                      id="quote-login-password"
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg border border-[#e2e2dc] px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] focus:outline-none focus:border-[#2e6eb5] focus:ring-2 focus:ring-[#2e6eb5]/15"
                    />
                  </div>

                  {loginError && (
                    <p className="text-sm text-[#b91c1c]">{loginError}</p>
                  )}

                  <button
                    type="submit"
                    className="mt-1 w-full rounded-full bg-[#2e6eb5] hover:bg-[#255b99] text-white text-sm font-medium py-2.5 transition-colors cursor-pointer"
                  >
                    Sign in
                  </button>
                </form>
              </div>
            )}

            {(activeModal === 'terms' ||
              activeModal === 'privacy' ||
              activeModal === 'refunds' ||
              activeModal === 'security') && (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#f0f5fb] flex items-center justify-center text-[#2e6eb5]">
                      <ShieldCheck aria-hidden="true" className="w-4 h-4" />
                    </div>
                    <h2 id="quote-modal-title" className="text-lg font-semibold text-[#1a1a1a]">
                      {LEGAL_CONTENT[activeModal].title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="p-1.5 rounded-lg text-[#73736e] hover:text-[#1a1a1a] hover:bg-[#f5f5f2] transition-colors cursor-pointer"
                  >
                    <X aria-hidden="true" className="w-4 h-4" />
                  </button>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#4f4f4a]">
                  {LEGAL_CONTENT[activeModal].summary}
                </p>

                <ul className="mt-4 space-y-2.5">
                  {LEGAL_CONTENT[activeModal].points.map((point, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[#5e5e58]"
                    >
                      <CheckCircle2 aria-hidden="true" className="w-4 h-4 text-[#2e6eb5] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 w-full rounded-full bg-[#1a1a1a] hover:bg-[#333330] text-white text-sm font-medium py-2.5 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
