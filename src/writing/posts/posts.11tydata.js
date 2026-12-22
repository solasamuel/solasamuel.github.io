// Every post: its template, its address /writing/<file name>/, and the
// standfirst as the page description.
export default {
  layout: "layouts/post.njk",
  permalink: (data) => `/writing/${data.page.fileSlug}/`,
  eleventyComputed: {
    description: (data) => data.standfirst,
  },
};
