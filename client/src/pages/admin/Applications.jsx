import { Inbox } from './Enquiries.jsx';

/* An application's subject is "Application: <role>". The inbox shows and
   edits the role alone, and puts the prefix back when it saves. */
const ROLE = {
  label: 'Role',
  read: (s) => (s ?? '').replace(/^Application:\s*/, ''),
  write: (v) => (v ? `Application: ${v}` : ''),
};

/**
 * Role applications, from the Apply form on each role's page. They share the
 * Enquiry table with project enquiries (source "careers"), and this inbox
 * shows only them; the row names the role applied for.
 */
export default function Applications() {
  return (
    <Inbox
      box="applications"
      eyebrow="Applications"
      title="People who have applied"
      noun="applications"
      singular="application"
      source="careers"
      messageLabel="Where they have worked"
      subject={ROLE}
      heading={(e) => ROLE.read(e.subject) || 'Open role'}
    />
  );
}
