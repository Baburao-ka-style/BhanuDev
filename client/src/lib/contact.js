/**
 * The practice's contact details, in one place.
 *
 * These appear in the home page's contact chapter, the footer, the contact page
 * and the WhatsApp call to action, and they were drifting out of sync across
 * those four. Changing an address or a number is now a one-line edit here.
 */
export const CONTACT = {
  email: 'acbhanuenterprise@gmail.com',
  /** Display form keeps the spacing; the href form must not. */
  phoneDisplay: '+91 99670 37286',
  phoneHref: '+919967037286',
  contactPerson: 'Anil Chitroda',
  landline: '022 2388 2829',
  office:
    'Office No. 1, Minerva Mansion, SVP Road, Charni Road, beside Lilavati School, Mumbai 400 004',
  workshop:
    'Sant Namdeo Maharaj Marg, Waghdevi Nagar Sahakari Sansthan, Dr. Shekh Compound, near Vaishali Nagar, Dahisar (East), Mumbai 400 068',
  instagram: 'https://www.instagram.com/bhanuenterprise/',
  instagramHandle: '@bhanuenterprise',
  established: 1981,
};

/**
 * Prefilled so the first message already says what it is about. The enquiry
 * arrives with context instead of a bare "hi".
 */
const WHATSAPP_MESSAGE =
  'Hi Bhanu Enterprise, I would like to enquire about an interior project.';

/**
 * The enquiry, as an email already started. Every Make an enquiry button on
 * the public site takes the reader's details in a short form first (the
 * studio keeps a copy in the dashboard's inbox), then opens this with those
 * details written in, so all that is left is to send it. With nothing filled
 * in, the same questions are left blank for the reader to answer.
 */
const ENQUIRY_SUBJECT = 'Project enquiry';

// TESTING: enquiry drafts go to this address instead of the studio's. Put
// it back to CONTACT.email before launch; nothing else needs to change.
const ENQUIRY_TO = 'karanbhandari.kb@gmail.com';

const line = (label, value) => `${label}: ${value ?? ''}`.trimEnd();

export function enquiryBody({ name, company, phone, email, location, scope } = {}) {
  return [
    'Hello Bhanu Enterprise,',
    '',
    'I would like to enquire about a project.',
    '',
    line('Name', name),
    line('Architect practice or company', company),
    line('Phone', phone),
    ...(email ? [line('Email', email)] : []),
    line('Project location', location),
    line('Project scope', scope),
    '',
    'Thank you.',
  ].join('\r\n');
}

/**
 * Opened as a Gmail compose window in a new tab rather than a mailto link,
 * which does nothing on a machine with no mail app set to handle it (common
 * on Windows), so the button appeared dead.
 */
const gmailCompose = (subject, body) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    ENQUIRY_TO,
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export function enquiryGmailHref(details) {
  const subject = details?.company ? `${ENQUIRY_SUBJECT}: ${details.company}` : ENQUIRY_SUBJECT;
  return gmailCompose(subject, enquiryBody(details));
}

/**
 * A role application, written out the same way: the applicant's answers from
 * the form on the role's page, addressed to the studio, so they can attach a
 * CV in Gmail and send it.
 */
export function applicationBody({ role, name, email, phone, experience } = {}) {
  return [
    // First, in capitals, so it is the first thing the applicant sees in Gmail.
    'ATTACH YOUR CV TO THIS EMAIL BEFORE SENDING IT.',
    '',
    'Hello Bhanu Enterprise,',
    '',
    `I would like to apply for the ${role ?? ''} role.`.replace(' the  role', ' a role'),
    '',
    line('Name', name),
    line('Email', email),
    line('Phone', phone),
    line('Where I have worked', experience),
    '',
    'My CV is attached.',
    '',
    'Thank you.',
  ].join('\r\n');
}

export function applicationGmailHref(details) {
  return gmailCompose(`Application: ${details?.role ?? 'Open role'}`, applicationBody(details));
}

/** The draft with every question left blank. */
export const ENQUIRY_GMAIL_HREF = enquiryGmailHref();

export const WHATSAPP_HREF = `https://wa.me/${CONTACT.phoneHref.replace(
  /\D/g,
  '',
)}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
