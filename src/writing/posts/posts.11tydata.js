// Every post: its template, its address /writing/<file name>/, and the
// standfirst as the page description. Link previews call it an article and
// show the post's own card (postCard comes from eleventy.config.js).
export default {
  layout: "layouts/post.njk",
  ogType: "article",
  permalink: (data) => `/writing/${data.page.fileSlug}/`,
  eleventyComputed: {
    description: (data) => data.standfirst,
    socialCard: (data) => data.postCard(data),
  },
};
