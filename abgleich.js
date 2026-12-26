// Ändert nur, was sich wirklich geändert hat. So bleiben Bilder, Scrollstellen, Fokus und Aufgeklapptes beim Neuzeichnen erhalten.
const BLEIBT = { DETAILS: ['open'], H1: ['tabindex'], H2: ['tabindex'] };
function attribute(a, b) {
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !BLEIBT[a.tagName]?.includes(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value && !BLEIBT[a.tagName]?.includes(name)) a.setAttribute(name, value);
  if (a.tagName === 'INPUT' && a.type !== 'file' && a !== document.activeElement && b.hasAttribute('value') && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value');
}
const gleich = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && a.id === b.id && !(a.nodeName === 'IMG' && a.getAttribute('src') !== b.getAttribute('src'));
function kinder(a, b) {
  const neu = [...b.childNodes]; let i = 0;
  for (; i < neu.length; i++) {
    const n = neu[i], o = a.childNodes[i];
    if (!o) a.append(n); else if (!gleich(o, n)) o.replaceWith(n);
    else if (o.nodeType === 1) { attribute(o, n); if (o.tagName !== 'TEXTAREA') kinder(o, n); } else if (o.data !== n.data) o.data = n.data;
  }
  while (a.childNodes.length > neu.length) a.lastChild.remove();
}
export function abgleich(ziel, html) { const t = document.createElement('template'); t.innerHTML = html; kinder(ziel, document.importNode(t.content, true)); }
