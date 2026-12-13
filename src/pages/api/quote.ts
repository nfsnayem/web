import type { APIRoute } from 'astro';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { env as workerEnv } from 'cloudflare:workers';

export const prerender = false;
import { buildQuoteEmailContent, type QuoteEmailAttachmentSummary } from '@/lib/email-template';

const MAX_FILES = 10;
const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const MAX_EMAIL_ATTACHMENT_TOTAL_BYTES = 20 * 1024 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type DeliveryChannelStatus = 'sent' | 'not_configured' | 'failed';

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

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const runtimeEnv = locals.runtime?.env as {
      RECIPIENT_EMAIL?: string;
      RESEND_API_KEY?: string;
    };
    const env = runtimeEnv?.RECIPIENT_EMAIL !== undefined ||
      runtimeEnv?.RESEND_API_KEY !== undefined
      ? runtimeEnv
      : workerEnv as {
          RECIPIENT_EMAIL?: string;
          RESEND_API_KEY?: string;
        };
    const formData = await request.formData();

    const translationType = getStringField(formData, 'translationType', 20);
    const sourceLanguage = getStringField(formData, 'sourceLanguage', 100);
    const targetLanguage = getStringField(formData, 'targetLanguage', 100);
    const notarization =
      translationType === 'certified' || getBooleanField(formData, 'notarization');
    const eApostille = getBooleanField(formData, 'eApostille');
    // Digital Copy is always required for both Certified and Standard translation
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
      return Response.json(
        { error: 'Source and target languages are required.' },
        { status: 400 }
      );
    }
    if (
      printedCopy &&
      (!deliveryDivision || !deliveryDistrict || !deliveryUpazila || !deliveryStreet)
    ) {
      return Response.json(
        { error: 'Please complete the full Bangladesh delivery address.' },
        { status: 400 }
      );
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
      return Response.json(
        { error: `Maximum ${MAX_FILES} files per quote request.` },
        { status: 400 }
      );
    }

    for (const file of uploadedEntries) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return Response.json(
          { error: `File "${file.name}" exceeds the 100 MB limit.` },
          { status: 400 }
        );
      }
    }

    const randomNum = Math.floor(10000 + Math.random() * 89999);
    const quoteId = `QT-${randomNum}`;
    const recipientEmail = (env.RECIPIENT_EMAIL || 'hello@legaldocs.bd').trim();

    const addOns = [
      ...(notarization ? ['Notarization'] : []),
      ...(eApostille ? ['E-Apostille'] : []),
    ];
    const deliveryOptions = [
      ...(digitalCopy ? ['Digital Copy'] : []),
      ...(printedCopy ? ['Printed Copy'] : []),
    ];

    // Prepare attachments within email size budget (20 MB total)
    const emailAttachments: { filename: string; content: string }[] = [];
    const fileSummaries: QuoteEmailAttachmentSummary[] = [];
    let attachedBytes = 0;

    for (const file of uploadedEntries) {
      const fitsInEmail = attachedBytes + file.size <= MAX_EMAIL_ATTACHMENT_TOTAL_BYTES;
      if (fitsInEmail) {
        const base64Content = arrayBufferToBase64(await file.arrayBuffer());
        emailAttachments.push({
          filename: stripHeaderBreaks(file.name) || 'document',
          content: base64Content,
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

    // Send quote email via Resend using RECIPIENT_EMAIL and RESEND_API_KEY
    let emailStatus: DeliveryChannelStatus = 'not_configured';
    let emailError: string | undefined;
    const resendApiKey = env.RESEND_API_KEY?.trim();

    const sendViaResend = async (from: string) => {
      const payloadBody: Record<string, unknown> = {
        from,
        to: [recipientEmail],
        reply_to: email,
        subject,
        text,
        html,
      };
      if (emailAttachments.length > 0) {
        payloadBody.attachments = emailAttachments;
      }

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payloadBody),
      });

      if (res.ok) {
        return { ok: true as const };
      }

      let message = `Resend returned HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as { message?: string; name?: string };
        if (errJson?.message) {
          message = errJson.message;
        }
      } catch {
        // Ignore JSON parse errors on non-JSON error responses
      }
      return { ok: false as const, status: res.status, message };
    };

    if (resendApiKey) {
      try {
        const primaryFrom = `legaldocs.bd <${recipientEmail}>`;
        let result = await sendViaResend(primaryFrom);

        // If the custom domain isn't verified in Resend yet, retry with Resend's sandbox sender
        if (!result.ok && (result.status === 403 || result.status === 422)) {
          const fallbackResult = await sendViaResend('legaldocs.bd <onboarding@resend.dev>');
          if (fallbackResult.ok) {
            result = fallbackResult;
          } else {
            emailError = `${result.message} (Fallback sender also rejected: ${fallbackResult.message})`;
          }
        } else if (!result.ok) {
          emailError = result.message;
        }

        if (result.ok) {
          emailStatus = 'sent';
          emailError = undefined;
        } else {
          emailStatus = 'failed';
          console.error('Quote email failed via Resend:', result.status, emailError || result.message);
        }
      } catch (err) {
        emailStatus = 'failed';
        emailError = err instanceof Error ? err.message : 'Unexpected Resend request error';
        console.error('Quote email exception via Resend:', emailError);
      }
    }

    return Response.json({
      quoteId,
      recipientEmail,
      delivery: {
        email: emailStatus,
        emailError,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Quote submission error:', message);
    return Response.json(
      { error: 'Unable to submit your quote right now. Please try again.' },
      { status: 500 }
    );
  }};
