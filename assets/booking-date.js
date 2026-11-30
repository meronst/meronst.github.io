/* The site is rebuilt only when something changes, so a tour's date can pass after the page was built.
   This script checks the date again in the visitor's browser (docs/architecture.md section 5).
   Without JavaScript the visitor sees the state from the last build.

   Every element with data-tour-date is something that is only true until the end of that day:
   - the booking box holds a <template class="booking-past"> with what to show afterwards;
   - the date line on a card has none, and is simply removed. */
(function () {
  // Today in Israel as YYYY-MM-DD, whatever time zone the visitor's device is in.
  var today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());

  document.querySelectorAll('[data-tour-date]').forEach(function (element) {
    if (today <= element.dataset.tourDate) return;
    var past = element.querySelector('template.booking-past');
    if (!past) {
      element.remove();
      return;
    }
    element.querySelector('.booking-content').replaceChildren(past.content.cloneNode(true));
    // The button in the hero promised registration; now it offers news about the next date.
    var jump = document.querySelector('.tour-jump');
    if (jump) jump.textContent = jump.dataset.pastText;
  });
})();
