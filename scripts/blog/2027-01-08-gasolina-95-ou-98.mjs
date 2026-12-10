export default {
  slug: 'gasolina-95-ou-98-qual-escolher',
  date: '2027-01-08', live: true,
  title: 'Gasolina 95 ou 98: qual escolher e quanto custa a mais?',
  description: (c) => `A gasolina 98 custa hoje, no mesmo posto, mais ${c.ct(c.pair(3201, 3400).d)} por litro do que a 95. O que muda, que carros precisam dela e quando não vale a pena.`,
  lead: (c) => `A gasolina 98 custa hoje, em média, mais ${c.ct(c.pair(3201, 3400).d)} por litro do que a 95 no mesmo posto. Para a maioria dos carros, é dinheiro que não volta.`,
  related: [['/gasolina/', 'Preço da gasolina 95 e 98 hoje'], ['/blog/gasoleo-simples-ou-aditivado-vale-a-pena/', 'E o gasóleo aditivado?']],
  body: ({ stats }, c) => {
    const p = c.pair(3201, 3400);
    return `
${stats([[`+${c.n1(p.d * 100)} cênt.`, 'por litro, a 98 face à 95 no mesmo posto'], [c.eur(p.d * 45), 'a mais num depósito de 45 litros'], [c.int(p.n), 'postos vendem 95 e 98']])}

<h2>O que significa 95 e 98</h2>
<p>É o índice de octano (RON): a resistência da gasolina a inflamar-se antes do tempo dentro do cilindro, o que provoca o chamado «grilar» do motor. Uma gasolina 98 aguenta mais compressão antes de se inflamar. Não tem mais energia por litro do que a 95, nem é «mais forte».</p>

<h2>Que carros precisam de 98</h2>
<ul>
<li>Carros cujo fabricante <b>exige</b> 98 (está no livro do carro e, muitas vezes, na tampa do depósito): alguns desportivos e motores turbo de alta compressão.</li>
<li>Carros em que o fabricante <b>recomenda</b> 98 mas aceita 95: funcionam bem com 95, com uma perda de potência que só se nota em condução muito desportiva.</li>
</ul>
<p>Se o livro diz «95 ou superior», a 95 chega. Pôr 98 num carro desenhado para 95 não aumenta a potência nem reduz o consumo de forma que se note.</p>

<h2>E a 95 «especial» ou aditivada?</h2>
<p>Muitas marcas vendem uma gasolina 95 aditivada, com detergentes próprios, mais cara do que a simples. Hoje, em média, a 95 especial custa ${c.e(c.NAT[3205])} contra ${c.e(c.NAT[3201])} da simples. Tal como no gasóleo, pode ser útil de vez em quando para limpar os injetores, mas não é necessária.</p>

<h2>Onde é mais barata a 98</h2>
<p>A 98 vende-se em menos postos do que a 95: hoje, ${c.int(c.COUNT[3400])} postos comunicam o preço da 98 à DGEG, contra ${c.int(c.COUNT[3201])} da 95. A média nacional da 98 é de ${c.e(c.NAT[3400])}. Na página da ${c.link('/gasolina/', 'gasolina')} vês os postos mais baratos de cada distrito.</p>`;
  },
};
