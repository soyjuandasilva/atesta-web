// Vivo: el coste por km sale del precio medio de hoy.
export default {
  slug: 'quantos-km-faz-um-litro-de-gasoleo',
  date: '2026-12-14', live: true,
  title: 'Quantos km faz 1 litro de gasóleo? E quanto custa cada quilómetro',
  description: (c) => `Um carro a gasóleo faz entre 15 e 25 km com um litro. Com o gasóleo a ${c.e(c.NAT[2101])}, cada 100 km custam entre ${c.eur(4 * c.NAT[2101])} e ${c.eur(7 * c.NAT[2101])}. Tabela por consumo.`,
  lead: (c) => `Depende do carro e da forma de conduzir, mas um carro a gasóleo atual faz, em média, entre 15 e 25 quilómetros com um litro. Com o preço de hoje, isso dá entre ${n(c, 4)} e ${n(c, 7)} cêntimos por quilómetro.`,
  related: [['/gasoleo/', 'Preço do gasóleo hoje'], ['/blog/carro-a-gasoleo-ou-gasolina-qual-compensa/', 'Carro a gasóleo ou a gasolina?'], ['/postos/', 'Postos mais baratos perto de ti']],
  body: ({ bars }, c) => {
    const P = c.NAT[2101];
    const rows = [4, 4.5, 5, 5.5, 6, 6.5, 7, 8];
    return `
<p>Os fabricantes indicam o consumo em litros aos 100 quilómetros (L/100 km). Para saber quantos quilómetros faz um litro, basta dividir 100 por esse número: um carro que gasta 5 L/100 km faz 20 km com um litro.</p>

<h2>Quilómetros por litro e custo por quilómetro</h2>
<p>A tabela usa o preço médio do gasóleo simples hoje em Portugal: <b>${c.e(P)}</b> por litro.</p>
<div class="tbl"><table><thead><tr><th>Consumo</th><th>Km com 1 litro</th><th>Custo por km</th><th>Custo por 100 km</th></tr></thead><tbody>
${rows.map((l) => `<tr><td>${c.n1(l)} L/100 km</td><td>${c.n1(100 / l)} km</td><td>${c.n1(l * P)} cênt.</td><td>${c.eur(l * P)}</td></tr>`).join('')}
</tbody></table></div>

<h2>Que consumo tem o meu carro?</h2>
<ul>
<li><b>Citadino ou utilitário a gasóleo</b> (segmento B): normalmente entre 4 e 5,5 L/100 km, ou seja, 18 a 25 km por litro.</li>
<li><b>Familiar ou carrinha</b>: entre 5 e 6,5 L/100 km, 15 a 20 km por litro.</li>
<li><b>SUV grande ou comercial</b>: entre 6,5 e 9 L/100 km, 11 a 15 km por litro.</li>
</ul>
<p>Os valores oficiais (ciclo WLTP) costumam ficar um pouco abaixo do consumo real. Em cidade, com arranques e paragens, o consumo sobe; numa estrada nacional a velocidade constante, desce. A 120 km/h na autoestrada, um carro gasta claramente mais do que a 100 km/h.</p>

<h2>Como medir o consumo real</h2>
<p>A forma mais fiável é a do depósito cheio: atesta, põe o conta-quilómetros parcial a zero e, na vez seguinte, atesta outra vez. Divide os litros que meteste pelos quilómetros feitos e multiplica por 100. Explicamos o método passo a passo em ${c.link('/blog/como-calcular-o-consumo-de-combustivel/', 'como calcular o consumo aos 100 km')}.</p>

<h2>O preço também conta</h2>
<p>Com o mesmo carro, o custo por quilómetro muda com o posto. Hoje, entre a média nacional (${c.e(P)}) e os postos mais baratos do país (${c.e(c.cheapest(2101, 1)[0].p[2101])}) há ${c.ct(P - c.cheapest(2101, 1)[0].p[2101])} por litro. Para um carro que gasta 5,5 L/100 km e faz 15.000 km por ano, são cerca de ${c.eur((P - c.cheapest(2101, 1)[0].p[2101]) * 825)} por ano.</p>`;
  },
};
const n = (c, l) => c.n1(l * c.NAT[2101]);
