export default {
  slug: 'quanto-custa-atestar-o-deposito',
  date: '2027-01-29', live: true,
  title: 'Quanto custa atestar o depósito hoje?',
  description: (c) => `Atestar 50 litros de gasóleo custa hoje ${c.eur(50 * c.NAT[2101])} em média, e 50 litros de gasolina 95 ${c.eur(50 * c.NAT[3201])}. Tabela por tamanho de depósito e quanto poupas no posto mais barato.`,
  lead: (c) => `Com os preços médios de hoje, um depósito de 50 litros custa ${c.eur(50 * c.NAT[2101])} de gasóleo e ${c.eur(50 * c.NAT[3201])} de gasolina 95. No posto mais barato do teu concelho, pode custar vários euros menos.`,
  related: [['/gasoleo/', 'Preço do gasóleo hoje'], ['/gasolina/', 'Preço da gasolina hoje'], ['/gpl/', 'Preço do GPL hoje']],
  body: ({ bars }, c) => {
    const sizes = [35, 40, 45, 50, 55, 60, 70];
    const F = [[2101, 'Gasóleo'], [3201, 'Gasolina 95'], [3400, 'Gasolina 98'], [1120, 'GPL']];
    const cs = c.districts.flatMap((d) => d.councils).map((m) => c.priced(m.list, 2101)).filter((p) => p.length >= 3);
    const sv = c.mean(cs.map((p) => c.mean(p.map((s) => s.p[2101])) - p[0].p[2101]));
    return `
<h2>Preço de um depósito cheio</h2>
<div class="tbl"><table><thead><tr><th>Depósito</th>${F.map(([, t]) => `<th class="num">${t}</th>`).join('')}</tr></thead><tbody>
${sizes.map((l) => `<tr><td>${l} litros</td>${F.map(([f]) => `<td class="num">${c.eur(l * c.NAT[f])}</td>`).join('')}</tr>`).join('')}
</tbody></table></div>
<p>Médias de hoje em Portugal continental: gasóleo ${c.e(c.NAT[2101])}, gasolina 95 ${c.e(c.NAT[3201])}, gasolina 98 ${c.e(c.NAT[3400])} e GPL ${c.e(c.NAT[1120])} por litro.</p>

<h2>Que tamanho tem o meu depósito?</h2>
<p>Um citadino tem normalmente 35 a 45 litros, um familiar 45 a 55 e um SUV ou carrinha grande 55 a 70. O valor exato está no livro do carro. Como raramente se atesta com o depósito completamente vazio, o mais comum é meter menos 5 a 10 litros do que a capacidade.</p>

<h2>Quanto se poupa no posto mais barato</h2>
<p>Nos concelhos com pelo menos três postos, escolher o mais barato em vez de um posto ao preço médio do concelho poupa, em média, <b>${c.ct(sv)}</b> por litro de gasóleo: ${c.eur(sv * 50)} num depósito de 50 litros, ou cerca de ${c.eur(sv * 50 * 24)} por ano para quem atesta duas vezes por mês.</p>
${bars({ title: 'Um depósito de 50 litros, conforme o posto', rows: [['Posto mais barato do país', 50 * c.cheapest(2101, 1)[0].p[2101], true], ['Média nacional', 50 * c.NAT[2101]], ['Média na autoestrada (aprox.)', 50 * (c.NAT[2101] + 0.07)]], unit: '€', decimals: 2, from: 50 * c.cheapest(2101, 1)[0].p[2101] - 5,
  caption: 'Gasóleo simples. A média na autoestrada é aproximada (cerca de 7 cêntimos acima da média do país).', source: 'preços comunicados pelos postos à DGEG' })}

<h2>Atestar ou meter só um pouco?</h2>
<p>Se o preço vai subir na segunda-feira, compensa atestar antes. Se vai descer, mete só o necessário e atesta depois. Vê a ${c.link('/proxima-semana/', 'previsão para a próxima semana')}.</p>`;
  },
};
