import { bookingState, jerusalemDate, salesAllowed } from "../../lib/booking-state.js";

// Settings shared by every tour file in this folder (Eleventy calls this a "directory data file"),
// so each tour file holds only its own content.
// Two environment variables, for your own computer and the browser tests only. No workflow may set them
// (tests/build/booking.test.js checks the workflow files).
//   PREVIEW_BOOKING=1         shows the registration link although the sales guard is off
//   BOOKING_TODAY=2026-01-01  builds the site as if that were today
const today = () => process.env.BOOKING_TODAY || jerusalemDate();
const preview = () => process.env.PREVIEW_BOOKING === "1";

export default {
  // Computed data is worked out for each tour file; templates read it like any other field.
  eleventyComputed: {
    booking: (data) => bookingState(data, { today: today(), allowed: salesAllowed(data.site, preview()) }),
  },
  layout: "tour.njk",
  scripts: ["/assets/booking-date.js"],
  tags: "tour", // puts all tours in one list, collections.tour, for the featured page and the sitemap
  // The address of each page, computed from the file name. false means "write no page":
  // a tour without hasPage is only a card, but it still belongs to collections.tour.
  permalink: (data) => (data.hasPage ? `/tours/${data.page.fileSlug}.html` : false),
};
