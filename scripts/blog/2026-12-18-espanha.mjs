// Vivo y con datos de España (data/spain.json, del Ministerio para la Transición Ecológica).
// No se publica hasta que haya datos de España de los últimos 3 días.
const PROV = ['Pontevedra', 'Ourense', 'Zamora', 'Salamanca', 'Cáceres', 'Badajoz', 'Huelva'];
const prov = (c) => PROV.map((p) => [p, Object.entries(c.spain.prov).find(([k]) => k.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '') === p.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''))?.[1]]).filter(([, v]) => v?.gas);
export default {
  slug: 'preco-do-gasoleo-em-espanha-vs-portugal',
  date: '2026-12-18', live: true,
  ready: (c) => !!(c.spain?.nat?.gas && (c.ymd(c.today) - c.ymd(c.spain.day)) <= 3 * 86400000 && prov(c).length >= 5 && c.spain.nat.gas < c.NAT[2101]),
  title: 'Quanto está o gasóleo em Espanha? Comparação com Portugal',
  description: (c) => `Hoje, o gasóleo custa em média ${c.e(c.spain.nat.gas)} em Espanha e ${c.e(c.NAT[2101])} em Portugal: ${c.ct(c.NAT[2101] - c.spain.nat.gas)} de diferença. Preços nas províncias da fronteira.`,
  lead: (c) => `Em média, o gasóleo está hoje ${c.ct(c.NAT[2101] - c.spain.nat.gas)} ${c.NAT[2101] > c.spain.nat.gas ? 'mais barato em Espanha' : 'mais caro em Espanha'} do que em Portugal. Para quem vive perto da fronteira, a diferença num depósito pode justificar a viagem.`,
  related: [['/gasoleo/', 'Preço do gasóleo em Portugal hoje'], ['/proxima-semana/', 'O gasóleo sobe ou desce na segunda-feira?']],
  body: ({ bars, stats }, c) => {
    const s = c.spain, P = c.NAT[2101], G = c.NAT[3201], pv = prov(c);
    const diff = P - s.nat.gas;
    return `
${stats([[c.e(s.nat.gas), 'gasóleo em Espanha (média da península e Baleares)'], [c.e(P), 'gasóleo em Portugal continental'], [c.eur(Math.abs(diff) * 50), `${diff > 0 ? 'a menos' : 'a mais'} num depósito de 50 litros em Espanha`]])}

<h2>Gasóleo e gasolina: Espanha contra Portugal</h2>
<p>A média espanhola do gasóleo é de <b>${c.e(s.nat.gas)}</b> por litro e a da gasolina 95 de <b>${c.e(s.nat.g95)}</b>. Em Portugal continental, as médias são de ${c.e(P)} e ${c.e(G)}. A diferença existe há muitos anos e vem sobretudo dos impostos: o IVA é de 21 % em Espanha e de 23 % em Portugal, e o imposto sobre os produtos petrolíferos (ISP, em Portugal) também é mais alto deste lado da fronteira.</p>

${bars({ title: 'Gasóleo nas províncias espanholas da fronteira', rows: [...pv.map(([p, v]) => [p, v.gas]), ['Portugal (média)', P, true]], from: Math.min(...pv.map(([, v]) => v.gas)) - 0.05,
  caption: 'Média de todos os postos de cada província, em euros por litro.', source: 'Ministerio para la Transición Ecológica (Espanha) e DGEG (Portugal)' })}

<h2>Compensa ir abastecer a Espanha?</h2>
<p>Depende da distância. Para um carro que gasta 6 litros aos 100 km, cada 10 km de ida e volta custam cerca de ${c.eur(0.6 * s.nat.gas)}. Com uma diferença de ${c.ct(diff)} por litro, um depósito de 50 litros poupa ${c.eur(diff * 50)}: compensa se a bomba espanhola ficar a menos de ${Math.max(0, Math.floor(diff * 50 / (0.06 * s.nat.gas) / 2))} km de casa, sem contar o tempo nem as portagens.</p>
<ul>
<li><b>Na Galiza</b> (Pontevedra e Ourense), para quem vive no Minho e em Trás-os-Montes.</li>
<li><b>Em Badajoz</b>, a poucos quilómetros de Elvas e de Campo Maior.</li>
<li><b>Em Huelva</b>, para quem vive no Algarve e no Baixo Alentejo, perto de Vila Real de Santo António.</li>
</ul>
<p>Em Espanha também há muitos postos low-cost e de hipermercado, onde o gasóleo fica abaixo da média da província.</p>

<h2>Posso trazer combustível de Espanha?</h2>
<p>No depósito do carro, sim, sem limite. Em jerricãs, o transporte de combustível tem regras de segurança e limites de quantidade; antes de o fazer, confirma as regras em vigor com a GNR ou a Autoridade Tributária.</p>

<h2>Como calculamos</h2>
<p>Para Espanha, usamos os preços que o Ministerio para la Transición Ecológica publica para todos os postos do país (gasóleo A e gasolina 95 E5), sem Canárias, Ceuta e Melilha, que têm outros impostos. Dados de ${c.esc(s.fecha || s.day)}. Para Portugal, os preços comunicados à DGEG por todos os postos do continente.</p>`;
  },
};
