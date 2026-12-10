// Vivo. Solo el IVA se calcula exacto (23 % en el continente); el ISP y la taxa de carbono se describen.
export default {
  slug: 'quanto-pesam-os-impostos-no-preco-dos-combustiveis',
  date: '2027-01-15', live: true,
  title: 'Quanto pesam os impostos no preço dos combustíveis?',
  description: (c) => `Num litro de gasóleo a ${c.e(c.NAT[2101])}, ${c.e(c.NAT[2101] * 23 / 123)} são IVA. Somando o ISP e a taxa de carbono, os impostos são perto de metade do preço. Como se forma o preço de cada litro.`,
  lead: (c) => `Dos ${c.e(c.NAT[2101])} que pagas hoje por um litro de gasóleo, ${c.e(c.NAT[2101] * 23 / 123)} são só IVA. Somando o imposto sobre os produtos petrolíferos e a taxa de carbono, os impostos levam perto de metade de cada litro.`,
  related: [['/proxima-semana/', 'Desconto do ISP e previsão para segunda-feira'], ['/blog/porque-e-que-o-gasoleo-esta-mais-caro-que-a-gasolina/', 'Porque é que o gasóleo está mais caro']],
  body: ({ stats }, c) => {
    const G = c.NAT[2101], B = c.NAT[3201];
    return `
${stats([[c.e(G * 23 / 123), 'de IVA num litro de gasóleo'], [c.e(B * 23 / 123), 'de IVA num litro de gasolina 95'], ['23 %', 'taxa de IVA no continente']])}

<h2>As quatro partes do preço</h2>
<ol>
<li><b>O produto.</b> O custo do gasóleo ou da gasolina já refinados, que acompanha as cotações internacionais e o câmbio euro-dólar.</li>
<li><b>Os custos e as margens</b> de quem transporta, armazena e vende, incluindo a incorporação obrigatória de biocombustíveis e a margem do posto.</li>
<li><b>O ISP e a taxa de carbono.</b> São valores fixos por litro, definidos pelo Governo. O ISP tem um desconto extraordinário que é revisto por portaria, normalmente à sexta-feira, e vale para a semana seguinte.</li>
<li><b>O IVA</b>, de 23 % no continente, que se aplica sobre tudo o resto, incluindo o próprio ISP.</li>
</ol>

<h2>O IVA, em números</h2>
<p>Como o IVA está incluído no preço afixado, a parte do IVA é o preço × 23 ÷ 123. Num litro de gasóleo à média de hoje (${c.e(G)}), são <b>${c.e(G * 23 / 123)}</b>. Num depósito de 50 litros, ${c.eur(G * 50 * 23 / 123)} vão para o IVA. Na gasolina 95 (${c.e(B)}), ${c.e(B * 23 / 123)} por litro.</p>

<h2>Porque é que o preço não desce tanto como o petróleo</h2>
<p>Como o ISP e a taxa de carbono são fixos por litro, uma descida das cotações só mexe na parte do produto. Se o produto representa menos de metade do preço, uma descida de 10 % no produto traduz-se em pouco mais de 4 % no preço final. E quando o Governo reduz o desconto do ISP na mesma semana, parte da descida não chega à bomba.</p>

<h2>Onde ver a decomposição exata</h2>
<p>A Entidade Nacional para o Setor Energético (ENSE) publica regularmente a decomposição do preço médio em produto, custos, ISP, taxa de carbono e IVA. Os valores do ISP e da taxa de carbono saem em portaria no Diário da República.</p>

<h2>O que podes controlar</h2>
<p>Os impostos são iguais em todos os postos. O que muda de posto para posto é a margem, e é aí que está a poupança. Hoje, entre o posto mais barato e a média nacional há ${c.ct(G - c.cheapest(2101, 1)[0].p[2101])} por litro de gasóleo. Vê os ${c.link('/postos/', 'postos mais baratos da tua zona')}.</p>`;
  },
};
