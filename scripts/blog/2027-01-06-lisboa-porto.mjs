// Vivo. Distancia Lisboa–Porto por la A1: unos 313 km.
export default {
  slug: 'quanto-custa-a-viagem-lisboa-porto-em-combustivel',
  date: '2027-01-06', live: true,
  title: 'Quanto custa a viagem Lisboa–Porto em combustível?',
  description: (c) => `Com os preços de hoje, ir de Lisboa ao Porto (313 km pela A1) custa entre ${c.eur(3.13 * 4.5 * c.NAT[2101])} e ${c.eur(3.13 * 8 * c.NAT[3201])} em combustível. Contas para gasóleo, gasolina e GPL.`,
  lead: (c) => `São cerca de 313 km pela A1. Num carro a gasóleo que gasta 5,5 litros aos 100, a viagem custa hoje ${c.eur(3.13 * 5.5 * c.NAT[2101])} em combustível, e pode custar mais ${c.eur(3.13 * 5.5 * 0.08)} se atestares na autoestrada.`,
  related: [['/blog/abastecer-na-autoestrada-quanto-custa/', 'Abastecer na autoestrada: quanto custa a mais'], ['/postos/lisboa/', 'Postos em Lisboa'], ['/postos/porto/', 'Postos no Porto']],
  body: ({ bars }, c) => {
    const KM = 313, G = c.NAT[2101], B = c.NAT[3201], L = c.NAT[1120];
    const rows = [['Gasóleo, 4,5 L/100', 4.5 * G], ['Gasóleo, 5,5 L/100', 5.5 * G], ['Gasóleo, 7 L/100', 7 * G], ['Gasolina, 5,5 L/100', 5.5 * B, true], ['Gasolina, 6,5 L/100', 6.5 * B, true], ['Gasolina, 8 L/100', 8 * B, true], ['GPL, 8 L/100', 8 * L]].map(([t, v, h]) => [t, v * KM / 100, h]);
    const dl = c.byDistrict(2101), lx = dl.find((d) => d.name === 'Lisboa'), po = dl.find((d) => d.name === 'Porto');
    return `
${bars({ title: 'Combustível para ir de Lisboa ao Porto (313 km)', rows, unit: '€', decimals: 2, from: 0,
  caption: `Com os preços médios de hoje: gasóleo ${c.e(G)}, gasolina 95 ${c.e(B)}, GPL ${c.e(L)}.`, source: 'preços comunicados pelos postos à DGEG' })}

<h2>Ida e volta</h2>
<p>Num carro a gasóleo médio (5,5 L/100 km), ida e volta custam ${c.eur(2 * KM / 100 * 5.5 * G)} em combustível. Num carro a gasolina médio (6,5 L/100 km), ${c.eur(2 * KM / 100 * 6.5 * B)}. A conta não inclui as portagens da A1, que pesam tanto ou mais do que o combustível.</p>

<h2>Onde abastecer</h2>
<p>As áreas de serviço da A1 estão entre as mais caras do país. O mais barato é atestar antes de sair: hoje, a média do gasóleo é de ${lx ? c.e(lx.v) : '—'} no distrito de Lisboa e de ${po ? c.e(po.v) : '—'} no do Porto, e em ambos há postos de hipermercado bem abaixo da média. Se tiveres de abastecer a meio, sair da autoestrada em Leiria, Pombal ou Coimbra e procurar um posto perto do nó costuma poupar vários cêntimos por litro.</p>

<h2>Como gastar menos na viagem</h2>
<ul>
<li><b>Andar a 110 em vez de 130 km/h</b> pode reduzir o consumo em 10 a 15 %, e a viagem demora só uns 25 minutos a mais.</li>
<li><b>Pressão dos pneus</b> certa para carga e autoestrada (vem na tampa do depósito ou no pilar da porta).</li>
<li><b>Cruise control</b> em terreno plano mantém a velocidade constante e poupa.</li>
<li><b>Sem bagageira de tejadilho</b>, se não for precisa: a resistência do ar aumenta muito.</li>
</ul>

<h2>Como calculamos</h2>
<p>Distância de cerca de 313 km entre o centro de Lisboa e o centro do Porto pela A1. Consumos típicos para cada tipo de carro e preços médios de hoje em Portugal continental, comunicados à DGEG.</p>`;
  },
};
