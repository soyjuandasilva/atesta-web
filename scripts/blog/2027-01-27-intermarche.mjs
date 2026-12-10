export default {
  slug: 'combustivel-intermarche-e-mais-barato',
  date: '2027-01-27', live: true,
  ready: (c) => c.brandAvg('Intermarché', 2101) < c.NAT[2101],
  title: 'O combustível no Intermarché é mais barato? Os números',
  description: (c) => `O gasóleo nos postos Intermarché custa hoje, em média, ${c.e(c.brandAvg('Intermarché', 2101))}, ${c.ct(c.NAT[2101] - c.brandAvg('Intermarché', 2101))} abaixo da média nacional. Comparação com Galp, Repsol, BP e outros hipermercados.`,
  lead: (c) => `Sim. Com ${c.int(c.stations.filter((s) => s.B === 'Intermarché').length)} postos no continente, o Intermarché é a maior rede de combustível de hipermercado em Portugal, e o seu gasóleo está hoje ${c.ct(c.NAT[2101] - c.brandAvg('Intermarché', 2101))} abaixo da média nacional.`,
  related: [['/marcas/intermarche/', 'Postos Intermarché e preços de hoje'], ['/blog/low-cost-ou-marca-quanto-se-poupa/', 'Low-cost ou marca: quanto se poupa']],
  body: ({ bars, stats }, c) => {
    const im = c.stations.filter((s) => s.B === 'Intermarché');
    const G = c.brandAvg('Intermarché', 2101), B = c.brandAvg('Intermarché', 3201);
    const rows = c.byBrand(2101).filter((r) => ['Intermarché', 'Auchan', 'Pingo Doce', 'Prio', 'Galp', 'Repsol', 'BP'].includes(r[0]));
    const best = c.districts.map((d) => ({ d, p: c.priced(d.list, 2101) })).filter((x) => x.p.length);
    const share = best.filter((x) => x.p[0].B === 'Intermarché').length;
    return `
${stats([[c.e(G), 'gasóleo no Intermarché, média hoje'], [c.e(B), 'gasolina 95 no Intermarché'], [`${share} de ${best.length}`, 'distritos em que o gasóleo mais barato é de um Intermarché']])}

${bars({ title: 'Gasóleo simples: Intermarché contra outras marcas', rows: rows.map((r) => [r[0], r[1], r[0] === 'Intermarché']), from: rows[0][1] - 0.03,
  caption: 'Média em euros por litro.', source: 'preços comunicados pelos postos à DGEG' })}

<h2>Porque é mais barato</h2>
<p>Os hipermercados usam o combustível para atrair clientes à loja e trabalham com margens mais baixas por litro. Os postos são mais simples, muitas vezes sem loja de conveniência, e o combustível vem das mesmas refinarias e dos mesmos depósitos de armazenagem que abastecem as outras marcas. O combustível simples cumpre a mesma norma de qualidade (EN 590 no gasóleo, EN 228 na gasolina).</p>

<h2>Nem todos os Intermarché têm o mesmo preço</h2>
<p>Cada posto fixa o seu preço. Hoje, o Intermarché mais barato vende o gasóleo a ${c.e(c.priced(im, 2101)[0].p[2101])} e o mais caro a ${c.e(c.priced(im, 2101).at(-1).p[2101])}. Na página da ${c.link('/marcas/intermarche/', 'marca Intermarché')} vês todos os postos ordenados pelo preço de hoje.</p>

<h2>Descontos com cartão</h2>
<p>Os hipermercados costumam ter campanhas de desconto em combustível associadas ao cartão de cliente ou a compras na loja. Os preços deste artigo são os preços de bomba comunicados à DGEG, sem descontos.</p>`;
  },
};
