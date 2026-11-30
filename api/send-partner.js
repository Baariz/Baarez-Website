import { sendEmail, emailLayout, fieldRow, tableBlock, sectionHeading, esc, handleCors } from './_lib/sendEmail.js';

const list = (v) => (Array.isArray(v) ? v.join(', ') : v);

export default async function handler(req, res) {
  if (handleCors(req, res)) return;

  try {
    const b = req.body || {};
    const {
      first_name, last_name, business_email, job_title, phone_number, full_phone,
      company_name, company_website, region, country, state_province,
      official_address, postal_code, desired_partnerships, relevant_solutions,
      industries_serviced, market_segments, annual_revenue, number_of_clients,
      number_of_employees, security_certifications,
    } = b;

    if (!first_name || !business_email || !company_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const html = emailLayout(
      'New Partner Application',
      'Partner Onboarding Form',
      sectionHeading('Contact') +
      tableBlock(`
        ${fieldRow('Name', `${esc(first_name)} ${esc(last_name) === 'N/A' ? '' : esc(last_name)}`)}
        ${fieldRow('Job Title', esc(job_title))}
        ${fieldRow('Business Email', `<a href="mailto:${esc(business_email)}" style="color:#760015;text-decoration:none;">${esc(business_email)}</a>`)}
        ${fieldRow('Phone', esc(full_phone || phone_number))}
      `) +
      sectionHeading('Company') +
      tableBlock(`
        ${fieldRow('Company', esc(company_name))}
        ${fieldRow('Website', esc(company_website))}
        ${fieldRow('Region', esc(region), true)}
        ${fieldRow('Country', esc(country))}
        ${fieldRow('State / Province', esc(state_province))}
        ${fieldRow('Address', esc(official_address))}
        ${fieldRow('Postal Code', esc(postal_code))}
      `) +
      sectionHeading('Partnership') +
      tableBlock(`
        ${fieldRow('Desired Partnerships', esc(list(desired_partnerships)))}
        ${fieldRow('Relevant Solutions', esc(list(relevant_solutions)))}
        ${fieldRow('Industries Serviced', esc(industries_serviced))}
        ${fieldRow('Market Segments', esc(market_segments))}
      `) +
      sectionHeading('Profile') +
      tableBlock(`
        ${fieldRow('Annual Revenue', esc(annual_revenue))}
        ${fieldRow('Number of Clients', esc(number_of_clients))}
        ${fieldRow('Number of Employees', esc(number_of_employees))}
        ${fieldRow('Security Certifications', esc(security_certifications))}
      `)
    );

    await sendEmail({
      subject: `Partner Application: ${company_name} — ${region || 'Global'}`,
      html,
      replyTo: business_email,
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Partner form error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
