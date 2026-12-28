// Writes markup only when it differs from what was last written, so a press is
// never lost to an element being replaced under it. The page's own HTML is no
// guide: the browser rewrites it, and translation changes it.
const drawn = new WeakMap();
export const isDrawn = (el, html) => drawn.get(el) === html;
export function draw(el, html) {
  if (isDrawn(el, html)) return false;
  drawn.set(el, html);
  el.innerHTML = html;
  return true;
}

// Finds a control again after a redraw, by its id or the data it carries.
export function controlSelector(control) {
  if (control?.id) return `#${CSS.escape(control.id)}`;
  const data = [...(control?.attributes ?? [])].filter(({ name }) =>
    name.startsWith("data-"),
  );
  return data
    .map(({ name, value }) => `[${name}="${CSS.escape(value)}"]`)
    .join("");
}
export function drawKeepingFocus(el, html) {
  if (isDrawn(el, html)) return;
  const focused = el.contains(document.activeElement)
    ? controlSelector(document.activeElement)
    : "";
  draw(el, html);
  if (focused) el.querySelector(focused)?.focus({ preventScroll: true });
}
