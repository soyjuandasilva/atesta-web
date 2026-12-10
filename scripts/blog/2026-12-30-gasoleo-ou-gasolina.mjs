// Vivo: el punto de equilibrio sale de los precios de hoy.
export default {
  slug: 'carro-a-gasoleo-ou-gasolina-qual-compensa',
  date: '2026-12-30', live: true,
  title: 'Carro a gasóleo ou a gasolina: qual compensa?',
  description: (c) => `Com o gasóleo a ${c.e(c.NAT[2101])} e a gasolina a ${c.e(c.NAT[3201])}, quanto custam 15.000 km por ano em cada carro e a partir de quantos quilómetros o gasóleo compensa.`,
  lead: 'Um carro a gasóleo gasta menos litros, mas custa mais a comprar e a manter, e hoje o gasóleo nem sempre é mais barato do que a gasolina. As contas com os preços de hoje.',
  related: [['/blog/quantos-km-faz-um-litro-de-gasoleo/', 'Quantos km faz um litro de gasóleo'], ['/blog/gpl-compensa/', 'E o GPL, compensa?']],
  body: ({ bars }, c) => {
    const G = c.NAT[2101], B = c.NAT[3201];
    const lg = 5.2, lb = 6.6;
    const ckmG = lg / 100 * G, ckmB = lb / 100 * B, save = ckmB - ckmG;
    const kms = [10000, 15000, 20000, 30000];
    return `
<h2>O custo por quilómetro</h2>
<p>Comparemos dois carros familiares iguais, um a gasóleo que gasta <b>${c.n1(lg)} L/100 km</b> e outro a gasolina que gasta <b>${c.n1(lb)} L/100 km</b> (valores reais típicos para um carro do segmento C). Com os preços médios de hoje, o de gasóleo custa ${c.n1(ckmG * 100)} cêntimos por quilómetro e o de gasolina ${c.n1(ckmB * 100)}.</p>
${bars({ title: 'Combustível por ano, conforme os quilómetros', rows: kms.flatMap((k) => [[`${c.int(k)} km · gasóleo`, ckmG * k], [`${c.int(k)} km · gasolina`, ckmB * k, true]]), unit: '€', decimals: 0, from: 0,
  caption: `Com ${c.n1(lg)} L/100 km a gasóleo (${c.e(G)}/l) e ${c.n1(lb)} L/100 km a gasolina (${c.e(B)}/l).`, source: 'preços médios comunicados pelos postos à DGEG' })}
<p>${save > 0 ? `O carro a gasóleo poupa <b>${c.eur(save * 15000)}</b> por ano a 15.000 km.` : `Com os preços de hoje, o carro a gasóleo nem poupa no combustível.`}</p>

<h2>O que pesa contra o gasóleo</h2>
<ul>
<li><b>O preço de compra.</b> A versão a gasóleo do mesmo modelo custa normalmente mais 1.500 a 3.000 €.</li>
<li><b>A manutenção.</b> Filtro de partículas, válvula EGR, AdBlue e injetores são componentes caros, e sofrem em carros que fazem só percursos curtos.</li>
<li><b>Os impostos e as zonas de emissões.</b> O ISV e o IUC têm agravamentos para os carros a gasóleo, e algumas cidades europeias já limitam a circulação dos gasóleos mais antigos.</li>
</ul>

<h2>A partir de quantos quilómetros compensa</h2>
<p>${save > 0 ? `Se a versão a gasóleo custar mais 2.000 € a comprar, com a poupança de ${c.n1(save * 100)} cêntimos por quilómetro só a recuperas ao fim de <b>${c.int(Math.round(2000 / save / 1000) * 1000)} km</b>, sem contar a manutenção.` : 'Com os preços de hoje, a diferença de preço de compra nunca se recupera no combustível.'} Como regra prática, o gasóleo só compensa a quem faz muitos quilómetros por ano (mais de 20.000 a 25.000), sobretudo em estrada. Para quem anda pouco e em cidade, a gasolina, um híbrido ou o GPL são melhores escolhas.</p>

<h2>Como calculamos</h2>
<p>Consumos reais médios de um carro do segmento C (gasóleo e gasolina) e preços médios do gasóleo simples e da gasolina simples 95 em Portugal continental, atualizados todos os dias com os dados da DGEG.</p>`;
  },
};
