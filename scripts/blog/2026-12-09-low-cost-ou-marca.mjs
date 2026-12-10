// Datos del 9-dic-2026 (data/stations.json): 3.165 postos de Portugal continental.
// Low-cost = Intermarché, Auchan, Pingo Doce, E.Leclerc, Petroprix, BXpress y Plenergy (345 postos).
// Tradicionales = Galp, Repsol y BP (1.595 postos).
export default {
  slug: 'low-cost-ou-marca-quanto-se-poupa',
  date: '2026-12-09',
  title: 'Low-cost ou marca: quanto poupas mesmo a abastecer num hipermercado',
  description: 'Comparámos os preços de 3.165 postos: o gasóleo nos postos low-cost e de hipermercado está 15 cêntimos abaixo da Galp, Repsol e BP. Vê a diferença por distrito e por marca.',
  lead: 'Comparámos o preço de todos os postos do continente no mesmo dia. A diferença entre um posto de hipermercado e um posto Galp, Repsol ou BP é de 15 cêntimos por litro de gasóleo, e mantém-se em todos os distritos.',
  related: [['/marcas/', 'Preço médio de cada marca hoje'], ['/postos/', 'Postos mais baratos do teu concelho'], ['/gasoleo/', 'Preço do gasóleo hoje']],
  body: ({ bars, stats }) => `
<p>Quem abastece num Intermarché ou num Auchan costuma ter a ideia de que poupa. Mas quanto, ao certo? E vale a pena desviar-se do caminho para isso? Para responder, pegámos nos preços que os 3.165 postos do continente comunicaram à DGEG a 9 de dezembro de 2026 e comparámos dois grupos: os postos <b>low-cost e de hipermercado</b> (Intermarché, Auchan, Pingo Doce, E.Leclerc, Petroprix, BXpress e Plenergy, 345 postos) e os postos das <b>três maiores marcas</b> (Galp, Repsol e BP, 1.595 postos).</p>

${stats([['15,0 cênt.', 'a menos por litro de gasóleo simples nos postos low-cost'], ['14,4 cênt.', 'a menos por litro de gasolina simples 95'], ['7,50 €', 'de poupança num depósito de 50 litros de gasóleo']])}

<h2>A diferença, em números</h2>
<p>No gasóleo simples, a média dos postos low-cost era de <b>1,935 €</b> por litro, contra <b>2,085 €</b> na Galp, Repsol e BP. Na gasolina simples 95, 1,788 € contra 1,932 €. Para um carro que faz 15.000 quilómetros por ano e gasta 6 litros aos 100, são cerca de 900 litros: abastecer sempre num posto low-cost dá uma poupança à volta de <b>135 € por ano</b>.</p>

${bars({
  title: 'Gasóleo simples: preço médio por marca',
  rows: [['Intermarché', 1.936, true], ['Auchan', 1.944, true], ['Pingo Doce', 1.963, true], ['Gestroil', 1.975], ['Prio', 2.004], ['Sem marca', 2.020], ['Moeve', 2.031], ['Cepsa', 2.033], ['Freitas', 2.042], ['OZ Energia', 2.068], ['Shell', 2.072], ['Alves Bandeira', 2.074], ['Galp', 2.075], ['Repsol', 2.084], ['BP', 2.099]],
  from: 1.90, caption: 'Marcas com pelo menos 20 postos, em euros por litro, a 9 de dezembro de 2026. A escala começa em 1,90 € para se verem as diferenças.',
  source: 'preços comunicados pelos postos à DGEG',
})}

<p>O gráfico mostra que não há só dois grupos. Entre os hipermercados e as grandes marcas há um meio-termo: a <b>Prio</b>, os postos <b>sem marca</b> e a <b>Moeve</b> (a antiga Cepsa) ficam 4 a 7 cêntimos abaixo da Galp. Para quem não tem um hipermercado perto, são muitas vezes a melhor alternativa.</p>

<h2>A diferença é igual em todo o país?</h2>
<p>Quase. Em todos os distritos o gasóleo é mais barato nos postos low-cost, mas a vantagem vai de 10,6 cêntimos em Beja a 17,7 cêntimos em Aveiro. Nos distritos do interior e do Alentejo há menos postos de hipermercado e, onde há, a diferença é menor.</p>

${bars({
  title: 'Quanto mais barato é o gasóleo num posto low-cost, por distrito',
  rows: [['Aveiro', 17.7, true], ['Viana do Castelo', 16.4], ['Porto', 16.2], ['Lisboa', 16.0], ['Castelo Branco', 15.5], ['Faro', 15.4], ['Santarém', 14.9], ['Bragança', 14.6], ['Leiria', 14.6], ['Braga', 14.4], ['Coimbra', 13.8], ['Guarda', 13.6], ['Viseu', 13.5], ['Setúbal', 13.3], ['Vila Real', 13.2], ['Portalegre', 12.2], ['Évora', 11.0], ['Beja', 10.6, true]],
  unit: 'cênt.', decimals: 1, from: 8,
  caption: 'Diferença entre a média da Galp, Repsol e BP e a média dos postos low-cost de cada distrito, em cêntimos por litro.',
  source: 'preços comunicados pelos postos à DGEG, 9 de dezembro de 2026',
})}

<h2>O combustível low-cost é pior?</h2>
<p>Não no combustível simples. Todo o gasóleo e toda a gasolina vendidos em Portugal têm de cumprir as mesmas especificações europeias (a norma EN 590 para o gasóleo e a EN 228 para a gasolina), seja qual for a marca do posto. Muitas vezes vêm até das mesmas refinarias e dos mesmos depósitos. O que muda entre marcas são sobretudo os combustíveis <b>aditivados</b> (o «especial» ou «premium»), que levam aditivos próprios de cada marca e custam mais.</p>

<h2>Quando a marca tradicional pode compensar</h2>
<ul>
<li><b>Cartões e descontos.</b> As grandes marcas têm cartões de fidelização e parcerias com supermercados e bancos. Um desconto de 10 ou 15 cêntimos por litro pode anular a diferença, mas normalmente só em certos dias ou com um gasto mínimo.</li>
<li><b>O desvio.</b> Em 92 dos 278 concelhos do continente não há nenhum posto low-cost. Fazer 20 quilómetros a mais para poupar 7 € num depósito pode não compensar, entre o combustível gasto e o tempo.</li>
<li><b>O horário.</b> Os postos de hipermercado fecham à noite e alguns ao domingo à tarde.</li>
</ul>

<h2>Como encontrar o mais barato perto de ti</h2>
<p>Os preços mudam sobretudo à segunda-feira e nem todos os postos low-cost são os mais baratos da sua zona. No Abastece Hoje vês, para cada concelho, os postos ordenados pelo preço de hoje, e para cada marca, o seu preço médio no país. Antes de atestar, vale a pena olhar também para a <a href="/proxima-semana/">previsão da próxima semana</a>: se o preço vai descer na segunda-feira, pode compensar esperar.</p>

<h2>Como fizemos as contas</h2>
<p>Usámos os preços que cada posto comunicou à DGEG e que estavam em vigor a 9 de dezembro de 2026, em 3.165 postos de Portugal continental. As médias são simples (cada posto conta uma vez), sem ponderar pelo volume vendido, que não é público. No gráfico das marcas entram as que têm pelo menos 20 postos.</p>
`,
};
