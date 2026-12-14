// Evolución del precio por meses, con la media diaria de data/history.json:
//   - gráfico de la media de cada semana (gasóleo y gasolina 95) con la variación frente a la anterior;
//   - calendario del mes con cada día en verde (bajó), rojo (subió) o gris (igual);
//   - datos para las páginas /historico/ y /historico/<mes>-<año>/.

const FUELS_M = [[2101, 'Gasóleo', 'gas'], [3201, 'Gasolina 95', 'g95']];
const WD = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const DAY = 86400000;

export function makeMonths({ history, days, ymd, n1, n3, esc, MONTHS }) {
  const iso = (d) => d.toISOString().slice(0, 10);
  const val = (day, fid) => history[day]?.[fid]?.nat ?? null;
  const prevDay = (day) => { const i = days.indexOf(day); return i > 0 && +ymd(day) - +ymd(days[i - 1]) === DAY ? days[i - 1] : null; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const monthName = (y, m) => `${MONTHS[m]} de ${y}`;
  const capName = (y, m) => cap(monthName(y, m));
  const monthSlug = (y, m) => `${MONTHS[m].normalize('NFD').replace(/\p{M}/gu, '')}-${y}`;
  const monthUrl = (y, m) => `/historico/${monthSlug(y, m)}/`;
  const cents = (d) => `${d > 0 ? '+' : d < 0 ? '−' : ''}${n1(Math.abs(d) * 100)}`;

  /** Meses con datos, del más reciente al más antiguo: [{ y, m }]. */
  const months = [...new Set(days.map((d) => d.slice(0, 7)))].sort().reverse().map((k) => ({ y: +k.slice(0, 4), m: +k.slice(5, 7) - 1 }));
  const daysOf = (y, m) => days.filter((d) => +d.slice(0, 4) === y && +d.slice(5, 7) - 1 === m);

  /** Semanas (de lunes a domingo) que tocan el mes, con la media de cada combustible en los días con datos. */
  function weeks(y, m) {
    const first = new Date(Date.UTC(y, m, 1)), last = new Date(Date.UTC(y, m + 1, 0));
    let mon = new Date(+first - ((first.getUTCDay() + 6) % 7) * DAY);
    const out = [];
    for (; mon <= last; mon = new Date(+mon + 7 * DAY)) {
      const ds = Array.from({ length: 7 }, (_, i) => iso(new Date(+mon + i * DAY))).filter((d) => history[d]);
      if (!ds.length) continue;
      const avg = Object.fromEntries(FUELS_M.map(([fid]) => { const v = ds.map((d) => val(d, fid)).filter((x) => x != null); return [fid, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null]; }));
      out.push({ mon, sun: new Date(+mon + 6 * DAY), avg, partial: ds.length < 7 });
    }
    return out;
  }
  const short = (d) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;

  /** Gráfico de barras horizontales: una fila por semana y combustible. */
  function weeksChart(y, m, { title } = {}) {
    const ws = weeks(y, m);
    if (!ws.length) return '';
    // Variación frente a la semana anterior (aunque sea del mes pasado).
    const prevAvg = (w, fid) => { const pw = weeks(new Date(+w.mon - DAY).getUTCFullYear(), new Date(+w.mon - DAY).getUTCMonth()).find((x) => +x.mon === +w.mon - 7 * DAY); return pw?.avg[fid] ?? null; };
    // Escala propia de cada combustível: así se ve la tendencia de los dos aunque sus precios estén lejos.
    const rng = Object.fromEntries(FUELS_M.map(([fid]) => { const v = ws.map((w) => w.avg[fid]).filter((x) => x != null); return [fid, [Math.min(...v) - 0.03, Math.max(...v)]]; }));
    const pct = (v, fid) => { const [lo, hi] = rng[fid]; return Math.max(6, 100 * (v - lo) / (hi - lo || 1)).toFixed(1); };
    const rows = ws.map((w) => `<div class="wk"><p class="wk-t">${short(w.mon)} – ${short(w.sun)}${w.partial ? ' <small>(dias com dados)</small>' : ''}</p><ul>${FUELS_M.map(([fid, name, cls]) => {
      const v = w.avg[fid]; if (v == null) return '';
      const p = prevAvg(w, fid), d = p == null ? null : v - p;
      const ch = d == null ? '' : `<span class="chg ${Math.abs(d) < 0.0005 ? 'flat' : d < 0 ? 'down' : 'up'}">${Math.abs(d) < 0.0005 ? 'igual' : `${cents(d)} cênt.`}</span>`;
      return `<li class="${cls}"><span class="wk-n">${name}</span><span class="wk-bar" aria-hidden="true"><i style="width:${pct(v, fid)}%"></i></span><span class="wk-v">${n3(v)} €</span>${ch}</li>`;
    }).join('')}</ul></div>`).join('');
    return `<figure class="card wkc"><figcaption class="fig-t">${esc(title || `Preço médio por semana · ${monthName(y, m)}`)}</figcaption>${rows}<p class="fig-n">Média de todos os postos do continente em cada semana, em euros por litro, e diferença face à semana anterior. Fonte: preços comunicados pelos postos à DGEG.</p></figure>`;
  }

  /** Calendario del mes para [fid]: cada día en verde si la media bajó, en rojo si subió y en gris si no cambió. */
  function calendar(y, m, fid, name) {
    const first = new Date(Date.UTC(y, m, 1)), n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const pad = (first.getUTCDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < pad; i++) cells.push('<span class="cd e" aria-hidden="true"></span>');
    for (let d = 1; d <= n; d++) {
      const day = iso(new Date(Date.UTC(y, m, d))), v = val(day, fid), pd = prevDay(day), p = pd ? val(pd, fid) : null;
      if (v == null) { cells.push(`<span class="cd e"><b>${d}</b></span>`); continue; }
      const dl = p == null ? null : v - p;
      const cls = dl == null ? 'nd' : Math.abs(dl) < 0.0005 ? 'eq' : `${dl < 0 ? 'dn' : 'up'}${Math.abs(dl) >= 0.01 ? ' big' : ''}`;
      const tip = `${d} de ${MONTHS[m]}: ${n3(v)} €${dl == null ? '' : Math.abs(dl) < 0.0005 ? ', igual ao dia anterior' : `, ${cents(dl)} cêntimos face ao dia anterior`}`;
      cells.push(`<span class="cd ${cls}" title="${esc(tip)}"><b>${d}</b>${dl != null && Math.abs(dl) >= 0.01 ? `<i>${cents(dl)}</i>` : ''}<span class="sr">${esc(tip)}</span></span>`);
    }
    return `<div class="cal card"><p class="cal-t">${esc(name)} <span>${monthName(y, m)}</span></p><div class="cal-g" role="list">${WD.map((w) => `<span class="cw" aria-hidden="true">${w}</span>`).join('')}${cells.map((c) => c.replace('<span class="cd', '<span role="listitem" class="cd')).join('')}</div></div>`;
  }
  const calendars = (y, m) => `<div class="cals">${FUELS_M.map(([fid, name]) => calendar(y, m, fid, name)).join('')}</div><p class="cal-leg">${[['dn big', 'Desceu 1 cêntimo ou mais'], ['dn', 'Desceu'], ['eq', 'Igual'], ['up', 'Subiu'], ['up big', 'Subiu 1 cêntimo ou mais']].map(([c, t]) => `<span class="li"><span class="cd ${c}"></span>${t}</span>`).join('')}</p>`;

  /** Resumen del mes para el índice y el texto de cada página. */
  function summary(y, m) {
    const ds = daysOf(y, m);
    return Object.fromEntries(FUELS_M.map(([fid]) => {
      const v = ds.map((d) => [d, val(d, fid)]).filter((x) => x[1] != null);
      if (!v.length) return [fid, null];
      const min = v.reduce((a, b) => (b[1] < a[1] ? b : a)), max = v.reduce((a, b) => (b[1] > a[1] ? b : a));
      return [fid, { first: v[0], last: v[v.length - 1], min, max, avg: v.reduce((a, b) => a + b[1], 0) / v.length, n: v.length }];
    }));
  }

  return { months, weeksChart, calendars, summary, monthName, capName, monthUrl, cents, daysOf, FUELS_M };
}
