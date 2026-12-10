// Vivo: los postos y concelhos más baratos de hoy.
export default {
  slug: 'onde-encontrar-o-gasoleo-mais-barato-em-portugal',
  date: '2026-12-16', live: true,
  title: 'Onde posso encontrar o gasóleo mais barato em Portugal?',
  description: (c) => `Hoje, o gasóleo mais barato do país está a ${c.e(c.cheapest(2101, 1)[0].p[2101])}, ${c.ct(c.NAT[2101] - c.cheapest(2101, 1)[0].p[2101])} abaixo da média. Os 10 postos mais baratos, os concelhos e as marcas onde costuma estar.`,
  lead: (c) => `O posto mais barato do país vende hoje o gasóleo a ${c.e(c.cheapest(2101, 1)[0].p[2101])}, contra uma média nacional de ${c.e(c.NAT[2101])}. Mas o que interessa é o mais barato perto de ti, e para isso há três pistas.`,
  related: [['/gasoleo/', 'Gasóleo: os mais baratos por distrito'], ['/postos/', 'Postos por concelho'], ['/marcas/', 'Preço médio de cada marca']],
  body: ({ bars }, c) => {
    const top = c.cheapest(2101, 10);
    const brands = c.brands.filter((b) => b.list.length >= 20).map((b) => [b.name, c.avg(b.list, 2101)]).filter((x) => x[1]).sort((a, b) => a[1] - b[1]);
    const cs = c.districts.flatMap((d) => d.councils).filter((m) => c.priced(m.list, 2101).length >= 3).map((m) => ({ m, v: c.avg(m.list, 2101) })).sort((a, b) => a.v - b.v).slice(0, 8);
    return `
<h2>Os 10 postos com o gasóleo mais barato hoje</h2>
<div class="tbl"><table><thead><tr><th>Posto</th><th>Concelho</th><th class="num">Gasóleo</th></tr></thead><tbody>
${top.map((s) => `<tr><td><a href="${s.url}">${c.esc(s.n)}</a><small>${c.esc(s.B)}</small></td><td>${c.esc(s.m)} (${c.esc(s.d)})</td><td class="num">${c.e(s.p[2101])}</td></tr>`).join('')}
</tbody></table></div>
<p>A lista muda todos os dias: os postos mais baratos são muitas vezes independentes ou de hipermercado, e mudam o preço com frequência.</p>

<h2>Pista 1: as marcas low-cost e de hipermercado</h2>
<p>As marcas com o gasóleo mais barato em média são as de hipermercado e as low-cost. Hoje, a mais barata é a <b>${brands[0][0]}</b> (${c.e(brands[0][1])}) e a mais cara a <b>${brands[brands.length - 1][0]}</b> (${c.e(brands[brands.length - 1][1])}).</p>
${bars({ title: 'Gasóleo simples: as 8 marcas mais baratas', rows: brands.slice(0, 8).map((x, i) => [x[0], x[1], i === 0]), from: brands[0][1] - 0.03,
  caption: 'Marcas com pelo menos 20 postos, média em euros por litro.', source: 'preços comunicados pelos postos à DGEG' })}

<h2>Pista 2: os concelhos com mais concorrência</h2>
<p>Onde há muitos postos perto uns dos outros, os preços descem. Estes são hoje os concelhos com o gasóleo mais barato em média (com pelo menos três postos):</p>
<ul>${cs.map(({ m, v }) => `<li>${c.link(m.url, c.esc(m.name))} (${c.esc(m.district.name)}): ${c.e(v)}</li>`).join('')}</ul>

<h2>Pista 3: fugir das autoestradas</h2>
<p>As áreas de serviço são, em média, os postos mais caros do país. Se fores fazer uma viagem, atesta antes ou sai da autoestrada para abastecer. Fizemos as contas em ${c.link('/blog/abastecer-na-autoestrada-quanto-custa/', 'quanto custa abastecer na autoestrada')}.</p>

<h2>Como encontrar o mais barato perto de ti</h2>
<p>Na ${c.link('/', 'página inicial')} do Abastece Hoje, o botão «Perto de mim» mostra os postos da tua zona ordenados pelo preço. Também podes abrir a página do teu ${c.link('/postos/', 'distrito e concelho')}. Os preços são os que os postos comunicam à DGEG e atualizam-se várias vezes por dia; o preço que conta é sempre o afixado na bomba.</p>`;
  },
};
