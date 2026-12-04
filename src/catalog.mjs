const law="https://www.planalto.gov.br/ccivil_03/leis/l8245compilado.htm";
export const checkedAt="2026-12-03";
export const seeds=Object.freeze([
 {id:"caucao_acima",article:"art. 38, § 2º",label:"Caução em dinheiro acima de três aluguéis",legal:"A caução em dinheiro não pode passar do equivalente a três meses de aluguel e deve ser depositada em poupança.",draft:"Vocês podem revisar o valor da caução em dinheiro e explicar como será feito o depósito em poupança?",terms:"depósito em espécie dinheiro caução pecuniária garantia quantia quatro cinco seis três aluguel locação mensalidade monetário"},
 {id:"garantias_juntas",article:"art. 37, parágrafo único",label:"Duas garantias exigidas ao mesmo tempo",legal:"A lei veda exigir mais de uma modalidade de garantia no mesmo contrato de locação.",draft:"Vocês podem indicar qual é a única modalidade de garantia exigida no contrato?",terms:"caução fiador fiança securitária seguro fiança modalidade garantia cumulativa simultânea obrigatória"}
].map(c=>Object.freeze({...c,url:law,checkedAt})));
export const sample=`CONTRATO DIDÁTICO DE LOCAÇÃO RESIDENCIAL NO BRASIL
1. Aluguel mensal de R$ 1.800,00. Prazo de 24 meses.
2. O locatário pagará caução em dinheiro equivalente a quatro meses de aluguel.
3. Além da caução, a apresentação de fiador é obrigatória.`;
export const stj="https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias-antigas/2017/2017-03-17_09-38_Codigo-de-Defesa-do-Consumidor-nao-se-aplica-aos-contratos-de-locacao.aspx";
