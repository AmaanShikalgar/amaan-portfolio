/** A record in its sleeve, in the corner of the main page. It slides out when touched, and opens /off-duty. */
export function OffDutyButton() {
  return (
    <a href="/off-duty" aria-label="Come hear what I listen to" className="off-duty-sleeve no-print">
      <span aria-hidden className="note">
        come hear what I listen to
      </span>
      <span aria-hidden className="record" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/off-duty/albums/random-access-memories.webp" alt="" loading="lazy" decoding="async" />
    </a>
  );
}
