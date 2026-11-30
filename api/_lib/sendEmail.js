import nodemailer from 'nodemailer';

// Baarez brand palette (mirrors tailwind.config.js)
const BRAND = {
  primary: '#760015',
  dark: '#2E2A28',
  light: '#F7F5F4',
  accent: '#F39200',
};

// Every subject is prefixed so Baarez leads are filterable in a shared inbox
const SITE = 'Baarez';

// Parse a comma/semicolon-separated list of emails into an array of trimmed addresses
function parseEmailList(raw) {
  if (!raw) return [];
  return raw
    .split(/[,;]/)
    .map((e) => e.trim())
    .filter(Boolean);
}

/** Send via Brevo Transactional Email API (https://api.brevo.com/v3/smtp/email) */
async function sendViaBrevo({ subject, html, replyTo }) {
  const senderEmail = process.env.BREVO_SENDER_EMAIL || 'marketing@glimmora.ai';
  const senderName = process.env.BREVO_SENDER_NAME || 'Baarez Website';

  const toList = parseEmailList(process.env.RECIPIENT_EMAIL);
  const ccList = parseEmailList(process.env.CC_EMAILS);

  if (toList.length === 0) {
    throw new Error('RECIPIENT_EMAIL is not configured');
  }

  const payload = {
    sender: { name: senderName, email: senderEmail },
    to: toList.map((email) => ({ email })),
    subject,
    htmlContent: html,
  };
  if (ccList.length > 0) payload.cc = ccList.map((email) => ({ email }));
  if (replyTo) payload.replyTo = { email: replyTo };

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'content-type': 'application/json',
      'api-key': process.env.BREVO_API_KEY,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Brevo API error ${res.status}: ${detail}`);
  }
}

/** Fallback: send via Gmail SMTP (legacy) */
async function sendViaSmtp({ subject, html, replyTo }) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `"Baarez Website" <${process.env.SMTP_USER}>`,
    to: process.env.RECIPIENT_EMAIL,
    cc: process.env.CC_EMAILS || undefined,
    replyTo: replyTo || undefined,
    subject,
    html,
  });
}

export async function sendEmail({ subject, html, replyTo }) {
  // Use Brevo when configured; otherwise fall back to Gmail SMTP so the site
  // keeps capturing leads even if only the SMTP vars are present.
  const tagged = subject.startsWith(`[${SITE}]`) ? subject : `[${SITE}] ${subject}`;
  if (process.env.BREVO_API_KEY) {
    await sendViaBrevo({ subject: tagged, html, replyTo });
  } else {
    await sendViaSmtp({ subject: tagged, html, replyTo });
  }
}

/** Escape user-supplied text before it goes into the HTML email */
export function esc(value) {
  if (value === undefined || value === null || value === '') return 'N/A';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Wrap body content in a branded email layout */
export function emailLayout(title, subtitle, bodyRows) {
  const logo = process.env.SITE_LOGO_URL;
  const header = logo
    ? `<img src="${logo}" alt="${SITE}" height="44" style="display:block;">`
    : `<span style="font-size:24px;font-weight:800;color:${BRAND.primary};letter-spacing:-0.5px;">Baarez</span>
       <span style="font-size:11px;color:${BRAND.accent};letter-spacing:2px;text-transform:uppercase;display:block;margin-top:2px;">Technology Solutions</span>`;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:${BRAND.light};font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:${BRAND.light};padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-top:4px solid ${BRAND.primary};">
        <tr><td style="padding:30px 40px 20px;">${header}</td></tr>
        <tr><td style="padding:0 40px 10px;">
          <h1 style="margin:0;font-size:22px;color:${BRAND.dark};font-weight:700;">${title}</h1>
          <p style="margin:6px 0 0;font-size:13px;color:${BRAND.primary};text-transform:uppercase;letter-spacing:1px;font-weight:600;">${subtitle}</p>
        </td></tr>
        <tr><td style="padding:0 40px;"><hr style="border:none;border-top:1px solid #e8e3e1;margin:10px 0 20px;"></td></tr>
        ${bodyRows}
        <tr><td style="padding:30px 40px;">
          <hr style="border:none;border-top:1px solid #e8e3e1;margin:0 0 16px;">
          <p style="margin:0;font-size:11px;color:#aaa;text-align:center;">Sent from the Baarez website &middot; ${new Date().toUTCString()}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/** Generate a table row for a field */
export function fieldRow(label, value, isTag = false) {
  const valHtml = isTag
    ? `<span style="display:inline-block;background:${BRAND.primary};color:#fff;padding:4px 12px;font-size:12px;font-weight:600;">${value}</span>`
    : `<span style="font-size:15px;color:${BRAND.dark};">${value}</span>`;

  return `<tr>
    <td style="padding:8px 0;font-size:12px;color:#999;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;width:150px;vertical-align:top;">${label}</td>
    <td style="padding:8px 0;">${valHtml}</td>
  </tr>`;
}

/** Generate a message/quote block */
export function messageBlock(label, content) {
  return `<tr><td style="padding:20px 40px 0;">
    <p style="margin:0 0 8px;font-size:12px;color:#999;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">${label}</p>
    <div style="background:${BRAND.light};padding:16px 20px;font-size:14px;color:#333;line-height:1.6;border-left:3px solid ${BRAND.primary};white-space:pre-line;">${content}</div>
  </td></tr>`;
}

/** Open a field table block */
export function tableBlock(rows) {
  return `<tr><td style="padding:0 40px;">
    <table width="100%" cellpadding="0" cellspacing="0">${rows}</table>
  </td></tr>`;
}

/** Section heading inside the email body */
export function sectionHeading(text) {
  return `<tr><td style="padding:22px 40px 4px;">
    <p style="margin:0;font-size:12px;color:${BRAND.primary};text-transform:uppercase;letter-spacing:1px;font-weight:700;">${text}</p>
  </td></tr>`;
}

/** Standard CORS + method check for handlers */
export function handleCors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return true;
  }
  return false;
}
