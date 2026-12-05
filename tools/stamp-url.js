// Link previews (Discord, X, iMessage, Slack...) need the full address of the share image,
// and their bots don't run scripts. So on Vercel this runs as the build step and writes the
// site's main address into index.html. Nothing is hardcoded: the address comes from Vercel
// on every deploy, so changing the domain only needs a redeploy. Every domain the site is
// served on shows the same preview, loaded from the main one.
//
// Run by vercel.json. Locally it does nothing unless an address is given:
//   SITE_URL=https://example.com node tools/stamp-url.js [file]
const fs = require('fs'), path = require('path');

const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
if (!host) {
  console.log('stamp-url: no site address (SITE_URL or Vercel), leaving index.html as it is');
  process.exit(0);
}
const base = (/^https?:\/\//.test(host) ? host : `https://${host}`).replace(/\/+$/, '');

let html = fs.readFileSync(file, 'utf8');
let n = 0;
// og:image and twitter:image: "share.png" -> "https://<site>/share.png".
html = html.replace(/(<meta (?:property="og:image"|name="twitter:image") content=")([^"]+)(")/g, (m, a, src, b) => {
  n++;
  return /^https?:\/\//.test(src) ? m : `${a}${base}/${src.replace(/^\.?\//, '')}${b}`;
});
// og:url, so the preview links to the main address.
if (!/property="og:url"/.test(html)) html = html.replace(/(<meta property="og:type"[^>]*>\n)/, `$1<meta property="og:url" content="${base}/">\n`);
if (!n) { console.error('stamp-url: no og:image / twitter:image tags found in ' + file); process.exit(1); }

fs.writeFileSync(file, html);
console.log(`stamp-url: ${n} image tag(s) now use ${base}`);
