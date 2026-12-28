// Horario, servicios y formas de pago de cada posto (ficha de la DGEG), en data/details.json.
// Son 2.900 peticiones, así que cada actualización solo repasa una parte (toda la lista en ~2 días)
// más los postos nuevos. «node scripts/details.mjs --all» los descarga todos.
// Sin fechas dentro del archivo: si nada cambió, no hay commit.

import { readFile, writeFile } from 'node:fs/promises';

const URL_ = (id) => `https://precoscombustiveis.dgeg.gov.pt/api/PrecoComb/GetDadosPosto?id=${id}&f=json`;
const SLOTS = 24; // una parte cada 2 horas
const str = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

async function one(id) {
  const r = await fetch(URL_(id), { headers: { 'User-Agent': 'AbasteceHoje-Web/1.0', Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const o = (await r.json()).resultado;
  if (!o) throw new Error('sin resultado');
  const h = o.HorarioPosto || {}, hs = [h.DiasUteis, h.Sabado, h.Domingo, h.Feriado].map(str);
  const names = (xs) => [...new Set((xs || []).map((x) => str(x.Descritivo)).filter(Boolean))].sort();
  return { ...(hs.some(Boolean) ? { h: hs } : {}), s: names(o.Servicos), p: names(o.MeiosPagamento), ...(o.Utilizacao && o.Utilizacao !== 'Pública' ? { x: str(o.Utilizacao) } : {}) };
}

/** Repasa los detalles de [ids]. Un posto que falla se queda con lo que tenía. */
export async function updateDetails(ids, { all = false, workers = 4 } = {}) {
  let old = {};
  try { old = JSON.parse(await readFile('data/details.json', 'utf8')); } catch {}
  const slot = Math.floor(Date.now() / 7200000) % SLOTS;
  const todo = ids.filter((id) => all || !old[id] || id % SLOTS === slot);
  const next = Object.fromEntries(ids.filter((id) => old[id]).map((id) => [id, old[id]]));
  let i = 0, bad = 0, row = 0;
  await Promise.all(Array.from({ length: workers }, async () => {
    while (i < todo.length && row < 15) {
      const id = todo[i++];
      try { next[id] = await one(id); row = 0; } catch { bad++; row++; }
    }
  }));
  await writeFile('data/details.json', '{\n' + ids.filter((id) => next[id]).map((id) => `"${id}":${JSON.stringify(next[id])}`).join(',\n') + '\n}\n');
  console.log(`Detalhes: ${todo.length} pedidos, ${bad} falhas, ${Object.keys(next).length} postos`);
}

if (process.argv[1]?.endsWith('details.mjs')) {
  const ids = JSON.parse(await readFile('data/stations.json', 'utf8')).map((s) => s.id);
  await updateDetails(ids, { all: process.argv.includes('--all') });
}
