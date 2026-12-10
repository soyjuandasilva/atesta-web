export default {
  slug: 'gasoleo-simples-ou-aditivado-vale-a-pena',
  date: '2026-12-21', live: true,
  title: 'Gasóleo simples ou aditivado: vale a pena pagar mais?',
  description: (c) => `O gasóleo aditivado custa hoje, em média, mais ${c.ct(c.pair(2101, 2105).d)} por litro no mesmo posto. O que traz a mais, quanto custa em cada marca e quando compensa.`,
  lead: (c) => `No mesmo posto, o gasóleo aditivado (o «especial») custa hoje, em média, mais ${c.ct(c.pair(2101, 2105).d)} por litro do que o simples. A diferença muda muito de marca para marca.`,
  related: [['/gasoleo/', 'Preço do gasóleo simples hoje'], ['/blog/qual-o-melhor-gasoleo-em-portugal/', 'Qual é o melhor gasóleo?']],
  body: ({ bars, stats }, c) => {
    const all = c.pair(2101, 2105);
    const rows = ['GALP', 'REPSOL', 'BP', 'CEPSA', 'MOEVE', 'SHELL', 'INTERMARCHÉ', 'AUCHAN', 'PRIO']
      .map((b) => [b, c.pair(2101, 2105, c.stations.filter((s) => s.b === b))]).filter(([, p]) => p && p.n >= 10)
      .map(([b, p]) => [c.stations.find((s) => s.b === b).B, p.d * 100]).sort((a, b) => b[1] - a[1]);
    return `
${stats([[`+${c.n1(all.d * 100)} cênt.`, 'por litro, em média, no mesmo posto'], [c.eur(all.d * 50), 'a mais num depósito de 50 litros'], [c.int(all.n), 'postos vendem os dois']])}

<h2>O que é o gasóleo aditivado</h2>
<p>É o mesmo gasóleo, que cumpre a mesma norma europeia (EN 590), com um pacote de aditivos de cada marca: detergentes que limpam os injetores, anticorrosivos, antiespumantes e, em alguns casos, melhoradores do índice de cetano. Cada marca dá-lhe um nome comercial. O gasóleo simples também leva aditivos, mas em menor quantidade.</p>

<h2>Quanto custa a mais em cada marca</h2>
${bars({ title: 'Diferença entre o gasóleo aditivado e o simples, por marca', rows: rows.map((r, i) => [r[0], r[1], i === 0]), unit: 'cênt.', decimals: 1, from: 0,
  caption: 'Média da diferença nos postos de cada marca que vendem os dois (pelo menos 10 postos).', source: 'preços comunicados pelos postos à DGEG' })}
<p>Nas grandes marcas, o aditivado é um produto à parte, mais caro. Nos hipermercados a diferença é menor. Em algumas marcas, a diferença é quase nula.</p>

<h2>Vale a pena?</h2>
<p>Para a maioria dos carros, <b>o gasóleo simples chega</b>: os fabricantes desenham os motores para o gasóleo da norma EN 590 e não exigem o aditivado. Os testes independentes não mostram poupanças de consumo que paguem a diferença de preço.</p>
<p>O aditivado pode fazer sentido:</p>
<ul>
<li>em carros com muitos quilómetros, de vez em quando, para ajudar a limpar os injetores;</li>
<li>em carros que andam pouco ou só em cidade, onde os depósitos se acumulam mais;</li>
<li>no inverno, em zonas frias do interior, porque alguns aditivados resistem melhor ao frio.</li>
</ul>
<p>Uma alternativa barata é alternar: um depósito de aditivado a cada quatro ou cinco de simples.</p>

<h2>Como calculamos</h2>
<p>Comparámos o preço do gasóleo simples e do gasóleo especial em cada posto que vende os dois, com os preços comunicados à DGEG. Os números atualizam-se todos os dias.</p>`;
  },
};
