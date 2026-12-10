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

/** Cálculos comunes de los artículos «vivos»: se añaden al contexto del blog. */
export function blogData(c) {
  const { stations, districts, priced, avg, mean, n1, n2, n3, history, days, ymd } = c;
  const e = (v) => `${n3(v)} €`;
  const ct = (v) => `${n1(Math.abs(v) * 100)} cêntimos`;
  const eur = (v) => `${n2(v)} €`;
  /** Diferencia media entre dos combustibles en los postos que venden los dos. */
  const pair = (f1, f2, list = stations) => { const x = list.filter((s) => s.p[f1] && s.p[f2]); return x.length ? { n: x.length, d: mean(x.map((s) => s.p[f2] - s.p[f1])) } : null; };
  const byDistrict = (fid) => districts.map((d) => ({ name: d.name, url: d.url, v: avg(d.list, fid), n: d.list.filter((s) => s.p[fid]).length })).filter((x) => x.v).sort((a, b) => a.v - b.v);
  const cheapest = (fid, k = 10, list = stations) => priced(list, fid).slice(0, k);
  const brandAvg = (b, fid) => avg(stations.filter((s) => s.B === b), fid);
  /** Cambio de la media nacional cada día de la semana (lunes contra domingo, etc.), con el histórico. */
  function weekdayChanges(fid) {
    const out = Array.from({ length: 7 }, () => []);
    for (let i = 1; i < days.length; i++) {
      const a = history[days[i - 1]]?.[fid]?.nat, b = history[days[i]]?.[fid]?.nat;
      if (a != null && b != null && (ymd(days[i]) - ymd(days[i - 1])) === 86400000) out[ymd(days[i]).getUTCDay()].push(b - a);
    }
    return out.map((xs) => ({ n: xs.length, avgAbs: xs.length ? mean(xs.map(Math.abs)) : 0 }));
  }
  /** [marca, media] de las marcas con al menos 20 postos, de la más barata a la más cara. */
  const byBrand = (fid) => c.brands.filter((b) => b.list.length >= 20).map((b) => [b.name, avg(b.list, fid)]).filter((x) => x[1]).sort((a, b) => a[1] - b[1]);
  const link = (u, t) => `<a href="${u}">${t}</a>`;
  return { e, ct, eur, pair, byDistrict, byBrand, cheapest, brandAvg, weekdayChanges, link };
}
