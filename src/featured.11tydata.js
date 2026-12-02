// Data for featured.njk that has to be calculated. The number of tours was once typed by hand
// and went out of date (MT-18), so now it is counted from the tour files.
const withCount = (text, data) => text.replace("{count}", data.collections.tour.length);

export default {
  eleventyComputed: {
    title: (data) => data.strings.featured.title,
    headTitle: (data) => `${data.strings.featured.title} | ${data.strings.titleSuffix} — ${data.strings.tagline}`,
    description: (data) => withCount(data.strings.featured.description, data),
    ogDescription: (data) => withCount(data.strings.featured.ogDescription, data),
  },
};
