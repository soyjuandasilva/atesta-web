export default {
  slug: 'gpl-compensa',
  date: '2027-01-11', live: true,
  title: 'O GPL compensa? Quanto se poupa face à gasolina',
  description: (c) => `O GPL Auto custa hoje ${c.e(c.NAT[1120])} por litro, contra ${c.e(c.NAT[3201])} da gasolina 95. Mesmo gastando mais litros, quanto se poupa por ano e em quanto tempo se paga a conversão.`,
  lead: (c) => `O litro de GPL custa hoje ${c.ct(c.NAT[3201] - c.NAT[1120])} menos do que o de gasolina. Um carro a GPL gasta mais litros, mas mesmo assim o custo por quilómetro fica perto de metade.`,
  related: [['/gpl/', 'Preço do GPL hoje e postos com GPL'], ['/blog/carro-a-gasoleo-ou-gasolina-qual-compensa/', 'Gasóleo ou gasolina?']],
  body: ({ bars, stats }, c) => {
    const L = c.NAT[1120], B = c.NAT[3201], lb = 6.5, ll = lb * 1.2;
    const ckmL = ll / 100 * L, ckmB = lb / 100 * B, save = ckmB - ckmL;
    return `
${stats([[`${c.n1(ckmL * 100)} cênt.`, 'por km a GPL'], [`${c.n1(ckmB * 100)} cênt.`, 'por km a gasolina'], [c.eur(save * 15000), 'de poupança por ano a 15.000 km']])}

<h2>As contas</h2>
<p>Um carro a GPL gasta, em média, cerca de 20 % mais litros do que a gasolina, porque o GPL tem menos energia por litro. Se o carro gasta ${c.n1(lb)} L/100 km a gasolina, vai gastar perto de ${c.n1(ll)} L/100 km a GPL. Mesmo assim, com o GPL a ${c.e(L)} e a gasolina a ${c.e(B)}, cada quilómetro custa ${c.n1(ckmL * 100)} cêntimos a GPL e ${c.n1(ckmB * 100)} a gasolina.</p>
${bars({ title: 'Combustível por ano, conforme os quilómetros', rows: [10000, 15000, 20000, 30000].flatMap((k) => [[`${c.int(k)} km · gasolina`, ckmB * k], [`${c.int(k)} km · GPL`, ckmL * k, true]]), unit: '€', decimals: 0, from: 0,
  caption: `Com ${c.n1(lb)} L/100 km a gasolina e ${c.n1(ll)} L/100 km a GPL, aos preços médios de hoje.`, source: 'preços comunicados pelos postos à DGEG' })}

<h2>Comprar a GPL ou converter</h2>
<p>Alguns modelos vendem-se de fábrica com GPL (bifuel: andam a GPL e a gasolina). Converter um carro a gasolina numa oficina certificada custa normalmente entre 1.500 e 2.500 €, conforme o motor. Com uma poupança de ${c.eur(save * 15000)} por ano a 15.000 km, a conversão paga-se ao fim de ${c.n1(2000 / (save * 15000))} anos, para um custo de 2.000 €. Para quem faz muitos quilómetros, paga-se depressa.</p>

<h2>O que pesa contra</h2>
<ul>
<li><b>Menos postos.</b> Hoje há ${c.int(c.COUNT[1120])} postos com GPL no continente, contra ${c.int(c.COUNT[3201])} com gasolina 95. Em viagem, convém planear onde abastecer.</li>
<li><b>Bagageira.</b> Nas conversões, o depósito costuma ocupar o lugar da roda sobresselente.</li>
<li><b>Estacionamento.</b> Os carros a GPL modernos podem estacionar em parques subterrâneos, desde que cumpram as regras de segurança atuais (com a válvula de segurança e o dístico verde).</li>
</ul>

<h2>Onde está o GPL mais barato</h2>
<p>O preço do GPL varia muito de posto para posto, mais do que o da gasolina. Na página do ${c.link('/gpl/', 'GPL')} vês os postos mais baratos de cada distrito.</p>`;
  },
};
