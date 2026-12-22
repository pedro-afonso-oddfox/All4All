/** Serialises JSON-LD for a <script> tag. Escaping "<" stops user text from closing the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
