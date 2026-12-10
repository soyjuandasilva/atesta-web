// Vivo: se recalcula con los precios de cada día.
export default {
  slug: 'qual-o-distrito-com-o-combustivel-mais-barato',
  date: '2026-12-11', live: true,
  title: 'Qual é o distrito com o combustível mais barato em Portugal?',
  description: (c) => { const g = c.byDistrict(2101); return `Hoje, o gasóleo mais barato está no distrito de ${g[0].name} (${c.e(g[0].v)}) e o mais caro em ${g[g.length - 1].name} (${c.e(g[g.length - 1].v)}). Ranking dos 18 distritos, atualizado todos os dias.`; },
  lead: (c) => { const g = c.byDistrict(2101); return `Entre o distrito mais barato e o mais caro do continente há ${c.ct(g[g.length - 1].v - g[0].v)} de diferença no gasóleo. Mas dentro de cada distrito, a diferença entre postos é muito maior.`; },
  related: [['/postos/', 'Postos por distrito e concelho'], ['/gasoleo/', 'Preço do gasóleo hoje'], ['/gasolina/', 'Preço da gasolina hoje']],
  body: ({ bars, stats }, c) => {
    const g = c.byDistrict(2101), b = c.byDistrict(3201);
    const lo = g[0], hi = g[g.length - 1];
    const within = c.districts.map((d) => { const p = c.priced(d.list, 2101); return p.length > 2 ? p[p.length - 1].p[2101] - p[0].p[2101] : 0; });
    return `
<p>A pergunta é das mais feitas por quem vai viajar ou mora perto da fronteira de dois distritos. A resposta muda de semana para semana, por isso este artigo calcula-se sozinho com os preços que os postos comunicam à DGEG.</p>

${stats([[lo.name, `distrito com o gasóleo mais barato: ${c.e(lo.v)} de média`], [hi.name, `distrito com o gasóleo mais caro: ${c.e(hi.v)}`], [c.ct(hi.v - lo.v).replace('cêntimos', 'cênt.'), 'de diferença por litro entre os dois']])}

<h2>O ranking do gasóleo</h2>
<p>A média de cada distrito junta todos os postos que vendem gasóleo simples. O distrito de <b>${lo.name}</b> é hoje o mais barato e o de <b>${hi.name}</b> o mais caro. Num depósito de 50 litros, a diferença entre os dois é de ${c.eur((hi.v - lo.v) * 50)}.</p>
${bars({ title: 'Gasóleo simples: preço médio por distrito', rows: g.map((x, i) => [x.name, x.v, i === 0 || i === g.length - 1]), from: lo.v - 0.02,
  caption: `Em euros por litro, com os preços de ${c.updatedText(c.lastUpdate)}. A escala não começa em zero, para se verem as diferenças.`, source: 'preços comunicados pelos postos à DGEG' })}

<h2>E a gasolina?</h2>
<p>Na gasolina simples 95, o distrito mais barato é <b>${b[0].name}</b> (${c.e(b[0].v)}) e o mais caro <b>${b[b.length - 1].name}</b> (${c.e(b[b.length - 1].v)}). Os distritos do litoral norte e centro costumam estar entre os mais baratos nos dois combustíveis: têm mais postos, mais hipermercados e mais concorrência. No interior e no Alentejo há menos postos por quilómetro e os preços médios tendem a ser mais altos.</p>

<h2>O distrito importa menos do que o posto</h2>
<p>A diferença entre distritos é de poucos cêntimos. Dentro de um mesmo distrito, entre o posto mais barato e o mais caro, a diferença média é de <b>${c.ct(c.mean(within.filter(Boolean)))}</b> por litro. Quer dizer: mudar de distrito para abastecer raramente compensa, mas escolher bem o posto na tua zona compensa quase sempre.</p>
<p>Para isso, abre a página do teu distrito e depois a do teu concelho: os postos aparecem ordenados pelo preço de hoje.</p>
<ul>${g.slice(0, 18).map((x) => `<li>${c.link(x.url, `Postos no distrito de ${x.name}`)}: ${x.n} postos com gasóleo, média de ${c.e(x.v)}</li>`).join('')}</ul>

<h2>Como calculamos</h2>
<p>Média simples dos preços comunicados à DGEG por todos os postos de cada distrito de Portugal continental, sem ponderar pelo volume vendido. Os números deste artigo atualizam-se sempre que os postos comunicam preços novos.</p>`;
  },
};
