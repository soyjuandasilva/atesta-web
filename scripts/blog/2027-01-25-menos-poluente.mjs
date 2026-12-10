// CO2 por litro quemado (valores habituales de los factores de emisión): gasolina ≈ 2,3 kg, gasóleo ≈ 2,65 kg, GPL ≈ 1,65 kg.
export default {
  slug: 'qual-o-combustivel-menos-poluente',
  date: '2027-01-25', live: true,
  title: 'Qual é o combustível menos poluente: gasóleo, gasolina ou GPL?',
  description: 'Quanto CO2 emite cada litro de gasóleo, gasolina e GPL, quanto emite cada carro aos 100 km e o que muda nas outras emissões. Com o custo de cada opção a preços de hoje.',
  lead: 'Por quilómetro, as diferenças de CO2 entre gasóleo, gasolina e GPL são menores do que parecem. Nas outras emissões, as que afetam o ar das cidades, a diferença é maior, e o GPL fica à frente.',
  related: [['/blog/gpl-compensa/', 'O GPL compensa?'], ['/blog/carro-a-gasoleo-ou-gasolina-qual-compensa/', 'Gasóleo ou gasolina?']],
  body: ({ bars }, c) => {
    const cars = [['Gasóleo, 5,2 L/100', 5.2 * 2.65, 5.2 * c.NAT[2101]], ['Gasolina, 6,6 L/100', 6.6 * 2.3, 6.6 * c.NAT[3201]], ['GPL, 7,9 L/100', 7.9 * 1.65, 7.9 * c.NAT[1120]]];
    return `
<h2>CO2 por litro e por quilómetro</h2>
<p>Queimar um litro de gasóleo liberta cerca de <b>2,65 kg de CO2</b>, um litro de gasolina cerca de <b>2,3 kg</b> e um litro de GPL cerca de <b>1,65 kg</b>. Mas os carros gastam quantidades diferentes de cada um, por isso o que interessa é o CO2 por quilómetro.</p>
${bars({ title: 'CO2 aos 100 km, num carro familiar', rows: cars.map(([t, co2], i) => [t, co2, i === 2]), unit: 'kg', decimals: 1, from: 0,
  caption: 'Consumos reais típicos de um carro do segmento C com cada combustível. Valores aproximados.' })}
<p>O gasóleo e a gasolina ficam muito perto, porque o carro a gasóleo gasta menos litros. O GPL emite um pouco menos de CO2 por quilómetro.</p>

<h2>As outras emissões</h2>
<ul>
<li><b>Gasóleo</b>: é o que emite mais óxidos de azoto (NOx) e, nos carros sem filtro de partículas, mais partículas finas. Os carros recentes têm filtros e AdBlue, que reduzem muito estas emissões, mas funcionam pior em percursos curtos.</li>
<li><b>Gasolina</b>: menos NOx e partículas do que o gasóleo, embora os motores de injeção direta também emitam partículas.</li>
<li><b>GPL</b>: queima de forma muito limpa, com poucas partículas e pouco NOx. É, dos três, o menos poluente para o ar das cidades.</li>
</ul>

<h2>E quanto custa cada um?</h2>
<p>Com os preços de hoje, os mesmos 100 km custam ${cars.map(([t, , e]) => `${c.eur(e)} (${t.split(',')[0].toLowerCase().replace('gpl', 'GPL')})`).join(', ')}. O combustível menos poluente é também, hoje, o mais barato por quilómetro.</p>

<h2>E os elétricos e híbridos?</h2>
<p>Um carro elétrico não emite nada pelo escape, e um híbrido gasta menos combustível em cidade. As emissões totais dependem de como se produz a eletricidade e do fabrico da bateria, um tema que fica para outro artigo.</p>`;
  },
};
