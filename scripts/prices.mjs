// Precio de cada posto día a día, en data/prices.json: { "<id>": { "<combustible>": [[día, precio], …] } }.
// Solo se guarda cuando cambia (día = días desde 1970; precio null = dejó de comunicarlo).
// De ahí salen «el más barato más días», la evolución de cada posto y la de cada marca y concelho.

import { readFile, writeFile } from 'node:fs/promises';

export const TRACKED = [2101, 3201, 1120];
const KEEP = 180;
export const dayNum = (iso) => Math.round(Date.parse(iso + 'T00:00:00Z') / 86400000);

/** Apunta los precios de [stations] en el día [iso]; el mismo día se puede repetir y queda el último. */
export function addDay(book, stations, iso) {
  const d = dayNum(iso), here = new Map(stations.map((s) => [String(s.id), s]));
  for (const id of new Set([...Object.keys(book), ...here.keys()])) {
    for (const f of TRACKED) {
      const p = here.get(id)?.p[f] ?? null, log = (book[id]?.[f] || []).filter(([x]) => x < d);
      const last = log.length ? log[log.length - 1][1] : null;
      if (p !== last) log.push([d, p]);
      if (log.length) (book[id] ||= {})[f] = log;
      else if (book[id]) delete book[id][f];
    }
  }
  // Recorta lo antiguo, conservando el precio que había al empezar la ventana.
  const from = d - KEEP;
  for (const [id, o] of Object.entries(book)) {
    for (const f of Object.keys(o)) {
      const k = o[f].findLastIndex(([x]) => x <= from);
      if (k > 0) o[f] = [[from, o[f][k][1]], ...o[f].slice(k + 1)];
      if (o[f].length === 1 && o[f][0][1] == null) delete o[f];
    }
    if (!Object.keys(o).length) delete book[id];
  }
  return book;
}
export async function readBook() { try { return JSON.parse(await readFile('data/prices.json', 'utf8')); } catch { return {}; } }
export const writeBook = (b) => writeFile('data/prices.json', '{\n' + Object.keys(b).sort((x, y) => x - y).map((id) => `"${id}":${JSON.stringify(b[id])}`).join(',\n') + '\n}\n');
