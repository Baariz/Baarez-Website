import { sendEmail, emailLayout, fieldRow, messageBlock, tableBlock, esc, handleCors } from './_lib/sendEmail.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;

  try {
    const { name, email, phone, company, country, interest, transcript } = req.body || {};

    if (!name || !email) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const html = emailLayout(
      'New Chatbot Lead',
      'Website Assistant',
      tableBlock(`
        ${fieldRow('Name', esc(name))}
        ${fieldRow('Email', `<a href="mailto:${esc(email)}" style="color:#760015;text-decoration:none;">${esc(email)}</a>`)}
        ${fieldRow('Phone', esc(phone))}
        ${fieldRow('Company', esc(company))}
        ${fieldRow('Country', esc(country))}
        ${fieldRow('Interest', esc(interest), true)}
      `) + (transcript ? messageBlock('Conversation', esc(transcript)) : '')
    );

    await sendEmail({
      subject: `Chatbot Lead: ${name} — ${interest || 'General'}`,
      html,
      replyTo: email,
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Chatbot lead error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
