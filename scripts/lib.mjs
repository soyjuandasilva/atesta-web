// Datos y utilidades comunes de la web de Abastece Hoje.

/** Combustibles de la DGEG, con los mismos ids y colores que la app. */
export const FUELS = [
  { id: 3201, key: 'g95', name: 'Gasolina simples 95', short: 'Gasolina 95', fam: 'gasolina', color: '#22C55E' },
  { id: 3205, key: 'g95p', name: 'Gasolina especial 95', short: 'Gasolina 95 especial', fam: 'gasolina', color: '#2DD4BF' },
  { id: 3400, key: 'g98', name: 'Gasolina 98', short: 'Gasolina 98', fam: 'gasolina', color: '#86EFAC' },
  { id: 2101, key: 'gas', name: 'Gasóleo simples', short: 'Gasóleo', fam: 'gasoleo', color: '#EAB308' },
  { id: 2105, key: 'gasp', name: 'Gasóleo especial', short: 'Gasóleo especial', fam: 'gasoleo', color: '#3B82F6' },
  { id: 1120, key: 'gpl', name: 'GPL Auto', short: 'GPL', fam: 'gpl', color: '#A855F7' },
];
export const FUEL = Object.fromEntries(FUELS.map((f) => [f.id, f]));

/** «Lisboa, Campo de Ourique» → «lisboa-campo-de-ourique». */
export function slug(s) {
  return String(s).normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()
    .replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
}

export function norm(s) {
  return String(s).normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
}

// Topónimos que en portugués llevan artículo: «no Porto», «na Guarda», «distrito do Porto».
// Los demás van sin artículo: «em Lisboa», «de Braga».
const PLACE_M = new Set(['Porto', 'Alandroal', 'Barreiro', 'Bombarral', 'Cadaval', 'Cartaxo', 'Crato', 'Entroncamento',
  'Fundão', 'Gavião', 'Marco de Canaveses', 'Montijo', 'Peso da Régua', 'Redondo', 'Sabugal', 'Sardoal', 'Seixal']);
const PLACE_F = new Set(['Guarda', 'Amadora', 'Azambuja', 'Batalha', 'Chamusca', 'Covilhã', 'Figueira da Foz', 'Golegã',
  'Lourinhã', 'Lousã', 'Maia', 'Marinha Grande', 'Mealhada', 'Meda', 'Moita', 'Murtosa', 'Nazaré', 'Pampilhosa da Serra',
  'Póvoa de Lanhoso', 'Póvoa de Varzim', 'Sertã', 'Trofa', 'Vidigueira']);

/** Preposición para un topónimo: em('Porto') → «no», de('Guarda') → «da», em('Lisboa') → «em». */
export const em = (place) => (PLACE_M.has(place) ? 'no' : PLACE_F.has(place) ? 'na' : 'em');
export const de = (place) => (PLACE_M.has(place) ? 'do' : PLACE_F.has(place) ? 'da' : 'de');

/** Media de una lista de números, o null. */
export function mean(xs) {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** Fecha de hoy en Lisboa, «2026-11-12». */
export function todayLisbon(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// ---- Previsión del lunes a partir de titulares (misma lógica que la app, MondayAdvice.kt) ----

const UP_WORDS = ['sobe', 'sobem', 'subir', 'subida', 'subidas', 'aumenta', 'aumentam', 'aumentar', 'aumento', 'aumentos',
  'mais caro', 'mais cara', 'mais caros', 'mais caras', 'encarece', 'encarecem', 'agravamento', 'dispara', 'disparam'];
const DOWN_WORDS = ['desce', 'descem', 'descer', 'descida', 'descidas', 'baixa', 'baixam', 'baixar', 'mais barato', 'mais barata',
  'mais baratos', 'mais baratas', 'recua', 'recuam', 'alivio', 'cai', 'caem', 'reducao', 'reduz', 'reduzem'];
const FAM_WORDS = { gasolina: ['gasolina', 'gasolinas'], gasoleo: ['gasoleo', 'diesel'], gpl: ['gpl', 'autogas'] };
const GENERIC = ['combustivel', 'combustiveis', 'precos', 'preco', 'bombas', 'carburantes'];

const hasWord = (t, ws) => ws.some((w) => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])').test(t));

/** Las partes de un titular (normalizado) que hablan de la familia [fam]. */
function famClauses(title, fam) {
  const text = norm(title);
  const clauses = text.split(/[;:.!?]|,(?!\d)| e | mas | enquanto /);
  const anySpecific = Object.values(FAM_WORDS).some((ws) => hasWord(text, ws));
  const out = [];
  let last = new Set();
  for (const c of clauses) {
    const fuels = new Set(Object.keys(FAM_WORDS).filter((k) => hasWord(c, FAM_WORDS[k])));
    const applies = fuels.size ? fuels.has(fam) : !anySpecific ? hasWord(text, GENERIC) : last.has(fam);
    if (fuels.size) last = fuels;
    if (applies) out.push(c);
  }
  return out;
}

/** «up», «down» o null: lo que un titular anuncia para la familia [fam]. */
export function headlineDirection(title, fam) {
  let up = 0, down = 0;
  for (const c of famClauses(title, fam)) {
    const u = hasWord(c, UP_WORDS), d = hasWord(c, DOWN_WORDS);
    if (u && !d) up++;
    if (d && !u) down++;
  }
  return up > down ? 'up' : down > up ? 'down' : null;
}

/** Céntimos que un titular anuncia para [fam] («gasóleo desce 4,5 cêntimos» → 4.5), o null.
 *  Descarta las negaciones («já não vai baixar 8,5 cêntimos»). */
export function headlineCents(title, fam) {
  for (const c of famClauses(title, fam)) {
    if (/(^|[^a-z])(nao|ja nao|afinal)([^a-z]|$)/.test(c)) continue;
    const m = /(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:centimos?|cent\.?|cts)([^a-z]|$)/.exec(c);
    if (m) { const v = +m[1].replace(',', '.'); if (v > 0 && v <= 30) return v; }
  }
  return null;
}

/** Veredicto del próximo lunes para [fam] con las noticias publicadas desde [since] (ms): el lunes de
 *  esta semana. Las de antes hablan del cambio de este lunes, que ya está en los postos. Sin fecha, no cuenta.
 *  none = aún no hay ningún titular con dirección (suele pasar de lunes a miércoles). */
export function mondayVerdict(news, fam, since) {
  const recent = news.filter((n) => n.t && n.t >= since).sort((a, b) => b.t - a.t);
  const signals = recent.map((n) => [n, headlineDirection(n.title, fam)]).filter((x) => x[1]);
  const up = signals.filter((s) => s[1] === 'up').length;
  const down = signals.filter((s) => s[1] === 'down').length;
  const kind = up > down ? 'up' : down > up ? 'down' : 'unclear';
  const evidence = signals.filter((s) => s[1] === kind).map((s) => s[0]);
  // Céntimos: solo si al menos 2 titulares dan una cifra y no se separan más de 3 céntimos.
  const vals = kind === 'unclear' ? [] : evidence.map((n) => headlineCents(n.title, fam)).filter((v) => v != null).sort((a, b) => a - b);
  const cents = vals.length >= 2 && vals[vals.length - 1] - vals[0] <= 3 ? vals[Math.floor((vals.length - 1) / 2)] : null;
  return { kind, up, down, evidence, cents, none: up + down === 0 };
}
