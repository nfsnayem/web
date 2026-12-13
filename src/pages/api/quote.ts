import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { Resend } from 'resend';
import { buildQuoteEmailContent, type QuoteEmailAttachmentSummary } from '@/lib/email-template';

export const prerender = false;

const MAX_FILES = 10;
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const MAX_EMAIL_ATTACHMENT_TOTAL_BYTES = 20 * 1024 * 1024;
const REQUEST_BODY_LIMIT = 110 * 1024 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function stripHeaderBreaks(input: string): string {
  return input.replace(/[\r\n]+/g, ' ').trim();
}

function getStringField(formData: FormData, key: string, maxLength = 500): string {
  const raw = formData.get(key);
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLength);
}

function getBooleanField(formData: FormData, key: string): boolean {
  return formData.get(key) === 'true';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > REQUEST_BODY_LIMIT) {
      return Response.json({ error: 'Request payload is too large.' }, { status: 413 });
    }

    const formData = await request.formData();
    if (getStringField(formData, 'website', 200)) {
      return Response.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const translationType = getStringField(formData, 'translationType', 20);
    const sourceLanguage = getStringField(formData, 'sourceLanguage', 100);
    const targetLanguage = getStringField(formData, 'targetLanguage', 100);
    const notarization =
      translationType === 'certified' || getBooleanField(formData, 'notarization');
    const eApostille = getBooleanField(formData, 'eApostille');
    const digitalCopy = true;
    const printedCopy = getBooleanField(formData, 'printedCopy');

    const deliveryDivision = getStringField(formData, 'deliveryDivision', 100);
    const deliveryDistrict = getStringField(formData, 'deliveryDistrict', 100);
    const deliveryUpazila = getStringField(formData, 'deliveryUpazila', 100);
    const deliveryStreet = getStringField(formData, 'deliveryStreet', 300);
    const specialNotes = getStringField(formData, 'specialNotes', 10000);
    const fullName = stripHeaderBreaks(getStringField(formData, 'fullName', 150));
    const phone = stripHeaderBreaks(getStringField(formData, 'phone', 40));
    const email = stripHeaderBreaks(getStringField(formData, 'email', 254));

    if (translationType !== 'certified' && translationType !== 'standard') {
      return Response.json({ error: 'Invalid translation type.' }, { status: 400 });
    }
    if (!sourceLanguage || !targetLanguage) {
      return Response.json({ error: 'Source and target languages are required.' }, { status: 400 });
    }
    if (printedCopy && (!deliveryDivision || !deliveryDistrict || !deliveryUpazila || !deliveryStreet)) {
      return Response.json({ error: 'Please complete the full Bangladesh delivery address.' }, { status: 400 });
    }
    if (!fullName) {
      return Response.json({ error: 'Name is required.' }, { status: 400 });
    }
    if (!phone || !isValidPhoneNumber(phone)) {
      return Response.json({ error: 'A valid phone number is required.' }, { status: 400 });
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      return Response.json({ error: 'A valid email address is required.' }, { status: 400 });
    }

    const uploadedEntries = formData
      .getAll('files')
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    if (uploadedEntries.length > MAX_FILES) {
      return Response.json({ error: 'Maximum 10 files per quote request.' }, { status: 400 });
    }

    for (const file of uploadedEntries) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return Response.json({ error: 'One uploaded file exceeds the 100 MB limit.' }, { status: 413 });
      }
    }

    const localEnv = (import.meta as ImportMeta & {
      env: Record<string, string | undefined>;
    }).env;
    const resendApiKey = env.RESEND_API_KEY?.trim() || localEnv.RESEND_API_KEY?.trim();
    if (!resendApiKey) {
      console.error('Quote email service is not configured.');
      return Response.json(
        { error: 'Email service is not configured.', code: 'EMAIL_SERVICE_NOT_CONFIGURED' },
        { status: 500 }
      );
    }

    const recipientEmail =
      env.RECIPIENT_EMAIL?.trim() ||
      localEnv.RECIPIENT_EMAIL?.trim() ||
      'hello@legaldocs.bd';
    if (!EMAIL_REGEX.test(recipientEmail)) {
      console.error('Quote recipient email configuration is invalid.');
      return Response.json(
        { error: 'Email recipient is not configured correctly.', code: 'EMAIL_RECIPIENT_INVALID' },
        { status: 500 }
      );
    }

    const randomNum = Math.floor(10000 + Math.random() * 89999);
    const quoteId = `QT-${randomNum}`;
    const addOns = [
      ...(notarization ? ['Notarization'] : []),
      ...(eApostille ? ['E-Apostille'] : []),
    ];
    const deliveryOptions = [
      ...(digitalCopy ? ['Digital Copy'] : []),
      ...(printedCopy ? ['Printed Copy'] : []),
    ];

    const emailAttachments: { filename: string; content: string }[] = [];
    const fileSummaries: QuoteEmailAttachmentSummary[] = [];
    let attachedBytes = 0;

    for (const file of uploadedEntries) {
      const fitsInEmail = attachedBytes + file.size <= MAX_EMAIL_ATTACHMENT_TOTAL_BYTES;
      if (fitsInEmail) {
        emailAttachments.push({
          filename: stripHeaderBreaks(file.name) || 'document',
          content: arrayBufferToBase64(await file.arrayBuffer()),
        });
        attachedBytes += file.size;
      }
      fileSummaries.push({
        name: file.name,
        sizeLabel: formatFileSize(file.size),
        attached: fitsInEmail,
      });
    }

    const { subject, text, html } = buildQuoteEmailContent({
      quoteId,
      submittedAt: new Date(),
      fullName,
      email,
      phone,
      translationType,
      sourceLanguage,
      targetLanguage,
      addOns,
      deliveryOptions,
      printedCopy,
      deliveryAddress: printedCopy
        ? {
            street: deliveryStreet,
            upazila: deliveryUpazila,
            district: deliveryDistrict,
            division: deliveryDivision,
          }
        : null,
      files: fileSummaries,
      specialNotes,
    });

    let data: { id: string } | null;
    let error: { name: string; message: string } | null;
    try {
      const resend = new Resend(resendApiKey);
      const result = await resend.emails.send({
        from: 'LegalDocs.bd <noreply@legaldocs.bd>',
        to: [recipientEmail],
        replyTo: email,
        subject,
        text,
        html,
        attachments: emailAttachments,
      });
      data = result.data;
      error = result.error;
    } catch (sendError) {
      console.error('Resend transport failed:', sendError instanceof Error ? sendError.name : 'UnknownError');
      return Response.json(
        { error: 'Email delivery service is unavailable.', code: 'EMAIL_SERVICE_UNAVAILABLE' },
        { status: 502 }
      );
    }

    if (error) {
      console.error('Quote email rejected:', error.name, error.message);
      if (error.name === 'validation_error') {
        return Response.json({ error: 'The quote email request was invalid.' }, { status: 422 });
      }
      if (error.name === 'rate_limit_exceeded') {
        return Response.json({ error: 'Email service is temporarily unavailable.' }, { status: 502 });
      }
      return Response.json({ error: 'Unable to deliver the quote email.' }, { status: 502 });
    }

    if (!data?.id) {
      console.error('Quote email service returned no message identifier.');
      return Response.json({ error: 'Unable to deliver the quote email.' }, { status: 502 });
    }

    return Response.json({
      quoteId,
      recipientEmail,
      delivery: {
        email: 'sent',
      },
    });
  } catch (error) {
    console.error('Quote submission failed:', error instanceof Error ? error.name : 'UnknownError');
    return Response.json(
      { error: 'Unable to process the quote request.', code: 'QUOTE_REQUEST_FAILED' },
      { status: 500 }
    );
  }
};
