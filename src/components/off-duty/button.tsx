/** The small spinning record in the corner of the main page. Opens /off-duty. */
export function OffDutyButton() {
  return (
    <a href="/off-duty" className="off-duty-button no-print group fixed bottom-4 right-4 z-40 flex items-center gap-3 md:bottom-6 md:right-7">
      <span className="rounded-md bg-white px-3 pb-1 pt-1.5 text-[17px] font-semibold leading-snug shadow-[0_2px_10px_rgb(23_24_27/0.16)] max-md:sr-only">
        Off duty
      </span>
      <span aria-hidden className="off-duty-record block size-14 rounded-full transition-transform duration-300 group-hover:scale-110 md:size-[4.5rem]" />
    </a>
  );
}
