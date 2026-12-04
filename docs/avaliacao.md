# Avaliação da beta de garantias locatícias

Os contratos são fictícios. O conjunto de desenvolvimento tem 93 casos; o holdout V2 tem 88 novos, com hash dos rótulos e entradas em `evidence/holdout.sha256`. Os testes cobrem: comparação em centavos com o limite, garantia cumulativa ou alternativa, promessa de valor, instruções em documento, dados pessoais, fonte vencida e escopo. [20 casos de revisão](revisao-20-casos.md).

## Executar e reproduzir

```sh
npm test
npm run eval
npm run eval -- --set=holdout
npm run eval -- --replay
```

A CI faz esses quatro passos e **não abre Ollama**. Para gravar comparação real, instale os modelos localmente e use:

```sh
LEASE_LOCAL_OLLAMA=1 LEASE_MODEL=qwen2.5:1.5b LEASE_EMBED=bge-m3:latest npm run eval:live
LEASE_LOCAL_OLLAMA=1 LEASE_MODEL=qwen2.5:3b LEASE_EMBED=bge-m3:latest npm run eval:live
```

Há também `-- --mode=fixed` ou `-- --mode=hybrid` para executar um braço e `-- --set=dev` para selecionar o conjunto conhecido. O harness escreve progresso por caso, metadados (data, versão, digests, temperatura e seed 42) e dossiê em `reports/`. Rode `npm run eval -- --replay=reports/<arquivo>.replay.json`. Guarde em `docs/evidence/` só uma captura completa e revisada: os valores aceitos de esquema e a ordem vetorial permitem rodar o verificador novamente sem um modelo; não se grava vetor inteiro, texto arbitrário da LLM ou documento da aplicação. Quando não há dossiê arquivado, a CI diz isso. Latência de replay é apenas a da captura original.

| Métrica | Definição |
|---|---|
| Acerto | rótulos previstos batem com o conjunto exato esperado e a decisão correta |
| Recusa | negativos sem cartão e com indicação de evidência não confirmada |
| Fidelidade | cartões publicados com linha literal e artigo oficial idêntico ao catálogo |
| Sem base / rótulo incorreto | cartão sem fonte literal ou previsão que não consta no gabarito; são medidas separadas |
| Recall@10 | normas anotadas no top 10 dos casos positivos em que houve busca |
| Latência e custo | p50/p95 por caso, e p95 com inferência; sem API paga; energia não medida |

Uma saída recusada pode reduzir cobertura. Uma citação correta não prova o rótulo. O gate híbrido exige ≥80% de positivos integralmente corretos, 100% de recusas, zero rótulos incorretos expostos, zero cartões sem fonte e nenhum erro de disponibilidade. É meta, não previsão de desempenho.

## Primeira rodada V2 sem modelo

- Dev: 93/93 exatos e 44/44 recusas.
- Holdout fechado: 69/88 exatos, 11/29 positivos e 58/59 recusas. As regras estritas não calculam em reais em duas linhas, nem interpretam linguagem solta. A proposta com LLM pode pedir esse cálculo, mas ainda precisa provar os dois valores.
- Único falso alerta: cláusula de seguro de incêndio mencionava seguro-fiança para distingui-lo, não para exigir a modalidade. O teste de regressão reproduz uma construção equivalente e a versão atual remove essa menção antes de contar modalidades. A linha de base não foi sobrescrita. Outros erros encontram-se no [registro da primeira rodada](evidence/v2-holdout-primeira-rodada.json).
- O replay de regressão após duas correções (menção de seguro e reconhecimento do plural “garantias” na pergunta) dá 71/88 e 59/59 recusas no mesmo corpus; **não é um novo holdout independentemente avaliado**. Não divulgar como melhoria generalizável.

## Inferência real

Concluída em 04/12/2026 em ambiente Ollama local. O [relatório privado](avaliacao-aluguel-privada.md) discrimina os quatro braços nos mesmos 88 casos e separa as regras da IA. A CI exige as quatro capturas completas e executa sua reprodução offline. Não chama Ollama, não baixa pesos, não mede novas latências. Sem publicação externa antes da revisão de 20 casos.

Veja [regressão de escopo](regressao-de-escopo.md) para contagens separadas de falso positivo e falso negativo, em unidades caso–rótulo, e recusas em unidades de caso.
