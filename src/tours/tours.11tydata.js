// Settings shared by every tour file in this folder (Eleventy calls this a "directory data file"),
// so each tour file holds only its own content.
export default {
  layout: "tour.njk",
  tags: "tour", // puts all tours in one list, collections.tour, for the featured page and the sitemap
  // The address of each page, computed from the file name. false means "write no page":
  // a tour without hasPage is only a card, but it still belongs to collections.tour.
  permalink: (data) => (data.hasPage ? `/tours/${data.page.fileSlug}.html` : false),
};
