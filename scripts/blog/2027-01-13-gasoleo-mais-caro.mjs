// Vivo. El título no da por hecho que el gasóleo esté más caro: el texto se adapta a los precios del día.
export default {
  slug: 'porque-e-que-o-gasoleo-esta-mais-caro-que-a-gasolina',
  date: '2027-01-13', live: true,
  title: 'Porque é que o gasóleo está mais caro do que a gasolina?',
  ready: (c) => c.NAT[2101] > c.NAT[3201],
  description: (c) => `Hoje o gasóleo custa ${c.e(c.NAT[2101])} e a gasolina 95 ${c.e(c.NAT[3201])}. Durante anos foi ao contrário: as razões, dos impostos ao mercado internacional do gasóleo.`,
  lead: (c) => `Hoje, o litro de gasóleo simples custa em média ${c.ct(c.NAT[2101] - c.NAT[3201])} mais do que o de gasolina 95. Quem tem um carro a gasóleo há mais de dez anos lembra-se do contrário. O que mudou?`,
  related: [['/gasoleo/', 'Preço do gasóleo hoje'], ['/blog/quanto-pesam-os-impostos-no-preco-dos-combustiveis/', 'Quanto pesam os impostos'], ['/proxima-semana/', 'O preço sobe ou desce na segunda?']],
  body: ({ stats }, c) => `
${stats([[c.e(c.NAT[2101]), 'gasóleo simples hoje'], [c.e(c.NAT[3201]), 'gasolina simples 95 hoje'], [c.eur((c.NAT[2101] - c.NAT[3201]) * 50), 'de diferença num depósito de 50 litros']])}

<h2>1. A vantagem no imposto já não chega</h2>
<p>O gasóleo paga menos imposto sobre os produtos petrolíferos (ISP) por litro do que a gasolina, uma diferença criada para baixar os custos do transporte de mercadorias e da agricultura. Durante anos, essa vantagem fiscal chegava para o gasóleo ser mais barato na bomba. Quando a cotação internacional do gasóleo fica muito acima da da gasolina, a diferença de imposto deixa de compensar.</p>

<h2>2. O mercado internacional do gasóleo está mais apertado</h2>
<p>O preço nas bombas acompanha as cotações dos combustíveis já refinados, não só o do petróleo bruto. A Europa produz menos gasóleo do que consome e importa a diferença. Quando há menos oferta (refinarias paradas, sanções, menos importações de alguns países), a cotação do gasóleo sobe mais do que a da gasolina, mesmo com o petróleo estável.</p>

<h2>3. A procura de gasóleo é maior no inverno</h2>
<p>O gasóleo de aquecimento é quase o mesmo produto que o gasóleo rodoviário. No inverno, a procura para aquecimento no norte da Europa puxa pelas cotações, e a diferença para a gasolina costuma aumentar. No verão, quando há mais viagens de carro, é a gasolina que tende a subir.</p>

<h2>Vai continuar assim?</h2>
<p>Ninguém sabe ao certo: depende das cotações internacionais e das decisões fiscais do Governo. O que se consegue prever é a semana seguinte, porque as cotações são públicas. A ${c.link('/proxima-semana/', 'previsão para segunda-feira')} diz se o gasóleo e a gasolina devem subir ou descer.</p>

<h2>Como pagar menos</h2>
<p>Com o gasóleo mais caro, escolher o posto conta ainda mais. Hoje, entre a média nacional e o posto mais barato do país há ${c.ct(c.NAT[2101] - c.cheapest(2101, 1)[0].p[2101])} por litro. Vê os ${c.link('/postos/', 'postos mais baratos do teu concelho')}.</p>`,
};
