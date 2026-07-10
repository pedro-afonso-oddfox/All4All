export const SITE_URL = 'https://allforall.help';

// Next.js only inherits a title template from the *nearest* ancestor segment that
// defines `title` — a plain-string title on an intermediate layout blocks the root's
// template from reaching its children. Re-export it so any intermediate layout that
// needs to set its own title while still templating its children can repeat it.
export const TITLE_TEMPLATE = '%s — AllForAll';
