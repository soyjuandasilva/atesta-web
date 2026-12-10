// Blog: artículos con texto propio y gráficos hechos con nuestros datos.
// Cada artículo es un módulo en scripts/blog/ que exporta { slug, title, description, date, lead, body(h) }.
// Las cifras van congeladas en el artículo (son las del día en que se escribió), no se recalculan.

import { readdir } from 'node:fs/promises';

export async function loadPosts() {
  const files = (await readdir(new URL('./blog/', import.meta.url))).filter((f) => f.endsWith('.mjs'));
  const posts = [];
  for (const f of files) posts.push((await import(new URL(`./blog/${f}`, import.meta.url))).default);
  for (const p of posts) for (const k of ['slug', 'title', 'description', 'date', 'lead', 'body']) if (!p[k]) throw new Error(`Blog: a «${p.slug || '?'}» le falta ${k}`);
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

/** Utilidades que reciben los artículos para dibujar sus gráficos. */
export function blogHelpers({ esc }) {
  const fmt = (v, d) => v.toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });

  /**
   * Barras horizontales. rows: [etiqueta, valor, resaltar?]. La escala empieza en [from] (no en 0) para
   * que se vean diferencias de céntimos; la nota del gráfico lo dice.
   */
  function bars({ title, rows, unit = '€', decimals = 3, from, caption, source }) {
    const max = Math.max(...rows.map((r) => r[1]));
    const lo = from ?? Math.min(...rows.map((r) => r[1])) * 0.98;
    const pct = (v) => Math.max(2, 100 * (v - lo) / (max - lo || 1)).toFixed(1);
    const val = (v) => `${fmt(v, decimals)}${unit ? ' ' + unit : ''}`;
    // HTML y no SVG: el texto mantiene su tamaño en el móvil y se lee como texto.
    const list = rows.map(([label, v, hi]) => `<li${hi ? ' class="hi"' : ''}><span class="hb-l">${esc(label)}</span><span class="hb-t" aria-hidden="true"><i style="width:${pct(v)}%"></i></span><span class="hb-v">${val(v)}</span></li>`).join('');
    return `<figure class="fig card"><figcaption class="fig-t">${esc(title)}</figcaption><ol class="hbars">${list}</ol>`
      + `${caption || source ? `<p class="fig-n">${caption ? esc(caption) + ' ' : ''}${source ? `Fonte: ${esc(source)}.` : ''}</p>` : ''}</figure>`;
  }

  /** Destacados con cifras grandes: [[cifra, texto]]. */
  const stats = (items) => `<div class="fig-stats">${items.map(([n, t]) => `<div class="card"><b>${esc(n)}</b><span>${esc(t)}</span></div>`).join('')}</div>`;

  return { bars, stats, fmt };
}
