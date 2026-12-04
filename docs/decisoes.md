# Decisões: O que estou assinando?

## Por que trocamos o Resolve Aqui

O usuário pediu decisão entre explicar melhor uma consulta municipal e resolver uma dúvida antes de assinar. A dor “o contrato pede uma garantia que não entendi” funciona sem conhecer uma prefeitura. Busca e modelo têm um papel verificável: apontar o trecho do contrato e a norma relevante e sugerir uma pergunta rastreável. Não há necessidade de exposição a dados reais. O Resolve Aqui anterior fica preservado; Meu Voo Atrasou continua como projeto principal.

## Recorte da beta

1. Observamos que os cinco alertas da V1 tinham cobertura frágil em variações de redação. A V2 reduz o lançamento a **caução em dinheiro acima de três aluguéis** e **duas modalidades simultaneamente exigidas**. Não lê aditivos nem emite conclusão geral. A primeira suíte V1 e o resultado adversarial permanecem documentados em [avaliacao-v1-legado.md](avaliacao-v1-legado.md).
2. Reaproveitamos do Resolve Aqui (ABC em Serviço, `src/resolve.mjs`, `portfolio/resolve-aqui`) o filtro de domínio e idade, a comparação literal e a cobertura. Em `src/evidence.mjs`, os artigos 37 e 38 ficam fixados por URL, data, escopo e resumo. A resposta cita linhas literais e artigo; o rascunho pede esclarecimento, não determina o resultado.
3. Interface móvel primeiro, sem CDN, sem API externa: um exemplo e um arquivo TXT sobem localmente. Sem logs ou persistência no app. Não usar contrato real. A demo que abre como arquivo usa apenas regras; modelo local é explícito no app servido.
4. Mantemos modo regras, contexto fixo e busca híbrida. O modelo vê somente fontes e cláusulas selecionadas na etapa de redação, produz um esquema com foco, fatos por unidade/linhas e perguntas de lista autorizada. Números dos achados são recalculados em centavos inteiros (ou centésimos de aluguel), não aceitos do modelo. Citação exata não garante aplicabilidade jurídica; o produto recusa quando não prova.
5. Aplicar a Lei do Inquilinato, não o CDC automaticamente. [Planalto](https://www.planalto.gov.br/ccivil_03/leis/l8245compilado.htm) e [STJ](https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias-antigas/2017/2017-03-17_09-38_Codigo-de-Defesa-do-Consumidor-nao-se-aplica-aos-contratos-de-locacao.aspx) fundamentam o recorte.
6. Gabarito do holdout V2 selado antes da primeira rodada. A barreira contra confundir seguro de incêndio com seguro de fiança foi reforçada após a primeira falha observada. O caso mantém-se e também há teste direcionado. A rodada posterior no mesmo conjunto não constitui nova avaliação cega. Não divulgar métricas de IA até concluir Ollama real e revisar 20 casos.

7. O falso alerta V1 em aditivo revogado virou regressão permanente. A [suíte de escopo](regressao-de-escopo.md) separa recusa correta de alerta ausente e mantém o holdout fechado intacto.
