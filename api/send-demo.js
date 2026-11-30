import { sendEmail, emailLayout, fieldRow, messageBlock, tableBlock, esc, handleCors } from './_lib/sendEmail.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;

  try {
    const { firstName, lastName, email, company, phone, jobTitle, message } = req.body || {};

    if (!firstName || !email || !company) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const html = emailLayout(
      'New Demo Request',
      'Book a Demo Form',
      tableBlock(`
        ${fieldRow('Name', `${esc(firstName)} ${esc(lastName) === 'N/A' ? '' : esc(lastName)}`)}
        ${fieldRow('Job Title', esc(jobTitle))}
        ${fieldRow('Company', esc(company))}
        ${fieldRow('Email', `<a href="mailto:${esc(email)}" style="color:#760015;text-decoration:none;">${esc(email)}</a>`)}
        ${fieldRow('Phone', esc(phone))}
        ${fieldRow('Request', 'Product demo', true)}
      `) + (message ? messageBlock('Message', esc(message)) : '')
    );

    await sendEmail({
      subject: `Demo Request: ${firstName} ${lastName || ''} — ${company}`,
      html,
      replyTo: email,
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Demo request error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
