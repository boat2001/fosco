import { CONTACT } from '../data/site.js';

export default function PublicContact() {
  return (
    <div className="panel">
      <h2>Contact the college</h2>
      <p>Online submissions are temporarily unavailable. For assistance, email{' '}
        <a href={'mailto:' + CONTACT.email}>{CONTACT.email}</a>.
      </p>
    </div>
  );
}
