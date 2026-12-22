// Facts about this build, available to every template.
const env = process.env.ELEVENTY_ENV === "production" ? "production" : "development";

export default {
  date: new Date(),
  env,
  production: env === "production",
};
