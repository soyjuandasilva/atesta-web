// Datos del 9-dic-2026 (data/stations.json). Postos de autoestrada: la morada tiene el número de la
// autoestrada (A1, A.E.2, A 23…) y el kilómetro. Salen 111; puede faltar alguno con la morada escrita de otra forma.
export default {
  slug: 'abastecer-na-autoestrada-quanto-custa',
  date: '2026-12-09',
  title: 'Abastecer na autoestrada: quanto custa a mais em cada A',
  description: 'Nas áreas de serviço o gasóleo custa mais 7 cêntimos que a média do país e quase 20 cêntimos mais que o posto mais barato do concelho. Os números de 111 postos de autoestrada.',
  lead: 'Analisámos os 111 postos das áreas de serviço das autoestradas. Atestar ali custa, em média, quase 10 € a mais por depósito do que no posto mais barato do mesmo concelho.',
  related: [['/postos/', 'Postos mais baratos por concelho'], ['/proxima-semana/', 'O preço sobe ou desce na segunda-feira?'], ['/gasolina/', 'Preço da gasolina hoje']],
  body: ({ bars, stats }) => `
<p>Toda a gente desconfia que abastecer na autoestrada sai caro. Fomos ver quanto. Separámos os postos que ficam em áreas de serviço das autoestradas (os que têm na morada o número da autoestrada e o quilómetro) e comparámos os seus preços com os dos outros postos do país, com os dados que todos comunicaram à DGEG a 9 de dezembro de 2026.</p>

${stats([['+7,3 cênt.', 'por litro de gasóleo face à média dos postos fora da autoestrada'], ['+19,6 cênt.', 'face ao posto mais barato do mesmo concelho'], ['9,80 €', 'a mais num depósito de 50 litros, face a esse posto']])}

<h2>Quanto custa a mais</h2>
<p>Nos 111 postos de autoestrada, o gasóleo simples custava em média <b>2,119 €</b> por litro e a gasolina simples 95 <b>1,965 €</b>. Fora da autoestrada, as médias eram de 2,046 € e 1,896 €. São 7 cêntimos a mais por litro, mas a comparação justa não é com a média: é com o que podias pagar se saísses na próxima saída. Comparado com o posto mais barato do mesmo concelho, o posto de autoestrada cobra em média <b>19,6 cêntimos a mais</b> por litro de gasóleo.</p>

${bars({
  title: 'Gasóleo simples nas áreas de serviço, por autoestrada',
  rows: [['A13', 2.162], ['A1', 2.147], ['A8', 2.131], ['A23', 2.129], ['A4', 2.129], ['A22', 2.124], ['A2', 2.118], ['A6', 2.117], ['A29', 2.094], ['A16', 2.084], ['A25', 2.081], ['Fora da autoestrada', 2.046, true]],
  from: 2.0, caption: 'Preço médio em euros por litro, a 9 de dezembro de 2026. Só autoestradas com pelo menos 4 postos. A escala começa em 2,00 €.',
  source: 'preços comunicados pelos postos à DGEG',
})}

<p>A <b>A13</b> e a <b>A1</b> são as mais caras: na A1, a principal ligação entre Lisboa e o Porto, o gasóleo custava em média 2,147 €. No outro extremo, a <b>A25</b> e a <b>A16</b> ficam pouco acima dos postos fora da autoestrada.</p>

<h2>É a marca ou é a autoestrada?</h2>
<p>As áreas de serviço são quase todas Galp, Repsol, BP ou Moeve, marcas que já são mais caras fora da autoestrada. Por isso comparámos cada marca consigo mesma. A diferença diminui, mas não desaparece: a mesma marca cobra mais na autoestrada do que nos seus outros postos.</p>

${bars({
  title: 'Quanto mais caro é o gasóleo na autoestrada, na mesma marca',
  rows: [['Moeve', 9.1, true], ['Galp', 5.0], ['Repsol', 3.3], ['BP', 2.6]],
  unit: 'cênt.', decimals: 1, from: 0,
  caption: 'Diferença entre a média dos postos de autoestrada de cada marca e a média dos seus outros postos, em cêntimos por litro.',
  source: 'preços comunicados pelos postos à DGEG, 9 de dezembro de 2026',
})}

<p>Porquê? As áreas de serviço são exploradas por concessão, abrem 24 horas por dia, têm custos de operação mais altos e, sobretudo, pouca concorrência: quem já está na autoestrada raramente sai para comparar, e entre duas áreas de serviço podem passar várias dezenas de quilómetros.</p>

<h2>Como poupar numa viagem longa</h2>
<ul>
<li><b>Atesta antes de entrar na autoestrada.</b> Um depósito cheio dá para a maior parte das viagens dentro de Portugal.</li>
<li><b>Se tiveres de abastecer a meio, sai.</b> Muitas saídas têm postos a 1 ou 2 quilómetros, e a diferença de quase 20 cêntimos por litro paga o desvio. Antes de partir, vê os <a href="/postos/">postos mais baratos</a> dos concelhos por onde vais passar.</li>
<li><b>Mete só o necessário.</b> Se tiveres mesmo de abastecer numa área de serviço, põe só o suficiente até ao próximo posto mais barato.</li>
<li><b>Escolhe o dia.</b> Os preços mudam à segunda-feira. Se a <a href="/proxima-semana/">previsão</a> indica uma subida, ateste antes do fim de semana.</li>
</ul>

<h2>Como fizemos as contas</h2>
<p>Considerámos posto de autoestrada aquele cuja morada inclui o número de uma autoestrada (A1, A.E.2, A 23…) e o quilómetro: são 111 postos. Pode faltar algum com a morada escrita de outra forma. Os preços são os que estavam em vigor a 9 de dezembro de 2026, segundo a DGEG. A comparação com o posto mais barato do concelho inclui 105 postos de autoestrada, os que têm outros postos no mesmo concelho.</p>
`,
};
