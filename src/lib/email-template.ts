export interface QuoteEmailAttachmentSummary {
  name: string;
  sizeLabel: string;
  attached: boolean;
}

export interface QuoteEmailTemplateInput {
  quoteId: string;
  submittedAt: Date;
  fullName: string;
  email: string;
  phone: string;
  translationType: 'certified' | 'standard';
  sourceLanguage: string;
  targetLanguage: string;
  addOns: string[];
  deliveryOptions: string[];
  printedCopy: boolean;
  deliveryAddress: {
    street: string;
    upazila: string;
    district: string;
    division: string;
  } | null;
  files: QuoteEmailAttachmentSummary[];
  specialNotes: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDhakaTimestamp(date: Date): string {
  try {
    return (
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Dhaka',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(date) + ' BST'
    );
  } catch {
    return date.toUTCString();
  }
}

export function buildQuoteEmailContent(data: QuoteEmailTemplateInput): {
  subject: string;
  text: string;
  html: string;
} {
  const translationLabel =
    data.translationType === 'certified' ? 'Certified Translation' : 'Standard Translation';
  const timestamp = formatDhakaTimestamp(data.submittedAt);

  const fullAddress =
    data.printedCopy && data.deliveryAddress
      ? `${data.deliveryAddress.street}, ${data.deliveryAddress.upazila}, ${data.deliveryAddress.district}, ${data.deliveryAddress.division}`
      : 'Not required (Digital only)';

  const fileListText =
    data.files.length > 0
      ? data.files
          .map(
            (f, index) =>
              `  ${index + 1}. ${f.name} (${f.sizeLabel})${f.attached ? ' [Attached]' : ' [Exceeds 20 MB email limit]'}`
          )
          .join('\n')
      : '  None uploaded (details provided in notes)';

  const text = [
    `NEW QUOTE REQUEST — ${data.quoteId}`,
    `Submitted: ${timestamp}`,
    `--------------------------------------------------`,
    ``,
    `CUSTOMER DETAILS`,
    `Name:  ${data.fullName}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone}`,
    ``,
    `PROJECT SPECIFICATIONS`,
    `Translation Type: ${translationLabel}`,
    `Language Pair:    ${data.sourceLanguage} -> ${data.targetLanguage}`,
    `Add-On Services:  ${data.addOns.length > 0 ? data.addOns.join(', ') : 'None'}`,
    `Delivery Options: ${data.deliveryOptions.join(' + ')}`,
    ...(data.printedCopy ? [`Courier Address:  ${fullAddress}`] : []),
    ``,
    `UPLOADED DOCUMENTS (${data.files.length})`,
    fileListText,
    ``,
    `CUSTOMER NOTES`,
    data.specialNotes || 'None provided',
    ``,
    `--------------------------------------------------`,
    `Reply directly to this email to respond to ${data.fullName}.`,
  ].join('\n');

  const safeQuoteId = escapeHtml(data.quoteId);
  const safeTimestamp = escapeHtml(timestamp);
  const safeName = escapeHtml(data.fullName);
  const safeEmail = escapeHtml(data.email);
  const safePhone = escapeHtml(data.phone);
  const safeSourceLang = escapeHtml(data.sourceLanguage);
  const safeTargetLang = escapeHtml(data.targetLanguage);
  const safeNotes = escapeHtml(data.specialNotes || '');

  const replySubject = encodeURIComponent(
    `Re: Your ${translationLabel} Quote (${data.quoteId}) — legaldocs.bd`
  );
  const mailtoHref = `mailto:${encodeURIComponent(data.email)}?subject=${replySubject}`;
  const telHref = `tel:${data.phone.replace(/[^\d+]/g, '')}`;

  const preheaderText = escapeHtml(
    `${translationLabel} (${data.sourceLanguage} to ${data.targetLanguage}) from ${data.fullName} — ${data.files.length} file${data.files.length === 1 ? '' : 's'}`
  );

  const typeBadgeBg = data.translationType === 'certified' ? '#eef5fc' : '#f3f3ef';
  const typeBadgeColor = data.translationType === 'certified' ? '#1e4f8a' : '#4a4a46';
  const typeBadgeBorder = data.translationType === 'certified' ? '#cfe2f7' : '#e0e0da';

  const addOnPillsHtml =
    data.addOns.length > 0
      ? data.addOns
          .map(
            (addon) =>
              `<span style="display: inline-block; margin: 2px 6px 2px 0; padding: 4px 10px; border-radius: 999px; background-color: #f4f4f0; border: 1px solid #e2e2dc; color: #1a1a1a; font-size: 12px; font-weight: 500; line-height: 1.2;">${escapeHtml(addon)}</span>`
          )
          .join('')
      : `<span style="color: #8c8c86;">None requested</span>`;

  const deliveryPillsHtml = data.deliveryOptions
    .map(
      (option) =>
        `<span style="display: inline-block; margin: 2px 6px 2px 0; padding: 4px 10px; border-radius: 999px; background-color: #f4f8fd; border: 1px solid #d5e4f5; color: #1e4f8a; font-size: 12px; font-weight: 500; line-height: 1.2;">${escapeHtml(option)}</span>`
    )
    .join('');

  const addressBlockHtml =
    data.printedCopy && data.deliveryAddress
      ? `
        <tr>
          <td style="padding: 16px 28px 0 28px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #fafaf8; border: 1px solid #e6e6e0; border-radius: 10px;">
              <tr>
                <td style="padding: 14px 16px;">
                  <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6b65; margin-bottom: 6px;">
                    Printed Copy Courier Address
                  </div>
                  <div style="font-size: 13.5px; line-height: 1.55; color: #1a1a1a; font-weight: 500;">
                    ${escapeHtml(data.deliveryAddress.street)}<br />
                    ${escapeHtml(data.deliveryAddress.upazila)}, ${escapeHtml(data.deliveryAddress.district)}, ${escapeHtml(data.deliveryAddress.division)}
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `
      : '';

  const filesSectionHtml =
    data.files.length > 0
      ? data.files
          .map(
            (file, index) => `
              <tr>
                <td style="padding: 10px 14px; ${index < data.files.length - 1 ? 'border-bottom: 1px solid #eeeeea;' : ''} font-size: 13px; color: #1a1a1a;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                    <tr>
                      <td style="font-weight: 500; color: #1a1a1a; word-break: break-word;">
                        ${escapeHtml(file.name)}
                      </td>
                      <td align="right" style="white-space: nowrap; padding-left: 12px; font-size: 12px; color: #6b6b65;">
                        ${escapeHtml(file.sizeLabel)} &middot; ${
                          file.attached
                            ? `<span style="color: #166534; font-weight: 600;">Attached</span>`
                            : `<span style="color: #b45309; font-weight: 600;">Not attached (&gt;20 MB limit)</span>`
                        }
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            `
          )
          .join('')
      : `
          <tr>
            <td style="padding: 14px; font-size: 13px; color: #787872;">
              No files uploaded &mdash; customer provided project details in the notes below.
            </td>
          </tr>
        `;

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>New Quote Request ${safeQuoteId} — legaldocs.bd</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #f6f6f3; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1a1a1a; -webkit-font-smoothing: antialiased;">
    <!-- Hidden Inbox Preheader -->
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all;">
      ${preheaderText}
      &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f6f6f3;">
      <tr>
        <td align="center" style="padding: 28px 14px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #ffffff; border: 1px solid #e6e6e0; border-radius: 16px; overflow: hidden;">
            <!-- Top Brand Accent -->
            <tr>
              <td style="height: 4px; background-color: #2e6eb5; font-size: 0; line-height: 0;">&nbsp;</td>
            </tr>

            <!-- Header -->
            <tr>
              <td style="padding: 22px 28px; border-bottom: 1px solid #eeeeea;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td valign="middle">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td valign="middle" style="padding-right: 10px;">
                            <div style="width: 28px; height: 28px; border-radius: 999px; background-color: #2e6eb5; color: #ffffff; font-size: 13px; font-weight: 700; line-height: 28px; text-align: center;">
                              L
                            </div>
                          </td>
                          <td valign="middle">
                            <div style="font-size: 16px; font-weight: 700; letter-spacing: -0.01em; color: #1a1a1a; line-height: 1.2;">
                              legaldocs.bd
                            </div>
                            <div style="font-size: 11.5px; color: #6b6b65; margin-top: 1px;">
                              New Translation Quote Request
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td align="right" valign="middle">
                      <div style="display: inline-block; padding: 5px 11px; border-radius: 999px; background-color: #eef5fc; border: 1px solid #d5e4f5; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 12.5px; font-weight: 700; color: #1e4f8a;">
                        ${safeQuoteId}
                      </div>
                      <div style="font-size: 11px; color: #787872; margin-top: 5px;">
                        ${safeTimestamp}
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Customer Card & Quick Actions -->
            <tr>
              <td style="padding: 22px 28px 6px 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #fafaf8; border: 1px solid #e6e6e0; border-radius: 12px;">
                  <tr>
                    <td style="padding: 18px 20px;">
                      <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6b65;">
                        Customer Contact
                      </div>
                      <div style="margin-top: 4px; font-size: 19px; font-weight: 600; color: #1a1a1a; letter-spacing: -0.01em;">
                        ${safeName}
                      </div>

                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top: 10px; font-size: 13.5px;">
                        <tr>
                          <td style="padding: 3px 0; color: #6b6b65; width: 64px;">Email</td>
                          <td style="padding: 3px 0;">
                            <a href="${mailtoHref}" style="color: #2e6eb5; font-weight: 500; text-decoration: none;">${safeEmail}</a>
                          </td>
                        </tr>
                        <tr>
                          <td style="padding: 3px 0; color: #6b6b65; width: 64px;">Phone</td>
                          <td style="padding: 3px 0;">
                            <a href="${telHref}" style="color: #1a1a1a; font-weight: 500; text-decoration: none;">${safePhone}</a>
                          </td>
                        </tr>
                      </table>

                      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top: 16px;">
                        <tr>
                          <td style="padding-right: 10px;">
                            <a href="${mailtoHref}" style="display: inline-block; padding: 9px 18px; border-radius: 999px; background-color: #2e6eb5; color: #ffffff; font-size: 13px; font-weight: 600; text-decoration: none;">
                              Reply to Customer
                            </a>
                          </td>
                          <td>
                            <a href="${telHref}" style="display: inline-block; padding: 8px 16px; border-radius: 999px; background-color: #ffffff; border: 1px solid #dcdcd6; color: #1a1a1a; font-size: 13px; font-weight: 500; text-decoration: none;">
                              Call ${safePhone}
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Order Specifications -->
            <tr>
              <td style="padding: 20px 28px 0 28px;">
                <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6b65; margin-bottom: 10px;">
                  Order Specifications
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border: 1px solid #eeeeea; border-radius: 10px; border-collapse: separate; font-size: 13.5px;">
                  <tr>
                    <td style="padding: 12px 14px; border-bottom: 1px solid #eeeeea; color: #6b6b65; width: 38%;">
                      Translation Type
                    </td>
                    <td style="padding: 12px 14px; border-bottom: 1px solid #eeeeea; color: #1a1a1a;">
                      <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background-color: ${typeBadgeBg}; border: 1px solid ${typeBadgeBorder}; color: ${typeBadgeColor}; font-size: 12px; font-weight: 600;">
                        ${escapeHtml(translationLabel)}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 14px; border-bottom: 1px solid #eeeeea; color: #6b6b65;">
                      Language Pair
                    </td>
                    <td style="padding: 12px 14px; border-bottom: 1px solid #eeeeea; font-weight: 600; color: #1a1a1a;">
                      ${safeSourceLang} &rarr; ${safeTargetLang}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 14px; border-bottom: 1px solid #eeeeea; color: #6b6b65; vertical-align: top;">
                      Add-On Services
                    </td>
                    <td style="padding: 10px 14px; border-bottom: 1px solid #eeeeea; color: #1a1a1a;">
                      ${addOnPillsHtml}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 12px 14px; color: #6b6b65; vertical-align: top;">
                      Delivery Options
                    </td>
                    <td style="padding: 10px 14px; color: #1a1a1a;">
                      ${deliveryPillsHtml}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            ${addressBlockHtml}

            <!-- Uploaded Documents -->
            <tr>
              <td style="padding: 20px 28px 0 28px;">
                <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6b65; margin-bottom: 10px;">
                  Uploaded Documents (${data.files.length})
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border: 1px solid #eeeeea; border-radius: 10px; background-color: #ffffff;">
                  ${filesSectionHtml}
                </table>
              </td>
            </tr>

            <!-- Customer Notes -->
            <tr>
              <td style="padding: 20px 28px 24px 28px;">
                <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6b65; margin-bottom: 10px;">
                  Customer Message / Instructions
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #fafaf8; border: 1px solid #e6e6e0; border-left: 3px solid #2e6eb5; border-radius: 8px;">
                  <tr>
                    <td style="padding: 14px 16px; font-size: 13.5px; line-height: 1.6; color: ${safeNotes ? '#1a1a1a' : '#787872'}; white-space: pre-wrap;">${safeNotes || 'No special notes provided.'}</td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding: 16px 28px; background-color: #fafaf8; border-top: 1px solid #eeeeea; text-align: center; font-size: 12px; color: #787872; line-height: 1.5;">
                Received via <strong style="color: #4a4a46;">legaldocs.bd</strong> quote intake &middot; Reply directly to respond to ${safeName}.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject: `[legaldocs.bd] ${data.quoteId} — ${translationLabel} (${data.sourceLanguage} to ${data.targetLanguage})`,
    text,
    html,
  };
}
