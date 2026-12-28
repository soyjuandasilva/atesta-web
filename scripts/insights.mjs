// Secciones que salen de los datos que solo tenemos nosotros juntos: el horario y los servicios de cada
// posto (data/details.json) y su precio día a día (data/prices.json). Todo se calcula en cada build.

import { em, de, mean } from './lib.mjs';
import { dayNum } from './prices.mjs';

const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/** «07:00-22:00» → [420, 1320]; cerrado → 0; desconocido → null. «00:00-00:00» no se sabe si es 24 h o vacío. */
export function parseHours(t) {
  if (t === 'Aberto 24 horas') return [0, 1440];
  if (t === 'Fechado') return 0;
  const m = /^(\d\d:\d\d)-(\d\d:\d\d)$/.exec(t || '');
  if (!m) return null;
  const o = min(m[1]);
  let c = min(m[2]);
  if (o === c) return null;
  if (c === 1439) c = 1440;
  if (c < o) c += 1440;
  return [o, c];
}
const isAll = (h) => Array.isArray(h) && h[0] === 0 && h[1] === 1440;
const hhmm = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const span = (h) => (h === 0 ? 'fechado' : isAll(h) ? '24 horas' : `${hhmm(h[0])}–${hhmm(h[1])}`);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// [clave para filtrar, nombre corto, nombre en la DGEG]
export const SERVICES = [['lavagem', 'Lavagem', 'Lavagem'], ['loja', 'Loja', 'Loja de Conveniência'], ['cafe', 'Café', 'Cafetaria'], ['restaurante', 'Restaurante', 'Restaurante'],
  ['wc', 'WC', 'WC'], ['ar', 'Ar para pneus', 'Calibragem de pneus'], ['gas', 'Gás em garrafa', 'Venda de gás doméstico em garrafas'], ['agricola', 'Gasóleo agrícola', 'Venda de gasóleo agrícola'],
  ['viaverde', 'Via Verde', 'Via verde'], ['pesados', 'Descanso de pesados', 'Descanso de pesados']];

export function makeInsights(ctx) {
  const { stations, districts, brands, brandUrl, FUEL, NAT, priced, avg, history, days, today, details, book, forecasts, n1, n2, n3, int, esc, ymd, dayMonth, shortDate, stepChart, hbars, legend } = ctx;
  const link = (s) => `<a href="${s.url}">${esc(s.n)}</a>`;
  const list = (xs) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1]);
  const ct = (v) => { const x = Math.abs(v) * 100; return `${n1(x)} ${n1(x) === '1,0' ? 'cêntimo' : 'cêntimos'}`; };
  const the = (fid) => (fid === 1120 ? 'o GPL' : FUEL[fid].fam === 'gasolina' ? 'a gasolina 95' : 'o gasóleo');
  const ofThe = (fid) => (fid === 1120 ? 'do GPL' : FUEL[fid].fam === 'gasolina' ? 'da gasolina 95' : 'do gasóleo');
  const o_ = (fid) => (FUEL[fid].fam === 'gasolina' ? 'a' : 'o');
  const block = (id, title, intro, body, extra = '') => `<section class="block" aria-labelledby="${id}"><div class="wrap"><div class="head"><div><h2 id="${id}">${title}</h2>${intro ? `<p>${intro}</p>` : ''}</div>${extra}</div>${body}</div></section>`;
  const upFirst = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  // ---------- Horario y servicios ----------
  for (const s of stations) {
    const d = details[s.id] || {};
    s.h = d.h ? d.h.map(parseHours) : null; // [días útiles, sábado, domingo, festivos]
    if (s.h && s.h.every((x) => x === null)) s.h = null;
    s.all24 = !!s.h && s.h.slice(0, 3).every(isAll) && (s.h[3] == null || isAll(s.h[3]));
    s.sunday = !!s.h && Array.isArray(s.h[2]);
    s.sv = new Set((d.s || []).map((n) => SERVICES.find((x) => x[2] === n)?.[0]).filter(Boolean));
    s.pay = d.p || [];
    s.coop = d.x === 'Cooperativa';
  }
  /** «Todos os dias 07:00–22:00», «Seg. a sex. 07:00–21:00 · sáb. 08:00–13:00 · dom. fechado». */
  function hoursText(s) {
    if (!s.h) return '';
    if (s.all24) return '24 horas';
    const [w, a, u] = s.h;
    if (w !== null && same(w, a) && same(a, u)) return `Todos os dias ${span(w)}`;
    const parts = w !== null && same(w, a) ? [['Seg. a sáb.', w], ['dom.', u]] : same(a, u) ? [['Seg. a sex.', w], ['fim de semana', a]] : [['Seg. a sex.', w], ['sáb.', a], ['dom.', u]];
    return upFirst(parts.filter((p) => p[1] !== null).map(([n, h]) => `${n} ${span(h)}`).join(' · '));
  }
  const hoursRows = (s) => (s.h ? [['Segunda a sexta', 0], ['Sábado', 1], ['Domingo', 2], ['Feriados', 3]].filter(([, i]) => s.h[i] !== null).map(([n, i]) => [n, upFirst(span(s.h[i]))]) : []);
  const names = (xs, k = 6) => list(xs.slice(0, k).map(link).concat(xs.length > k ? [`mais ${xs.length - k}`] : []));

  function services(m) {
    const known = m.list.filter((s) => s.h), all = m.list.filter((s) => s.all24), sun = m.list.filter((s) => s.sunday), closed = known.filter((s) => s.h[2] === 0);
    if (!known.length && !m.list.some((s) => s.sv.size)) return '';
    const here = `${em(m.name)} ${esc(m.name)}`, n = m.list.length;
    const paras = [];
    if (known.length) {
      paras.push(all.length ? `${all.length === 1 ? `O ${link(all[0])} é o único posto ${here} que indica estar aberto 24 horas.` : `${all.length} postos ${here} indicam estar abertos 24 horas: ${names(all)}.`}`
        : (() => { const late = known.filter((s) => Array.isArray(s.h[0])).sort((a, b) => b.h[0][1] - a.h[0][1])[0]; return `Nenhum posto ${here} indica estar aberto 24 horas.${late ? ` Nos dias úteis, o que fecha mais tarde é o ${link(late)}, às ${hhmm(late.h[0][1])}.` : ''}`; })());
      paras.push(`${sun.length === known.length && known.length > 1 ? `Os ${known.length} postos com horário conhecido abrem ao domingo.` : sun.length ? `Ao domingo ${sun.length === 1 ? 'abre 1' : `abrem ${sun.length}`} dos ${known.length} com horário conhecido.` : ''}${closed.length && sun.length ? ` ${closed.length === 1 ? 'Fecha' : 'Fecham'}: ${names(closed, 5)}.` : ''}`);
    }
    const rows = SERVICES.map(([k, label]) => [label, priced(m.list, 2101).concat(m.list.filter((s) => !s.p[2101])).filter((s) => s.sv.has(k))]).filter((r) => r[1].length);
    const table = rows.length ? `<dl class="svc">${rows.map(([l, xs]) => `<div><dt>${l}<span>${xs.length} de ${n}</span></dt><dd>${names(xs, 4)}</dd></div>`).join('')}</dl>` : '';
    return block('sv-t', `Horários e serviços dos postos ${here}`, '', `<div class="lead2">${paras.filter(Boolean).map((p) => `<p>${p}</p>`).join('')}</div>${table}<p class="fine">Horários e serviços que cada posto declara à DGEG. Nos feriados podem ser diferentes.</p>`);
  }

  // ---------- Precio día a día ----------
  const T = dayNum(today);
  const FIRST = Math.min(...Object.values(book).flatMap((o) => Object.values(o).map((l) => l[0][0])));
  /** Precio de un posto en un día, o null. */
  const at = (id, fid, d) => { const l = book[id]?.[fid]; if (!l) return null; let v = null; for (const [x, p] of l) { if (x > d) break; v = p; } return v; };
  /** Como [at], pero con el último precio conocido si el posto dejó de comunicarlo unos días. */
  const held = (id, fid, d) => { const l = book[id]?.[fid]; if (!l) return null; let v = null; for (const [x, p] of l) { if (x > d) break; if (p != null) v = p; } return v; };
  const iso = (d) => new Date(d * 86400000).toISOString().slice(0, 10);
  // Las fichas de un mismo concelho piden lo mismo: se calcula una vez por lista.
  const memo = (f) => { const c = new WeakMap(); return (xs, ...a) => { const m = c.get(xs) || c.set(xs, new Map()).get(xs), k = a.join(); if (!m.has(k)) m.set(k, f(xs, ...a)); return m.get(k); }; };
  /** Media diaria de los mismos postos durante todo el periodo: si no, un posto que entra o sale movería la línea. */
  const series = memo((sts, fid, n = 90) => {
    const from = Math.max(FIRST, T - n + 1), panel = sts.filter((s) => s.p[fid] && held(s.id, fid, from) != null);
    if (!panel.length || panel.length < sts.filter((s) => s.p[fid]).length * 0.5) return null;
    const out = [];
    for (let d = from; d <= T; d++) out.push({ d: iso(d), v: mean(panel.map((s) => (d === T ? s.p[fid] : held(s.id, fid, d)))) });
    return { data: out, n: panel.length, change: out[out.length - 1].v - out[0].v };
  });
  const W = Math.min(30, T - FIRST + 1);
  /** Cuántos de los últimos [W] días tuvo cada posto el precio más bajo del grupo (los empates cuentan para todos). */
  const leaders = memo((sts, fid) => {
    const c = new Map();
    let n = 0;
    for (let d = T - W + 1; d <= T; d++) {
      const xs = sts.map((s) => [s, d === T ? s.p[fid] ?? null : at(s.id, fid, d)]).filter((x) => x[1] != null);
      if (xs.length < 2) continue;
      n++;
      const lo = Math.min(...xs.map((x) => x[1]));
      for (const [s, p] of xs) if (p <= lo + 1e-9) c.set(s, (c.get(s) || 0) + 1);
    }
    return { n, rows: [...c].sort((a, b) => b[1] - a[1] || (a[0].p[fid] ?? 9) - (b[0].p[fid] ?? 9)) };
  });
  const changed = (v) => (Math.abs(v) < 0.0005 ? 'está igual' : `${v > 0 ? 'subiu' : 'desceu'} ${ct(v)}`);
  const chartCard = (s, fid, ref, name, refName) => `<div class="card chart-card">${ref ? legend(FUEL[fid].color, name, refName) : ''}${stepChart(s.data, FUEL[fid].color, ref)}</div>`;
  const natSeries = (fid, from) => days.filter((d) => d >= from && history[d][fid]).map((d) => ({ d, v: history[d][fid].nat }));

  function councilHistory(m, fid) {
    const s = series(m.list, fid), L = leaders(m.list, fid);
    if (!s && !L.rows.length) return '';
    const here = `${em(m.name)} ${esc(m.name)}`;
    const p = [];
    if (L.n >= 7 && L.rows.length) {
      const [top, k] = L.rows[0], ties = L.rows.filter((r) => r[1] === k);
      p.push(ties.length > 1 ? `Nos últimos ${L.n} dias, ${list(ties.slice(0, 3).map(([x]) => `o ${link(x)}`))} foram os que mais vezes tiveram ${the(fid)} mais barat${o_(fid)} ${here}: ${k} dias cada um.`
        : k === L.n ? `O ${link(top)} teve ${the(fid)} mais barat${o_(fid)} ${here} em todos os últimos ${L.n} dias.`
        : `Nos últimos ${L.n} dias, o ${link(top)} foi o que mais vezes teve ${the(fid)} mais barat${o_(fid)} ${here}: em ${k} ${k === 1 ? 'dia' : 'dias'}.${L.rows[1] ? ` Segue-se o ${link(L.rows[1][0])}, com ${L.rows[1][1]}.` : ''}`);
      const now = priced(m.list, fid)[0];
      if (now && !ties.some(([x]) => x === now)) p.push(`Hoje o mais barato é o ${link(now)}, por isso vale a pena confirmar o preço do dia antes de sair.`);
    }
    if (s) p.push(`Desde ${dayMonth(ymd(s.data[0].d))}, ${the(fid)} ${changed(s.change)} ${here}. No mesmo período, a média nacional ${changed(NAT[fid] - (natSeries(fid, s.data[0].d)[0]?.v ?? NAT[fid]))}.`);
    const bars = L.n >= 7 && L.rows.length > 1 ? hbars(L.rows.slice(0, 5).map(([x, k], i) => [x.n, k, i === 0, `${k} ${k === 1 ? 'dia' : 'dias'}`]), 0, L.n) : '';
    return block('hi-t', `Qual é o posto mais barato ${here} ao longo do tempo`, '', `<div class="lead2">${p.map((x) => `<p>${x}</p>`).join('')}</div><div class="grid2">${s ? chartCard(s, fid, natSeries(fid, s.data[0].d), m.name, 'Média nacional') : ''}${bars ? `<div class="card fig"><p class="fig-t">Dias com ${the(fid)} mais barat${o_(fid)}</p>${bars}<p class="fig-n">Últimos ${L.n} dias. Quando dois postos empatam, o dia conta para os dois.</p></div>` : ''}</div>`);
  }

  // ---------- ¿Compensa ir al concelho vecino? ----------
  const km = (a, b) => { const dx = (a.lon - b.lon) * 111.32 * Math.cos(a.lat * Math.PI / 180), dy = (a.lat - b.lat) * 110.57; return Math.sqrt(dx * dx + dy * dy); };
  const councils = districts.flatMap((d) => d.councils);
  const ROAD = 1.3, USE = 6;
  function neighbours(m, fid) {
    const mine = priced(m.list, fid)[0];
    if (!mine) return '';
    const rows = councils.filter((c) => c !== m).map((c) => ({ c, k: km(m.center, c.center) })).sort((a, b) => a.k - b.k).slice(0, 5)
      .map(({ c }) => { const s = priced(c.list, fid)[0]; if (!s) return null; const k = km(mine, s) * ROAD; return { c, s, k, net: (mine.p[fid] - s.p[fid]) * 50 - 2 * k * USE / 100 * s.p[fid] }; }).filter(Boolean).sort((a, b) => b.net - a.net);
    if (!rows.length) return '';
    const best = rows[0], here = `${em(m.name)} ${esc(m.name)}`;
    const say = best.net >= 1 ? `Sim: atestar 50 litros no ${link(best.s)}, ${em(best.c.name)} ${esc(best.c.name)}, poupa cerca de ${n2(best.net)} € face ao mais barato ${here}, já descontado o combustível da viagem.`
      : best.net > 0 ? `Quase nada: o melhor caso é o ${link(best.s)}, ${em(best.c.name)} ${esc(best.c.name)}, e poupa menos de 1 € em 50 litros depois de descontada a viagem.`
      : `Não: o que se poupa nos concelhos vizinhos não paga a viagem. ${upFirst(here)}, o mais barato é o ${link(mine)}, a ${n3(mine.p[fid])} €.`;
    return block('vz-t', `Compensa abastecer fora ${de(m.name)} ${esc(m.name)}?`, '', `<div class="lead2"><p>${say}</p></div><div class="tbl"><table><thead><tr><th>Concelho vizinho</th><th class="num">${FUEL[fid].short}</th><th class="num">Poupança em 50 l</th></tr></thead><tbody>${rows.map((r) => `<tr><td><a href="${r.c.url}">${esc(r.c.name)}</a><small>${esc(r.s.n)} · ~${Math.round(r.k)} km</small></td><td class="num">${n3(r.s.p[fid])} €</td><td class="num"><span class="diff ${r.net >= 1 ? 'lo' : r.net < 0 ? 'hi' : 'eq'}">${r.net > 0 ? '+' : '−'}${n2(Math.abs(r.net))} €</span></td></tr>`).join('')}</tbody></table></div><p class="fine">Comparamos o posto mais barato de cada concelho com o mais barato ${here}. Ida e volta desde esse posto, com um carro que gasta ${USE} litros aos 100 km; a distância é aproximada.</p>`);
  }

  // ---------- Distrito ----------
  function districtRanking(d) {
    const rows = d.councils.map((c) => ({ c, g: avg(c.list, 2101), p: avg(c.list, 3201), n24: c.list.filter((s) => s.all24).length, ch: series(c.list, 2101, 30)?.change ?? null })).sort((a, b) => (a.g ?? 9) - (b.g ?? 9));
    const ch = (v) => (v == null ? '<span class="muted">—</span>' : `<span class="diff ${Math.abs(v) < 0.0005 ? 'eq' : v < 0 ? 'lo' : 'hi'}">${v > 0 ? '+' : v < 0 ? '−' : ''}${n1(Math.abs(v) * 100)}</span>`);
    const drops = rows.filter((r) => r.ch != null && r.c.list.length >= 3).sort((a, b) => a.ch - b.ch), f = drops[0], l = drops[drops.length - 1];
    const intro = f && f !== l ? ` Em ${W} dias, o gasóleo ${changed(f.ch)} em <a href="${f.c.url}">${esc(f.c.name)}</a> e ${changed(l.ch)} em <a href="${l.c.url}">${esc(l.c.name)}</a>, os dois extremos entre os concelhos com três ou mais postos.` : '';
    return block('dc-t', `Concelhos do distrito ${de(d.name)} ${esc(d.name)}, do mais barato ao mais caro`, `Preço médio de hoje em cada concelho.${intro}`, `<div class="tbl"><table data-sortable><thead><tr><th>Concelho</th><th class="num">Postos</th><th class="num" aria-sort="ascending">Gasóleo</th><th class="num">Gasolina 95</th><th class="num">${W} dias (cênt.)</th><th class="num">24 horas</th></tr></thead><tbody>${rows.map((r) => `<tr><td><a href="${r.c.url}">${esc(r.c.name)}</a></td><td class="num">${int(r.c.list.length)}</td><td class="num">${r.g ? n3(r.g) + ' €' : '—'}</td><td class="num">${r.p ? n3(r.p) + ' €' : '—'}</td><td class="num">${ch(r.ch)}</td><td class="num">${r.n24 || '—'}</td></tr>`).join('')}</tbody></table></div><p class="fine">«${W} dias»: quanto mudou o gasóleo. «24 horas»: postos que declaram estar sempre abertos.</p>`);
  }
  function districtText(d) {
    const rank = (day) => { const xs = Object.entries(history[day]?.[2101]?.d || {}).sort((a, b) => a[1] - b[1]); return xs.findIndex((x) => x[0] === d.name) + 1; };
    const a = days.filter((x) => x <= iso(T - 30)).pop(), b = days[days.length - 1], r0 = a && rank(a), r1 = rank(b);
    const h24 = d.list.filter((s) => s.all24), L = leaders(d.list, 2101);
    return [r0 && r1 ? (r0 === r1 ? `Há 30 dias, o distrito já era o ${r1}.º mais barato do país no gasóleo.` : `No gasóleo, passou de ${r0}.º para ${r1}.º distrito mais barato em 30 dias.`) : '',
      L.n >= 7 && L.rows[0] ? `Nos últimos ${L.n} dias, o posto que mais vezes teve o gasóleo mais barato do distrito foi o ${link(L.rows[0][0])}, ${em(L.rows[0][0].m)} ${esc(L.rows[0][0].m)}: ${L.rows[0][1]} dias.` : '',
      h24.length ? `${h24.length === 1 ? '1 posto declara' : `${h24.length} postos declaram`} estar abertos 24 horas${h24.length > 1 ? `; o mais barato no gasóleo é o ${link(priced(h24, 2101)[0] || h24[0])}` : ''}.` : ''].filter(Boolean);
  }

  // ---------- Marca ----------
  function brandHistory(b, fid) {
    const s = series(b.list, fid);
    if (!s) return '';
    const nat = natSeries(fid, s.data[0].d), natCh = NAT[fid] - nat[0].v;
    const gap0 = s.data[0].v - nat[0].v, gap1 = s.data[s.data.length - 1].v - NAT[fid];
    const side = (g) => (Math.abs(g) < 0.0005 ? 'igual à média' : `${ct(g)} ${g < 0 ? 'abaixo' : 'acima'} da média`);
    return `<div class="card chart-card"><h3>${FUEL[fid].short} ${esc(b.name)}</h3><p class="fig-n">Desde ${dayMonth(ymd(s.data[0].d))}, ${changed(s.change)}; a média nacional ${changed(natCh)}. Estava ${side(gap0)} e agora está ${side(gap1)}.</p>${legend(FUEL[fid].color, b.name, 'Média nacional')}${stepChart(s.data, FUEL[fid].color, nat)}</div>`;
  }
  function brand(b) {
    const N = esc(b.name), charts = [2101, 3201].map((f) => brandHistory(b, f)).join('');
    const hist = charts ? block('be-t', `Evolução do preço do gasóleo e da gasolina ${N}`, `A média dos postos ${N} comparada com a de todos os postos do país.`, `<div class="grid2">${charts}</div>`) : '';
    // Simple frente a aditivado, en los mismos postos.
    const pairs = [[2101, 2105, 'Gasóleo'], [3201, 3205, 'Gasolina 95']].map(([a, c, t]) => { const x = b.list.filter((s) => s.p[a] && s.p[c]); return x.length >= 5 ? { t, n: x.length, a: mean(x.map((s) => s.p[a])), c: mean(x.map((s) => s.p[c])) } : null; }).filter(Boolean);
    const add = pairs.length ? block('ba-t', `${N}: combustível simples ou aditivado?`, `Quanto custa a mais o combustível especial nos postos ${N} que vendem os dois tipos.`, `<div class="tbl"><table><thead><tr><th>Combustível</th><th class="num">Simples</th><th class="num">Especial</th><th class="num">Diferença</th><th class="num">Em 50 litros</th></tr></thead><tbody>${pairs.map((p) => `<tr><td>${p.t}<small>${int(p.n)} postos</small></td><td class="num">${n3(p.a)} €</td><td class="num">${n3(p.c)} €</td><td class="num">${n1((p.c - p.a) * 100)} cênt.</td><td class="num">${n2((p.c - p.a) * 50)} €</td></tr>`).join('')}</tbody></table></div><p class="fine">O especial leva aditivos de limpeza. Lê <a href="/blog/gasoleo-simples-ou-aditivado-vale-a-pena/">quando compensa o aditivado</a>.</p>`) : '';
    // Comparación con las otras marcas grandes.
    const cmp = (fid) => { const xs = brands.filter((x) => x === b || x.list.length >= 40).map((x) => [x, avg(x.list, fid)]).filter((x) => x[1]).sort((p, q) => p[1] - q[1]); return xs.length < 3 ? '' : `<div class="card fig"><p class="fig-t">${FUEL[fid].short}, média de hoje</p>${hbars(xs.map(([x, v]) => [x.name, v, x === b, `${n3(v)} €`]), Math.min(...xs.map((x) => x[1])) - 0.02, Math.max(...xs.map((x) => x[1])))}<p class="fig-n">Marcas com pelo menos 40 postos. As barras não começam em zero.</p></div>`; };
    const c = cmp(2101) + cmp(3201);
    const comp = c ? block('bm-t', `${N} comparada com outras marcas`, 'Preço médio de hoje em cada marca.', `<div class="grid2">${c}</div>`, '<a class="btn btn-line" href="/marcas/">Ver todas as marcas</a>') : '';
    const known = b.list.filter((s) => s.h), h24 = b.list.filter((s) => s.all24), sv = SERVICES.map(([k, l]) => [l, b.list.filter((s) => s.sv.has(k)).length]).filter((x) => x[1]).sort((p, q) => q[1] - p[1]).slice(0, 6);
    const best = priced(h24, 2101).slice(0, 5);
    const serv = known.length >= 5 ? block('bs-t', `Postos ${N} abertos 24 horas e serviços`, '', `<div class="lead2"><p>${h24.length ? `${int(h24.length)} dos ${int(known.length)} postos ${N} com horário conhecido ${h24.length === 1 ? 'declara' : 'declaram'} estar abertos 24 horas.${best.length ? ` Os que têm o gasóleo mais barato: ${list(best.map((s) => `${link(s)} (${esc(s.m)}, ${n3(s.p[2101])} €)`))}.` : ''}` : `Nenhum dos ${int(known.length)} postos ${N} com horário conhecido declara estar aberto 24 horas.`}</p>${sv.length ? `<p>Serviços mais comuns: ${list(sv.map(([l, n]) => `${l.toLowerCase().replace(/^wc/, 'WC').replace(/^via verde/, 'Via Verde')} (${int(n)})`))}, segundo o que cada posto declara à DGEG.</p>` : ''}</div>`) : '';
    return { hist, add, comp, serv };
  }

  // ---------- Posto ----------
  function posto(s, m, main) {
    const ser = series([s], main), L = leaders(m.list, main), mine = L.rows.find((r) => r[0] === s)?.[1] || 0;
    if (!ser) return '';
    const log = (book[s.id]?.[main] || []).filter((x) => x[1] != null && x[0] > T - 30), moves = log.filter(([d]) => d > FIRST).length;
    const p = [`Desde ${dayMonth(ymd(ser.data[0].d))}, ${the(main)} ${changed(ser.change)} neste posto.${moves ? ` Mudou de preço ${moves === 1 ? 'uma vez' : `${moves} vezes`} nos últimos 30 dias.` : ''}`,
      L.n >= 7 && m.list.filter((x) => x.p[main]).length > 1 ? (mine ? `Foi o mais barato ${de(m.name)} ${esc(m.name)} em ${mine} dos últimos ${L.n} dias.` : `Não foi o mais barato ${de(m.name)} ${esc(m.name)} em nenhum dos últimos ${L.n} dias${L.rows[0] ? `; o que mais vezes o foi é o ${link(L.rows[0][0])}` : ''}.`) : ''].filter(Boolean);
    const ref = m.list.length > 1 ? series(m.list, main)?.data : null;
    return block('ph-t', `Evolução do preço ${ofThe(main)} neste posto`, '', `<div class="lead2">${p.map((x) => `<p>${x}</p>`).join('')}</div><div style="max-width:760px">${chartCard(ser, main, ref, s.n, `Média ${de(m.name)} ${m.name}`)}</div>`);
  }

  // ---------- Previsiones pasadas frente a lo que pasó ----------
  const FM = [['gasoleo', 2101, 'Gasóleo'], ['gasolina', 3201, 'Gasolina 95'], ['gpl', 1120, 'GPL']];
  const record = Object.keys(forecasts).sort().map((mon) => {
    const d = dayNum(mon), before = days.filter((x) => x < mon).pop(), after = iso(d + 2);
    if (!before || !history[after] || after >= today) return null; // se mide al cerrar el miércoles
    return { mon, re: forecasts[mon].re, f: FM.map(([k, fid]) => { const v = forecasts[mon][k], real = history[after][fid].nat - history[before][fid].nat;
      const dir = Math.abs(real) < 0.003 ? 'eq' : real > 0 ? 'up' : 'down';
      return { ...v, real, dir, ok: v.k === 'up' || v.k === 'down' ? v.k === dir : null }; }) };
  }).filter(Boolean).reverse();
  const score = FM.map(([k, , name], i) => { const xs = record.map((r) => r.f[i]).filter((x) => x.ok != null); return { k, name, ok: xs.filter((x) => x.ok).length, n: xs.length }; });
  const scoreText = () => `Nas últimas ${record.length} semanas acertou na direção em ${list(score.filter((x) => x.n).map((x) => `${x.ok} de ${x.n} no caso ${x.k === 'gasolina' ? 'da gasolina' : x.k === 'gpl' ? 'do GPL' : 'do gasóleo'}`))}`;
  function forecastRecord() {
    if (record.length < 2) return '';
    const say = (x) => (x.k === 'up' ? 'subia' : x.k === 'down' ? 'descia' : 'sem previsão') + (x.c ? ` ~${n1(x.c).replace(/,0$/, '')} cênt.` : '');
    const cell = (x) => `<td><span class="fr-p">Previsto: ${say(x)}</span><span class="fr-r ${x.ok == null ? 'na' : x.ok ? 'ok' : 'ko'}"><b>${x.ok == null ? '' : x.ok ? '✓ ' : '✗ '}${x.dir === 'eq' ? 'Quase igual' : x.dir === 'up' ? 'Subiu' : 'Desceu'}</b> ${x.real > 0 ? '+' : x.real < 0 ? '−' : ''}${n1(Math.abs(x.real) * 100)} cênt.</span></td>`;
    const gpl = score[2];
    return block('ac-t', 'A previsão acertou nas semanas anteriores?', `${scoreText()}.${gpl.n >= 3 && gpl.ok / gpl.n < 0.5 ? ' No GPL a previsão vale pouco: as notícias falam de «combustíveis» em geral e o preço do GPL quase não mexe de uma semana para a outra.' : ''}`,
      `<div class="tbl fr"><table><thead><tr><th>Segunda-feira</th>${FM.map((x) => `<th>${x[2]}</th>`).join('')}</tr></thead><tbody>${record.slice(0, 10).map((r) => `<tr><td><b>${shortDate(ymd(r.mon))}</b></td>${r.f.map(cell).join('')}</tr>`).join('')}</tbody></table></div><p class="fine">Comparamos a média nacional de domingo com a de quarta-feira, quando quase todos os postos já mudaram o preço. Menos de 0,3 cêntimos conta como «quase igual».${record.some((r) => r.re) ? ' As semanas até 28 de dezembro de 2026 foram recalculadas com o método atual e as notícias que tínhamos guardadas no domingo anterior.' : ''}</p>`);
  }

  // ---------- Informe del mes: distritos, concelhos y marcas con la media de todos los días del mes ----------
  /** Datos del informe de un mes, o null si el histórico por posto no lo cubre. */
  function monthData(y, m) {
    const ds = days.filter((d) => +d.slice(0, 4) === y && +d.slice(5, 7) - 1 === m), nums = ds.map(dayNum).filter((d) => d >= FIRST);
    if (nums.length < 7 || nums.length < ds.length) return null;
    const month = new Map(); // posto → { fid: media de los días en que comunicó precio }
    for (const s of stations) month.set(s, Object.fromEntries([2101, 3201].map((f) => { const v = nums.map((d) => at(s.id, f, d)).filter((x) => x != null); return [f, v.length ? mean(v) : null]; })));
    const of = (xs, f) => { const v = xs.map((s) => month.get(s)[f]).filter((x) => x != null); return v.length ? mean(v) : null; };
    const by = (f) => (a, b) => (a[f] ?? 9) - (b[f] ?? 9);
    const first = ds[0], last = ds[ds.length - 1];
    const cs = councils.filter((c) => [2101, 3201].every((f) => c.list.filter((s) => month.get(s)[f] != null).length >= 3)).map((c) => ({ c, 2101: of(c.list, 2101), 3201: of(c.list, 3201) })).filter((x) => x[2101] && x[3201]);
    const dist = districts.map((d) => { const avgH = (f) => mean(ds.map((x) => history[x]?.[f]?.d?.[d.name]).filter((x) => x != null)); const inD = cs.filter((x) => d.councils.includes(x.c)).sort(by(2101));
      return { d, 2101: avgH(2101), 3201: avgH(3201), ch: history[last][2101].d[d.name] - history[first][2101].d[d.name], lo: inD[0], hi: inD[inD.length - 1] }; }).sort(by(2101));
    const br = brands.filter((b) => b.list.length >= 20 && brandUrl.get(b.name)).map((b) => ({ b, 2101: of(b.list, 2101), 3201: of(b.list, 3201) })).filter((x) => x[2101] && x[3201]).sort(by(2101));
    return { first, last, cs: cs.sort(by(2101)), dist, br };
  }
  function monthReport(y, m, name, current) {
    const R = monthData(y, m);
    if (!R) return '';
    const { cs, dist, br } = R, c0 = cs[0], c1 = cs[cs.length - 1], b0 = br[0], b1 = br[br.length - 1], d0 = dist[0], d1 = dist[dist.length - 1];
    const cl = (c) => `<a href="${c.url}">${esc(c.name)}</a>`, bl = (b) => `<a href="${brandUrl.get(b.name)}">${esc(b.name)}</a>`;
    const until = `${ymd(R.first).getUTCDate()} a ${dayMonth(ymd(R.last))}`;
    const facts = [`O concelho com o gasóleo mais barato foi ${cl(c0.c)} (${n3(c0[2101])} €) e o mais caro ${cl(c1.c)} (${n3(c1[2101])} €): ${n2((c1[2101] - c0[2101]) * 50)} € de diferença em 50 litros.`,
      `Por distrito, o gasóleo mais barato esteve ${em(d0.d.name)} ${esc(d0.d.name)} (${n3(d0[2101])} €) e o mais caro ${em(d1.d.name)} ${esc(d1.d.name)} (${n3(d1[2101])} €).`,
      `Entre as marcas com pelo menos 20 postos, a mais barata no gasóleo foi ${bl(b0.b)} (${n3(b0[2101])} €) e a mais cara ${bl(b1.b)} (${n3(b1[2101])} €): ${n2((b1[2101] - b0[2101]) * 50)} € em 50 litros.`];
    const cTable = (xs, t) => `<div><h3>${t}</h3><div class="tbl"><table><thead><tr><th>Concelho</th><th class="num">Gasóleo</th><th class="num">Gasolina 95</th></tr></thead><tbody>${xs.map((x) => `<tr><td>${cl(x.c)}<small>${esc(x.c.list[0].d)}</small></td><td class="num">${n3(x[2101])} €</td><td class="num">${n3(x[3201])} €</td></tr>`).join('')}</tbody></table></div></div>`;
    const sign = (v) => `<span class="diff ${Math.abs(v) < 0.0005 ? 'eq' : v < 0 ? 'lo' : 'hi'}">${v > 0 ? '+' : v < 0 ? '−' : ''}${n1(Math.abs(v) * 100)}</span>`;
    const url = 'https://abastecehoje.pt/historico/' + name.normalize('NFD').replace(/\p{M}/gu, '').replace(' de ', '-') + '/';
    return block('mr-t', `Balanço de ${name}: onde foi mais barato abastecer`, `Preço médio de ${until}${current ? '. O mês ainda não terminou e os números são atualizados todos os dias' : ''}.`, `<ul class="lead2">${facts.map((f) => `<li>${f}</li>`).join('')}</ul>`) +
      block('mc-t', 'Os concelhos mais baratos e mais caros', 'Ordenados pelo gasóleo simples. Só concelhos com três ou mais postos que vendam os dois combustíveis.', `<div class="grid2">${cTable(cs.slice(0, 10), 'Mais baratos')}${cTable(cs.slice(-10).reverse(), 'Mais caros')}</div>`) +
      block('md-t', 'Preço médio por distrito', 'Toca no nome de uma coluna para ordenar.', `<div class="tbl"><table data-sortable class="wide1"><thead><tr><th>Distrito</th><th class="num" aria-sort="ascending">Gasóleo</th><th class="num">Gasolina 95</th><th class="num">Gasóleo no mês (cênt.)</th></tr></thead><tbody>${dist.map((x) => `<tr><td><a href="${x.d.url}">${esc(x.d.name)}</a>${x.lo && x.lo !== x.hi ? `<small>Mais barato: ${esc(x.lo.c.name)}</small><small>Mais caro: ${esc(x.hi.c.name)}</small>` : ''}</td><td class="num">${n3(x[2101])} €</td><td class="num">${n3(x[3201])} €</td><td class="num">${sign(x.ch)}</td></tr>`).join('')}</tbody></table></div><p class="fine">A última coluna é a diferença entre o primeiro e o último dia com dados.</p>`) +
      block('mm-t', 'Preço médio por marca', 'Marcas com pelo menos 20 postos no continente.', `<div class="tbl"><table data-sortable><thead><tr><th>Marca</th><th class="num" aria-sort="ascending">Gasóleo</th><th class="num">Gasolina 95</th></tr></thead><tbody>${br.map((x) => `<tr><td>${bl(x.b)}</td><td class="num">${n3(x[2101])} €</td><td class="num">${n3(x[3201])} €</td></tr>`).join('')}</tbody></table></div>`) +
      block('mf-t', 'Usar estes dados', '', `<div class="lead2"><p>Jornalistas, autarquias e investigadores podem usar estas tabelas livremente, com a indicação «Fonte: Abastece Hoje, com dados da DGEG» e a ligação <a href="${url}">${url.replace('https://', '')}</a>.</p><p>Como calculamos: a média de cada posto em todos os dias em que comunicou preço à DGEG e, depois, a média dos postos de cada concelho ou marca. Contamos o preço de tabela do combustível simples, sem cartões nem descontos, e incluímos os postos das autoestradas. Só Portugal continental.</p></div>`);
  }

  return { monthData, monthReport, hoursText, hoursRows, services, series, leaders, councilHistory, neighbours, districtRanking, districtText, brand, posto, forecastRecord, scoreText, record, SERVICES };
}
