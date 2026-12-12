'use client';

import React, { useEffect, useMemo, useRef, useState, type SubmitEvent } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Info,
  Trash2,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import PhoneInput, {
  type Country,
  getCountryCallingCode,
  isValidPhoneNumber,
} from 'react-phone-number-input';
import flags from 'react-phone-number-input/flags';
import locationData from 'bangladesh-districts-upazilas';

const {
  getAllDistricts,
  getAllDivisions,
  getAllUpazilas,
  getDistrictsByDivision,
  getUpazilasByDistrict,
} = locationData;
import RichNotesEditor from './RichNotesEditor';
import LanguageSelector from './LanguageSelector';
import SearchableSelector from './SearchableSelector';
import PhoneCountrySelector from './PhoneCountrySelector';

const PhoneCallingCodeContext = React.createContext('+880');

const PhoneTextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function PhoneTextInput({ className, value, ...props }, ref) {
  const callingCode = React.useContext(PhoneCallingCodeContext);
  const hasValue = Boolean(value);
  return (
    <div className="flex items-center flex-1 min-w-0 gap-1.5">
      <span
        className={`text-sm tabular-nums shrink-0 select-none transition-colors ${
          hasValue ? 'font-medium text-[#5a5a54]' : 'font-normal text-[#8c8c86]'
        }`}
      >
        {callingCode}
      </span>
      <input
        ref={ref}
        value={value}
        {...props}
        className={`${className || ''} w-full min-w-0 bg-transparent py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] tabular-nums outline-none`}
      />
    </div>
  );
});

type TranslationType = 'certified' | 'standard';

interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  estimatedPages: number;
  file: File;
}

const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function estimatePagesFromSize(bytes: number): number {
  return Math.max(1, Math.min(40, Math.round(bytes / (180 * 1024)) || 1));
}

export default function QuotePage({
  initialTranslationType = 'certified',
}: {
  initialTranslationType?: TranslationType;
} = {}) {
  const [translationType, setTranslationType] = useState<TranslationType>(initialTranslationType);
  const [sourceLanguage, setSourceLanguage] = useState('Bengali (Bangla)');
  const [targetLanguage, setTargetLanguage] = useState('English');

  useEffect(() => {
    const requestedType = new URLSearchParams(window.location.search).get('type');
    if (requestedType === 'standard') {
      setTranslationType('standard');
    } else if (requestedType === 'certified') {
      setTranslationType('certified');
    }
  }, []);

  const [uploadedFiles, setUploadedFiles] = useState<UploadedDocument[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [notarization, setNotarization] = useState(false);
  const [activeInfoTooltip, setActiveInfoTooltip] = useState<
    'notarization' | 'eApostille' | 'digitalCopy' | 'printedCopy' | null
  >(null);
  const [eApostille, setEApostille] = useState(false);
  const digitalCopy = true;
  const [printedCopy, setPrintedCopy] = useState(false);

  const [deliveryDivision, setDeliveryDivision] = useState('');
  const [deliveryDistrict, setDeliveryDistrict] = useState('');
  const [deliveryUpazila, setDeliveryUpazila] = useState('');
  const [deliveryStreet, setDeliveryStreet] = useState('');

  const divisions = useMemo(() => getAllDivisions(), []);
  const allDistricts = useMemo(() => getAllDistricts(), []);
  const allUpazilas = useMemo(() => getAllUpazilas(), []);
  const districts = useMemo(
    () => (deliveryDivision ? getDistrictsByDivision(deliveryDivision) : allDistricts),
    [deliveryDivision, allDistricts]
  );
  const upazilas = useMemo(() => {
    if (deliveryDistrict) return getUpazilasByDistrict(deliveryDistrict);
    if (deliveryDivision) return allUpazilas.filter((u) => u.division === deliveryDivision);
    return allUpazilas;
  }, [deliveryDistrict, deliveryDivision, allUpazilas]);

  const [specialNotes, setSpecialNotes] = useState('');

  const [fullName, setFullName] = useState('');
  const [phoneCountry, setPhoneCountry] = useState<Country>('BD');
  const [phoneValue, setPhoneValue] = useState<string | undefined>(undefined);
  const [email, setEmail] = useState('');

  const [formErrors, setFormErrors] = useState<{
    delivery?: string;
    deliveryAddress?: string;
    fullName?: string;
    phone?: string;
    email?: string;
    submit?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedQuoteId, setSubmittedQuoteId] = useState<string | null>(null);
  const [submittedDelivery, setSubmittedDelivery] = useState<{
    recipientEmail: string;
    email: 'sent' | 'not_configured' | 'failed';
    emailError?: string;
  } | null>(null);

  const handleSwapLanguages = () => {
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
  };

  const processFiles = (fileList: FileList) => {
    setUploadError('');
    const nextFiles: UploadedDocument[] = [];
    const oversized: string[] = [];

    Array.from(fileList).forEach((file) => {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        oversized.push(file.name);
        return;
      }
      nextFiles.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        size: file.size,
        type: file.type || 'Document',
        estimatedPages: estimatePagesFromSize(file.size),
        file,
      });
    });

    if (oversized.length > 0) {
      setUploadError(`Skipped files exceeding 100 MB limit: ${oversized.join(', ')}`);
    }

    if (nextFiles.length > 0) {
      setUploadedFiles((prev) => [...prev, ...nextFiles]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();

    const errors: {
      delivery?: string;
      deliveryAddress?: string;
      fullName?: string;
      phone?: string;
      email?: string;
    } = {};
    if (!digitalCopy && !printedCopy) {
      errors.delivery = 'Please select at least one delivery option.';
    }
    if (
      printedCopy &&
      (!deliveryDivision || !deliveryDistrict || !deliveryUpazila || !deliveryStreet.trim())
    ) {
      errors.deliveryAddress =
        'Please complete Division, District, Upazila / Thana, and street address for courier delivery.';
    }
    if (!fullName.trim()) {
      errors.fullName = 'Please enter your full name.';
    }
    if (!phoneValue || !isValidPhoneNumber(phoneValue)) {
      errors.phone = 'Please enter a valid phone number.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

    try {
      const payload = new FormData();
      payload.append('translationType', translationType);
      payload.append('sourceLanguage', sourceLanguage);
      payload.append('targetLanguage', targetLanguage);
      payload.append('notarization', String(translationType === 'certified' || notarization));
      payload.append('eApostille', String(eApostille));
      payload.append('digitalCopy', String(digitalCopy));
      payload.append('printedCopy', String(printedCopy));
      payload.append('deliveryDivision', deliveryDivision);
      payload.append('deliveryDistrict', deliveryDistrict);
      payload.append('deliveryUpazila', deliveryUpazila);
      payload.append('deliveryStreet', deliveryStreet.trim());
      payload.append('specialNotes', specialNotes);
      payload.append('fullName', fullName.trim());
      payload.append('phone', phoneValue || '');
      payload.append('email', email.trim());

      uploadedFiles.forEach((doc) => {
        payload.append('files', doc.file, doc.name);
      });

      const response = await fetch('/api/quote', {
        method: 'POST',
        body: payload,
      });
      const data = (await response.json()) as {
        quoteId?: string;
        recipientEmail?: string;
        delivery?: {
          email: 'sent' | 'not_configured' | 'failed';
          emailError?: string;
        };
        error?: string;
      };

      if (!response.ok || !data.quoteId) {
        setFormErrors({
          submit: data.error || 'Unable to submit your quote right now. Please try again.',
        });
        setIsSubmitting(false);
        return;
      }

      setSubmittedQuoteId(data.quoteId);
      setSubmittedDelivery(
        data.delivery
          ? {
              recipientEmail: data.recipientEmail || 'hello@legaldocs.bd',
              email: data.delivery.email,
              emailError: data.delivery.emailError,
            }
          : null
      );
    } catch {
      setFormErrors({
        submit: 'Network error while submitting your quote. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetQuote = () => {
    setSubmittedQuoteId(null);
    setSubmittedDelivery(null);
    setUploadedFiles([]);
    setSpecialNotes('');
    setDeliveryDivision('');
    setDeliveryDistrict('');
    setDeliveryUpazila('');
    setDeliveryStreet('');
  };

  const isNotarizationLocked = translationType === 'certified';
  const isNotarizationSelected = isNotarizationLocked || notarization;

  const selectedAddOns = [
    ...(isNotarizationSelected ? ['Notarization'] : []),
    ...(eApostille ? ['E-Apostille'] : []),
  ];

  const selectedDeliveryMethods = [
    ...(digitalCopy ? ['Digital Copy'] : []),
    ...(printedCopy ? ['Printed Copy'] : []),
  ];

  const deliveryMethodLabel =
    selectedDeliveryMethods.length > 0 ? selectedDeliveryMethods.join(' + ') : 'None selected';

  return (
    <section
      aria-labelledby="quote-page-heading"
      className="bg-white rounded-2xl border border-[#ecece6] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(380px,46.5%)] items-stretch"
    >
          {/* Left Column: Quote Request Form */}
          <div className="px-6 pt-12 pb-6">
            <div className="max-w-[520px] mx-auto">
              <AnimatePresence mode="wait" initial={false}>
                {submittedQuoteId ? (
                  <motion.div
                    key="submitted"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="py-6"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#eef5fc] text-[#2e6eb5] flex items-center justify-center mb-5">
                      <CheckCircle2 aria-hidden="true" className="w-6 h-6" />
                    </div>
                    <h1
                      id="quote-page-heading"
                      className="text-3xl sm:text-3xl font-medium tracking-[-0.02em] text-[#1a1a1a] font-display"
                    >
                      Quote Request Received
                    </h1>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5e5e58]">
                      Thank you, <span className="font-medium text-[#1a1a1a]">{fullName}</span>.
                      We&apos;ve logged your quote request{' '}
                      <span className="font-mono text-sm font-medium text-[#1a1a1a] tabular-nums">
                        {submittedQuoteId}
                      </span>{' '}
                      and will email a formal quote to{' '}
                      <span className="font-medium text-[#1a1a1a]">{email}</span> typically within
                      15 minutes.
                    </p>

                    <div className="mt-7 rounded-xl border border-[#e6e6e0] bg-[#fafaf8] p-5 space-y-3 text-sm">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#666660]">Translation Type</span>
                        <span className="font-medium text-[#1a1a1a]">
                          {translationType === 'certified'
                            ? 'Certified Translation'
                            : 'Standard Translation'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#666660]">Languages</span>
                        <span className="font-medium text-[#1a1a1a]">
                          {sourceLanguage} to {targetLanguage}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#666660]">Add-On Services</span>
                        <span className="font-medium text-[#1a1a1a] text-right">
                          {selectedAddOns.length > 0 ? selectedAddOns.join(', ') : 'None'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#666660]">Delivery Options</span>
                        <span className="font-medium text-[#1a1a1a] text-right">
                          {deliveryMethodLabel}
                        </span>
                      </div>
                      {printedCopy && (
                        <div className="flex items-start justify-between gap-4">
                          <span className="text-[#666660] shrink-0">Delivery Address</span>
                          <span className="font-medium text-[#1a1a1a] text-right">
                            {deliveryStreet}, {deliveryUpazila}, {deliveryDistrict},{' '}
                            {deliveryDivision}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#666660]">Phone</span>
                        <span className="font-medium text-[#1a1a1a] tabular-nums">
                          {phoneValue}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-[#666660]">Documents Uploaded</span>
                        <span className="font-medium text-[#1a1a1a] tabular-nums">
                          {uploadedFiles.length > 0
                            ? `${uploadedFiles.length} file${uploadedFiles.length === 1 ? '' : 's'}`
                            : 'Details provided in notes'}
                        </span>
                      </div>
                    </div>

                    {submittedDelivery && submittedDelivery.email !== 'sent' && (
                      <div className="mt-5 rounded-xl border border-[#e6e6e0] bg-[#fafaf8] p-4 text-sm leading-relaxed text-[#5e5e58] space-y-1.5">
                        {submittedDelivery.email === 'not_configured' && (
                          <p>
                            Email delivery to{' '}
                            <span className="font-medium text-[#1a1a1a]">
                              {submittedDelivery.recipientEmail}
                            </span>{' '}
                            requires the <code className="font-mono text-sm">RESEND_API_KEY</code> Worker secret.
                          </p>
                        )}
                        {submittedDelivery.email === 'failed' && (
                          <p className="text-[#b91c1c]">
                            Email delivery to {submittedDelivery.recipientEmail} failed
                            {submittedDelivery.emailError
                              ? `: ${submittedDelivery.emailError}`
                              : '—please verify your RESEND_API_KEY and RECIPIENT_EMAIL Worker settings.'}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleResetQuote}
                        className="rounded-full border border-[#dcdcd6] bg-white hover:bg-[#f6f6f3] px-6 py-2.5 text-sm font-medium text-[#1a1a1a] transition-colors cursor-pointer"
                      >
                        Submit another quote request
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.15 }}
                    onSubmit={handleSubmit}
                    noValidate
                  >
                    <h1
                      id="quote-page-heading"
                      className="text-3xl leading-[1.2] tracking-[-0.2px] font-medium text-[#1a1a1a] font-display text-balance"
                    >
                      Request a Translation Quote
                    </h1>

                    {/* 1. Translation Type */}
                    <section aria-labelledby="section-translation-type" className="mt-8">
                      <h2
                        id="section-translation-type"
                        className="text-xl leading-[1.3] tracking-[-0.2px] font-medium text-[#1a1a1a]"
                      >
                        Translation Type
                      </h2>
                      <p className="mt-1 text-sm text-[#6b6b65]">
                        Select the translation type that fits your purpose.
                      </p>

                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Certified Translation */}
                        <button
                          type="button"
                          onClick={() => setTranslationType('certified')}
                          aria-pressed={translationType === 'certified'}
                          className={`text-left rounded-xl p-4 transition-all cursor-pointer flex items-start gap-3 ${
                            translationType === 'certified'
                              ? 'border border-[#e2e2dc] bg-[#fafaf8]'
                              : 'border border-[#e2e2dc] hover:border-[#c9c9c2] bg-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-4 h-4 rounded-full shrink-0 flex items-center justify-center transition-colors ${
                              translationType === 'certified'
                                ? 'bg-[#222220]'
                                : 'border border-[#c9c9c2] bg-white'
                            }`}
                          >
                            {translationType === 'certified' && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </span>
                          <div>
                            <h3 className="text-base font-medium text-[#1a1a1a] leading-snug">
                              Certified Translation
                            </h3>
                            <p className="mt-1.5 text-sm leading-[1.45] text-[#6b6b65]">
                              Word-for-word document translation with certification letter for
                              official use.
                            </p>
                          </div>
                        </button>

                        {/* Standard Translation */}
                        <button
                          type="button"
                          onClick={() => setTranslationType('standard')}
                          aria-pressed={translationType === 'standard'}
                          className={`text-left rounded-xl p-4 transition-all cursor-pointer flex items-start gap-3 ${
                            translationType === 'standard'
                              ? 'border border-[#e2e2dc] bg-[#fafaf8]'
                              : 'border border-[#e2e2dc] hover:border-[#c9c9c2] bg-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-4 h-4 rounded-full shrink-0 flex items-center justify-center transition-colors ${
                              translationType === 'standard'
                                ? 'bg-[#222220]'
                                : 'border border-[#c9c9c2] bg-white'
                            }`}
                          >
                            {translationType === 'standard' && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </span>
                          <div>
                            <h3 className="text-base font-medium text-[#1a1a1a] leading-snug">
                              Standard Translation
                            </h3>
                            <p className="mt-1.5 text-sm leading-[1.45] text-[#6b6b65]">
                              Interpretive document translation delivered in an editable format for
                              business or personal use.
                            </p>
                          </div>
                        </button>
                      </div>
                    </section>

                    <hr className="my-8 border-[#eeeeea]" />

                    {/* 2. Languages */}
                    <section aria-labelledby="section-languages">
                      <h2
                        id="section-languages"
                        className="text-xl leading-[1.3] tracking-[-0.2px] font-medium text-[#1a1a1a]"
                      >
                        Languages
                      </h2>
                      <p className="mt-1 text-sm text-[#6b6b65]">
                        Choose your document language and the language you need it translated into.
                      </p>

                      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <LanguageSelector
                          id="source-language"
                          label="Source Language"
                          value={sourceLanguage}
                          onChange={setSourceLanguage}
                        />

                        {/* Swap Languages Button */}
                        <button
                          type="button"
                          onClick={handleSwapLanguages}
                          aria-label="Swap source and target languages"
                          title="Swap languages"
                          className="w-8 h-8 mx-auto rounded-md flex items-center justify-center text-[#555550] hover:text-[#1a1a1a] hover:bg-[#f4f4f0] transition-colors shrink-0 cursor-pointer"
                        >
                          <ArrowLeftRight aria-hidden="true" className="w-3.5 h-3.5" />
                        </button>

                        <LanguageSelector
                          id="target-language"
                          label="Target Language"
                          value={targetLanguage}
                          onChange={setTargetLanguage}
                        />
                      </div>
                    </section>

                    <hr className="my-8 border-[#eeeeea]" />

                    {/* 3. Upload Documents */}
                    <section aria-labelledby="section-upload-documents">
                      <h2
                        id="section-upload-documents"
                        className="text-xl leading-[1.3] tracking-[-0.2px] font-medium text-[#1a1a1a]"
                      >
                        Upload Documents
                      </h2>
                      <p className="mt-1 text-sm text-[#6b6b65]">
                        Upload your files to get exact pricing and an estimated delivery time.
                      </p>

                      <div className="mt-4 rounded-xl border border-[#e2e2dc] p-3.5 bg-white">
                        <label htmlFor="quote-file-upload" className="sr-only">
                          Upload documents for translation
                        </label>
                        <input
                          id="quote-file-upload"
                          ref={fileInputRef}
                          type="file"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              processFiles(e.target.files);
                              e.target.value = '';
                            }
                          }}
                        />
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label="Upload documents for translation"
                          onClick={() => fileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={(e) => {
                            e.preventDefault();
                            setIsDragging(false);
                          }}
                          onDrop={handleDrop}
                          className={`rounded-lg border border-dashed py-9 px-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                            isDragging
                              ? 'border-[#2e6eb5] bg-[#f4f8fd]'
                              : 'border-[#d6d6d0] hover:border-[#b9b9b2] hover:bg-[#fafaf8]'
                          }`}
                        >
                          <Upload aria-hidden="true" className="w-5 h-5 text-[#a0a09a] mb-3" strokeWidth={1.75} />
                          <p className="text-base">
                            <span className="text-[#2e6eb5] font-medium">Click to upload</span>{' '}
                            <span className="text-[#4a4a46]">or drag and drop</span>
                          </p>
                          <p className="mt-1 text-sm text-[#787872]">
                            PDF, Word, images, and more – Max 100 MB per file
                          </p>
                        </div>

                        {uploadError && (
                          <p className="mt-2.5 text-sm text-[#b91c1c]">{uploadError}</p>
                        )}

                        {uploadedFiles.length > 0 && (
                          <ul className="mt-3 divide-y divide-[#eeeeea] border-t border-[#eeeeea]">
                            {uploadedFiles.map((file) => (
                              <li
                                key={file.id}
                                className="py-2.5 flex items-center justify-between gap-3 text-sm"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <FileText aria-hidden="true" className="w-4 h-4 text-[#2e6eb5] shrink-0" />
                                  <span className="truncate font-medium text-[#1a1a1a]">
                                    {file.name}
                                  </span>
                                  <span className="text-sm text-[#787872] shrink-0 tabular-nums">
                                    {formatBytes(file.size)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFile(file.id)}
                                  aria-label={`Remove ${file.name}`}
                                  className="p-1 rounded text-[#787872] hover:text-[#1a1a1a] hover:bg-[#f4f4f0] transition-colors shrink-0 cursor-pointer"
                                >
                                  <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </section>

                    <hr className="my-8 border-[#eeeeea]" />

                    {/* 4. Add-On Services */}
                    <section aria-labelledby="section-addon-services">
                      <h2
                        id="section-addon-services"
                        className="text-xl leading-[1.3] tracking-[-0.2px] font-medium text-[#1a1a1a]"
                      >
                        Add-On Services
                      </h2>
                      <p className="mt-1 text-sm text-[#6b6b65]">
                        Select optional authentication services for your translation.
                      </p>

                      <div className="mt-4 space-y-3">
                          {/* Notarization */}
                          <div
                            aria-disabled={isNotarizationLocked}
                            className={`rounded-xl border p-4 flex items-start gap-3 transition-colors ${
                              isNotarizationLocked
                                ? 'border-[#e2e2dc] bg-[#fafaf8] cursor-not-allowed'
                                : isNotarizationSelected
                                  ? 'border-[#e2e2dc] bg-[#fafaf8]'
                                  : 'border-[#e2e2dc] hover:border-[#c9c9c2] bg-white'
                            }`}
                          >
                            <label
                              htmlFor="addon-notarization"
                              className={`mt-0.5 flex items-center shrink-0 ${
                                isNotarizationLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                              }`}
                            >
                              <input
                                id="addon-notarization"
                                type="checkbox"
                                checked={isNotarizationSelected}
                                disabled={isNotarizationLocked}
                                onChange={(e) => {
                                  if (!isNotarizationLocked) {
                                    setNotarization(e.target.checked);
                                  }
                                }}
                                className="sr-only"
                              />
                              <span
                                className={`w-4 h-4 rounded-[4px] border shrink-0 flex items-center justify-center transition-colors ${
                                  isNotarizationSelected
                                    ? isNotarizationLocked
                                      ? 'bg-[#4a4a46] border-[#4a4a46] text-white'
                                      : 'bg-[#2e6eb5] border-[#2e6eb5] text-white'
                                    : 'border-[#c9c9c2] bg-white'
                                }`}
                              >
                                {isNotarizationSelected && (
                                  <Check className="w-3 h-3" strokeWidth={2.75} />
                                )}
                              </span>
                            </label>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <label
                                  htmlFor="addon-notarization"
                                  className={`text-base font-medium text-[#1a1a1a] leading-snug ${
                                    isNotarizationLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                                  }`}
                                >
                                  Notarization
                                </label>
                                <div
                                  className="relative inline-flex items-center"
                                  onMouseEnter={() => setActiveInfoTooltip('notarization')}
                                  onMouseLeave={() =>
                                    setActiveInfoTooltip((prev) =>
                                      prev === 'notarization' ? null : prev
                                    )
                                  }
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'notarization' ? null : 'notarization'
                                      );
                                    }}
                                    onFocus={() => setActiveInfoTooltip('notarization')}
                                    onBlur={() =>
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'notarization' ? null : prev
                                      )
                                    }
                                    aria-label={
                                      isNotarizationLocked
                                        ? 'Required for Certified'
                                        : 'Notarized by government-registered lawyers'
                                    }
                                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#6b6b65] hover:text-[#1a1a1a] hover:bg-[#eeeeea] transition-colors cursor-pointer"
                                  >
                                    <Info aria-hidden="true" className="w-3.5 h-3.5" />
                                  </button>
                                  {activeInfoTooltip === 'notarization' && (
                                    <div
                                      role="tooltip"
                                      className="left-0 sm:left-1/2 sm:-translate-x-1/2 absolute bottom-full mb-1.5 z-20 w-max max-w-[230px] sm:max-w-none sm:whitespace-nowrap rounded-md bg-[#1a1a1a] px-2.5 py-1 text-sm font-medium text-white shadow-md pointer-events-none"
                                    >
                                      {isNotarizationLocked
                                        ? 'Required for Certified'
                                        : 'Notarized by government-registered lawyers'}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <label
                                htmlFor="addon-notarization"
                                className={`block mt-1 text-sm leading-[1.5] text-[#6b6b65] ${
                                  isNotarizationLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                                }`}
                              >
                                Notary stamp, signature, and tamper-evident certificate verifying
                                the legaldocs.bd authorized signer’s signature, valid nationwide.
                              </label>
                            </div>
                          </div>

                          {/* E-Apostille */}
                          <div
                            className={`rounded-xl border p-4 flex items-start gap-3 transition-colors ${
                              eApostille
                                ? 'border-[#e2e2dc] bg-[#fafaf8]'
                                : 'border-[#e2e2dc] hover:border-[#c9c9c2] bg-white'
                            }`}
                          >
                            <label
                              htmlFor="addon-e-apostille"
                              className="mt-0.5 flex items-center shrink-0 cursor-pointer"
                            >
                              <input
                                id="addon-e-apostille"
                                type="checkbox"
                                checked={eApostille}
                                onChange={(e) => setEApostille(e.target.checked)}
                                className="sr-only"
                              />
                              <span
                                className={`w-4 h-4 rounded-[4px] border shrink-0 flex items-center justify-center transition-colors ${
                                  eApostille
                                    ? 'bg-[#2e6eb5] border-[#2e6eb5] text-white'
                                    : 'border-[#c9c9c2] bg-white'
                                }`}
                              >
                                {eApostille && <Check className="w-3 h-3" strokeWidth={2.75} />}
                              </span>
                            </label>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <label
                                  htmlFor="addon-e-apostille"
                                  className="text-base font-medium text-[#1a1a1a] leading-snug cursor-pointer"
                                >
                                  E-Apostille
                                </label>
                                <div
                                  className="relative inline-flex items-center"
                                  onMouseEnter={() => setActiveInfoTooltip('eApostille')}
                                  onMouseLeave={() =>
                                    setActiveInfoTooltip((prev) =>
                                      prev === 'eApostille' ? null : prev
                                    )
                                  }
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'eApostille' ? null : 'eApostille'
                                      );
                                    }}
                                    onFocus={() => setActiveInfoTooltip('eApostille')}
                                    onBlur={() =>
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'eApostille' ? null : prev
                                      )
                                    }
                                    aria-label="Ministry of Foreign Affairs (MOFA)"
                                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#6b6b65] hover:text-[#1a1a1a] hover:bg-[#eeeeea] transition-colors cursor-pointer"
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                  </button>
                                  {activeInfoTooltip === 'eApostille' && (
                                    <div
                                      role="tooltip"
                                      className="absolute right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 bottom-full mb-1.5 z-20 w-max max-w-[230px] sm:max-w-none sm:whitespace-nowrap rounded-md bg-[#1a1a1a] px-2.5 py-1 text-sm font-medium text-white shadow-md pointer-events-none"
                                    >
                                      Ministry of Foreign Affairs (MOFA)
                                    </div>
                                  )}
                                </div>
                              </div>
                              <label
                                htmlFor="addon-e-apostille"
                                className="block mt-1 text-sm leading-[1.5] text-[#6b6b65] cursor-pointer"
                              >
                                An e-Apostille verifies the notarization on the Certificate of
                                Translation Accuracy for use in Hague Convention countries.
                              </label>
                            </div>
                          </div>
                      </div>
                    </section>

                    <hr className="my-8 border-[#eeeeea]" />

                    {/* 5. Delivery Options */}
                    <section aria-labelledby="section-delivery-options">
                      <h2
                        id="section-delivery-options"
                        className="text-xl leading-[1.3] tracking-[-0.2px] font-medium text-[#1a1a1a]"
                      >
                        Delivery Options
                      </h2>
                      <p className="mt-1 text-sm text-[#6b6b65]">
                        Choose how you want your completed translation delivered.
                      </p>

                      <div className="mt-4 space-y-3">
                          {/* Digital Copy (Always Required & Locked) */}
                          <div
                            aria-disabled={true}
                            className="rounded-xl border border-[#e2e2dc] bg-[#fafaf8] p-4 flex items-start gap-3 transition-colors cursor-not-allowed"
                          >
                            <label
                              htmlFor="delivery-digital-copy"
                              className="mt-0.5 flex items-center shrink-0 cursor-not-allowed"
                            >
                              <input
                                id="delivery-digital-copy"
                                type="checkbox"
                                checked={digitalCopy}
                                disabled={true}
                                readOnly
                                className="sr-only"
                              />
                              <span className="w-4 h-4 rounded-[4px] border border-[#4a4a46] bg-[#4a4a46] text-white shrink-0 flex items-center justify-center transition-colors">
                                <Check className="w-3 h-3" strokeWidth={2.75} />
                              </span>
                            </label>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <label
                                  htmlFor="delivery-digital-copy"
                                  className="text-base font-medium text-[#1a1a1a] leading-snug cursor-not-allowed"
                                >
                                  Digital Copy
                                </label>
                                <div
                                  className="relative inline-flex items-center"
                                  onMouseEnter={() => setActiveInfoTooltip('digitalCopy')}
                                  onMouseLeave={() =>
                                    setActiveInfoTooltip((prev) =>
                                      prev === 'digitalCopy' ? null : prev
                                    )
                                  }
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'digitalCopy' ? null : 'digitalCopy'
                                      );
                                    }}
                                    onFocus={() => setActiveInfoTooltip('digitalCopy')}
                                    onBlur={() =>
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'digitalCopy' ? null : prev
                                      )
                                    }
                                    aria-label="Free digital delivery within 24 hours."
                                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#6b6b65] hover:text-[#1a1a1a] hover:bg-[#eeeeea] transition-colors cursor-pointer"
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                  </button>
                                  {activeInfoTooltip === 'digitalCopy' && (
                                    <div
                                      role="tooltip"
                                      className="absolute right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 bottom-full mb-1.5 z-20 w-max max-w-[230px] sm:max-w-none sm:whitespace-nowrap rounded-md bg-[#1a1a1a] px-2.5 py-1 text-sm font-medium text-white shadow-md pointer-events-none"
                                    >
                                      Free digital delivery within 24 hours.
                                    </div>
                                  )}
                                </div>
                              </div>
                              <label
                                htmlFor="delivery-digital-copy"
                                className="block mt-1 text-sm leading-[1.5] text-[#6b6b65] cursor-not-allowed"
                              >
                                Delivered digitally via email or your preferred method.
                              </label>
                            </div>
                          </div>

                          {/* Printed Copy */}
                          <div
                            className={`rounded-xl border p-4 flex items-start gap-3 transition-colors ${
                              printedCopy
                                ? 'border-[#e2e2dc] bg-[#fafaf8]'
                                : 'border-[#e2e2dc] hover:border-[#c9c9c2] bg-white'
                            }`}
                          >
                            <label
                              htmlFor="delivery-printed-copy"
                              className="mt-0.5 flex items-center shrink-0 cursor-pointer"
                            >
                              <input
                                id="delivery-printed-copy"
                                type="checkbox"
                                checked={printedCopy}
                                onChange={(e) => {
                                  setPrintedCopy(e.target.checked);
                                  if (formErrors.delivery || formErrors.deliveryAddress) {
                                    setFormErrors((prev) => ({
                                      ...prev,
                                      delivery: undefined,
                                      deliveryAddress: undefined,
                                    }));
                                  }
                                }}
                                className="sr-only"
                              />
                              <span
                                className={`w-4 h-4 rounded-[4px] border shrink-0 flex items-center justify-center transition-colors ${
                                  printedCopy
                                    ? 'bg-[#2e6eb5] border-[#2e6eb5] text-white'
                                    : 'border-[#c9c9c2] bg-white'
                                }`}
                              >
                                {printedCopy && <Check className="w-3 h-3" strokeWidth={2.75} />}
                              </span>
                            </label>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <label
                                  htmlFor="delivery-printed-copy"
                                  className="text-base font-medium text-[#1a1a1a] leading-snug cursor-pointer"
                                >
                                  Printed Copy
                                </label>
                                <div
                                  className="relative inline-flex items-center"
                                  onMouseEnter={() => setActiveInfoTooltip('printedCopy')}
                                  onMouseLeave={() =>
                                    setActiveInfoTooltip((prev) =>
                                      prev === 'printedCopy' ? null : prev
                                    )
                                  }
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'printedCopy' ? null : 'printedCopy'
                                      );
                                    }}
                                    onFocus={() => setActiveInfoTooltip('printedCopy')}
                                    onBlur={() =>
                                      setActiveInfoTooltip((prev) =>
                                        prev === 'printedCopy' ? null : prev
                                      )
                                    }
                                    aria-label="A courier delivery fee applies. Delivery within 72 hours."
                                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#6b6b65] hover:text-[#1a1a1a] hover:bg-[#eeeeea] transition-colors cursor-pointer"
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                  </button>
                                  {activeInfoTooltip === 'printedCopy' && (
                                    <div
                                      role="tooltip"
                                      className="absolute right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 bottom-full mb-1.5 z-20 w-max max-w-[240px] sm:max-w-none sm:whitespace-nowrap rounded-md bg-[#1a1a1a] px-2.5 py-1 text-sm font-medium text-white shadow-md pointer-events-none"
                                    >
                                      A courier delivery fee applies. Delivery within 72 hours.
                                    </div>
                                  )}
                                </div>
                              </div>
                              <label
                                htmlFor="delivery-printed-copy"
                                className="block mt-1 text-sm leading-[1.5] text-[#6b6b65] cursor-pointer"
                              >
                                Printed, sealed, and delivered anywhere in Bangladesh via courier.
                              </label>
                            </div>
                          </div>
                        </div>

                        {printedCopy && (
                          <div className="mt-3 rounded-xl border border-[#e2e2dc] bg-[#fafaf8] p-4 space-y-3">
                            <h3 className="text-base font-medium text-[#1a1a1a]">
                              Delivery Address
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <SearchableSelector
                                id="delivery-division"
                                label="Division"
                                titleAsPlaceholder
                                value={deliveryDivision}
                                options={divisions.map((div) => div.name)}
                                searchPlaceholder="Search division..."
                                emptyText="No matching division"
                                onChange={(nextDiv) => {
                                  setDeliveryDivision(nextDiv);
                                  setDeliveryDistrict('');
                                  setDeliveryUpazila('');
                                  if (formErrors.deliveryAddress) {
                                    setFormErrors((prev) => ({
                                      ...prev,
                                      deliveryAddress: undefined,
                                    }));
                                  }
                                }}
                              />

                              <SearchableSelector
                                id="delivery-district"
                                label="District"
                                titleAsPlaceholder
                                value={deliveryDistrict}
                                options={districts.map((dist) => dist.name)}
                                searchPlaceholder="Search district..."
                                emptyText="No matching district"
                                onChange={(nextDist) => {
                                  setDeliveryDistrict(nextDist);
                                  const matchedDist = allDistricts.find((d) => d.name === nextDist);
                                  if (matchedDist && !deliveryDivision) {
                                    setDeliveryDivision(matchedDist.division);
                                  }
                                  setDeliveryUpazila('');
                                  if (formErrors.deliveryAddress) {
                                    setFormErrors((prev) => ({
                                      ...prev,
                                      deliveryAddress: undefined,
                                    }));
                                  }
                                }}
                              />

                              <SearchableSelector
                                id="delivery-upazila"
                                label="Upazila / Thana"
                                titleAsPlaceholder
                                value={deliveryUpazila}
                                options={upazilas.map((upz) => upz.name)}
                                searchPlaceholder="Search area..."
                                emptyText="No matching area"
                                onChange={(nextUpz) => {
                                  setDeliveryUpazila(nextUpz);
                                  const matchedUpz = allUpazilas.find((u) => u.name === nextUpz);
                                  if (matchedUpz) {
                                    if (!deliveryDistrict) setDeliveryDistrict(matchedUpz.district);
                                    if (!deliveryDivision) setDeliveryDivision(matchedUpz.division);
                                  }
                                  if (formErrors.deliveryAddress) {
                                    setFormErrors((prev) => ({
                                      ...prev,
                                      deliveryAddress: undefined,
                                    }));
                                  }
                                }}
                              />
                            </div>

                            <label htmlFor="delivery-street" className="sr-only">
                              Street address in Bangladesh
                            </label>
                            <input
                              id="delivery-street"
                              type="text"
                              value={deliveryStreet}
                              onChange={(e) => {
                                setDeliveryStreet(e.target.value);
                                if (formErrors.deliveryAddress) {
                                  setFormErrors((prev) => ({
                                    ...prev,
                                    deliveryAddress: undefined,
                                  }));
                                }
                              }}
                              placeholder="House, Road, Area / Sector, Postal Code"
                              className="w-full rounded-lg border border-[#e2e2dc] bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] transition-colors focus:outline-none focus:border-[#2e6eb5] focus:ring-2 focus:ring-[#2e6eb5]/15"
                            />

                            {formErrors.deliveryAddress && (
                              <p className="text-sm text-[#b91c1c]">
                                {formErrors.deliveryAddress}
                              </p>
                            )}
                          </div>
                        )}

                        {formErrors.delivery && (
                          <p className="mt-2 text-sm text-[#b91c1c]">{formErrors.delivery}</p>
                        )}
                    </section>

                    <hr className="my-8 border-[#eeeeea]" />

                    {/* 6. Contact Information */}
                    <section aria-labelledby="section-contact-info">
                      <h2
                        id="section-contact-info"
                        className="text-xl leading-[1.3] tracking-[-0.2px] font-medium text-[#1a1a1a]"
                      >
                        Contact Information
                      </h2>
                      <p className="mt-1 text-sm text-[#6b6b65]">
                        We&apos;ll send quote updates directly to your email.
                      </p>

                      <div className="mt-4 space-y-3">
                        {/* 1. Name */}
                        <div>
                          <label htmlFor="contact-full-name" className="sr-only">
                            Full name
                          </label>
                          <input
                            id="contact-full-name"
                            type="text"
                            value={fullName}
                            onChange={(e) => {
                              setFullName(e.target.value);
                              if (formErrors.fullName) {
                                setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                              }
                            }}
                            placeholder="Name"
                            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] transition-colors focus:outline-none focus:ring-2 ${
                              formErrors.fullName
                                ? 'border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/15'
                                : 'border-[#e2e2dc] focus:border-[#2e6eb5] focus:ring-[#2e6eb5]/15'
                            }`}
                          />
                          {formErrors.fullName && (
                            <p className="mt-1 text-sm text-[#b91c1c]">{formErrors.fullName}</p>
                          )}
                        </div>

                        {/* 2. Email */}
                        <div>
                          <label htmlFor="contact-email" className="sr-only">
                            Email address
                          </label>
                          <input
                            id="contact-email"
                            type="email"
                            value={email}
                            onChange={(e) => {
                              setEmail(e.target.value);
                              if (formErrors.email) {
                                setFormErrors((prev) => ({ ...prev, email: undefined }));
                              }
                            }}
                            placeholder="Email"
                            className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#1a1a1a] placeholder:text-[#8c8c86] transition-colors focus:outline-none focus:ring-2 ${
                              formErrors.email
                                ? 'border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/15'
                                : 'border-[#e2e2dc] focus:border-[#2e6eb5] focus:ring-[#2e6eb5]/15'
                            }`}
                          />
                          {formErrors.email && (
                            <p className="mt-1 text-sm text-[#b91c1c]">{formErrors.email}</p>
                          )}
                        </div>

                        {/* 3. Phone number (react-phone-number-input) */}
                        <div>
                          <label htmlFor="contact-phone" className="sr-only">
                            Phone number
                          </label>
                          <PhoneCallingCodeContext.Provider
                            value={`+${getCountryCallingCode(phoneCountry)}`}
                          >
                            <PhoneInput
                              id="contact-phone"
                              defaultCountry="BD"
                              locales="en"
                              flags={flags}
                              addInternationalOption={false}
                              countrySelectComponent={PhoneCountrySelector}
                              value={phoneValue}
                              onChange={(val) => {
                                setPhoneValue(val);
                                if (formErrors.phone) {
                                  setFormErrors((prev) => ({ ...prev, phone: undefined }));
                                }
                              }}
                              onCountryChange={(country) => {
                                if (country) setPhoneCountry(country);
                              }}
                              onBlur={() => {
                                if (phoneValue && !isValidPhoneNumber(phoneValue)) {
                                  setFormErrors((prev) => ({
                                    ...prev,
                                    phone:
                                      'Please enter a valid phone number for the selected country.',
                                  }));
                                }
                              }}
                              inputComponent={PhoneTextInput}
                              placeholder={phoneCountry === 'BD' ? '1729 724222' : 'Phone number'}
                              className={`quote-phone-input${
                                formErrors.phone ? ' quote-phone-input--error' : ''
                              }`}
                            />
                          </PhoneCallingCodeContext.Provider>
                          {formErrors.phone && (
                            <p className="mt-1 text-sm text-[#b91c1c]">{formErrors.phone}</p>
                          )}
                        </div>

                        {/* 4. Message */}
                        <div>
                          <RichNotesEditor
                            id="contact-message"
                            value={specialNotes}
                            onChange={setSpecialNotes}
                            placeholder="Add names, spelling preferences, formatting notes, or other important details."
                            ariaLabel="Message"
                          />
                        </div>
                      </div>
                    </section>

                    <hr className="my-7 border-[#eeeeea]" />

                    <div>
                      {formErrors.submit && (
                        <p className="mb-3 text-sm text-[#b91c1c]">{formErrors.submit}</p>
                      )}
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full rounded-full bg-[#2e6eb5] hover:bg-[#255b99] active:scale-[0.995] disabled:opacity-70 text-white font-medium py-3.5 px-6 text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <span>{isSubmitting ? 'Submitting quote...' : 'Submit your quote'}</span>
                        <ArrowRight aria-hidden="true" className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right Column: Full-height background with sticky inner content */}
          <div className="p-4 sm:p-5 lg:pl-0 flex">
            <aside
              aria-labelledby="quote-aside-heading"
              className="w-full rounded-xl bg-[#f6f6f3] px-6 py-9 sm:px-9 sm:py-10"
            >
              <div className="lg:sticky lg:top-10 w-full flex flex-col items-center">
                <div className="max-w-[360px] text-center">
                  <h2
                    id="quote-aside-heading"
                    className="text-xl leading-[1.3] font-medium text-[#1a1a1a] font-display text-balance"
                  >
                    Get a fast, personalized translation quote.
                  </h2>
                  <p className="mt-2.5 text-sm leading-[1.6] text-[#5e5e58]">
                    We&apos;ll review your documents and project details, then email a formal quote
                    with pricing and turnaround time, typically within 15 minutes. You can review the
                    quote before deciding whether to place an order.
                  </p>
                </div>

                {/* Quote Features (wrapped) */}
                <div className="mt-6 w-full max-w-[380px] flex flex-wrap items-center justify-center gap-2 text-[#1a1a1a]">
                  {[
                    'Free & no obligation',
                    'Personalized pricing',
                    'Estimated turnaround time',
                    '30-day pricing guarantee',
                    'Easy review & ordering',
                  ].map((feature) => (
                    <span
                      key={feature}
                      className="flex items-center gap-1.5 whitespace-nowrap bg-white rounded-[50rem] pt-[6px] pr-[10px] pb-[6px] pl-[8px] text-sm"
                    >
                      <Check aria-hidden="true" className="w-3.5 h-3.5 text-[#2e6eb5] shrink-0" strokeWidth={2.5} />
                      <span className="text-xs font-medium leading-none">{feature}</span>
                    </span>
                  ))}
                </div>

                {/* Private & Secure */}
                <div className="mt-8 w-full max-w-[360px] text-center">
                  <h3 className="text-base font-medium text-[#1a1a1a] font-display">
                    Private &amp; Secure
                  </h3>
                  <p className="mt-2 text-sm leading-[1.6] text-[#5e5e58]">
                    All data, including uploaded files, is encrypted and accessible only to essential
                    staff under strict confidentiality agreements.
                  </p>

                  <div className="mt-6 flex justify-center">
                    <img
                      src="/assets/aistudio/cart-trust_1d40007c.webp"
                      alt="American Translators Association, PCI DSS Compliant, and TLS Secure Shopping"
                      width={165}
                      height={43}
                      referrerPolicy="no-referrer"
                      className="w-[165px] h-[43px] object-contain"
                    />
                  </div>
                </div>
              </div>
            </aside>
          </div>
    </section>
  );
}
