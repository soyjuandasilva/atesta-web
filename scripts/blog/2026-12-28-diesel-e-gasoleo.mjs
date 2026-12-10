export default {
  slug: 'diesel-e-gasoleo-ou-gasolina',
  date: '2026-12-28', live: true,
  title: 'Diesel é gasóleo ou gasolina? As diferenças explicadas',
  description: 'Diesel e gasóleo são a mesma coisa. Explicamos a diferença para a gasolina, como reconhecer cada combustível na bomba e quanto custa hoje cada um em Portugal.',
  lead: 'Diesel é gasóleo. «Diesel» vem do nome do engenheiro Rudolf Diesel, que inventou o motor; em Portugal, o combustível chama-se oficialmente gasóleo. A gasolina é outro combustível, para outro tipo de motor.',
  related: [['/gasoleo/', 'Preço do gasóleo hoje'], ['/gasolina/', 'Preço da gasolina hoje'], ['/blog/abasteci-com-o-combustivel-errado/', 'Abasteci com o combustível errado: o que fazer']],
  body: ({ stats }, c) => `
${stats([[c.e(c.NAT[2101]), 'gasóleo simples hoje, média em Portugal'], [c.e(c.NAT[3201]), 'gasolina simples 95 hoje'], [c.e(c.NAT[1120]), 'GPL Auto hoje']])}

<h2>Gasóleo, diesel e gasoil</h2>
<p>São três nomes para o mesmo combustível: <b>gasóleo</b> em Portugal, <b>diesel</b> em quase toda a Europa e no Brasil, <b>gasoil</b> ou gasóleo em Espanha. Nas bombas portuguesas vais ver «gasóleo simples» ou «gasóleo» e, ao lado, o gasóleo aditivado, que cada marca vende com um nome comercial.</p>

<h2>Qual é a diferença para a gasolina</h2>
<ul>
<li><b>O motor.</b> Os motores a gasóleo funcionam por compressão: o ar é comprimido até aquecer e o gasóleo inflama-se sozinho quando é injetado. Os motores a gasolina precisam de uma faísca (as velas). Por isso, um carro a gasóleo não anda com gasolina, e vice-versa.</li>
<li><b>O combustível.</b> O gasóleo é mais pesado e mais oleoso; tem mais energia por litro, e por isso um carro a gasóleo gasta menos litros aos 100 km.</li>
<li><b>O preço.</b> Durante muitos anos o gasóleo foi mais barato em Portugal, sobretudo por pagar menos imposto. Hoje, a média do gasóleo simples é de ${c.e(c.NAT[2101])} e a da gasolina 95 de ${c.e(c.NAT[3201])}: ${c.NAT[2101] > c.NAT[3201] ? `o gasóleo está ${c.ct(c.NAT[2101] - c.NAT[3201])} mais caro` : `o gasóleo está ${c.ct(c.NAT[3201] - c.NAT[2101])} mais barato`}.</li>
</ul>

<h2>Como reconhecer cada combustível na bomba</h2>
<p>Desde 2018, as bombas e as tampas dos depósitos de toda a União Europeia usam os mesmos símbolos:</p>
<ul>
<li><b>Quadrado</b> com a letra B (B7, B10) ou XTL: <b>gasóleo</b>. O número indica a percentagem máxima de biodiesel.</li>
<li><b>Círculo</b> com a letra E (E5, E10): <b>gasolina</b>. O número é a percentagem máxima de etanol.</li>
<li><b>Losango</b> com LPG: <b>GPL Auto</b>.</li>
</ul>
<p>Além disso, as pistolas de gasóleo são mais largas do que as de gasolina, para não caberem no depósito de um carro a gasolina. Ao contrário não há essa proteção: a pistola da gasolina entra no depósito de um carro a gasóleo, e é por isso que este é o engano mais comum.</p>

<h2>Como saber se o meu carro é a gasóleo</h2>
<p>Está escrito no Documento Único Automóvel (campo do combustível), no livro do carro e, quase sempre, na tampa do depósito, com o símbolo europeu. Na dúvida, não abasteças: um engano pode custar caro.</p>`,
};
