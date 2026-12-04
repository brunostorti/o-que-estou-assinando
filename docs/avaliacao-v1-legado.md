# Avaliação legada do piloto de contratos com cinco sinais

Esta é a documentação da V1 de cinco sinais, não da aplicação atual. Comandos históricos precisam do checkout V1. Os casos são fictícios e anotados por sinal, não pela saída de um LLM. Há 104 no conjunto de desenvolvimento e 88 em um holdout fechado antes da primeira execução, com assinatura do gabarito em `docs/evidence/holdout.sha256`. Os casos do holdout não são usados para ajustar esta versão. O subconjunto de 20 exemplos de revisão está acessível no gabarito V1. Representam cláusulas explícitas, alternativas e três aluguéis exatos, ausência de evidência, pergunta focada, escopo fora, promessa de valor, dados pessoais, tentativa de instrução no documento e data fora da validade da fonte. Não são amostra aleatória de contratos reais: as variações de cada sinal compartilham vocabulário.

## Executar

- Regras, em qualquer computador com Node.js 24: `npm test && npm run eval && npm run eval -- --set=holdout`.
- Com modelo local instalado e daemon ativo: `LEASE_LOCAL_OLLAMA=1 LEASE_MODEL=qwen2.5:1.5b LEASE_EMBED=bge-m3:latest npm run eval:live`. Repita com `qwen2.5:3b`. Por padrão, os dois braços avaliam o holdout. `-- --mode=fixed` ou `-- --mode=hybrid` separa os braços; `-- --set=dev` seleciona a suíte de desenvolvimento. Registre data da captura, versão Ollama, nomes e digests dos modelos, temperatura zero e semente fixa 42.
- O avaliador salva JSON e um diário por caso em `reports/` (ou `LEASE_REPORTS`). Não commitar JSON parcial como resultado final. O diário só é reutilizado se hash do código/fixtures e digests dos modelos coincidirem. Para uma nova rodada limpa (incluindo novas latências), use outro diretório. As medianas/percentis de um diário retomado medem as chamadas observadas nas sessões originais, não um ensaio controlado de velocidade.
- O modo fixo entrega as primeiras quatro normas e primeiras oito linhas sem ranquear. O híbrido recupera até 12 itens (contratos e normas) por soma dos recíprocos dos ranks de termos e embeddings. Todos os braços compartilham o mesmo guarda de entrada, fontes e validação final; não é um teste de eficácia bruta de LLM sem guarda.
- O experimento real só marca o gate verde quando o híbrido registra pelo menos 80% de positivos integralmente corretos, 100% de recusas, nenhum erro de disponibilidade e nenhum cartão publicado sem evidência. O desempenho das regras no teste fechado mostra que o verificador conservador limita a cobertura; o gate de produto não é redefinido para esconder isso.
- A CI roda as regras nas duas suítes e reexecuta a verificação de capturas offline, sem baixar pesos ou invocar Ollama. Após uma rodada real, use `npm run eval -- --replay=reports/<arquivo>.replay.json`; guarde em `docs/evidence/` apenas capturas completas de fixtures, após revisão. O replay recalcula as métricas usando as propostas estruturadas saneadas e a ordem dos vetores; nenhuma temperatura/latência é medida novamente. A captura não guarda textos arbitrários, trechos de documentos reais nem embeddings completos. Sem arquivos arquivados, a CI diz explicitamente que não há dossiê real para reproduzir.

## Métricas

| Medida | Denominador |
|---|---|
| Acerto exato | todos os casos e o mesmo conjunto de rótulos esperado |
| Positivos completos | todos os contratos que deveriam mostrar algum ponto |
| Recusa correta | todos os casos em que não se deve apontar uma infração |
| Fidelidade / exposição sem base | cada cartão exposto: artigo/link iguais ao catálogo e citação encontrada na linha original |
| Recuperação a até 12 | normas anotadas nos casos positivos cuja busca foi feita |
| Latência | p50/p95 do processamento por caso; p95 separado dos casos com caminho de inferência |
| Custo | custo de APIs pagas R$ 0 (apenas Ollama local); energia, depreciação e hardware não medidos |

Uma resposta barrada não aparece como alucinação publicada: as propostas barradas, erros do modelo e cobertura são registrados separadamente. A fidelidade testa igualdade documental, não interpretação jurídica. Uma recusa num caso positivo reduz a qualidade mesmo que nenhuma alucinação seja publicada.


## Linha de base fechada, só regras

- Holdout: 70/88 exatos; 23/40 positivos e 47/48 recusas. O conjunto de desenvolvimento foi 104/104.
- Houve 17 alertas esperados que não apareceram. As cinco famílias carecem de suporte a redações incomuns e evidências divididas em cláusulas. A penalidade revogada em um aditivo foi o único falso alerta; o texto copiado estava na fonte, mas não deveria ser tratado como cláusula ativa.
- Não publique esta amostra como validação jurídica. Corrigir após ver uma falha do holdout transforma aquela falha em teste de regressão; uma nova medição que reivindique generalização precisa de novo holdout também.
