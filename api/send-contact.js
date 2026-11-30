import { sendEmail, emailLayout, fieldRow, messageBlock, tableBlock, esc, handleCors } from './_lib/sendEmail.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;

  try {
    const { first_name, last_name, company, email, phone, service, message } = req.body || {};

    if (!first_name || !email || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const html = emailLayout(
      'New Contact Inquiry',
      'Website Contact Form',
      tableBlock(`
        ${fieldRow('Name', `${esc(first_name)} ${esc(last_name) === 'N/A' ? '' : esc(last_name)}`)}
        ${fieldRow('Company', esc(company))}
        ${fieldRow('Email', `<a href="mailto:${esc(email)}" style="color:#760015;text-decoration:none;">${esc(email)}</a>`)}
        ${fieldRow('Phone', esc(phone))}
        ${fieldRow('Service', esc(service), true)}
      `) + messageBlock('Message', esc(message))
    );

    await sendEmail({
      subject: `New Contact: ${first_name} ${last_name || ''} — ${service || 'General'}`,
      html,
      replyTo: email,
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
