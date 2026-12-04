# Regressão de escopo: aditivo, anexo, renovação e reajuste

O erro original da V1 não foi excluído: uma multa da proposta anterior aparecia como cláusula ativa embora o próprio texto dissesse que tinha sido revogada no aditivo. A linha original está em `R-V1-ADITIVO-REVOGADO` e virou teste permanente. A V2 é mais estreita: só caução em dinheiro e exigência simultânea de garantias em minutas residenciais consolidadas.

## Casos adicionados

| Caso | Esperado |
|---|---|
| Aditivo pendente muda as garantias | Recusar por versão não confirmada, mesmo que a proposta tenha duas garantias |
| Pergunta sobre anexo ausente que pode mudar a caução | Recusar análise do anexo, sem reaproveitar um alerta sobre o texto principal |
| Informa que as garantias estão somente em anexo não fornecido | Não confirmar nada sem as cláusulas |
| Pergunta sobre assinatura na renovação | Recusar como fora do recorte, mesmo com cláusula de garantia no texto |
| Pergunta sobre reajuste | Recusar como fora do recorte, mesmo com caução explícita no texto |

Os cinco novos casos mais o caso histórico deram **6/6 recusas corretas**. Dois controles positivos deram **2/2 alertas esperados**. As recusas por escopo/versão também foram verificadas nos caminhos da IA com provedor de teste que falharia se fosse chamado. Não foi uma avaliação de modelo real.

## Contagens separadas, modo regras

A unidade de falso positivo ou falso negativo é o **par caso–rótulo**, não o documento. Um falso positivo é um alerta mostrado sem o rótulo anotado para aquele caso; um falso negativo é um alerta anotado que não foi mostrado, inclusive quando o aplicativo se abstém em um caso positivo. A coluna de recusa usa outra unidade: **casos sem rótulo esperado** que retornaram “não confirmado” sem alertas. Portanto, abstenção correta nunca conta como falso negativo. Um caso pode ter mais de um alerta esperado.

| Conjunto | Alertas esperados | Alertas exibidos | Falsos positivos | Falsos negativos | Recusas corretas |
|---|---:|---:|---:|---:|---:|
| V2, primeira rodada do holdout fechado (88 casos) | 30 | 13 | 1 | 18 | 58/59 |
| V2, regressão no mesmo holdout após os ajustes (88 casos) | 30 | 13 | 0 | 17 | 59/59 |
| Suíte direcionada nova (8 casos) | 2 | 2 | 0 | 0 | 6/6 |

A segunda linha **não** é uma nova avaliação cega. A terceira é uma guarda de regressão, não uma estimativa de qualidade em contratos reais. Nenhuma cifra desta tabela inclui inferência Ollama.

Reproduza: `npm test && node scripts/regressao-escopo.mjs`. O script verifica o hash do gabarito original, reconta a primeira rodada arquivada e calcula as duas regressões sem alterar o benchmark ou exigir Ollama.
