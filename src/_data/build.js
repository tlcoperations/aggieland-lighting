// On Render PR previews the fallback thank-you URL should be the preview's own address (IS_PULL_REQUEST and
// RENDER_EXTERNAL_URL are set by Render during preview builds); everywhere else it is the production site URL.
const site = require("./site.json");
const preview = process.env.IS_PULL_REQUEST === "true" && process.env.RENDER_EXTERNAL_URL;
module.exports = { year: new Date().getFullYear(), siteUrl: preview || site.url };
