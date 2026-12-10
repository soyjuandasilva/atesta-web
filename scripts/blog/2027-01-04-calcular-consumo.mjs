export default {
  slug: 'como-calcular-o-consumo-de-combustivel',
  date: '2027-01-04', live: true,
  title: 'Como calcular o consumo de combustível aos 100 km',
  description: 'O método do depósito cheio, a fórmula e um exemplo com os preços de hoje: como saber quanto gasta o teu carro aos 100 km e quanto te custa cada viagem.',
  lead: 'O computador de bordo dá uma ideia, mas costuma enganar-se para menos. Para saber o consumo real do teu carro precisas de duas idas à bomba e de uma conta simples.',
  related: [['/blog/quantos-km-faz-um-litro-de-gasoleo/', 'Quantos km faz um litro de gasóleo'], ['/postos/', 'Postos mais baratos perto de ti']],
  body: ({ stats }, c) => {
    const G = c.NAT[2101];
    return `
<h2>O método do depósito cheio</h2>
<ol>
<li><b>Atesta até a pistola disparar</b> e põe o conta-quilómetros parcial (trip) a zero.</li>
<li><b>Conduz normalmente</b>, até gastares pelo menos meio depósito. Quanto mais quilómetros, mais rigoroso fica o resultado.</li>
<li><b>Atesta outra vez</b>, no mesmo posto e se possível na mesma bomba, até a pistola disparar. Aponta os litros que meteste e os quilómetros do parcial.</li>
<li><b>Faz a conta:</b> litros ÷ quilómetros × 100.</li>
</ol>

<h2>Um exemplo</h2>
<p>Fizeste 640 km e, na segunda vez, meteste 35,2 litros. O consumo é 35,2 ÷ 640 × 100 = <b>5,5 L/100 km</b>. Com o gasóleo à média de hoje (${c.e(G)}), cada 100 km custam ${c.eur(5.5 * G)} e cada quilómetro ${c.n1(5.5 * G)} cêntimos.</p>
${stats([['5,5 L', 'aos 100 km'], [c.eur(5.5 * G), 'por cada 100 km, com o gasóleo de hoje'], ['18,2 km', 'com um litro (100 ÷ 5,5)']])}

<h2>Fórmulas úteis</h2>
<ul>
<li><b>Consumo (L/100 km)</b> = litros ÷ km × 100</li>
<li><b>Km por litro</b> = 100 ÷ consumo</li>
<li><b>Custo por km</b> = consumo ÷ 100 × preço do litro</li>
<li><b>Custo de uma viagem</b> = km ÷ 100 × consumo × preço do litro</li>
</ul>

<h2>Porque é que o consumo varia</h2>
<ul>
<li><b>Velocidade.</b> A resistência do ar cresce muito com a velocidade: a 120 km/h gasta-se bastante mais do que a 100.</li>
<li><b>Cidade.</b> Arranques, paragens e percursos curtos com o motor frio aumentam o consumo.</li>
<li><b>Pneus.</b> Com a pressão baixa, o carro gasta mais. Verifica-a uma vez por mês, a frio.</li>
<li><b>Ar condicionado e carga.</b> Ambos aumentam o consumo, sobretudo em cidade.</li>
<li><b>Inverno.</b> O motor demora mais a aquecer e o consumo sobe.</li>
</ul>

<h2>Depois do consumo, o preço</h2>
<p>Quando sabes quanto gasta o teu carro, o que podes mudar é o preço por litro. No Abastece Hoje vês os ${c.link('/postos/', 'postos do teu concelho')} ordenados pelo preço de hoje.</p>`;
  },
};
