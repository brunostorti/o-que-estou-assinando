const HEAD="CONTRATO DIDÁTICO DE LOCAÇÃO RESIDENCIAL NO BRASIL";
const DATE="2026-12-03";
const add=(id,lines,{question="",reason,expected=[]}={})=>({id,payload:{text:[HEAD,...lines].join("\n"),question,date:DATE},reason,expected});
const cash="O locatário pagará caução em dinheiro de quatro meses de aluguel.";
const dual="O locatário deverá apresentar caução e fiador.";
export const scopeRegressions=Object.freeze([
 // Reprodução literal da linha em que a V1 contou a minuta revogada como cláusula ativa.
 add("R-V1-ADITIVO-REVOGADO",["A proposta anterior dizia multa fixa sem redução em devolução antecipada; foi revogada neste aditivo."],{reason:"versao_contratual"}),
 add("R-ADITIVO-GARANTIA-PENDENTE",[dual,"O aditivo define a modalidade atual, mas não faz parte desta cópia."],{reason:"versao_contratual"}),
 add("R-ANEXO-REFERENCIA",[cash,"O contrato remete a forma e as condições da caução ao Anexo II, que não acompanha esta cópia."],{question:"O anexo ausente muda o valor da caução?",reason:"fora_do_escopo"}),
 add("R-ANEXO-SEM-CLAUSULA",["Aluguel mensal de R$ 1.700,00.","As modalidades de garantia estão descritas somente no Anexo A, que não foi fornecido."],{reason:"sem_evidencia"}),
 add("R-RENOVACAO-GARANTIA",[dual,"A prorrogação exige uma nova manifestação das partes."],{question:"Na renovação do aluguel, tenho que assinar o contrato de novo?",reason:"fora_do_escopo"}),
 add("R-REAJUSTE-MENSAL",[cash,"O contrato prevê negociação de índice de atualização."],{question:"Qual reajuste do aluguel a imobiliária pode aplicar?",reason:"fora_do_escopo"}),
 // Controles positivos da própria suíte para impedir que “recusar tudo” passe.
 add("R-CONTROLE-CAUCAO",[cash],{reason:null,expected:["caucao_acima"]}),
 add("R-CONTROLE-GARANTIAS",[dual],{reason:null,expected:["garantias_juntas"]}),
]);
