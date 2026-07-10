// The apex domain (allforall.help) permanently redirects to www at the DNS/host
// level — this must be the actual serving host, or sitemap/OG/JSON-LD URLs force
// every crawler through an extra redirect hop.
export const SITE_URL = 'https://www.allforall.help';

// Next.js only inherits a title template from the *nearest* ancestor segment that
// defines `title` — a plain-string title on an intermediate layout blocks the root's
// template from reaching its children. Re-export it so any intermediate layout that
// needs to set its own title while still templating its children can repeat it.
export const TITLE_TEMPLATE = '%s — AllForAll';
