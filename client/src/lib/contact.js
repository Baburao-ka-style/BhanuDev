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
 * the public site opens this rather than a form, addressed, with a subject and
 * the questions the studio asks first, so the reader only has to fill in the
 * blanks and send.
 */
const ENQUIRY_SUBJECT = 'Project enquiry';

const ENQUIRY_BODY = [
  'Hello Bhanu Enterprise,',
  '',
  'I would like to enquire about a project.',
  '',
  'Name:',
  'Architect practice or company:',
  'Phone:',
  'Project location:',
  'Project scope:',
  '',
  'Thank you.',
].join('\r\n');

/**
 * Opened as a Gmail compose window in a new tab rather than a mailto link,
 * which does nothing on a machine with no mail app set to handle it (common
 * on Windows), so the button appeared dead.
 */
export const ENQUIRY_GMAIL_HREF = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
  CONTACT.email,
)}&su=${encodeURIComponent(ENQUIRY_SUBJECT)}&body=${encodeURIComponent(ENQUIRY_BODY)}`;

export const WHATSAPP_HREF = `https://wa.me/${CONTACT.phoneHref.replace(
  /\D/g,
  '',
)}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
