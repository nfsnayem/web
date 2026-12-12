export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'Do I need certified or standard translation?',
    answer:
      'Choose Certified Translation for official submissions such as embassies, VFS Global, universities, courts, banks, or MoFA e-Apostille. It includes a signed Certificate of Translation Accuracy and Notary Public attestation. Choose Standard Translation for editable DOCX files intended for business or personal reference.',
  },
  {
    question: 'How do I request a translation quote and place an order?',
    answer:
      'Visit our quote page, choose your translation type and language pair, upload your document scans or photos, and submit your contact details. You will receive a formal BDT quote by email typically within 15 minutes with clear pricing and turnaround before any payment is requested.',
  },
  {
    question: 'How much do translation services cost in BDT?',
    answer:
      'Standard Translation starts at ৳250 per page and Certified Translation with notarization starts at ৳650 per page, depending on document density and language pair. You receive an exact BDT breakdown in your personalized quote with zero hidden fees.',
  },
  {
    question: 'How quickly can I get my documents translated?',
    answer:
      'Every order includes Digital Copy delivery via email within 24 hours for standard personal and academic files. If you also request a Printed Copy, sealed hardcopies are dispatched via nationwide courier and delivered within 72 hours.',
  },
  {
    question: 'Are your certified translations accepted by embassies and MoFA?',
    answer:
      'Yes. All certified translations follow official formatting standards, include our authorized translator certification letter and Notary Public true-copy attestation, and are accepted by embassies, VFS Global, IRCC, UKVI, USCIS, universities, and MoFA Bangladesh.',
  },
  {
    question: 'Do I need notarization or an e-Apostille?',
    answer:
      'Notarization is automatically included with Certified Translation and required by most embassies and foreign institutions. Add E-Apostille assistance if your documents will be submitted in Hague Convention member countries and require Ministry of Foreign Affairs (MOFA) authentication.',
  },
  {
    question: 'What files will I receive when my translation is ready?',
    answer:
      'You receive a high-resolution, print-ready PDF Digital Copy (with signed certification and notary stamps for certified orders) directly to your email. If you select Printed Copy, we also courier the stamped hardcopy packet to your Bangladesh address.',
  },
];
