// Contrôles d’accessibilité dans la page : contraste calculé, cibles tactiles, noms, majuscules, barre du bas.
export const audit = (page) => page.evaluate(() => {
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0.9) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
  const scope = document.querySelector('dialog[open]') ?? document.body;
  const shown = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && !el.closest('.visually-hidden, [hidden]'); };
  const out = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const el = n.parentElement, t = n.textContent.trim();
    if (!t || !el || el.closest('svg, script, style, option, :disabled, .toast, [aria-hidden="true"]') || !shown(el)) continue;
    const s = getComputedStyle(el), a = lum(rgb(s.color)), b = lum(bgOf(el)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) out.push(`contraste ${ratio.toFixed(2)} « ${t.slice(0, 30)} »`);
  }
  for (const el of scope.querySelectorAll('button, a[href], select, summary, input:not([type="checkbox"]):not([type="file"]), .zone')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect(), name = (el.getAttribute('aria-label') || el.textContent || el.labels?.[0]?.textContent || '').trim();
    if (Math.min(r.width, r.height) < 47.5) out.push(`cible ${Math.round(r.width)}x${Math.round(r.height)} « ${name.slice(0, 30)} »`);
    if (!name) out.push('sans nom ' + el.outerHTML.slice(0, 80));
    if (el.matches('button, a') && !el.textContent.trim() && !el.getAttribute('aria-label')) out.push('icône sans aria-label ' + el.outerHTML.slice(0, 80));
  }
  const text = scope.innerText;
  const low = text.match(/[^.\n]{0,20}[^.]\. [a-zàâéèêîôûç][^\n]{0,20}/);
  if (low) out.push('minuscule après un point « ' + low[0] + ' »');
  return out;
});
/** Au premier écran, l’action principale ne doit pas passer sous la barre du bas ; tout en bas, rien ne doit rester dessous. */
export const underNav = (page) => page.evaluate(async () => {
  const nav = document.getElementById('nav');
  if (!nav || getComputedStyle(nav).display === 'none' || document.querySelector('dialog[open]')) return [];
  if (nav.getBoundingClientRect().width < innerWidth / 2) return [];
  const out = [], name = (el) => el.textContent.trim().slice(0, 30);
  scrollTo(0, 0);
  const top = nav.getBoundingClientRect().top;
  for (const el of document.querySelectorAll('#view .action, #view .btn.primary')) { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > top + 1) out.push('sous la barre (premier écran) « ' + name(el) + ' »'); }
  scrollTo(0, document.documentElement.scrollHeight);
  await new Promise((r) => setTimeout(r, 60));
  for (const el of document.querySelectorAll('#view button, #view a, #view input, #view select, #view p, #view li')) { const r = el.getBoundingClientRect(); if (r.height && r.bottom > nav.getBoundingClientRect().top + 1) out.push('sous la barre (bas de page) « ' + name(el) + ' »'); }
  scrollTo(0, 0);
  return out.slice(0, 4);
});
