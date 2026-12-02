// The little bit of formatting a card's text may use: **bold**.
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/**
 * Turns **words** into bold and shows everything else as plain text.
 * The order matters: first every HTML character is escaped, and only then do we add our own tags,
 * so the result is safe to insert into a page with Nunjucks' `safe` filter.
 */
export function boldText(text) {
  return String(text)
    .replace(/[&<>"']/g, (character) => ENTITIES[character])
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}
