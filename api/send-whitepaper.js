import { sendEmail, emailLayout, fieldRow, tableBlock, esc, handleCors } from './_lib/sendEmail.js';

export default async function handler(req, res) {
  if (handleCors(req, res)) return;

  try {
    const {
      first_name, last_name, job_title, email, full_phone, phone,
      company, industry, country, privacy_consent, asset,
    } = req.body || {};

    if (!first_name || !email || !company) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const html = emailLayout(
      'Whitepaper Download',
      'Gated Content Lead',
      tableBlock(`
        ${fieldRow('Asset', esc(asset || 'Baarez GRC Framework'), true)}
        ${fieldRow('Name', `${esc(first_name)} ${esc(last_name) === 'N/A' ? '' : esc(last_name)}`)}
        ${fieldRow('Job Title', esc(job_title))}
        ${fieldRow('Company', esc(company))}
        ${fieldRow('Email', `<a href="mailto:${esc(email)}" style="color:#760015;text-decoration:none;">${esc(email)}</a>`)}
        ${fieldRow('Phone', esc(full_phone || phone))}
        ${fieldRow('Industry', esc(industry))}
        ${fieldRow('Country', esc(country))}
        ${fieldRow('Privacy Consent', privacy_consent ? 'Yes' : 'No')}
      `)
    );

    await sendEmail({
      subject: `Whitepaper Download: ${first_name} ${last_name || ''} — ${company}`,
      html,
      replyTo: email,
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Whitepaper form error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
