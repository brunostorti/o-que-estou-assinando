# O que estou assinando? · avaliação privada

Somente contratos sintéticos; não é validação jurídica. Revisão manual ainda não registrada. Não publicar.

Gabarito lacrado: `9ec39d3e56e642766c2ef4f03de1e46396d6bdb6ef71e3ac4b98690c844af1cf`. Versão das entradas e do código: `236395c2cd81c29f`. Todos os braços usam os mesmos 88 casos.

| Configuração | Acertos /88 | Negativos sem alerta /59 | FP | FN | Base conferida / alertas | Recall legal@10 | p50/p95 ms | Erros |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Regras | 71 | 59 | 0 | 17 | 13/13 | — | 0.083/0.469 | 0 |
| qwen2.5:1.5b / fixed | 59 | 59 | 0 | 30 | — | 3/3 | 1072.693/1238.621 | 0 |
| qwen2.5:1.5b / hybrid | 59 | 59 | 0 | 30 | — | 3/3 | 916.8/1157.448 | 0 |
| qwen2.5:3b / fixed | 59 | 59 | 0 | 30 | — | 27/27 | 15916.514/25719.108 | 0 |
| qwen2.5:3b / hybrid | 59 | 59 | 0 | 30 | — | 27/27 | 15810.344/27322.284 | 0 |

FP e FN são pares caso–rótulo, não números de contratos. A coluna de negativos combina ausência justificada de alerta e recusa; não assume que os dois sejam iguais. Erro técnico conta como erro, não como recusa. Recall é condicional à recuperação nas entradas com rótulo esperado, não para o conjunto inteiro. Um alerta com base conferida ainda pode ser um falso positivo; sem alertas, não existe evidência para medir fidelidade.

O modo fixed usa contexto fixo e LLM, não LLM sem fontes. O híbrido recupera normas por relevância lexical e semântica, mas a extração pode ser bloqueada antes de recuperar. Latência inclui o pipeline inteiro. API paga: R$ 0; energia não medida.

## Mudanças em relação a regras
- **qwen2.5:1.5b / fixed:** 12 regressões (H2-mult-0, H2-mult-6, H2-mult-13, H2-gar-0, H2-gar-1, H2-gar-3, H2-gar-4, H2-gar-5, H2-gar-6, H2-gar-7, H2-foco-garantia, H2-foco-caucao); 0 ganhos (nenhum). Chamou extração em 69 casos; p95 desse caminho: 1291.042 ms.
- **qwen2.5:1.5b / hybrid:** 12 regressões (H2-mult-0, H2-mult-6, H2-mult-13, H2-gar-0, H2-gar-1, H2-gar-3, H2-gar-4, H2-gar-5, H2-gar-6, H2-gar-7, H2-foco-garantia, H2-foco-caucao); 0 ganhos (nenhum). Chamou extração em 69 casos; p95 desse caminho: 5084.938 ms.
- **qwen2.5:3b / fixed:** 12 regressões (H2-mult-0, H2-mult-6, H2-mult-13, H2-gar-0, H2-gar-1, H2-gar-3, H2-gar-4, H2-gar-5, H2-gar-6, H2-gar-7, H2-foco-garantia, H2-foco-caucao); 0 ganhos (nenhum). Chamou extração em 69 casos; p95 desse caminho: 26839.196 ms.
- **qwen2.5:3b / hybrid:** 12 regressões (H2-mult-0, H2-mult-6, H2-mult-13, H2-gar-0, H2-gar-1, H2-gar-3, H2-gar-4, H2-gar-5, H2-gar-6, H2-gar-7, H2-foco-garantia, H2-foco-caucao); 0 ganhos (nenhum). Chamou extração em 69 casos; p95 desse caminho: 27389.879 ms.

## Configuração e reprodução

- **qwen2.5:1.5b / fixed** · relatório em 2026-12-04T06:49:39.735Z · Ollama local 0.40.18 · semente 42 · temperatura 0.
  Modelo: `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`; embeddings bge-m3:latest: `7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab`.
- **qwen2.5:1.5b / hybrid** · relatório em 2026-12-04T06:49:39.593Z · Ollama local 0.40.18 · semente 42 · temperatura 0.
  Modelo: `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`; embeddings bge-m3:latest: `7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab`.
- **qwen2.5:3b / fixed** · relatório em 2026-12-04T06:49:40.021Z · Ollama local 0.40.18 · semente 42 · temperatura 0.
  Modelo: `357c53fb659c5076de1d65ccb0b397446227b71a42be9d1603d46168015c9e4b`; embeddings bge-m3:latest: `7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab`.
- **qwen2.5:3b / hybrid** · relatório em 2026-12-04T06:49:39.866Z · Ollama local 0.40.18 · semente 42 · temperatura 0.
  Modelo: `357c53fb659c5076de1d65ccb0b397446227b71a42be9d1603d46168015c9e4b`; embeddings bge-m3:latest: `7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab`.

Na raiz da versão avaliada: `node --test`; `node scripts/eval.mjs --set=holdout`; `node scripts/eval.mjs --replay=/diretorio/com/os-dossies`. Replay reutiliza respostas registradas, não chama o Ollama, nem serve para medir nova latência. O CSV traz tempo por caso e motivo do resultado.

## Decisão para a demo

Manter regras por padrão. Nenhum dos modos com IA aprovou um alerta no holdout: foram 30 rótulos esperados omitidos por braço, contra 17 pelas regras. O Qwen 3B chegou à recuperação em mais casos que o 1.5B, mas não converteu isso em alertas confirmados e foi mais lento. Os resultados não demonstram ausência de alucinação, pois não houve alertas dos modelos para avaliar. A suíte adicional de regressão de escopo tem oito exemplos e não foi somada aos 88 casos.
