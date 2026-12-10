// Vivo: usa el histórico diario (data/history.json).
const WD = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export default {
  slug: 'qual-o-melhor-dia-da-semana-para-abastecer',
  date: '2026-12-23', live: true,
  ready: (c) => c.days.length >= 28,
  title: 'Qual é o melhor dia da semana para abastecer?',
  description: 'Em Portugal, os preços dos combustíveis mudam sobretudo à segunda-feira. Com o histórico diário de todos os postos, vemos quanto muda o preço em cada dia e quando compensa atestar.',
  lead: 'Os postos mudam os preços sobretudo à segunda-feira. Por isso, a pergunta certa não é «que dia é mais barato», mas «o preço vai subir ou descer na segunda?». A resposta decide se atestas no domingo ou esperas.',
  related: [['/proxima-semana/', 'O preço sobe ou desce na próxima segunda-feira?'], ['/gasoleo/', 'Preço do gasóleo hoje']],
  body: ({ bars }, c) => {
    const w = c.weekdayChanges(2101);
    const order = [1, 2, 3, 4, 5, 6, 0];
    const mon = w[1].avgAbs, rest = c.mean(order.slice(1).map((d) => w[d].avgAbs));
    return `
<h2>Quanto muda o preço em cada dia</h2>
<p>Com a média diária de todos os postos do continente desde ${c.longDate(c.ymd(c.days[0]))}, calculámos quanto muda o preço do gasóleo, em média, de um dia para o seguinte. A segunda-feira destaca-se: o preço muda, em média, <b>${c.n1(mon * 100)} cêntimos</b>, contra ${c.n1(rest * 100)} nos outros dias.</p>
${bars({ title: 'Variação média do preço do gasóleo, por dia da semana', rows: order.map((d) => [WD[d], w[d].avgAbs * 100, d === 1]), unit: 'cênt.', decimals: 1, from: 0,
  caption: `Média da variação (a subir ou a descer) da média nacional face ao dia anterior. ${c.days.length} dias de dados.`, source: 'preços comunicados pelos postos à DGEG' })}

<h2>Porque é que tudo muda à segunda</h2>
<p>As grandes marcas revêm as tabelas uma vez por semana, com base no que aconteceu na semana anterior: as cotações do gasóleo e da gasolina já refinados, o câmbio entre o euro e o dólar e o desconto do ISP, que o Governo revê por portaria, normalmente à sexta-feira. A nova tabela entra em vigor na madrugada de segunda. Nos dias seguintes, os outros postos vão-se ajustando, e por isso o preço médio ainda mexe um pouco até quarta ou quinta.</p>

<h2>Então, quando devo atestar?</h2>
<ul>
<li><b>Se o preço vai subir na segunda</b>, atesta no fim de semana ou até domingo à noite.</li>
<li><b>Se vai descer</b>, espera por segunda-feira, se o depósito der.</li>
<li><b>Se não há previsão clara</b>, o dia conta pouco; conta mais o posto. Entre postos do mesmo concelho, a diferença costuma ser maior do que a mudança semanal.</li>
</ul>
<p>Na quinta e na sexta-feira, a imprensa já consegue estimar quanto vai mudar o preço, porque as cotações são públicas. O Abastece Hoje junta essas notícias e mostra a ${c.link('/proxima-semana/', 'previsão para a próxima segunda-feira')}, atualizada várias vezes por dia.</p>

<h2>E a hora do dia?</h2>
<p>Há quem diga que é melhor abastecer de manhã cedo, com o combustível mais frio e mais denso. A diferença existe, mas é mínima: os depósitos dos postos são subterrâneos e a temperatura do combustível quase não muda ao longo do dia.</p>`;
  },
};
