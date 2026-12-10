export default {
  slug: 'qual-o-melhor-gasoleo-em-portugal',
  date: '2027-01-18', live: true,
  title: 'Qual é o melhor gasóleo em Portugal: Galp, Repsol, BP ou low-cost?',
  description: (c) => `Todo o gasóleo vendido em Portugal cumpre a mesma norma. O que muda entre marcas é o preço: hoje, de ${c.e(c.byBrand(2101)[0][1])} a ${c.e(c.byBrand(2101).at(-1)[1])} em média. Comparação das marcas e dos aditivados.`,
  lead: 'Galp ou Repsol? BP ou Intermarché? Para o gasóleo simples, a resposta curta é que todos cumprem a mesma norma de qualidade. A diferença real entre marcas está no preço e nos aditivados.',
  related: [['/marcas/', 'Preço médio de cada marca hoje'], ['/blog/gasoleo-simples-ou-aditivado-vale-a-pena/', 'Simples ou aditivado?'], ['/blog/low-cost-ou-marca-quanto-se-poupa/', 'Low-cost ou marca: quanto se poupa']],
  body: ({ bars }, c) => {
    const rows = c.byBrand(2101);
    return `
<h2>A mesma norma para todos</h2>
<p>Todo o gasóleo rodoviário vendido em Portugal tem de cumprir a norma europeia EN 590: limites de enxofre, densidade, índice de cetano, comportamento a frio e percentagem máxima de biodiesel. A ENSE fiscaliza a qualidade nos postos. Por isso, entre o gasóleo simples de uma grande marca e o de um hipermercado, a qualidade mínima é a mesma, e muitas vezes vêm das mesmas refinarias e dos mesmos depósitos de armazenagem.</p>

<h2>Onde as marcas se distinguem</h2>
<ul>
<li><b>Nos aditivos.</b> Cada marca junta ao gasóleo o seu pacote de aditivos, em maior quantidade no gasóleo aditivado (o «especial»). É aí que estão as diferenças de fórmula.</li>
<li><b>No preço.</b> É a diferença que se mede todos os dias, e é grande.</li>
<li><b>Nos serviços</b>: cartões de desconto, lojas, lavagens, horários e rede de postos na autoestrada.</li>
</ul>

<h2>O preço de cada marca hoje</h2>
${bars({ title: 'Gasóleo simples: preço médio por marca', rows: rows.map((r, i) => [r[0], r[1], ['Galp', 'Repsol', 'BP'].includes(r[0])]), from: rows[0][1] - 0.03,
  caption: 'Marcas com pelo menos 20 postos, média em euros por litro. A verde, as três maiores marcas.', source: 'preços comunicados pelos postos à DGEG' })}
<p>Entre a marca mais barata e a mais cara há hoje ${c.ct(rows.at(-1)[1] - rows[0][1])} por litro, ou ${c.eur((rows.at(-1)[1] - rows[0][1]) * 50)} num depósito de 50 litros.</p>

<h2>Então qual escolher?</h2>
<p>Para o dia a dia, <b>o gasóleo simples mais barato perto de ti</b> é a escolha racional: o motor não nota a diferença e a carteira nota. Se quiseres usar um aditivado, faz sentido de vez em quando, e aí vale a pena escolher a marca pelo preço do aditivado, que varia muito (vê ${c.link('/blog/gasoleo-simples-ou-aditivado-vale-a-pena/', 'quanto custa a mais em cada marca')}).</p>
<p>Em cada página de ${c.link('/marcas/', 'marca')} vês o preço médio no país e os postos mais baratos dessa marca.</p>`;
  },
};
