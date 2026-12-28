// Genera la web estática en dist/ a partir de data/.
//   SITE_URL    dirección pública (por defecto https://atesta.pages.dev)
//   SITE_INDEX  «1» para dejar que Google indexe; si no, todas las páginas llevan noindex.
//   GA_ID       ID de medición de Google Analytics (por defecto el de abastecehoje.pt).
//               Solo se usa con SITE_INDEX=1, y solo carga si el visitante acepta las cookies.
//   ADSENSE_CLIENT  ID de editor de AdSense (por defecto ca-pub-5508082102949272; «off» lo desactiva).
//               Solo con SITE_INDEX=1. Si está, carga
//               el código de AdSense en todas las páginas, cambia nuestro aviso de cookies por el
//               aviso de consentimiento de Google (CMP certificada, TCF) y usa los textos
//               legales con publicidad. El aviso se configura en AdSense › Privacidade e mensagens.
//   CF_BEACON_TOKEN  token de Cloudflare Web Analytics. Solo con SITE_INDEX=1. Cuenta todas las
//               visitas sin cookies (no necesita consentimiento), porque GA solo ve a quien acepta.

import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { FUELS, FUEL, slug, mean, todayLisbon, mondayVerdict, em, de } from './lib.mjs';
import { makeIllustrations } from './illustrations.mjs';
import { legalPages, aboutPage } from './legal.mjs';
import { makeInsights } from './insights.mjs';
import { readBook } from './prices.mjs';
import { makeSummaries } from './summaries.mjs';
import { makeGuides } from './guides.mjs';
import { loadPosts, blogHelpers, blogData } from './blog.mjs';
import { makeMonths } from './months.mjs';

const SITE = (process.env.SITE_URL || 'https://atesta.pages.dev').replace(/\/$/, '');
const INDEX = process.env.SITE_INDEX === '1';
const GA_ID = INDEX ? (process.env.GA_ID || 'G-Y7DF16S9PX') : '';
const ADS_ENV = (process.env.ADSENSE_CLIENT || 'ca-pub-5508082102949272').trim();
const ADS = INDEX && ADS_ENV !== 'off' ? ADS_ENV : '';
if (ADS && !/^ca-pub-\d{10,20}$/.test(ADS)) throw new Error(`ADSENSE_CLIENT no válido: «${ADS}» (debe ser ca-pub-seguido de números)`);
const CFA = INDEX ? (process.env.CF_BEACON_TOKEN || '').trim() : '';
if (CFA && !/^[0-9a-f]{32}$/i.test(CFA)) throw new Error(`CF_BEACON_TOKEN no válido: «${CFA}» (32 caracteres hexadecimales)`);
const LEGAL = legalPages({ ads: !!ADS, cfa: !!CFA });
// Pásala a true cuando la app esté en Google Play: vuelven /app/, la banda, los enlaces de cabecera, menú y pie,
// y la frase de /sobre/. Antes, cambia los «brevemente» de la banda y de /app/ por el enlace de instalación.
const APP_LIVE = false;
const ABOUT = aboutPage({ ads: !!ADS, app: APP_LIVE });
const OUT = 'dist';

const stations = JSON.parse(await readFile('data/stations.json', 'utf8'));
const history = JSON.parse(await readFile('data/history.json', 'utf8'));
let news = [];
try { news = JSON.parse(await readFile('data/news.json', 'utf8')); } catch {}
const optional = async (f) => { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return {}; } };
const details = await optional('data/details.json'), forecasts = await optional('data/forecasts.json'), book = await readBook();

// ---------- Formato ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n3 = (v) => v.toLocaleString('pt-PT', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const n2 = (v) => v.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n1 = (v) => v.toLocaleString('pt-PT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const int = (v) => v.toLocaleString('pt-PT');
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const ymd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const longDate = (dt) => `${dt.getUTCDate()} de ${MONTHS[dt.getUTCMonth()]} de ${dt.getUTCFullYear()}`;
const dayMonth = (dt) => `${dt.getUTCDate()} de ${MONTHS[dt.getUTCMonth()]}`;
const cents = (diff) => `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${n1(Math.abs(diff) * 100)} cênt.`;
const updatedText = (u) => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/.exec(u || ''); return m ? `${+m[3]}/${+m[2]}/${m[1]} às ${m[4]}` : ''; };
const MON3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const shortDate = (dt) => `${dt.getUTCDate()} ${MON3[dt.getUTCMonth()]}`;

// ---------- Títulos ----------
// Search Console: las páginas salen en el top 10 sin clics. El precio y la fecha en el título
// dan una razón para pulsar. Se elige la variante más completa que quepa en ~65 caracteres
// (lo que Google enseña sin cortar); las cifras cambian con cada actualización de los datos.
const TITLE_MAX = 65;
const fit = (...opts) => opts.filter(Boolean).find((o) => o.length <= TITLE_MAX) || opts.filter(Boolean).pop();
const BRANDED = (t) => (t.length + 16 <= TITLE_MAX ? `${t} | Abastece Hoje` : t);
/** «Gasóleo», «Gasolina 95», «GPL» con mayúscula; para dentro de una frase, en minúscula. */
const fuelWord = (fid) => FUEL[fid].short;
const fuelLow = (fid) => (fid === 1120 ? 'GPL' : FUEL[fid].short.toLowerCase());
/** Lista de postos en JSON-LD (ItemList) para que Google entienda que la página es un listado. */
const itemList = (name, list) => (list.length ? { '@context': 'https://schema.org', '@type': 'ItemList', name, numberOfItems: list.length,
  itemListElement: list.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + s.url, name: s.n })) } : null);

// ---------- Marcas ----------
const BRAND_NAMES = { BP: 'BP', OZ: 'OZ', Q8: 'Q8', DPP: 'DPP', LECLERC: 'E.Leclerc', TFUEL: 'TFuel', BXPRESS: 'BXpress', 'Genérico': 'Sem marca' };
function brandName(b) {
  if (BRAND_NAMES[b]) return BRAND_NAMES[b];
  return b.split(/(\s+)/).map((w) => (BRAND_NAMES[w] || (w.length <= 3 && w === w.toUpperCase() && /[A-Z]/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))).join('');
}
const tileText = (b) => (b === 'Sem marca' ? 'POSTO' : b.replace(/[^A-Za-zÀ-ÿ0-9]/g, '').slice(0, 4).toUpperCase());

// Logotipos de las marcas: los mismos que la app (res/drawable-nodpi/brand_*.webp). Cepsa es ahora Moeve.
const LOGO_RULES = [[['galp', 'petrogal'], 'galp'], [['repsol', 'campsa', 'petronor'], 'repsol'], [['bp'], 'bp'], [['prio'], 'prio'],
  [['moeve', 'cepsa'], 'moeve'], [['shell'], 'shell'], [['totalenergies', 'total'], 'totalenergies'], [['intermarche', 'ecomarche'], 'intermarche'],
  [['leclerc'], 'leclerc'], [['auchan', 'jumbo'], 'auchan'], [['alves bandeira'], 'alvesbandeira'], [['q8'], 'q8'], [['esso'], 'esso'],
  [['avia'], 'avia'], [['petroprix'], 'petroprix']];
function logoKey(brand) {
  const b = slug(brand).replace(/-/g, ' ');
  for (const [keys, logo] of LOGO_RULES) if (keys.some((k) => new RegExp(`(^| )${k}( |$)`).test(b))) return logo;
  return null;
}
/** Logotipo grande de la marca, con su forma real (el de Intermarché es alargado). */
const WIDE_LOGOS = { intermarche: [192, 36] };
const brandLogo = (g, name) => { const [w, h] = WIDE_LOGOS[g] || [192, 192]; return `<div class="brand-logo${WIDE_LOGOS[g] ? ' wide' : ''}"><img src="/assets/logos/${g}.webp" alt="Logotipo ${esc(name)}" width="${w}" height="${h}"></div>`; };
/** Contenido del cuadrado de marca: el logotipo si lo hay; si no, las iniciales. */
const tile = (s) => (s.g ? `<span class="tile logo" aria-hidden="true"><img src="/assets/logos/${s.g}.webp" alt="" width="36" height="36" loading="lazy" decoding="async"></span>` : `<span class="tile" aria-hidden="true">${esc(tileText(s.B))}</span>`);

// ---------- Datos derivados ----------
for (const s of stations) {
  s.B = brandName(s.b);
  s.g = logoKey(s.b);
  s.ds = slug(s.d);
  s.ms = slug(s.m);
  s.url = `/posto/${slug(s.n)}-${s.id}/`;
}
const byId = new Map(stations.map((s) => [s.id, s]));
const groupBy = (xs, f) => xs.reduce((m, x) => { const k = f(x); (m.get(k) || m.set(k, []).get(k)).push(x); return m; }, new Map());
// Nombre para el título: la gente busca «prio leiria» o «galp abrantes», pero en la DGEG muchos
// postos se llaman como la empresa («SOSEPOR, LDA.»). Si al nombre le falta la marca o el
// sitio, el título usa «Marca Localidade»; si dos postos coinciden, se añade el nombre.
const hasWord = (hay, needle) => (' ' + slug(hay).replace(/-/g, ' ') + ' ').includes(' ' + slug(needle).replace(/-/g, ' ') + ' ');
for (const s of stations) {
  const loc = s.l || s.m;
  const brandOk = s.b === 'Genérico' || hasWord(s.n, s.B.split(/[ .]/)[0]);
  const locOk = hasWord(s.n, loc) || hasWord(s.n, s.m);
  s.label = brandOk && locOk ? tidyCaps(s.n) : s.b === 'Genérico' ? `${tidyCaps(s.n)} ${loc}` : `${s.B} ${loc}`;
}
/** «INTERMARCHÉ ALCÁCER DO SAL» → «Intermarché Alcácer do Sal» (solo si el nombre viene todo en mayúsculas). */
function tidyCaps(n) {
  if (n !== n.toUpperCase() || !/[A-ZÀ-Ý]{4}/.test(n)) return n;
  const low = new Set(['de', 'do', 'da', 'dos', 'das', 'e']);
  return n.toLowerCase().split(/(\s+)/).map((w, i) => (/\d/.test(w) || (w.length <= 2 && !low.has(w)) ? w.toUpperCase()
    : low.has(w) && i ? w : w.charAt(0).toUpperCase() + w.slice(1))).join('');
}
{
  const seen = groupBy(stations, (s) => slug(s.label));
  for (const g of seen.values()) if (g.length > 1) for (const s of g) if (s.label !== tidyCaps(s.n)) s.label = `${s.label} (${tidyCaps(s.n)})`;
  // Si aún coinciden (mismo nombre en la misma localidad), la calle los distingue.
  for (const g of groupBy(stations, (s) => slug(s.label)).values()) if (g.length > 1) for (const s of g) if (s.a) s.label = `${s.label.replace(/ \(.*\)$/, '')} (${s.a})`;
}
const coll = new Intl.Collator('pt-PT');
const districts = [...groupBy(stations, (s) => s.d)].map(([name, list]) => ({
  name, slug: slug(name), list, url: `/postos/${slug(name)}/`,
  councils: [...groupBy(list, (s) => s.m)].map(([m, l]) => ({ name: m, slug: slug(m), list: l, url: `/postos/${slug(name)}/${slug(m)}/` })).sort((a, b) => coll.compare(a.name, b.name)),
})).sort((a, b) => coll.compare(a.name, b.name));
const councilOf = new Map();
for (const d of districts) for (const c of d.councils) { c.district = d; for (const s of c.list) councilOf.set(s.id, c); }

const priced = (list, fid) => list.filter((s) => s.p[fid]).sort((a, b) => a.p[fid] - b.p[fid] || a.id - b.id);
const avg = (list, fid) => mean(list.filter((s) => s.p[fid]).map((s) => s.p[fid]));
const NAT = Object.fromEntries(FUELS.map((f) => [f.id, avg(stations, f.id)]));
const COUNT = Object.fromEntries(FUELS.map((f) => [f.id, stations.filter((s) => s.p[f.id]).length]));

const brands = [...groupBy(stations.filter((s) => s.b !== 'Genérico'), (s) => s.B)]
  .map(([name, list]) => ({ name, list, slug: slug(name), url: `/marcas/${slug(name)}/` }))
  .filter((b) => b.list.length >= 5).sort((a, b) => b.list.length - a.list.length);
const brandPages = brands.filter((b) => b.list.length >= 10);
const brandUrl = new Map(brandPages.map((b) => [b.name, b.url]));

// Último dato de la DGEG y fechas.
const lastUpdate = stations.reduce((m, s) => Object.values(s.u).reduce((mm, u) => (u > mm ? u : mm), m), '');
const today = todayLisbon();
const todayD = ymd(today);
const nextMonday = new Date(todayD); nextMonday.setUTCDate(todayD.getUTCDate() + (((8 - todayD.getUTCDay()) % 7) || 7));
const days = Object.keys(history).sort();
const MO = makeMonths({ history, days, ymd, n1, n3, esc, MONTHS });
const firstDay = days[0];

/** Variación de la media nacional frente a hace 7 días (o null si aún no hay datos). */
function weekChange(fid) {
  const target = new Date(todayD); target.setUTCDate(target.getUTCDate() - 7);
  const ref = days.filter((d) => ymd(d) <= target).pop();
  if (!ref || !history[ref][fid]) return null;
  return NAT[fid] - history[ref][fid].nat;
}

// ---------- 7 segmentos (misma geometría que la app) ----------
const S = { W: 10, H: 18, T: 2.2, G: 0.45, GAP: 3, SK: 0.1 };
const DIG = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
const h = S.T / 2;
const hs = (x0, x1, y) => [[x0, y], [x0 + h, y - h], [x1 - h, y - h], [x1, y], [x1 - h, y + h], [x0 + h, y + h]];
const vs = (x, y0, y1) => [[x, y0], [x + h, y0 + h], [x + h, y1 - h], [x, y1], [x - h, y1 - h], [x - h, y0 + h]];
const SHAPES = [hs(h + S.G, S.W - h - S.G, h), vs(S.W - h, h + S.G, S.H / 2 - S.G), vs(S.W - h, S.H / 2 + S.G, S.H - h - S.G), hs(h + S.G, S.W - h - S.G, S.H - h), vs(h, S.H / 2 + S.G, S.H - h - S.G), vs(h, h + S.G, S.H / 2 - S.G), hs(h + S.G, S.W - h - S.G, S.H / 2)];
const poly = (pts) => `<polygon points="${pts.map(([x, y]) => `${+(x + (S.H - y) * S.SK).toFixed(2)},${+y.toFixed(2)}`).join(' ')}"/>`;
const SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
  DIG.map((bits, d) => `<g id="d${d}" fill="currentColor">${SHAPES.filter((_, i) => bits & (1 << i)).map(poly).join('')}</g>`).join('') +
  `<g id="dg" fill="currentColor">${SHAPES.map(poly).join('')}</g><g id="dp" fill="currentColor">${poly([[0, S.H - S.T], [S.T, S.H - S.T], [S.T, S.H], [0, S.H]])}</g></defs></svg>`;

function segParts(text) {
  let x = 0, prev = '', out = '';
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') {
      if (prev === 'd') x += S.GAP;
      const X = +x.toFixed(2);
      out += `<use href="#dg" class="off" x="${X}"/><use href="#d${ch}" class="on" x="${X}"/>`;
      x += S.W; prev = 'd';
    } else if (ch === ',') { x += 0.8; out += `<use href="#dp" class="on" x="${+x.toFixed(2)}"/>`; x += S.T + 0.8; prev = 'p'; }
  }
  return { w: +(x + S.H * S.SK).toFixed(2), uses: out };
}
function segSvg(text) {
  const p = segParts(text);
  return `<svg viewBox="0 0 ${p.w} ${S.H}" aria-hidden="true">${p.uses}</svg>`;
}
/** Cifras de 7 segmentos dentro de una ilustración: esquina en (x, y), altura h. */
function segAt(text, x, y, h) {
  const p = segParts(text);
  return `<svg x="${x}" y="${y}" height="${h}" width="${+(h * p.w / S.H).toFixed(1)}" viewBox="0 0 ${p.w} ${S.H}">${p.uses}</svg>`;
}
const ICON_D = (await readFile('src/brand/icon.svg', 'utf8')).match(/fill="#05722B" d="([^"]+)"/)[1];
const ILL = makeIllustrations({ segAt, n3, FUEL, ICON_D });
/** Mapa con los 4 postos de gasóleo más baratos de la lista (el primero, marcado). */
const mapArt = (list) => { const p = priced(list, 2101).slice(0, 4); const pos = [[96, 100], [262, 74], [118, 196], [296, 150]]; return ILL.map(p.map((s, i) => [...pos[i], s.p[2101], i === 0])); };
const heroTop = (inner, art) => `<div class="hero-top"><div class="hero-text">${inner}</div><div class="illus">${art}</div></div>`;
/** Precio en el panel del totem. */
function seg(price, fid, size = '', unit = false) {
  const t = n3(price);
  return `<span class="seg${size ? ' seg-' + size : ''}" style="--bar:${FUEL[fid].color}" role="img" aria-label="${t} euros por litro">${segSvg(t)}${unit ? '<span class="u">€/l</span>' : ''}</span>`;
}
const SEG_CLIENT = `window.ahSeg=function(p,f){var C=${JSON.stringify(Object.fromEntries(FUELS.map((x) => [x.id, x.color])))};var t=p.toFixed(3).replace('.',','),x=0,pv='',o='';for(var i=0;i<t.length;i++){var c=t[i];if(c>='0'&&c<='9'){if(pv==='d')x+=3;o+='<use href="#dg" class="off" x="'+x.toFixed(2)+'"/><use href="#d'+c+'" class="on" x="'+x.toFixed(2)+'"/>';x+=10;pv='d';}else{x+=.8;o+='<use href="#dp" class="on" x="'+x.toFixed(2)+'"/>';x+=3;pv='p';}}return '<span class="seg" style="--bar:'+C[f]+'" role="img" aria-label="'+t+' euros por litro"><svg viewBox="0 0 '+(x+1.8).toFixed(2)+' 18" aria-hidden="true">'+o+'</svg></span>';};`;

// ---------- Piezas ----------
// Logotipo de Abastece Hoje (src/brand/): logo.svg cambia de colores solo en modo oscuro.
const BRAND_V = createHash('md5').update(await readFile('src/brand/logo.svg')).update(await readFile('src/brand/icon.svg')).digest('hex').slice(0, 8);
const LOGO = `<img src="/assets/brand/logo.svg?v=${BRAND_V}" alt="Abastece Hoje" width="113" height="44">`;
const ARROW = { up: '<svg class="trend up" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>', down: '<svg class="trend down" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/></svg>' };

const NAV = [['/gasoleo/', 'Gasóleo'], ['/gasolina/', 'Gasolina'], ['/gpl/', 'GPL'], ['/proxima-semana/', 'Próxima semana'], ['/postos/', 'Postos'], ['/blog/', 'Blog']];

function crumbs(items) {
  const html = `<ol class="crumbs">${items.map(([u, t], i) => `<li>${i === items.length - 1 ? `<span aria-current="page">${esc(t)}</span>` : `<a href="${u}">${esc(t)}</a>`}</li>`).join('')}</ol>`;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([u, t], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: SITE + u })) };
  return { html: `<nav aria-label="Estás aqui">${html}</nav>`, ld };
}

function stationRow(s, fid, { best = false, sub } = {}) {
  return `<a class="row" href="${s.url}">${tile(s)}<span style="min-width:0"><span class="n">${esc(s.n)}${best ? '<span class="best">Mais barato</span>' : ''}</span><span class="a">${esc(sub ?? `${s.B} · ${s.l || s.m}`)}</span></span><span class="km">${esc(s.m)}</span>${seg(s.p[fid], fid)}</a>`;
}

/** Enlaces a las páginas de las marcas presentes en [list], con cuántos postos tiene cada una aquí. */
function brandLinks(list, id, title) {
  const m = new Map();
  for (const s of list) if (brandUrl.has(s.B)) m.set(s.B, (m.get(s.B) || 0) + 1);
  const xs = [...m].sort((a, b) => b[1] - a[1]);
  if (!xs.length) return '';
  return `<section class="block" aria-labelledby="${id}"><div class="wrap"><div class="head"><div><h2 id="${id}">${title}</h2><p>Preço médio de cada marca em todo o país e os seus postos mais baratos.</p></div></div><div class="places">${xs.map(([b, n]) => `<a href="${brandUrl.get(b)}"><b>${esc(b)}</b><span>${n} ${n === 1 ? 'posto' : 'postos'} aqui${((a) => (a ? ` · gasóleo ${n3(a)} € no país` : ''))(avg(brands.find((x) => x.name === b).list, 2101))}</span></a>`).join('')}</div></div></section>`;
}

function diffCell(v, ref) {
  if (v == null) return '<td class="num">—</td>';
  const d = v - ref, w = Math.min(56, Math.abs(d) / 0.08 * 56);
  return `<td class="num">${n3(v)} €</td><td class="num"><span class="diff ${Math.abs(d) < 0.0005 ? 'eq' : d < 0 ? 'lo' : 'hi'}">${cents(d)}<span class="bar" style="width:${w.toFixed(0)}px"></span></span></td>`;
}

const appBand = (title = 'Alertas de preço no teu telemóvel') => !APP_LIVE ? '' : `<section class="block" aria-labelledby="app-t"><div class="wrap"><div class="app"><div><h2 id="app-t">${title}</h2><p>Diz o preço que queres pagar e o Abastece Hoje avisa-te quando um posto da tua zona chegar lá. Também tens o mapa de todos os postos, os teus favoritos e a previsão de segunda-feira. Grátis, para Android, brevemente no Google Play.</p></div><a class="btn" href="/app/">Ver a app Abastece Hoje</a></div></div></section>`;

const VERDICT = {
  up: { say: 'Deve subir', tip: 'Se puderes, atesta antes de segunda-feira.' },
  down: { say: 'Deve descer', tip: 'Se puderes, espera por segunda-feira para atestar.' },
  unclear: { say: 'Sem previsão clara', tip: 'As notícias desta semana não apontam numa direção. Abastece quando precisares.' },
};
const FAM = {
  gasoleo: { label: 'gasóleo', of: 'do gasóleo', main: 2101, page: '/gasoleo/' },
  gasolina: { label: 'gasolina', of: 'da gasolina', main: 3201, page: '/gasolina/' },
  gpl: { label: 'GPL', of: 'do GPL', main: 1120, page: '/gpl/' },
};
// Noticias que cuentan para la previsión del próximo lunes: las publicadas desde el lunes de esta semana.
const WEEK_START = +nextMonday - 7 * 86400000;
const verdicts = Object.fromEntries(Object.keys(FAM).map((k) => [k, mondayVerdict(news, k, WEEK_START)]));
/** Texto y consejo de la previsión; sin noticias todavía, lo dice en vez de «sem previsão clara». */
const NO_NEWS = { say: 'Ainda sem previsão', tip: 'As estimativas para segunda-feira costumam sair à quinta-feira. Até lá, abastece quando precisares.' };
const vinfo = (v) => (v.none ? NO_NEWS : VERDICT[v.kind]);

const FAM_CAP = { gasoleo: 'Gasóleo', gasolina: 'Gasolina', gpl: 'GPL' };
const FC_ICON = {
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>',
  unclear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8l-4 4 4 4M17 8l4 4-4 4M3 12h18"/></svg>',
  wait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  fill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M4 10h11M15 8l3 3v6a1.5 1.5 0 0 0 3 0V9l-3-3"/></svg>',
};
const FC_ACT = { down: ['wait', 'Espera por segunda-feira para atestar'], up: ['fill', 'Atesta antes de segunda-feira'], unclear: ['fill', 'Abastece quando precisares'] };

/** Tarjeta de la previsión de segunda-feira para [fam]. [ctx] = { fid, price, label }: el precio de
 *  referencia de la página (la media nacional, la del concelho o la del posto). */
function nextCard(fam, ctx = null) {
  const v = verdicts[fam], k = v.kind;
  const days = Math.round((nextMonday - todayD) / 86400000);
  const when = days === 1 ? 'amanhã' : `daqui a ${days} dias`;
  const c = k === 'unclear' ? null : v.cents;
  const sign = k === 'up' ? 1 : -1;
  const say = k === 'unclear' ? `${FAM_CAP[fam]}: ${v.none ? 'ainda sem previsão' : 'sem previsão clara'}` : `${FAM_CAP[fam]} deve ${k === 'up' ? 'subir' : 'descer'}${c ? ` <span class="fc-cents">~${n1(c).replace(/,0$/, '')} cêntimos</span>` : ''}`;
  const nums = ctx && ctx.price ? [`<div><span class="lb">${esc(ctx.label)}</span>${seg(ctx.price, ctx.fid)}</div>`,
    ...(c ? [`<div class="fc-est"><span class="lb">Segunda-feira (estimativa)</span>${seg(ctx.price + sign * c / 100, ctx.fid)}</div>`,
      `<div><span class="lb">Num depósito de 50 litros</span><b>~${n2(c / 2)} € ${k === 'up' ? 'a mais' : 'a menos'}</b></div>`] : [])] : [];
  const total = v.up + v.down;
  const conf = k === 'unclear'
    ? (total ? `<p class="fc-conf-t">${v.down} ${v.down === 1 ? 'notícia aponta' : 'notícias apontam'} para descida e ${v.up} para subida.</p>` : '<p class="fc-conf-t">Ainda não há notícias sobre o preço da próxima semana. As primeiras estimativas costumam sair à quinta-feira.</p>')
    : `<p class="fc-conf-t">${v.evidence.length} de ${total} ${total === 1 ? 'notícia desta semana aponta' : 'notícias desta semana apontam'} para ${k === 'up' ? 'subida' : 'descida'}</p><div class="fc-bar" aria-hidden="true"><i style="width:${Math.round(v.evidence.length / total * 100)}%"></i></div>`;
  const ev = ctx && ctx.news === false ? [] : v.evidence.slice(0, 6);
  const [ic, act] = v.none ? ['fill', 'Previsão a partir de quinta-feira'] : FC_ACT[k];
  return `<div class="fc fc-${k}" aria-labelledby="next-${fam}">
<h2 id="next-${fam}">Preço ${FAM[fam].of} na próxima semana</h2>
<p class="fc-when">${FC_ICON.cal}Segunda-feira, ${dayMonth(nextMonday)} · ${when}</p>
<p class="fc-say">${FC_ICON[k]}<span>${say}</span></p>
<p class="fc-act">${FC_ICON[ic]}${act}</p>
${nums.length ? `<div class="fc-nums">${nums.join('')}</div>` : ''}
<div class="fc-conf">${conf}</div>
<div class="fc-foot">${ev.length ? `<details><summary>Ver ${ev.length === 1 ? 'a notícia' : `as ${ev.length} notícias`}</summary><ul>${ev.map((n) => `<li><a href="${esc(n.link)}" rel="nofollow noopener" target="_blank">${esc(n.title)}</a> · ${esc(n.source)}</li>`).join('')}</ul></details>` : '<span></span>'}<a class="btn btn-line" href="/proxima-semana/">Ver a previsão completa</a></div>
</div>`;
}

/** Previsión de segunda-feira del combustible principal de la página, en su propia sección. */
const nextBlock = (fid, price, label, news = true) => (fid ? `<section class="block"><div class="wrap"><div style="max-width:760px">${nextCard(FUEL[fid].fam, { fid, price, label, news })}</div></div></section>` : '');

// ---------- Gráfico de escalones ----------
function stepChart(series, color, ref = null) {
  const data = series.filter((p) => p.v != null);
  if (data.length < 2) return '';
  const refs = (ref || []).filter((p) => p.v != null && p.d >= data[0].d);
  const vals = data.concat(refs).map((p) => p.v), lo = Math.min(...vals), hi = Math.max(...vals);
  const step = hi - lo > 0.2 ? 0.05 : 0.02;
  const y0 = Math.floor((lo - 0.005) / step) * step, y1 = Math.ceil((hi + 0.005) / step) * step;
  const L = 52, R = 700, T = 14, B = 206;
  const t0 = +ymd(data[0].d), t1 = +ymd(data[data.length - 1].d);
  const X = (d) => L + (R - L) * ((+ymd(d) - t0) / Math.max(1, t1 - t0));
  const Y = (v) => B - (B - T) * (v - y0) / (y1 - y0 || 1);
  let grid = '';
  for (let t = y0; t <= y1 + 1e-9; t += step) grid += `<line x1="${L}" x2="${R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" stroke="var(--line)"/><text x="${L - 8}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end">${n2(t)}</text>`;
  let d = `M${X(data[0].d).toFixed(1)} ${Y(data[0].v).toFixed(1)}`;
  for (let i = 1; i < data.length; i++) d += ` H${X(data[i].d).toFixed(1)} V${Y(data[i].v).toFixed(1)}`;
  let rd = refs.length > 1 ? `M${X(refs[0].d).toFixed(1)} ${Y(refs[0].v).toFixed(1)}` : '';
  if (rd) for (let i = 1; i < refs.length; i++) rd += ` H${X(refs[i].d).toFixed(1)} V${Y(refs[i].v).toFixed(1)}`;
  const labels = [0, 0.25, 0.5, 0.75, 1].map((f) => data[Math.round(f * (data.length - 1))]).filter((p, i, a) => a.indexOf(p) === i)
    .map((p) => { const dt = ymd(p.d); return `<text x="${X(p.d).toFixed(1)}" y="${B + 22}" text-anchor="middle">${dt.getUTCDate()}/${dt.getUTCMonth() + 1}</text>`; }).join('');
  const last = data[data.length - 1];
  return `<svg class="chart" viewBox="0 0 720 240" role="img" aria-label="Evolução do preço médio entre ${esc(data[0].d)} e ${esc(last.d)}">${grid}<path d="${d} V${B} H${X(data[0].d).toFixed(1)} Z" fill="${color}" fill-opacity=".12"/>${rd ? `<path d="${rd}" fill="none" stroke="var(--ink-2)" stroke-width="2" stroke-dasharray="5 4"/>` : ''}<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(last.d).toFixed(1)}" cy="${Y(last.v).toFixed(1)}" r="5" fill="${color}" stroke="var(--surface)" stroke-width="2"/>${labels}</svg>`;
}
const legend = (color, name, refName) => `<p class="leg"><span><i style="background:${color}"></i>${esc(name)}</span><span><i class="dash"></i>${esc(refName)}</span></p>`;
/** Barras horizontales: rows = [etiqueta, valor, resaltar, texto]. */
const hbars = (rows, lo, hi) => `<ol class="hbars">${rows.map(([l, v, on, t]) => `<li${on ? ' class="hi"' : ''}><span class="hb-l">${esc(l)}</span><span class="hb-t" aria-hidden="true"><i style="width:${Math.max(2, 100 * (v - lo) / (hi - lo || 1)).toFixed(1)}%"></i></span><span class="hb-v">${t}</span></li>`).join('')}</ol>`;
function historyBlock(fid, title, districtName) {
  const pick = (d) => (districtName ? history[d][fid]?.d?.[districtName] : history[d][fid]?.nat) ?? null;
  const all = days.map((d) => ({ d, v: pick(d) })).filter((p) => p.v != null);
  const periods = [[30, '30 dias'], [90, '90 dias'], [365, '1 ano']].filter(([n], i) => i === 0 || all.length > [0, 30, 90][i]);
  const head = `<div class="head"><div><h2 id="hist-${fid}">${title}</h2><p>Média de cada dia. Os postos mudam o preço sobretudo às segundas-feiras, por isso a linha anda aos degraus.</p></div>`;
  if (all.length < 2) {
    return `<section class="block" aria-labelledby="hist-${fid}"><div class="wrap">${head}</div><div class="card empty">O Abastece Hoje guarda a média de cada dia desde ${longDate(ymd(firstDay))}. O gráfico aparece aqui a partir de amanhã e cresce todos os dias.</div></div></section>`;
  }
  const blocks = periods.map(([n], i) => {
    const s = all.slice(-n), lo = Math.min(...s.map((p) => p.v)), hi = Math.max(...s.map((p) => p.v)), ch = s[s.length - 1].v - s[0].v;
    return `<div data-period="${n}"${i === periods.length - 1 ? '' : ' hidden'}><div class="chart-stats"><div><span>Hoje</span><b>${n3(s[s.length - 1].v)} €</b></div><div><span>Mínimo</span><b>${n3(lo)} €</b></div><div><span>Máximo</span><b>${n3(hi)} €</b></div><div><span>Variação</span><b style="color:var(--${ch > 0 ? 'up' : 'down'})">${cents(ch)}</b></div></div>${stepChart(s, FUEL[fid].color)}</div>`;
  }).join('');
  const chips = periods.length > 1 ? `<div class="chips" role="group" aria-label="Período">${periods.map(([n, t], i) => `<button type="button" data-p="${n}" aria-pressed="${i === periods.length - 1}">${t}</button>`).join('')}</div>` : '';
  return `<section class="block" aria-labelledby="hist-${fid}" data-periods><div class="wrap">${head}${chips}</div><div class="card chart-card">${blocks}</div></div></section>`;
}

// ---------- Selector de postos más baratos ----------
// En el HTML van ya las listas del combustible por defecto (para Google y sin JavaScript).
// Los demás combustibles y «perto de ti» los dibuja app.js con /dados/postos.json.
function picker({ fuels, defaultFuel, title, intro, id, autoLocate = false }) {
  const opts = [['', 'Portugal (todos)', '/postos/', 'Ver todos os distritos'], ...districts.map((d) => [d.slug, d.name, d.url, `Ver todos os postos de ${d.name}`])];
  const f = defaultFuel;
  const lists = [`<div class="list" data-d="" data-f="${f}">${priced(stations, f).slice(0, 8).map((s, i) => stationRow(s, f, { best: i === 0 })).join('')}</div>`];
  for (const d of districts) {
    const p = priced(d.list, f).slice(0, 8);
    if (p.length) lists.push(`<div class="list" data-d="${d.slug}" data-f="${f}" hidden>${p.map((s, i) => stationRow(s, f, { best: i === 0 })).join('')}</div>`);
  }
  return `<section class="block" aria-labelledby="${id}"><div class="wrap" data-picker data-fuel="${f}"${autoLocate ? ' data-auto-locate' : ''}>
<div class="head"><div><h2 id="${id}">${title}</h2><p>${intro}</p></div></div>
${fuels.length > 1 ? `<div class="chips fuels" role="group" aria-label="Combustível" data-fuels>${fuels.map((x) => `<button type="button" data-f="${x}" aria-pressed="${x === f}"><i style="background:${FUEL[x].color}"></i>${FUEL[x].short}</button>`).join('')}</div>` : ''}
<div class="controls">
<label for="${id}-d">Distrito<select id="${id}-d">${opts.map(([v, t, u, m]) => `<option value="${v}" data-url="${u}" data-more="${esc(m)}">${esc(t)}</option>`).join('')}</select></label>
<button class="btn btn-line" type="button" data-near><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>Perto de mim</button>
<div class="chips" role="group" aria-label="Ordenar" data-sort hidden><button type="button" data-s="price" aria-pressed="true">Mais baratos</button><button type="button" data-s="dist" aria-pressed="false">Mais perto</button></div>
<div class="fchips"><button type="button" data-now aria-pressed="false" hidden>Aberto agora</button></div>
</div>
<p class="status" role="status"></p>
${lists.join('\n')}<div class="list" data-dyn-list hidden></div>
<template><a class="row" href="{url}">{tile}<span style="min-width:0"><span class="n">{name}</span><span class="a">{addr}</span></span><span class="km">{km}</span>{seg}</a></template>
<p style="margin-top:14px"><a data-more href="/postos/">Ver todos os distritos</a></p></div></section>`;
}

/** Buscador de concelhos, marcas y postos (app.js). Sin JavaScript no aparece. */
const searchBox = (id) => `<form class="find" role="search" data-find hidden><label for="${id}">Procura o teu concelho, marca ou posto</label><div class="find-in"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="${id}" type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="Ex.: Albufeira, Galp Leiria" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="${id}-l"></div><ul id="${id}-l" role="listbox" aria-label="Resultados" hidden></ul><p class="find-s" role="status"></p></form>`;

/** Lista de postos de un concelho: precios, horario y servicios, con filtros (app.js). */
function councilList(m, list, cols) {
  const has = (f) => { const n = list.filter(f).length; return n > 0 && n < list.length; };
  const known = list.filter((s) => s.h).length;
  const filters = [known ? ['aberto', 'Aberto agora'] : null, has((s) => s.all24) ? ['24h', '24 horas'] : null, has((s) => s.sunday) ? ['dom', 'Abre ao domingo'] : null,
    ...[['loja', 'Loja'], ['lavagem', 'Lavagem'], ['wc', 'WC'], ['gas', 'Gás em garrafa']].filter(([k]) => has((s) => s.sv.has(k)))].filter(Boolean);
  const tags = (s) => [...IN.SERVICES.filter(([k]) => ['loja', 'lavagem', 'cafe', 'wc'].includes(k) && s.sv.has(k)).map((x) => x[1])].filter(Boolean);
  const rows = list.map((s) => `<li class="st" data-p='${JSON.stringify(Object.fromEntries(cols.filter((f) => s.p[f]).map((f) => [f, s.p[f]])))}'${s.h ? ` data-h='${JSON.stringify(s.h)}'` : ''} data-s="${[s.all24 ? '24h' : '', s.sunday ? 'dom' : '', ...s.sv].filter(Boolean).join(' ')}">${tile(s)}<div class="st-m"><a class="n" href="${s.url}">${esc(s.n)}</a><span class="a">${esc(s.B)} · ${esc(s.l || s.a)}</span><span class="st-h"><span data-open></span>${esc(IN.hoursText(s) || 'Horário não indicado')}</span>${tags(s).length ? `<span class="tags">${tags(s).map((t) => `<i>${t}</i>`).join('')}</span>` : ''}</div><div class="st-p">${cols.map((f) => `<span data-f="${f}"><small>${FUEL[f].short}</small>${s.p[f] ? seg(s.p[f], f, 's') : '<span class="muted">—</span>'}</span>`).join('')}</div></li>`).join('');
  const bar = list.length >= 3 ? `<div class="st-bar" data-js hidden>${cols.length > 1 ? `<div class="chips" role="group" aria-label="Ordenar por preço" data-by>${cols.map((f, i) => `<button type="button" data-f="${f}" aria-pressed="${i === 0}">${FUEL[f].short}</button>`).join('')}</div>` : ''}${filters.length ? `<div class="fchips" role="group" aria-label="Filtrar postos" data-filters>${filters.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false">${t}</button>`).join('')}</div>` : ''}</div><p class="status" role="status"></p>` : '';
  return `<section class="block" aria-labelledby="ml-t"><div class="wrap" data-stations><div class="head"><div><h2 id="ml-t">Postos ${em(m.name)} ${esc(m.name)}</h2><p>Do mais barato ao mais caro, com o preço ${cols[0] === 2101 ? 'do gasóleo simples' : 'de ' + fuelLow(cols[0])} de hoje.</p></div></div>${bar}<ul class="list sts">${rows}</ul></div></section>`;
}

// Menú del móvil: grupos con iconos en vez de una fila que hay que deslizar.
const MENU = [
  ['Preços de hoje', [['/gasoleo/', 'Gasóleo', 'Média nacional e postos mais baratos', 2101], ['/gasolina/', 'Gasolina', 'Gasolina 95 e 98', 3201], ['/gpl/', 'GPL', 'Autogás', 1120]]],
  ['Previsão e postos', [['/proxima-semana/', 'Próxima semana', 'Sobe ou desce na segunda-feira?', 'trend'], ['/postos/', 'Postos por distrito', 'Todos os postos do país', 'pin'], ['/marcas/', 'Marcas', 'Galp, Repsol, BP, Prio e outras', 'tag'], ['/blog/', 'Blog', 'Análises com os preços de todos os postos', 'doc']]],
];
const MENU_ICON = {
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h7M9 17h7"/>',
};
function menuHtml(nav, path) {
  const cur = (u) => u === path || (u === nav && !MENU.some(([, items]) => items.some(([x]) => x === path)));
  return MENU.map(([h, items]) => `<p class="mh">${h}</p><ul>${items.map(([u, t, d, ic]) => `<li><a href="${u}"${cur(u) ? ' aria-current="page"' : ''}><span class="mi"${typeof ic === 'number' ? ` style="--c:${FUEL[ic].color}"` : ''}>${typeof ic === 'number' ? '<i></i>' : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MENU_ICON[ic]}</svg>`}</span><span><b>${t}</b><small>${d}</small></span></a></li>`).join('')}</ul>`).join('')
    + (APP_LIVE ? `<a class="btn btn-brand" href="/app/">App Abastece Hoje para Android</a>` : '');
}

// ---------- Plantilla ----------
// Aviso de cookies: oculto por defecto; app.js lo muestra si el visitante aún no ha elegido.
const CONSENT_HTML = `<div class="consent" data-consent hidden role="region" aria-label="Cookies"><div class="wrap"><p>Usamos cookies do Google Analytics para contar as visitas e perceber que páginas são úteis. Só as ativamos se aceitares. <a href="/cookies/">Saber mais</a></p><div class="consent-btns"><button type="button" class="btn btn-line" data-consent-choice="denied">Recusar</button><button type="button" class="btn btn-line" data-consent-choice="granted">Aceitar</button></div></div></div>\n`;
// Con AdSense: Consent Mode v2 denegado por defecto en el EEE, Reino Unido y Suiza (el aviso de
// Google lo actualiza con la elección del visitante), Google Analytics y el código de AdSense, que
// trae el aviso de consentimiento configurado en la cuenta.
const EEA = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];
const ADS_HEAD = ADS ? `<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:${JSON.stringify(EEA)}});gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});gtag('js',new Date());${GA_ID ? `gtag('config','${GA_ID}',{allow_google_signals:false});` : ''}</script>
${GA_ID ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
` : ''}<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS}" crossorigin="anonymous"></script>
` : '';
const pages = [];
// Fecha real de cambio por página (fichas de posto: último precio comunicado a la DGEG); el resto usa la de hoy.
const lastmod = new Map();
// Último cambio de plantilla de las fichas (título, descripción, bloques). Súbela cuando cambie la plantilla.
const POSTO_TEMPLATE_DATE = '2026-12-28';
let CSS_V = '', JS_V = '';
// noindex: la página se publica y se enlaza, pero no se indexa ni entra en el sitemap (fichas de posto,
// para que AdSense y Google juzguen el sitio por sus páginas con texto propio).
function layout({ path, title, description, h1Section, body, nav, ld = [], type = 'website', noindex = false }) {
  if (!noindex) pages.push(path);
  const lds = ld.filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('');
  const navHtml = NAV.map(([u, t]) => `<a href="${u}"${u === nav ? ' aria-current="page"' : ''}${u === '/proxima-semana/' ? ' class="hot"' : ''}>${u === '/proxima-semana/' ? '<i aria-hidden="true"></i>' : ''}${t}</a>`).join('');
  return `<!doctype html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${!INDEX ? '<meta name="robots" content="noindex, nofollow">\n' : noindex ? '<meta name="robots" content="noindex, follow">\n' : ''}<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="Abastece Hoje"><meta property="og:locale" content="pt_PT">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${SITE}${path}">
<meta name="theme-color" content="#15803D">
<link rel="icon" href="/assets/brand/icon.svg?v=${BRAND_V}" type="image/svg+xml"><link rel="icon" href="/assets/brand/icon-32.png?v=${BRAND_V}" sizes="32x32"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png?v=${BRAND_V}">
<link rel="preload" href="/assets/fonts/barlowsemicondensed-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/barlow-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v=${CSS_V}">
${ADS ? ADS_HEAD : ''}${lds}
</head>
<body${ADS ? ' data-ads' : GA_ID ? ` data-ga="${GA_ID}"` : ''}>
${SPRITE}
<a class="skip" href="#conteudo">Saltar para o conteúdo</a>
<header class="top"><div class="wrap"><a class="brand" href="/" aria-label="Abastece Hoje, página inicial">${LOGO}</a><nav class="main" aria-label="Secções">${navHtml}</nav>${APP_LIVE ? '<a class="btn btn-brand" href="/app/">Ver a app</a>' : ''}
<details class="menu" data-menu><summary aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path class="l1" d="M4 7h16"/><path class="l2" d="M4 12h16"/><path class="l3" d="M4 17h16"/></svg><span>Menu</span></summary>
<nav class="panel" aria-label="Menu"><div class="wrap">${menuHtml(nav, path)}</div></nav></details></div></header>
<main id="conteudo">
${h1Section}
${body}
</main>
<footer class="foot"><div class="wrap"><div class="cols">
<div><h2>Combustíveis</h2><ul><li><a href="/gasoleo/">Preço do gasóleo</a></li><li><a href="/gasolina/">Preço da gasolina</a></li><li><a href="/gpl/">Preço do GPL</a></li><li><a href="/proxima-semana/">Próxima semana</a></li><li><a href="/blog/">Blog</a></li></ul></div>
<div><h2>Postos por distrito</h2><ul>${districts.slice(0, 9).map((d) => `<li><a href="${d.url}">${esc(d.name)}</a></li>`).join('')}</ul></div>
<div><h2>&nbsp;</h2><ul>${districts.slice(9).map((d) => `<li><a href="${d.url}">${esc(d.name)}</a></li>`).join('')}</ul></div>
<div><h2>Marcas</h2><ul>${brandPages.slice(0, 8).map((b) => `<li><a href="${b.url}">${esc(b.name)}</a></li>`).join('')}<li><a href="/marcas/">Todas as marcas</a></li></ul></div>
</div><div class="legal"><span>Preços da DGEG (Direção-Geral de Energia e Geologia), comunicados pelos postos. Últimos dados: ${esc(updatedText(lastUpdate))}.</span><span>${APP_LIVE ? '<a href="/app/">App Abastece Hoje para Android</a> · ' : ''}<a href="/privacidade/">Privacidade</a> · <a href="/cookies/">Cookies</a> · <a href="/termos/">Termos de utilização</a> · <a href="/sobre/">Sobre e contacto</a>${GA_ID ? ' · <button type="button" class="linkish" data-consent-open>Preferências de cookies</button>' : ''} · © ${todayD.getUTCFullYear()} Abastece Hoje</span></div></div></footer>
${GA_ID && !ADS ? CONSENT_HTML : ''}<script>${SEG_CLIENT}</script>
<script src="/assets/app.js?v=${JS_V}" defer></script>
${CFA ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${CFA}"}'></script>
` : ''}</body>
</html>
`;
}

async function out(path, html) {
  const dir = OUT + path;
  await mkdir(dir, { recursive: true });
  await writeFile(dir + 'index.html', html);
}

const SUM = makeSummaries({ stations, districts, brands, brandUrl, FUEL, FUELS, NAT, priced, avg, history, days, todayD, ymd, n1, n2, n3, int, esc, updatedText });

const IN = makeInsights({ stations, districts, brands, brandUrl, FUEL, NAT, priced, avg, history, days, today, details, book, forecasts, n1, n2, n3, int, esc, ymd, dayMonth, shortDate, stepChart, hbars, legend });

const GUIDE = makeGuides({ stations, districts, brands, brandUrl, NAT, COUNT, priced, avg, mean, n1, n2, n3, int, verdicts, nextMonday, dayMonth });

// ================= Páginas =================
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT + '/assets/fonts', { recursive: true });
const css = await readFile('src/site.css', 'utf8');
const js = await readFile('src/app.js', 'utf8');
CSS_V = createHash('md5').update(css).digest('hex').slice(0, 8);
JS_V = createHash('md5').update(js).digest('hex').slice(0, 8);
await writeFile(OUT + '/assets/site.css', css);
await writeFile(OUT + '/assets/app.js', js);
await cp('src/fonts', OUT + '/assets/fonts', { recursive: true });
await cp('src/logos', OUT + '/assets/logos', { recursive: true });
await cp('src/brand', OUT + '/assets/brand', { recursive: true });

const totalStations = int(stations.length);
const updLine = `Preços comunicados pelos postos à DGEG. Últimos dados: ${updatedText(lastUpdate)}.`;

// ---- Portada ----
{
  const main = [3201, 2101, 3400, 1120];
  const board = main.map((fid) => {
    const ch = weekChange(fid), f = FUEL[fid];
    const page = f.fam === 'gasoleo' ? '/gasoleo/' : f.fam === 'gpl' ? '/gpl/' : '/gasolina/';
    return `<a class="cell" href="${page}"><span class="fuel">${f.short}${ch != null && Math.abs(ch) >= 0.0005 ? ARROW[ch > 0 ? 'up' : 'down'] : ''}</span>${seg(NAT[fid], fid, 'l', true)}<span class="note">${ch != null ? `${Math.abs(ch) < 0.0005 ? 'Igual' : ch > 0 ? 'Subida de ' + n1(ch * 100) + ' cêntimos' : 'Descida de ' + n1(-ch * 100) + ' cêntimos'} esta semana` : `Média em ${int(COUNT[fid])} postos`}</span></a>`;
  }).join('');
  const next = Object.keys(FAM).map((k) => { const v = verdicts[k]; return `<a class="cell" href="/proxima-semana/"><span class="fuel">${k === 'gpl' ? 'GPL' : k === 'gasoleo' ? 'Gasóleo' : 'Gasolina'}</span><span class="next" style="padding:0;background:none"><span class="say ${v.kind}" style="color:var(--${v.kind === 'up' ? 'up' : v.kind === 'down' ? 'down' : 'warn'})">${vinfo(v).say}</span></span><span class="note">${vinfo(v).tip}</span></a>`; }).join('');
  const places = districts.map((d) => `<a href="${d.url}"><b>${esc(d.name)}</b><span>${int(d.list.length)} postos · gasóleo ${n3(avg(d.list, 2101))} €</span></a>`).join('');
  const c = crumbs([['/', 'Abastece Hoje']]);
  const html = layout({
    path: '/', nav: '',
    title: fit(`Preço dos combustíveis hoje (${shortDate(todayD)}): gasóleo ${n3(NAT[2101])} €, gasolina ${n3(NAT[3201])} €`,
      `Combustíveis hoje (${shortDate(todayD)}): gasóleo ${n3(NAT[2101])} €, gasolina ${n3(NAT[3201])} €`,
      `Combustíveis hoje: gasóleo ${n3(NAT[2101])} €, gasolina ${n3(NAT[3201])} €`),
    description: `Hoje, ${dayMonth(todayD)}: gasóleo a ${n3(NAT[2101])} €, gasolina 95 a ${n3(NAT[3201])} € e GPL a ${n3(NAT[1120])} € de média em ${totalStations} postos. Os mais baratos perto de ti e a previsão de segunda-feira.`,
    h1Section: `<section class="hero"><div class="wrap">${heroTop(`<h1>Preços dos combustíveis hoje em Portugal</h1><p class="sub"><span class="dot" aria-hidden="true"></span>Média de hoje em ${totalStations} postos. ${updLine}</p>${searchBox('q')}`, ILL.totem([[3201, NAT[3201]], [2101, NAT[2101]], [1120, NAT[1120]]]))}<div class="board">${board}</div></div></section>`,
    body: picker({ fuels: FUELS.map((x) => x.id), defaultFuel: 2101, title: 'Postos mais baratos perto de ti', intro: 'Mostramos os postos da tua zona. Escolhe o combustível, ordena por preço ou por distância, ou escolhe outro distrito.', id: 'baratos', autoLocate: true }) +
      `<section class="block" aria-labelledby="ps-t"><div class="wrap"><div class="head"><div><h2 id="ps-t">Preços na próxima semana</h2><p>Os preços mudam à segunda-feira. Esta é a previsão para ${dayMonth(nextMonday)}, a partir das notícias desta semana.</p></div><a class="btn btn-line" href="/proxima-semana/">Ver a previsão</a></div><div class="board" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin-top:0">${next}</div></div></section>` +
      `<section class="block" aria-labelledby="dist-t"><div class="wrap"><div class="head"><div><h2 id="dist-t">Postos de combustível por distrito</h2><p>Todos os postos de cada distrito e concelho, com os preços de hoje.</p></div></div><div class="places">${places}</div></div></section>` +
      GUIDE.home() +
      appBand(),
    ld: [GUIDE.homeFaqLd, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Abastece Hoje', url: SITE + '/', inLanguage: 'pt-PT' }],
  });
  await out('/', html);
}

// ---- Páginas por combustible ----
const FAMPAGES = [
  { fam: 'gasoleo', path: '/gasoleo/', main: 2101, types: [2101, 2105], h1: 'Preço do gasóleo hoje em Portugal', name: 'gasóleo',
    faq: [['Quando muda o preço do gasóleo?', 'Os postos costumam mudar os preços à segunda-feira, conforme a variação do mercado na semana anterior. A meio da semana as notícias já dizem se vão subir ou descer.'],
      ['Qual é a diferença entre gasóleo simples e especial?', 'O especial leva aditivos que limpam o motor e custa mais alguns cêntimos por litro. Na Galp chama-se Evologic; na BP, Ultimate; na Repsol, Efitec. Para a maioria dos carros, o simples chega.'],
      ['Porque é que o gasóleo é mais barato em Espanha?', 'Em Espanha os impostos sobre os combustíveis são mais baixos. Junto à fronteira, como em Tui, Ayamonte ou Badajoz, muitos condutores portugueses atestam do outro lado.'],
      ['O que é o desconto extraordinário do ISP?', 'É uma redução temporária do imposto sobre os produtos petrolíferos que o Governo aplica enquanto os preços estão altos. O valor é revisto por portaria, normalmente à sexta-feira, e vale para a semana seguinte. Quando o desconto diminui, parte da descida das cotações não chega à bomba.'],
      ['O que é o preço de referência do gasóleo?', 'É um preço calculado todas as semanas pela ENSE (Entidade Nacional para o Setor Energético) a partir das cotações internacionais e de custos médios de logística e distribuição. Serve para comparar com o preço de venda nos postos e perceber se as margens estão altas.'],
      ['De onde vêm os preços?', 'Da DGEG. Cada posto tem de comunicar o preço sempre que o muda, e o Abastece Hoje lê esses dados várias vezes por dia.']] },
  { fam: 'gasolina', path: '/gasolina/', main: 3201, types: [3201, 3205, 3400], h1: 'Preço da gasolina hoje em Portugal', name: 'gasolina',
    faq: [['Quando muda o preço da gasolina?', 'Os postos costumam mudar os preços à segunda-feira, conforme a variação do mercado na semana anterior. A meio da semana as notícias já dizem se vão subir ou descer.'],
      ['Gasolina 95 ou 98: qual devo pôr?', 'A que o fabricante indica no manual ou na tampa do depósito. Num carro feito para 95, a 98 não traz ganhos que paguem a diferença de preço.'],
      ['O que é a gasolina 95 especial?', 'É gasolina 95 com aditivos de limpeza, como a Galp Evologic ou a BP Ultimate. Custa mais alguns cêntimos por litro.'],
      ['De onde vêm os preços?', 'Da DGEG. Cada posto tem de comunicar o preço sempre que o muda, e o Abastece Hoje lê esses dados várias vezes por dia.']] },
  { fam: 'gpl', path: '/gpl/', main: 1120, types: [1120], h1: 'Preço do GPL hoje em Portugal', name: 'GPL',
    faq: [['Quantos postos vendem GPL Auto?', `Hoje, ${int(COUNT[1120])} dos ${totalStations} postos que comunicam preços à DGEG vendem GPL Auto.`],
      ['Porque é que o GPL é mais barato?', 'O GPL paga muito menos impostos do que a gasolina e o gasóleo. Um carro a GPL gasta mais litros aos 100 km, mas mesmo assim costuma sair mais barato por quilómetro.'],
      ['Quando muda o preço do GPL?', 'Como os outros combustíveis, sobretudo à segunda-feira.'],
      ['De onde vêm os preços?', 'Da DGEG. Cada posto tem de comunicar o preço sempre que o muda, e o Abastece Hoje lê esses dados várias vezes por dia.']] },
];
const TYPE_TEXT = {
  2101: 'O gasóleo normal, para qualquer carro a diesel.',
  2105: 'Com aditivos que limpam o motor: Galp Evologic, BP Ultimate, Repsol Efitec.',
  3201: 'A gasolina normal, a que a maioria dos carros usa.',
  3205: 'Gasolina 95 com aditivos de limpeza, como a Galp Evologic ou a BP Ultimate.',
  3400: 'Mais octanas, para os motores que a pedem no manual.',
};
// Grupos de marcas para comparar márgenes (los impuestos son iguales en todo el país).
const LOWCOST = ['Auchan', 'Intermarché', 'E.Leclerc', 'Petroprix', 'Plenergy', 'BXpress'];
const TRADITIONAL = ['Galp', 'BP', 'Repsol', 'Cepsa', 'Moeve', 'Shell'];
const groupAvg = (names, fid) => avg(stations.filter((s) => names.includes(s.B)), fid);
/** Lo que se ahorra de media en 50 litros eligiendo el posto más barato del concelho en vez de la media. */
function councilSaving(fid) {
  const xs = districts.flatMap((d) => d.councils).map((c) => priced(c.list, fid)).filter((p) => p.length >= 3)
    .map((p) => (mean(p.map((s) => s.p[fid])) - p[0].p[fid]) * 50);
  return { eur: mean(xs), n: xs.length };
}

/** Texto de /gasoleo/: de qué está hecho el precio, por qué cambia entre postos y cómo pagar menos. */
function gasoleoGuide() {
  const fid = 2101, lc = groupAvg(LOWCOST, fid), tr = groupAvg(TRADITIONAL, fid), sv = councilSaving(fid);
  const lcNames = LOWCOST.filter((b) => brandUrl.has(b)).map((b) => `<a href="${brandUrl.get(b)}">${b}</a>`);
  const trNames = TRADITIONAL.filter((b) => brandUrl.has(b)).map((b) => `<a href="${brandUrl.get(b)}">${b}</a>`);
  const join = (xs) => xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1];
  return `<section class="block" aria-labelledby="guia-t"><div class="wrap prose">
<h2 id="guia-t">O que faz o preço do gasóleo</h2>
<p>Cada litro de gasóleo que pagas na bomba junta quatro partes:</p>
<ul>
<li><b>A cotação internacional do gasóleo já refinado</b>, negociada em dólares. Por isso o câmbio entre o euro e o dólar também conta: se o euro perde valor, o gasóleo fica mais caro mesmo que a cotação não mexa.</li>
<li><b>Os custos e as margens</b> de quem refina, transporta, armazena e vende, incluindo o próprio posto.</li>
<li><b>O ISP e a taxa de carbono</b>, valores fixos por litro definidos pelo Estado. Enquanto os preços estiverem altos, o Governo aplica um desconto extraordinário no ISP, revisto por portaria, normalmente à sexta-feira.</li>
<li><b>O IVA de 23 %</b>, que se aplica sobre tudo o resto, impostos incluídos.</li>
</ul>
<p>É por isso que o preço do gasóleo muda sobretudo à segunda-feira: os postos ajustam as tabelas à variação das cotações e do câmbio na semana anterior e ao novo valor do desconto do ISP. A <a href="/proxima-semana/">previsão da próxima semana</a> diz-te se deve subir ou descer.</p>

<h2>Porque é que o gasóleo custa diferente de posto para posto</h2>
<p>Os impostos são iguais em todo o país. O que muda é a margem de cada marca e de cada posto. Hoje, nos postos de hipermercado e de marcas low-cost (${join(lcNames)}), o gasóleo simples custa em média ${n3(lc)} €, contra ${n3(tr)} € nas marcas tradicionais (${join(trNames)}): uma diferença de ${n1((tr - lc) * 100)} cêntimos por litro, ou ${n2((tr - lc) * 50)} € num depósito de 50 litros.</p>
<p>A localização também pesa. Os postos de autoestrada e do centro das cidades costumam ser mais caros; onde há vários postos perto uns dos outros, a concorrência puxa os preços para baixo.</p>

<h2>Como pagar menos pelo gasóleo</h2>
<ul>
<li><b>Compara antes de atestar.</b> Em ${sv.n} concelhos com pelo menos três postos, escolher o mais barato em vez de um posto com o preço médio do concelho poupa, em média, ${n2(sv.eur)} € num depósito de 50 litros. Vê os <a href="/postos/">postos do teu concelho</a>.</li>
<li><b>Atesta antes de uma subida.</b> Se a previsão diz que o gasóleo sobe na segunda-feira, abastece até domingo; se desce, espera, se puderes.</li>
<li><b>Prefere o gasóleo simples.</b> O especial custa hoje, em média, ${n1((NAT[2105] - NAT[2101]) * 100)} cêntimos a mais por litro. Para a maioria dos carros, o simples chega.</li>
<li><b>Usa os descontos.</b> Os cartões das marcas e os talões dos supermercados descontam alguns cêntimos por litro.</li>
<li><b>Gasta menos.</b> Pneus com a pressão certa, menos peso no carro e uma condução suave reduzem o consumo.</li>
</ul></div></section>`;
}

for (const P of FAMPAGES) {
  const fid = P.main, f = FUEL[fid], list = priced(stations, fid), ch = weekChange(fid);
  const cheap = list[0], dear = list[list.length - 1];
  const c = crumbs([['/', 'Abastece Hoje'], [P.path, f.fam === 'gpl' ? 'GPL' : P.name.charAt(0).toUpperCase() + P.name.slice(1)]]);
  const chg = ch == null ? '' : `<span class="chg ${Math.abs(ch) < 0.0005 ? 'flat' : ch > 0 ? 'up' : 'down'}">${Math.abs(ch) < 0.0005 ? 'Igual à semana passada' : (ch > 0 ? 'Subiu ' : 'Desceu ') + n1(Math.abs(ch) * 100) + ' cêntimos esta semana'}</span>`;
  const dRows = districts.map((d) => [d, avg(d.list, fid)]).filter((x) => x[1] != null).sort((a, b) => a[1] - b[1]);
  const bRows = brands.map((b) => [b, avg(b.list, fid), b.list.filter((s) => s.p[fid]).length]).filter((x) => x[1] != null && x[2] >= 5).sort((a, b) => a[1] - b[1]);
  const types = P.types.length > 1 ? `<section class="block" aria-labelledby="tipos-t"><div class="wrap"><div class="head"><div><h2 id="tipos-t">Tipos de ${P.name} e o que custam</h2><p>Média de hoje em Portugal para cada tipo.</p></div></div><div class="types">${P.types.map((t) => `<div class="card type"><h3>${FUEL[t].name}</h3>${seg(NAT[t], t, '', true)}<p>${TYPE_TEXT[t]} À venda em ${int(COUNT[t])} postos.</p></div>`).join('')}</div></div></section>` : '';
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: P.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const html = layout({
    path: P.path, nav: P.path,
    title: fit(`${P.h1.replace(' em Portugal', '')} (${shortDate(todayD)}): ${n3(NAT[fid])} € de média`,
      `${P.h1.replace(' em Portugal', '')}: ${n3(NAT[fid])} € de média`, BRANDED(P.h1)),
    description: `Hoje, ${dayMonth(todayD)}: ${n3(NAT[fid])} € de média em ${int(COUNT[fid])} postos; o mais barato está a ${n3(cheap.p[fid])} € ${em(cheap.l || cheap.m)} ${cheap.l || cheap.m}. Preço por distrito e marca e previsão para segunda-feira.`,
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`<h1>${P.h1}</h1><p class="sub">Média ${f.fam === 'gpl' ? 'do GPL Auto' : (f.fam === 'gasolina' ? 'da ' : 'do ') + f.name.toLowerCase()} em ${int(COUNT[fid])} postos. ${updLine}</p>`, ILL.pump(fid, NAT[fid]))}
<div class="hero-grid"><div class="card today" aria-labelledby="hoje-t"><div class="today-top"><h2 id="hoje-t">${f.name} · média nacional</h2>${chg}</div>${seg(NAT[fid], fid, 'xl', true)}
<div class="range"><div><span>Mais barato hoje</span><b>${n3(cheap.p[fid])} €</b><a href="${cheap.url}">${esc(cheap.n)}</a></div><div><span>Mais caro hoje</span><b>${n3(dear.p[fid])} €</b><a href="${dear.url}">${esc(dear.n)}</a></div><div><span>Diferença em 50 litros</span><b>${n2((dear.p[fid] - cheap.p[fid]) * 50)} €</b><span>entre o mais caro e o mais barato</span></div></div></div>
${nextCard(P.fam, { fid, price: NAT[fid], label: 'Média nacional hoje' })}</div></div></section>`,
    body: SUM.fuel(fid) + picker({ fuels: [fid], defaultFuel: fid, title: `Postos com ${f.fam === 'gasoleo' ? 'o gasóleo' : f.fam === 'gpl' ? 'o GPL' : 'a gasolina'} mais barat${f.fam === 'gasolina' ? 'a' : 'o'}`, intro: 'Os mais baratos de Portugal ou do distrito que escolheres, com o preço de hoje.', id: 'baratos' }) +
      historyBlock(fid, `Evolução do preço ${FAM[P.fam].of}`) +
      `<section class="block" aria-labelledby="dm-t"><div class="wrap"><div class="head"><div><h2 id="dm-t">Preço ${FAM[P.fam].of} por distrito e por marca</h2><p>Média de hoje e diferença face à média nacional de ${n3(NAT[fid])} €.</p></div></div><div class="grid2">
<div class="tbl"><table><thead><tr><th>Distrito</th><th class="num">Média</th><th class="num">Face à média</th></tr></thead><tbody>${dRows.map(([d, v]) => `<tr><td><a href="${d.url}">${esc(d.name)}</a></td>${diffCell(v, NAT[fid])}</tr>`).join('')}</tbody></table></div>
<div class="tbl"><table><thead><tr><th>Marca</th><th class="num">Média</th><th class="num">Face à média</th></tr></thead><tbody>${bRows.map(([b, v, n]) => `<tr><td>${brandUrl.has(b.name) ? `<a href="${b.url}">${esc(b.name)}</a>` : esc(b.name)}<small>${int(n)} postos</small></td>${diffCell(v, NAT[fid])}</tr>`).join('')}</tbody></table></div></div></div></section>` +
      types +
      (P.fam === 'gasoleo' ? gasoleoGuide() : P.fam === 'gasolina' ? GUIDE.gasolina() : GUIDE.gpl()) +
      `<section class="block" aria-labelledby="faq-t"><div class="wrap"><div class="head"><div><h2 id="faq-t">Perguntas sobre o preço ${FAM[P.fam].of}</h2></div></div><div class="card faq">${P.faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p class="ans">${esc(a)}</p></details>`).join('')}</div></div></section>` +
      appBand(`Alertas ${FAM[P.fam].of} no teu telemóvel`),
    ld: [c.ld, faqLd],
  });
  await out(P.path, html);
}

// ---- Próxima semana ----
{
  /** Mes y año del lunes de la previsión y la recomendación del calendario, según el gasóleo
   *  (la flecha del calendario es la suya); si la gasolina va en otra dirección, se dice de qué combustible es. */
  function weekInfo() {
    const k = verdicts.gasoleo.kind, other = verdicts.gasolina.kind !== k;
    const RECO = { down: 'Espera por segunda: deve ficar mais barato', up: 'Atesta antes de segunda: o preço vai subir', unclear: 'Sem tendência clara: abastece quando precisares' };
    const m = MONTHS[nextMonday.getUTCMonth()];
    return { month: m.charAt(0).toUpperCase() + m.slice(1), year: String(nextMonday.getUTCFullYear()),
      reco: verdicts.gasoleo.none ? 'Previsão a partir de quinta-feira' : (other && k !== 'unclear' ? 'Gasóleo · ' : '') + RECO[k] };
  }
  // Evolución del mes en curso: media por semana y calendario de días que subieron o bajaron.
  function monthBlock() {
    const cur = MO.months[0];
    if (!cur) return '';
    const older = MO.months.length > 1;
    return `<section class="block" aria-labelledby="mes-t"><div class="wrap"><div class="head"><div><h2 id="mes-t">Como evoluíram os preços em ${MONTHS[cur.m]}</h2><p>O preço médio de cada semana e, no calendário, os dias em que a média nacional desceu (verde) ou subiu (vermelho).</p></div>${older ? '<a class="more" href="/historico/">Meses anteriores →</a>' : ''}</div>${MO.weeksChart(cur.y, cur.m)}${MO.calendars(cur.y, cur.m)}${older ? '' : '<p class="muted" style="margin-top:14px">No fim do mês, este resumo fica guardado no <a href="/historico/">histórico de preços</a>.</p>'}</div></section>`;
  }
  const c = crumbs([['/', 'Abastece Hoje'], ['/proxima-semana/', 'Próxima semana']]);
  const recent = news.filter((n) => n.t && n.t >= WEEK_START).sort((a, b) => b.t - a.t);
  const fmtNewsDate = (t) => { if (!t) return ''; const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };
  const vtxt = (k) => (verdicts[k].none ? 'ainda não tem previsão' : { up: 'deve subir', down: 'deve descer', unclear: 'não tem previsão clara' }[verdicts[k].kind]);
  // Para el título: «desce ~2 cênt.», «sobe», «sem previsão».
  const vcents = (k) => (verdicts[k].cents ? ` ~${n1(verdicts[k].cents).replace(/,0$/, '')} cênt.` : '');
  const vword = (k) => ({ up: 'sobe', down: 'desce', unclear: 'sem previsão' }[verdicts[k].kind]) + (verdicts[k].kind === 'unclear' ? '' : vcents(k));
  const vlong = (k) => vtxt(k) + (verdicts[k].kind !== 'unclear' && verdicts[k].cents ? ` cerca de ${n1(verdicts[k].cents).replace(/,0$/, '')} cêntimos` : '');
  const psFaq = [
    ['Os combustíveis sobem ou descem na próxima semana?', `Para segunda-feira, ${longDate(nextMonday)}, o gasóleo ${vtxt('gasoleo')}, a gasolina ${vtxt('gasolina')} e o GPL ${vtxt('gpl')}, segundo as notícias publicadas desde segunda-feira.`],
    ['Quando mudam os preços dos combustíveis em Portugal?', 'Sobretudo à segunda-feira. Os postos ajustam as tabelas à variação das cotações internacionais, do câmbio euro-dólar e do desconto do ISP da semana anterior.'],
    ['Quando sai a previsão para a próxima semana?', 'As primeiras estimativas aparecem na imprensa à quinta-feira e confirmam-se à sexta, depois do fecho dos mercados e da portaria do ISP. O Abastece Hoje atualiza a previsão várias vezes por dia.'],
    ['A previsão é fiável?', `${IN.record.length >= 2 ? IN.scoreText() + '. ' : ''}A imprensa calcula a estimativa a partir das cotações da semana, mas os cêntimos exatos variam de posto para posto e o mercado ainda pode mexer até ao fim da semana.`],
  ];
  /** «Na segunda-feira, o gasóleo desceu X»: lo que pasó el último lunes, con nuestro histórico. */
  function mondayBlock() {
    const lastMon = new Date(todayD); lastMon.setUTCDate(todayD.getUTCDate() - ((todayD.getUTCDay() + 6) % 7));
    const iso = (d) => d.toISOString().slice(0, 10);
    const before = days.filter((d) => d < iso(lastMon)).pop();
    const after = days.filter((d) => d >= iso(lastMon)).pop();
    if (!before || !after) return '';
    const rows = [[2101, 'O gasóleo simples'], [3201, 'A gasolina 95'], [1120, 'O GPL Auto']].map(([fid, name]) => {
      const a = history[before][fid]?.nat, b = history[after][fid]?.nat;
      if (a == null || b == null) return '';
      const dlt = b - a;
      return `<li><b>${name}</b> ${Math.abs(dlt) < 0.0005 ? 'ficou igual' : `${dlt > 0 ? 'subiu' : 'desceu'} ${n1(Math.abs(dlt) * 100)} cêntimos`}, para ${n3(b)} € de média.</li>`;
    }).filter(Boolean);
    return rows.length ? `<section class="block" aria-labelledby="sem-t"><div class="wrap prose"><h2 id="sem-t">O que mudou na segunda-feira, ${dayMonth(lastMon)}</h2><p>Comparação entre a média de ${dayMonth(ymd(before))} e a de hoje, com os preços de todos os postos:</p><ul>${rows.join('')}</ul></div></section>` : '';
  }
  const cards = Object.keys(FAM).map((k) => { const v = verdicts[k]; return `<div class="card today"><div class="today-top"><h2>${k === 'gpl' ? 'GPL' : k === 'gasoleo' ? 'Gasóleo' : 'Gasolina'}</h2>${ARROW[v.kind] || ''}</div><div style="font:800 34px/1.04 var(--f-display);color:var(--${v.kind === 'up' ? 'up' : v.kind === 'down' ? 'down' : 'warn'})">${vinfo(v).say}</div><p class="muted">${vinfo(v).tip}</p><p class="muted">Hoje: ${seg(NAT[FAM[k].main], FAM[k].main, 's')} <a href="${FAM[k].page}">Ver o preço ${FAM[k].of}</a></p></div>`; }).join('');
  const html = layout({
    path: '/proxima-semana/', nav: '/proxima-semana/',
    title: verdicts.gasoleo.none && verdicts.gasolina.none ? `Preço dos combustíveis na próxima semana (${shortDate(nextMonday)})` : fit(`Combustíveis na próxima semana (${shortDate(nextMonday)}): gasóleo ${vword('gasoleo')}, gasolina ${vword('gasolina')}`,
      `Próxima semana (${shortDate(nextMonday)}): gasóleo ${vword('gasoleo')}, gasolina ${vword('gasolina')}`,
      BRANDED('Preço dos combustíveis na próxima semana')),
    description: Object.values(verdicts).every((v) => v.none) ? `Segunda-feira, ${dayMonth(nextMonday)}: ainda não há notícias sobre o preço dos combustíveis. As estimativas costumam sair à quinta-feira; vê aqui o que mudou esta segunda.` : `Segunda-feira, ${dayMonth(nextMonday)}: o gasóleo ${vlong('gasoleo')}, a gasolina ${vlong('gasolina')} e o GPL ${vlong('gpl')}. Previsão com as notícias desta semana, atualizada várias vezes por dia.`,
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`<h1>Preço dos combustíveis na próxima semana: ${dayMonth(nextMonday)}</h1><p class="sub">Previsão para segunda-feira, ${longDate(nextMonday)}, quando os postos mudam os preços. Atualizada várias vezes por dia com as notícias desta semana.</p>`, ILL.week(nextMonday, verdicts.gasoleo.kind, weekInfo()))}
<div class="types" style="margin-top:28px">${cards}</div></div></section>`,
    body: `${IN.forecastRecord()}${monthBlock()}<section class="block" aria-labelledby="nw-t"><div class="wrap"><div class="head"><div><h2 id="nw-t">Notícias desta semana sobre os preços</h2><p>As notícias em que se baseia a previsão, publicadas desde segunda-feira.</p></div></div>${recent.length ? `<div class="card news">${recent.slice(0, 12).map((n) => `<a href="${esc(n.link)}" rel="nofollow noopener" target="_blank"><b>${esc(n.title)}</b><span>${esc(n.source)} · ${fmtNewsDate(n.t)}</span></a>`).join('')}</div>` : '<div class="card empty">Ainda não há notícias sobre os preços da próxima semana. As primeiras estimativas costumam sair à quinta-feira, depois de conhecidas as cotações da semana.</div>'}</div></section>
${mondayBlock()}
<section class="block" aria-labelledby="como-t"><div class="wrap prose">
<h2 id="como-t">Quando mudam os preços dos combustíveis</h2>
<p>Em Portugal, os postos mudam os preços sobretudo à segunda-feira. As tabelas novas refletem o que aconteceu na semana anterior: a variação das cotações internacionais dos combustíveis refinados, o câmbio entre o euro e o dólar e o valor do desconto extraordinário do ISP, que o Governo revê por portaria, normalmente à sexta-feira.</p>
<p>Como as cotações são públicas, a partir de quinta-feira a imprensa já consegue estimar se a gasolina, o gasóleo e o GPL vão subir ou descer e quantos cêntimos. É essa estimativa que resumimos no topo da página.</p>
<h2>O que faz os preços subir ou descer</h2>
<ul>
<li><b>As cotações do gasóleo e da gasolina já refinados</b>, que acompanham o preço do petróleo Brent, mas não exatamente: uma refinaria parada ou um inverno frio podem mexer mais com o gasóleo do que com a gasolina.</li>
<li><b>O câmbio euro-dólar.</b> Os combustíveis compram-se em dólares; com o euro mais fraco, ficam mais caros.</li>
<li><b>Os impostos.</b> O ISP e a taxa de carbono são valores fixos por litro e o IVA de 23 % aplica-se sobre tudo. Quando o Governo reduz o desconto extraordinário do ISP, parte da descida das cotações não chega à bomba.</li>
<li><b>As decisões da OPEP+ e a geopolítica</b>, que mexem com o preço do petróleo de um dia para o outro.</li>
</ul>
<h2>Quanto vale a variação no teu depósito</h2>
<p>Uma subida ou descida de poucos cêntimos parece pouco, mas multiplica por cada litro:</p>
</div><div class="wrap"><div class="tbl" style="max-width:640px"><table><thead><tr><th>Variação por litro</th><th class="num">40 litros</th><th class="num">50 litros</th><th class="num">60 litros</th></tr></thead><tbody>${[1, 2, 5, 10].map((c) => `<tr><td>${c} ${c === 1 ? 'cêntimo' : 'cêntimos'}</td>${[40, 50, 60].map((l) => `<td class="num">${n2(c * l / 100)} €</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>
<div class="wrap prose" style="margin-top:28px">
<h2>Como fazemos a previsão</h2>
<p>O Abastece Hoje lê as notícias sobre o preço dos combustíveis várias vezes por dia e separa o que cada título diz de cada combustível: em «gasóleo sobe e gasolina desce», a subida conta para o gasóleo e a descida para a gasolina. Depois conta quantas notícias publicadas desde segunda-feira apontam para cada lado (as anteriores falam da mudança que já aconteceu). Quando não há acordo, dizemos que não há previsão clara.</p>
<p>É uma previsão e não uma garantia: o preço final depende do mercado até ao fim da semana e de cada posto. Na segunda-feira, vê os <a href="/postos/">preços reais de cada posto</a>.</p>
</div></section>
<section class="block" aria-labelledby="faqps-t"><div class="wrap"><div class="head"><div><h2 id="faqps-t">Perguntas sobre os preços da próxima semana</h2></div></div><div class="card faq">${psFaq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p class="ans">${esc(a)}</p></details>`).join('')}</div></div></section>` + appBand('A previsão de segunda-feira no teu telemóvel'),
    ld: [c.ld, { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Preço dos combustíveis na próxima semana', url: SITE + '/proxima-semana/', inLanguage: 'pt-PT', dateModified: new Date().toISOString() },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: psFaq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  });
  await out('/proxima-semana/', html);
}

// ---- Postos: índice, distritos y concelhos ----
{
  const c = crumbs([['/', 'Abastece Hoje'], ['/postos/', 'Postos']]);
  const rows = districts.map((d) => `<tr><td><a href="${d.url}">${esc(d.name)}</a><small>${d.councils.length} concelhos</small></td><td class="num">${int(d.list.length)}</td><td class="num">${n3(avg(d.list, 2101))} €</td><td class="num">${n3(avg(d.list, 3201))} €</td></tr>`).join('');
  await out('/postos/', layout({
    path: '/postos/', nav: '/postos/',
    title: 'Postos de combustível em Portugal por distrito | Abastece Hoje',
    description: `Os ${totalStations} postos de combustível de Portugal continental, por distrito e concelho, com os preços de hoje do gasóleo, gasolina e GPL.`,
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`<h1>Postos de combustível em Portugal</h1><p class="sub">${totalStations} postos em ${districts.length} distritos, com o preço de hoje. ${updLine}</p>${searchBox('q')}`, mapArt(stations))}</div></section>`,
    body: `<section class="block" aria-labelledby="pd-t"><div class="wrap"><div class="head"><div><h2 id="pd-t">Postos por distrito</h2><p>Média de hoje do gasóleo simples e da gasolina 95 em cada distrito. Toca no nome de uma coluna para ordenar.</p></div></div><div class="tbl"><table data-sortable><thead><tr><th>Distrito</th><th class="num">Postos</th><th class="num">Gasóleo</th><th class="num">Gasolina 95</th></tr></thead><tbody>${rows}</tbody></table></div></div></section>` + GUIDE.postos() + appBand(),
    ld: [c.ld],
  }));

  for (const d of districts) {
    const cd = crumbs([['/', 'Abastece Hoje'], ['/postos/', 'Postos'], [d.url, d.name]]);
    const cheapest = (fid) => priced(d.list, fid).slice(0, 8);
    const ag = avg(d.list, 2101), a95 = avg(d.list, 3201);
    const dCheap = cheapest(2101)[0];
    await out(d.url, layout({
      path: d.url, nav: '/postos/',
      // «preço combustíveis lisboa», «gasolina mais barata porto»: la ciudad sin «distrito» y el precio más bajo.
      title: fit(`Preço dos combustíveis ${em(d.name)} ${d.name} hoje: gasóleo desde ${n3(dCheap.p[2101])} €`,
        `Combustíveis ${em(d.name)} ${d.name} hoje: gasóleo desde ${n3(dCheap.p[2101])} €`,
        `Combustíveis ${em(d.name)} ${d.name}: gasóleo desde ${n3(dCheap.p[2101])} €`),
      description: `Hoje, ${dayMonth(todayD)}, no distrito ${de(d.name)} ${d.name}: gasóleo a ${n3(ag)} € e gasolina 95 a ${n3(a95)} € de média em ${int(d.list.length)} postos. O mais barato: ${dCheap.label}, ${n3(dCheap.p[2101])} €.`,
      h1Section: `<section class="hero"><div class="wrap">${cd.html}${heroTop(`<h1>Preço dos combustíveis no distrito ${de(d.name)} ${esc(d.name)}</h1><p class="sub">${int(d.list.length)} postos em ${d.councils.length} concelhos. ${updLine}</p>`, mapArt(d.list))}
<div class="board">${[2101, 3201, 3400, 1120].map((fid) => { const v = avg(d.list, fid); return v ? `<div class="cell"><span class="fuel">${FUEL[fid].short}</span>${seg(v, fid, 'l', true)}<span class="note">${cents(v - NAT[fid])} face à média nacional</span></div>` : ''; }).join('')}</div></div></section>`,
      body: SUM.district(d, IN.districtText(d)) + `<section class="block" aria-labelledby="db-t"><div class="wrap"><div class="head"><div><h2 id="db-t">Os postos mais baratos ${em(d.name)} ${esc(d.name)}</h2><p>Os 8 postos com o preço mais baixo hoje no distrito.</p></div></div><div class="grid2"><div><h3 style="font-size:22px;margin-bottom:12px">Gasóleo</h3><div class="list">${cheapest(2101).map((s, i) => stationRow(s, 2101, { best: i === 0 })).join('')}</div></div><div><h3 style="font-size:22px;margin-bottom:12px">Gasolina 95</h3><div class="list">${cheapest(3201).map((s, i) => stationRow(s, 3201, { best: i === 0 })).join('')}</div></div></div></div></section>
${IN.districtRanking(d)}` +
        historyBlock(2101, `Evolução do gasóleo ${em(d.name)} ${esc(d.name)}`, d.name) +
        brandLinks(d.list, 'dbr-t', `Marcas de postos no distrito ${de(d.name)} ${esc(d.name)}`) + appBand(),
      ld: [cd.ld, itemList(`Postos com o gasóleo mais barato ${em(d.name)} ${d.name}`, cheapest(2101))],
    }));

    for (const m of d.councils) {
      const cm = crumbs([['/', 'Abastece Hoje'], ['/postos/', 'Postos'], [d.url, d.name], [m.url, m.name]]);
      const list = [...m.list].sort((a, b) => (a.p[2101] ?? 9) - (b.p[2101] ?? 9) || (a.p[3201] ?? 9) - (b.p[3201] ?? 9));
      const cols = [2101, 3201, 1120].filter((fid) => m.list.some((s) => s.p[fid]));
      // Título y descripción pensados para «posto de combustível», «bombas de gasolina perto de mim»
      // o «gasóleo», que en Search Console salen en las posiciones 5–7 con estas páginas pero sin clics.
      const ag2 = avg(m.list, 2101), a952 = avg(m.list, 3201);
      const mainF = ag2 ? 2101 : a952 ? 3201 : cols[0];
      const best = mainF ? priced(m.list, mainF)[0] : null;
      const one = m.list.length === 1;
      const bestTxt = best ? (one
        ? `${best.n}, com ${FUEL[mainF].short.toLowerCase()} a ${n3(best.p[mainF])} € hoje`
        : `O mais barato hoje é o ${best.n}, com ${FUEL[mainF].short.toLowerCase()} a ${n3(best.p[mainF])} € (média ${n3(avg(m.list, mainF))} €)`) : '';
      const pm = best ? `${fuelLow(mainF)} ${one ? 'a' : 'desde'} ${n3(best.p[mainF])} €` : '';
      // Resumen de un vistazo: el más barato, el más caro y lo que se ahorra en un depósito.
      const pl = mainF ? priced(m.list, mainF) : [];
      const rangeCard = pl.length >= 2 ? `<div class="range" style="margin-top:18px"><div><span>${fuelWord(mainF)} mais barato hoje</span><b>${n3(pl[0].p[mainF])} €</b><a href="${pl[0].url}">${esc(pl[0].n)}</a></div><div><span>${fuelWord(mainF)} mais caro hoje</span><b>${n3(pl[pl.length - 1].p[mainF])} €</b><a href="${pl[pl.length - 1].url}">${esc(pl[pl.length - 1].n)}</a></div><div><span>Diferença em 50 litros</span><b>${n2((pl[pl.length - 1].p[mainF] - pl[0].p[mainF]) * 50)} €</b><span>entre o mais caro e o mais barato</span></div></div>` : '';
      await out(m.url, layout({
        path: m.url, nav: '/postos/',
        title: best ? fit(`${one ? 'Posto' : 'Postos'} de combustível ${em(m.name)} ${m.name}: ${pm} hoje`,
          `${one ? 'Posto' : 'Postos'} ${em(m.name)} ${m.name}: ${pm} hoje`,
          `${m.name}: ${pm} hoje`)
          : BRANDED(`${one ? 'Posto' : 'Postos'} de combustível ${em(m.name)} ${m.name}`),
        description: best
          ? `${one ? `O único posto ${em(m.name)} ${m.name} é o ` : `${m.list.length} postos ${em(m.name)} ${m.name}. `}${bestTxt}.${one ? ' Vê' : ' Compara gasóleo, gasolina 95 e GPL e vê'} se os preços sobem ou descem na segunda-feira.`
          : `${m.list.length} ${one ? 'posto' : 'postos'} ${em(m.name)} ${m.name} (${d.name}) com o preço de hoje.`,
        h1Section: `<section class="hero"><div class="wrap">${cm.html}<h1>Preço dos combustíveis ${em(m.name)} ${esc(m.name)}</h1><p class="sub">${m.list.length} ${m.list.length === 1 ? 'posto' : 'postos'} no concelho ${de(m.name)} ${esc(m.name)}, distrito ${de(d.name)} ${esc(d.name)}. ${updLine}</p>
<div class="board">${cols.map((fid) => { const v = avg(m.list, fid); return `<div class="cell"><span class="fuel">${FUEL[fid].short}</span>${seg(v, fid, 'l', true)}<span class="note">${cents(v - NAT[fid])} face à média nacional</span></div>`; }).join('')}</div>${rangeCard}</div></section>`,
        body: councilList(m, list, cols) + IN.services(m) + (mainF ? IN.councilHistory(m, mainF) + IN.neighbours(m, mainF) : '') + SUM.council(m) +
          nextBlock(mainF, mainF && avg(m.list, mainF), `Média ${em(m.name)} ${m.name} hoje`, false) +
          brandLinks(m.list, 'mbr-t', `Marcas de postos ${em(m.name)} ${esc(m.name)}`) +
          `<section class="block" aria-labelledby="mo-t"><div class="wrap"><div class="head"><div><h2 id="mo-t">Outros concelhos ${de(d.name)} ${esc(d.name)}</h2></div><a class="btn btn-line" href="${d.url}">Ver o distrito ${de(d.name)} ${esc(d.name)}</a></div><div class="places">${d.councils.filter((x) => x !== m).map((x) => `<a href="${x.url}"><b>${esc(x.name)}</b><span>${x.list.length} ${x.list.length === 1 ? 'posto' : 'postos'}${avg(x.list, 2101) ? ` · gasóleo ${n3(avg(x.list, 2101))} €` : ''}</span></a>`).join('')}</div></div></section>` + appBand(),
        ld: [cm.ld, itemList(`Postos de combustível ${em(m.name)} ${m.name}`, list.slice(0, 50))],
      }));
    }
  }
}

// ---- Ficha de cada posto ----
/** Horario en schema.org; cerrado va como 00:00–00:00 y 24 horas como 00:00–23:59, como pide Google. */
function hoursLd(s) {
  if (!s.h) return undefined;
  const t = (x) => `${String(Math.floor((x % 1440) / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
  return [[['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], s.h[0]], [['Saturday'], s.h[1]], [['Sunday'], s.h[2]]].filter((x) => x[1] !== null)
    .map(([dayOfWeek, h]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek, opens: h === 0 ? '00:00' : t(h[0]), closes: h === 0 ? '00:00' : h[1] === 1440 ? '23:59' : t(h[1]) }));
}
for (const s of stations) {
  const m = councilOf.get(s.id), d = m.district;
  const upd = Object.values(s.u || {}).filter(Boolean).sort().pop();
  const pd = upd && upd.slice(0, 10) <= today ? upd.slice(0, 10) : today;
  lastmod.set(s.url, pd > POSTO_TEMPLATE_DATE ? pd : POSTO_TEMPLATE_DATE);
  const c = crumbs([['/', 'Abastece Hoje'], ['/postos/', 'Postos'], [d.url, d.name], [m.url, m.name], [s.url, s.n]]);
  const fids = FUELS.map((f) => f.id).filter((fid) => s.p[fid]);
  const rows = fids.map((fid) => {
    const ref = avg(m.list, fid), dlt = ref != null && m.list.filter((x) => x.p[fid]).length > 1 ? s.p[fid] - ref : null;
    return `<div class="price-row"><h3>${FUEL[fid].name}</h3>${seg(s.p[fid], fid, 'l', true)}<span class="meta">${dlt == null ? '' : `<span class="chg ${Math.abs(dlt) < 0.0005 ? 'flat' : dlt < 0 ? 'down' : 'up'}">${Math.abs(dlt) < 0.0005 ? 'Igual à média' : cents(dlt)} face à média ${de(m.name)} ${esc(m.name)}</span> · `}Atualizado a ${esc(updatedText(s.u[fid]))}</span></div>`;
  }).join('');
  const main = s.p[2101] ? 2101 : s.p[3201] ? 3201 : fids[0];
  const others = priced(m.list.filter((x) => x.id !== s.id), main).slice(0, 5);
  const addr = [s.a, s.cp && s.l ? `${s.cp} ${s.l}` : s.cp || s.l].filter(Boolean).join(', ');
  const ld = { '@context': 'https://schema.org', '@type': 'GasStation', name: s.n, brand: s.b === 'Genérico' ? undefined : s.B, url: SITE + s.url,
    address: { '@type': 'PostalAddress', streetAddress: s.a, postalCode: s.cp, addressLocality: s.l || s.m, addressRegion: s.d, addressCountry: 'PT' },
    geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lon },
    openingHoursSpecification: hoursLd(s),
    // Precio de cada combustible como oferta, con la fecha en que el posto lo comunicó.
    makesOffer: fids.map((fid) => ({ '@type': 'Offer', name: FUEL[fid].name, price: s.p[fid].toFixed(3), priceCurrency: 'EUR',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: s.p[fid].toFixed(3), priceCurrency: 'EUR', unitText: 'litro', referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'LTR' } },
      itemOffered: { '@type': 'Product', name: FUEL[fid].name }, ...(s.u[fid] ? { validFrom: s.u[fid].replace(' ', 'T') } : {}) })) };
  const priceList = fids.map((fid) => `${FUEL[fid].short} a ${n3(s.p[fid])} €`).join(', ');
  const second = main === 2101 && s.p[3201] ? 3201 : null;
  const sameBrand = brandUrl.has(s.B) ? priced(d.list.filter((x) => x.B === s.B && x.id !== s.id), main).slice(0, 6) : [];
  await out(s.url, layout({
    path: s.url, nav: '/postos/',
    title: fit(`${s.label}: ${fuelLow(main)} ${n3(s.p[main])} €${second ? `, gasolina ${n3(s.p[second])} €` : ''} hoje`,
      `${s.label}: ${fuelLow(main)} a ${n3(s.p[main])} € hoje`,
      `${s.label}: ${fuelLow(main)} ${n3(s.p[main])} €`),
    description: `${s.n}, posto ${s.b === 'Genérico' ? '' : s.B + ' '}${em(s.l || s.m)} ${s.l || s.m} (${s.m}). Preços de hoje: ${priceList}. Morada, fotos no Street View, como chegar e postos mais baratos perto.`,
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`${s.g ? brandLogo(s.g, s.B) : ''}<h1>${esc(s.n)}</h1><p class="sub">Posto ${s.b === 'Genérico' ? 'sem marca' : esc(s.B)} ${em(s.l || s.m)} ${esc(s.l || s.m)}, concelho ${de(m.name)} ${esc(m.name)}. Preços comunicados à DGEG.</p>`, ILL.spot(s.g ? `/assets/logos/${s.g}.webp` : null, main, s.p[main], s.l || s.m))}
<div class="hero-grid"><div class="card prices" aria-label="Preços de hoje">${rows}</div>
<div class="card facts"><dl><div><dt>Morada</dt><dd>${esc(addr)}</dd></div><div><dt>Marca</dt><dd>${brandUrl.has(s.B) ? `<a href="${brandUrl.get(s.B)}">${esc(s.B)}</a>` : esc(s.B)}</dd></div><div><dt>Concelho</dt><dd><a href="${m.url}">${esc(m.name)}</a>, <a href="${d.url}">${esc(d.name)}</a></dd></div>${IN.hoursText(s) ? `<div><dt>Horário</dt><dd${s.h ? ` data-hours='${JSON.stringify(s.h)}'` : ''}><span data-open></span>${esc(IN.hoursText(s))}</dd></div>` : ''}${s.sv.size ? `<div><dt>Serviços</dt><dd>${IN.SERVICES.filter(([k]) => s.sv.has(k)).map((x) => x[1]).join(', ')}</dd></div>` : ''}${s.pay.filter((x) => x !== 'Outros').length ? `<div><dt>Pagamento indicado</dt><dd>${s.pay.filter((x) => x !== 'Outros').map((x) => (x === 'MbWay' ? 'MB Way' : x)).join(', ')}</dd></div>` : ''}${s.coop ? '<div><dt>Acesso</dt><dd>Posto de cooperativa: pode ser só para sócios</dd></div>' : ''}</dl>
<a class="btn btn-brand" href="https://www.google.com/maps/dir/?api=1&amp;destination=${s.lat},${s.lon}" rel="noopener" target="_blank" data-route data-lat="${s.lat}" data-lon="${s.lon}" data-name="${esc(s.n)}">Como chegar</a>
<a class="btn btn-line" href="https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${s.lat},${s.lon}" rel="noopener" target="_blank" data-streetview>Fotos e Street View</a></div></div></div></section>`,
    body: SUM.posto(s, m, d, main) + IN.posto(s, m, main) + nextBlock(main, s.p[main], 'Neste posto hoje', false) + (others.length ? `<section class="block" aria-labelledby="ot-t"><div class="wrap"><div class="head"><div><h2 id="ot-t">Outros postos ${em(m.name)} ${esc(m.name)}</h2><p>Os mais baratos do concelho para ${FUEL[main].short === 'GPL' ? 'o GPL' : FUEL[main].fam === 'gasoleo' ? 'o gasóleo' : 'a gasolina 95'} hoje.</p></div><a class="btn btn-line" href="${m.url}">Ver todos ${em(m.name)} ${esc(m.name)}</a></div><div class="list">${others.map((x, i) => stationRow(x, main, { best: i === 0 && x.p[main] < s.p[main] })).join('')}</div></div></section>` : '') +
      (sameBrand.length ? `<section class="block" aria-labelledby="sb-t"><div class="wrap"><div class="head"><div><h2 id="sb-t">Outros postos ${esc(s.B)} no distrito ${de(d.name)} ${esc(d.name)}</h2><p>Os mais baratos para ${fuelLow(main) === 'GPL' ? 'o GPL' : FUEL[main].fam === 'gasoleo' ? 'o gasóleo' : 'a gasolina 95'} hoje.</p></div><a class="btn btn-line" href="${brandUrl.get(s.B)}">Preços ${esc(s.B)} em Portugal</a></div><div class="list">${sameBrand.map((x) => stationRow(x, main, { sub: `${x.l || x.m} · ${x.m}` })).join('')}</div></div></section>` : '') + appBand(),
    ld: [c.ld, ld], type: 'place', noindex: true,
  }));
}

// ---- Marcas ----
{
  const c = crumbs([['/', 'Abastece Hoje'], ['/marcas/', 'Marcas']]);
  const rows = brands.map((b) => `<tr><td>${brandUrl.has(b.name) ? `<a href="${b.url}">${esc(b.name)}</a>` : esc(b.name)}</td><td class="num">${int(b.list.length)}</td><td class="num">${avg(b.list, 2101) ? n3(avg(b.list, 2101)) + ' €' : '—'}</td><td class="num">${avg(b.list, 3201) ? n3(avg(b.list, 3201)) + ' €' : '—'}</td></tr>`).join('');
  await out('/marcas/', layout({
    path: '/marcas/', nav: '/postos/',
    title: 'Preço dos combustíveis por marca: Galp, BP, Repsol, Prio | Abastece Hoje',
    description: 'Compara o preço médio de hoje do gasóleo e da gasolina em cada marca: Galp, Repsol, BP, Prio, Intermarché, Cepsa e outras.',
    h1Section: `<section class="hero"><div class="wrap">${c.html}<h1>Preço dos combustíveis por marca</h1><p class="sub">Média de hoje em cada marca com pelo menos 5 postos. ${updLine}</p></div></section>`,
    body: `<section class="block" aria-labelledby="mb-t"><div class="wrap"><div class="head"><div><h2 id="mb-t">Marcas de postos em Portugal</h2><p>Toca no nome de uma coluna para ordenar.</p></div></div><div class="tbl"><table data-sortable><thead><tr><th>Marca</th><th class="num">Postos</th><th class="num">Gasóleo</th><th class="num">Gasolina 95</th></tr></thead><tbody>${rows}</tbody></table></div></div></section>` + GUIDE.marcas() + appBand(),
    ld: [c.ld],
  }));
  for (const b of brandPages) {
    const cb = crumbs([['/', 'Abastece Hoje'], ['/marcas/', 'Marcas'], [b.url, b.name]]);
    const fids = [2101, 3201, 3400, 1120].filter((fid) => b.list.some((s) => s.p[fid]));
    const dRows = districts.map((d) => [d, b.list.filter((s) => s.d === d.name)]).filter((x) => x[1].length).sort((x, y) => (avg(x[1], 2101) ?? 9) - (avg(y[1], 2101) ?? 9));
    const BI = IN.brand(b);
    await out(b.url, layout({
      path: b.url, nav: '/postos/',
      // «preço gasóleo galp», «preço gasolina galp hoje»: la marca y las dos medias en el título.
      title: ((g, p) => (g && p ? fit(`Preço ${b.name} hoje (${shortDate(todayD)}): gasóleo ${n3(g)} €, gasolina ${n3(p)} €`,
        `Preço ${b.name} hoje: gasóleo ${n3(g)} €, gasolina ${n3(p)} €`, `${b.name} hoje: gasóleo ${n3(g)} €, gasolina ${n3(p)} €`)
        : BRANDED(`${b.name}: preço da gasolina e do gasóleo hoje`)))(avg(b.list, 2101), avg(b.list, 3201)),
      description: `Preços ${b.name} hoje, média dos ${b.list.length} postos: ${fids.map((fid) => `${FUEL[fid].short.toLowerCase()} a ${n3(avg(b.list, fid))} €`).join(', ')}. Os postos ${b.name} mais baratos por distrito.`,
      h1Section: `<section class="hero"><div class="wrap">${cb.html}${b.list[0].g ? brandLogo(b.list[0].g, b.name) : ''}<h1>Preço do gasóleo e da gasolina nos postos ${esc(b.name)}</h1><p class="sub">Média de hoje nos ${int(b.list.length)} postos ${esc(b.name)} de Portugal continental. ${updLine}</p>
<div class="board">${fids.map((fid) => { const v = avg(b.list, fid); return `<div class="cell"><span class="fuel">${FUEL[fid].short}</span>${seg(v, fid, 'l', true)}<span class="note">${cents(v - NAT[fid])} face à média nacional</span></div>`; }).join('')}</div></div></section>`,
      body: BI.hist + SUM.brand(b) + `<section class="block" aria-labelledby="bc-t"><div class="wrap"><div class="head"><div><h2 id="bc-t">Postos ${esc(b.name)} mais baratos</h2><p>Os 8 com o gasóleo e a gasolina 95 mais baratos hoje.</p></div></div><div class="grid2"><div><h3 style="font-size:22px;margin-bottom:12px">Gasóleo</h3><div class="list">${priced(b.list, 2101).slice(0, 8).map((s, i) => stationRow(s, 2101, { best: i === 0, sub: `${s.l || s.m} · ${s.d}` })).join('')}</div></div><div><h3 style="font-size:22px;margin-bottom:12px">Gasolina 95</h3><div class="list">${priced(b.list, 3201).slice(0, 8).map((s, i) => stationRow(s, 3201, { best: i === 0, sub: `${s.l || s.m} · ${s.d}` })).join('')}</div></div></div></div></section>${BI.add}${BI.comp}${BI.serv}
<section class="block" aria-labelledby="bd-t"><div class="wrap"><div class="head"><div><h2 id="bd-t">Postos ${esc(b.name)} por distrito</h2><p>Do distrito com o gasóleo ${esc(b.name)} mais barato ao mais caro.</p></div></div><div class="tbl"><table data-sortable><thead><tr><th>Distrito</th><th class="num">Postos</th><th class="num">Gasóleo</th><th class="num">Gasolina 95</th></tr></thead><tbody>${dRows.map(([d, l]) => `<tr><td><a href="${d.url}">${esc(d.name)}</a></td><td class="num">${l.length}</td><td class="num">${avg(l, 2101) ? n3(avg(l, 2101)) + ' €' : '—'}</td><td class="num">${avg(l, 3201) ? n3(avg(l, 3201)) + ' €' : '—'}</td></tr>`).join('')}</tbody></table></div></div></section>` + appBand(),
      ld: [cb.ld, itemList(`Postos ${b.name} com o gasóleo mais barato`, priced(b.list, 2101).slice(0, 8))],
    }));
  }
}

// ---- App (solo cuando APP_LIVE) ----
if (APP_LIVE) {
  const c = crumbs([['/', 'Abastece Hoje'], ['/app/', 'App']]);
  const feats = [['Mapa de postos', 'Todos os postos de Portugal com o preço no marcador. Filtra por combustível e distância.'],
    ['Alertas de preço', 'Escolhe o preço que queres pagar e recebe um aviso quando um posto da tua zona chegar lá.'],
    ['Previsão de segunda-feira', 'Sabe se compensa atestar já ou esperar pela segunda-feira.'],
    ['Favoritos e histórico', 'Os teus postos sempre à mão e a evolução do preço na tua zona, de 7 dias a 1 ano.']];
  await out('/app/', layout({
    path: '/app/', nav: '',
    title: 'Abastece Hoje: app de preços dos combustíveis para Android',
    description: 'A app Abastece Hoje mostra os postos mais baratos perto de ti, avisa-te quando o preço baixa e diz-te se compensa esperar por segunda-feira. Grátis para Android.',
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`<h1>Abastece Hoje, a app dos preços dos combustíveis</h1><p class="sub">Os postos mais baratos perto de ti, alertas de preço e a previsão de segunda-feira. Grátis, para Android, com os preços oficiais da DGEG.</p>`, ILL.phone(priced(stations, 2101)[0].p[2101], priced(stations, 2101)[3].p[2101]))}<div class="card soon"><span class="soon-dot" aria-hidden="true"></span><div><b>Brevemente no Google Play</b><p>A app está quase pronta. Quando estiver publicada, o botão para a instalar aparece aqui e em todas as páginas do Abastece Hoje.</p></div></div></div></section>`,
    body: `<section class="block" aria-labelledby="af-t"><div class="wrap"><div class="head"><div><h2 id="af-t">O que faz a app Abastece Hoje</h2></div></div><div class="types">${feats.map(([t, p]) => `<div class="card type"><h3>${t}</h3><p>${p}</p></div>`).join('')}</div></div></section>`,
    ld: [c.ld, { '@context': 'https://schema.org', '@type': 'MobileApplication', name: 'Abastece Hoje', operatingSystem: 'Android', applicationCategory: 'TravelApplication', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } }],
  }));
}

// ---- Blog ----
{
  // Datos que reciben los artículos «vivos» (live: true), que se recalculan con cada actualización.
  let spain = null;
  try { spain = JSON.parse(await readFile('data/spain.json', 'utf8')); } catch {}
  const BCTX = { stations, districts, brands, brandUrl, councilOf, NAT, COUNT, FUEL, avg, priced, mean, history, days, today, todayD, ymd,
    lastUpdate, updatedText, longDate, dayMonth, n1, n2, n3, int, esc, spain, verdicts, nextMonday };
  Object.assign(BCTX, blogData(BCTX));
  // Publicación programada: un artículo con fecha futura no se publica hasta ese día (el build corre cada
  // vez que la DGEG publica precios). ready(ctx) puede retrasarlo si le faltan datos (p. ej. España).
  // BLOG_ALL=1 (solo para revisar en local): publica también los programados.
  const POSTS = (await loadPosts()).filter((p) => (p.date <= today || process.env.BLOG_ALL === '1') && (!p.ready || p.ready(BCTX)))
    .map((p) => ({ ...p, ...Object.fromEntries(['title', 'description', 'lead'].map((k) => [k, typeof p[k] === 'function' ? p[k](BCTX) : p[k]])) }));
  // Un enlace a un artículo que aún no se ha publicado (fecha futura) se queda en texto, sin enlace.
  const LIVE_SLUGS = new Set(POSTS.map((p) => p.slug));
  const unpublished = (u) => { const m = /^\/blog\/([^/]+)\/$/.exec(u); return m && !LIVE_SLUGS.has(m[1]); };
  const baseLink = BCTX.link;
  BCTX.link = (u, t) => (unpublished(u) ? t : baseLink(u, t));
  for (const p of POSTS) if (p.related) p.related = p.related.filter(([u]) => !unpublished(u));
  const H = blogHelpers({ esc });
  const AUTHOR = 'Juan Manuel da Silva Pérez';
  const pubDate = (iso) => longDate(ymd(iso));
  const ci = crumbs([['/', 'Abastece Hoje'], ['/blog/', 'Blog']]);
  await out('/blog/', layout({
    path: '/blog/', nav: '/blog/',
    title: 'Blog do Abastece Hoje: análises dos preços dos combustíveis',
    description: 'Análises feitas com os preços de todos os postos de Portugal: low-cost contra marcas, autoestradas, distritos e o que faz o preço subir ou descer.',
    h1Section: `<section class="hero"><div class="wrap">${ci.html}<h1>Blog</h1><p class="sub">Análises feitas com os preços que todos os postos do continente comunicam à DGEG. Cada artigo diz de que dia são os dados e como fizemos as contas.</p></div></section>`,
    body: `<section class="block"><div class="wrap"><div class="posts">${POSTS.map((p) => `<a class="card" href="/blog/${p.slug}/"><time datetime="${p.date}">${pubDate(p.date)}</time><b>${esc(p.title)}</b><span>${esc(p.lead)}</span></a>`).join('')}</div></div></section>`,
    ld: [ci.ld, { '@context': 'https://schema.org', '@type': 'Blog', name: 'Blog do Abastece Hoje', url: SITE + '/blog/', blogPost: POSTS.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}/blog/${p.slug}/`, datePublished: p.date })) }],
  }));
  lastmod.set('/blog/', POSTS[0].date);
  for (const p of POSTS) {
    const path = `/blog/${p.slug}/`;
    const c = crumbs([['/', 'Abastece Hoje'], ['/blog/', 'Blog'], [path, p.title]]);
    const more = POSTS.filter((x) => x !== p).slice(0, 3);
    await out(path, layout({
      path, nav: '/blog/', type: 'article',
      title: p.title,
      description: p.description,
      h1Section: `<section class="hero"><div class="wrap">${c.html}<h1>${esc(p.title)}</h1><p class="byline">Por <a href="/sobre/">${AUTHOR}</a> · <time datetime="${p.date}">${pubDate(p.date)}</time>${p.updated ? ` · atualizado a <time datetime="${p.updated}">${pubDate(p.updated)}</time>` : ''}${p.live ? ` · números com os preços de ${esc(updatedText(lastUpdate))}` : ''}</p></div></section>`,
      body: `<section class="block"><div class="wrap prose article"><p class="lead">${esc(p.lead)}</p>${p.body(H, BCTX)}
${p.related?.length ? `<h2>Para ver hoje</h2><ul>${p.related.map(([u, t]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul>` : ''}</div></section>`
        + (more.length ? `<section class="block" aria-labelledby="mais-t"><div class="wrap"><div class="head"><div><h2 id="mais-t">Mais no blog</h2></div><a class="btn btn-line" href="/blog/">Ver todos os artigos</a></div><div class="posts">${more.map((x) => `<a class="card" href="/blog/${x.slug}/"><time datetime="${x.date}">${pubDate(x.date)}</time><b>${esc(x.title)}</b></a>`).join('')}</div></div></section>` : ''),
      ld: [c.ld, { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.live ? today : p.updated || p.date,
        url: SITE + path, mainEntityOfPage: SITE + path, inLanguage: 'pt-PT',
        author: { '@type': 'Person', name: AUTHOR, url: SITE + '/sobre/' },
        publisher: { '@type': 'Organization', name: 'Abastece Hoje', url: SITE + '/', logo: { '@type': 'ImageObject', url: SITE + '/assets/brand/icon-512.png' } } }],
    }));
    lastmod.set(path, p.live ? today : p.updated || p.date);
  }
}

// ---- Páginas legales ----
for (const L of LEGAL) {
  const c = crumbs([['/', 'Abastece Hoje'], [L.path, L.nav]]);
  await out(L.path, layout({
    path: L.path, nav: '', title: L.title, description: L.description,
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`<h1>${L.h1}</h1><p class="sub">${L.sub}</p>`, ILL.shield())}</div></section>`,
    body: `<section class="block"><div class="wrap prose">${L.body}</div></section>`,
    ld: [c.ld],
  }));
}

// ---- Sobre e contacto ----
{
  const c = crumbs([['/', 'Abastece Hoje'], [ABOUT.path, ABOUT.nav]]);
  await out(ABOUT.path, layout({
    path: ABOUT.path, nav: '', title: ABOUT.title, description: ABOUT.description,
    h1Section: `<section class="hero"><div class="wrap">${c.html}${heroTop(`<h1>${ABOUT.h1}</h1><p class="sub">${ABOUT.sub}</p>`, ILL.totem([[3201, NAT[3201]], [2101, NAT[2101]], [1120, NAT[1120]]]))}</div></section>`,
    body: `<section class="block"><div class="wrap prose">${ABOUT.body}</div></section>`,
    ld: [c.ld, { '@context': 'https://schema.org', '@type': 'AboutPage', name: ABOUT.title, url: SITE + ABOUT.path, mainEntity: { '@type': 'Organization', name: 'Abastece Hoje', url: SITE + '/', logo: SITE + '/assets/brand/icon-512.png' } }],
  }));
}

// ---- Histórico de preços: un resumen por mes (media semanal y calendario de días que subieron o bajaron) ----
{
  const ord = (y, m) => y * 12 + m;
  const line = (y, m) => {
    const sm = MO.summary(y, m);
    return MO.FUELS_M.map(([fid, name]) => { const x = sm[fid]; if (!x) return ''; const d = x.last[1] - x.first[1];
      return `${name}: média de ${n3(x.avg)} €, ${Math.abs(d) < 0.0005 ? 'sem variação' : `${d < 0 ? 'desceu' : 'subiu'} ${n1(Math.abs(d) * 100)} cêntimos`} entre ${ymd(x.first[0]).getUTCDate()} e ${ymd(x.last[0]).getUTCDate()} de ${MONTHS[m]}`; }).filter(Boolean);
  };
  const isCur = (y, m) => ord(y, m) === ord(MO.months[0].y, MO.months[0].m);
  for (const { y, m } of MO.months) {
    const path = MO.monthUrl(y, m), name = MO.monthName(y, m), sm = MO.summary(y, m);
    const i = MO.months.findIndex((x) => x.y === y && x.m === m), newer = MO.months[i - 1], older = MO.months[i + 1];
    const c = crumbs([['/', 'Abastece Hoje'], ['/historico/', 'Histórico de preços'], [path, MO.capName(y, m)]]);
    const facts = MO.FUELS_M.map(([fid, nm]) => { const x = sm[fid]; if (!x) return ''; const d = ymd(x.min[0]), D = ymd(x.max[0]);
      return `<li><b>${nm}</b>: média de ${n3(x.avg)} € por litro no mês. O dia mais barato foi ${d.getUTCDate()} de ${MONTHS[m]} (${n3(x.min[1])} €) e o mais caro ${D.getUTCDate()} de ${MONTHS[m]} (${n3(x.max[1])} €).</li>`; }).join('');
    const nav2 = `<p class="mnav">${older ? `<a href="${MO.monthUrl(older.y, older.m)}">← ${MO.capName(older.y, older.m)}</a>` : '<span></span>'}${newer ? `<a href="${MO.monthUrl(newer.y, newer.m)}">${MO.capName(newer.y, newer.m)} →</a>` : ''}</p>`;
    const first = MO.daysOf(y, m)[0];
    await out(path, layout({
      path, nav: '/proxima-semana/',
      title: `Preço dos combustíveis em ${name}: gasóleo e gasolina dia a dia`,
      description: `${line(y, m).join('. ')}. Média por semana e calendário dos dias em que o preço desceu ou subiu em ${name}.`.slice(0, 300),
      h1Section: `<section class="hero"><div class="wrap">${c.html}<h1>Preço dos combustíveis em ${name}</h1><p class="sub">Como evoluiu a média nacional do gasóleo e da gasolina 95 em ${name}${isCur(y, m) ? ', até hoje' : ''}, com os preços que os postos comunicam à DGEG${first && ymd(first).getUTCDate() > 1 ? ` (dados desde ${ymd(first).getUTCDate()} de ${MONTHS[m]})` : ''}.</p></div></section>`,
      body: `${IN.monthReport(y, m, name, isCur(y, m))}<section class="block"><div class="wrap">${MO.weeksChart(y, m)}${MO.calendars(y, m)}<div class="prose" style="margin-top:28px"><h2>Resumo de ${name}</h2><ul>${facts}</ul><p>Os preços mudam sobretudo à segunda-feira. Vê a <a href="/proxima-semana/">previsão para a próxima semana</a> e os <a href="/postos/">postos mais baratos</a> hoje.</p></div>${nav2}</div></section>`,
      ld: [c.ld, { '@context': 'https://schema.org', '@type': 'Dataset', name: `Preço dos combustíveis em Portugal continental, ${name}`, description: `Preço médio do gasóleo e da gasolina 95 em ${name}, por dia, distrito, concelho e marca, com os preços que os postos comunicam à DGEG.`, url: SITE + path, creator: { '@type': 'Organization', name: 'Abastece Hoje', url: SITE + '/' }, temporalCoverage: `${MO.daysOf(y, m)[0]}/${MO.daysOf(y, m).pop()}`, spatialCoverage: 'Portugal continental', isAccessibleForFree: true }],
    }));
    lastmod.set(path, isCur(y, m) ? today : `${y}-${String(m + 1).padStart(2, '0')}-${String(new Date(Date.UTC(y, m + 1, 0)).getUTCDate()).padStart(2, '0')}`);
  }
  const c = crumbs([['/', 'Abastece Hoje'], ['/historico/', 'Histórico de preços']]);
  // REPORT_JSON=ruta guarda las cifras del informe por distrito (para la prensa regional).
  if (process.env.REPORT_JSON) await writeFile(process.env.REPORT_JSON, JSON.stringify(Object.fromEntries(MO.months.map(({ y, m }) => [`${y}-${m + 1}`, IN.monthData(y, m)]).filter((x) => x[1]).map(([k, R]) => [k, { first: R.first, last: R.last, dist: R.dist.map((x, i) => ({ pos: i + 1, d: x.d.name, url: x.d.url, g: x[2101], p: x[3201], ch: x.ch, lo: x.lo && [x.lo.c.name, x.lo[2101], x.lo[3201]], hi: x.hi && [x.hi.c.name, x.hi[2101], x.hi[3201]], n: x.d.councils.filter((c) => c.list.length >= 3).length })) }])), null, 1));
  await out('/historico/', layout({
    path: '/historico/', nav: '/proxima-semana/',
    title: 'Histórico do preço dos combustíveis em Portugal, mês a mês',
    description: 'Como evoluiu o preço médio do gasóleo e da gasolina em Portugal em cada mês: média por semana e calendário dos dias em que desceu ou subiu.',
    h1Section: `<section class="hero"><div class="wrap">${c.html}<h1>Histórico do preço dos combustíveis</h1><p class="sub">Um resumo por mês da média nacional do gasóleo e da gasolina 95, com os preços que os postos comunicam à DGEG.</p></div></section>`,
    body: `<section class="block"><div class="wrap"><div class="posts">${MO.months.map(({ y, m }) => `<a class="card" href="${MO.monthUrl(y, m)}"><b>${MO.capName(y, m)}</b>${isCur(y, m) ? '<time>Mês em curso</time>' : ''}<span>${line(y, m).map(esc).join('.<br>')}.</span></a>`).join('')}</div></div></section>`,
    ld: [c.ld],
  }));
  lastmod.set('/historico/', today);
}

// ---- 404, datos para «perto de mim», sitemap, robots, cabeceras ----
{
  const html = layout({ path: '/404', nav: '', title: 'Página não encontrada | Abastece Hoje', description: 'Esta página não existe.',
    h1Section: `<section class="hero"><div class="wrap"><h1>Esta página não existe</h1><p class="sub">Pode ser um posto que fechou ou uma morada mal escrita.</p>${searchBox('q')}<p style="margin-top:22px"><a class="btn btn-brand" href="/">Ver os preços de hoje</a></p></div></section>`, body: '' });
  pages.pop();
  await writeFile(OUT + '/404.html', html.replace('<link rel="canonical"', '<meta name="robots" content="noindex"><link rel="canonical"'));
}
await mkdir(OUT + '/dados', { recursive: true });
await writeFile(OUT + '/dados/postos.json', JSON.stringify(stations.map((s) => ({ n: s.n, t: tileText(s.B), g: s.g || undefined, l: `${s.B} · ${s.l || s.m}`, m: s.m, d: s.ds, u: s.url, lat: s.lat, lon: s.lon, p: s.p, h: s.h ? (s.all24 ? 1 : s.h) : undefined }))));
await writeFile(OUT + '/dados/locais.json', JSON.stringify([...districts.flatMap((d) => [[d.name, 'Distrito', d.url], ...d.councils.map((m) => [m.name, `Concelho · ${d.name} · ${m.list.length} ${m.list.length === 1 ? 'posto' : 'postos'}`, m.url])]), ...brandPages.map((b) => [b.name, `Marca · ${b.list.length} postos`, b.url])]));
await writeFile(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}${p}</loc><lastmod>${lastmod.get(p) || today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
if (ADS) await writeFile(OUT + '/ads.txt', `google.com, ${ADS.replace('ca-', '')}, DIRECT, f08c47fec0942fa0
`);
await writeFile(OUT + '/robots.txt', INDEX ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
// Cloudflare Pages guarda en caché hasta una semana las páginas borradas; la redirección pasa por delante.
if (!APP_LIVE) await writeFile(OUT + '/_redirects', '/app / 302\n/app/ / 302\n');
await writeFile(OUT + '/_headers', `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/dados/*\n  Cache-Control: public, max-age=900\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n${INDEX ? '' : '  X-Robots-Tag: noindex\n'}`);

console.log(`${pages.length} páginas em ${OUT}/ · ${INDEX ? 'indexáveis' : 'noindex'} · ${ADS ? 'AdSense ' + ADS : 'sem anúncios'}${CFA ? ' · Cloudflare Web Analytics' : ''} · ${SITE}`);
