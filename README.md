# O que estou assinando?

Recebeu um contrato de aluguel e não entendeu a garantia? O piloto confere duas situações: **caução em dinheiro acima de três aluguéis** e **duas garantias exigidas ao mesmo tempo**. Cada alerta traz a linha do contrato fictício, a fonte oficial e uma pergunta que você pode copiar.

**É um protótipo com exemplos fictícios.** Não conclui que o contrato é válido ou inválido. Não resolve todos os tipos de cláusula e não substitui orientação jurídica.

## Como é a demo

![Tela real no navegador com um contrato fictício em modo regras](docs/images/contrato-demo.jpg)

[Ver a tela no celular](docs/images/contrato-mobile.jpg). As capturas mostram o modo regras, com dados fictícios; não são resultado do Ollama.

## Testar

1. Para a demonstração **sem instalação, offline e sem IA**, abra [demo/index.html](demo/index.html) no navegador (baixe o arquivo, se estiver no GitHub). Clique em **Testar um contrato fictício**.
2. Para rodar a aplicação completa, use Node.js 24+: `npm start` e abra **http://127.0.0.1:8090**.
3. Use o exemplo ou carregue um **TXT UTF-8 fictício**, uma cláusula por linha. Não inclua contrato real, CPF, RG, endereço, contato ou assinatura. O rascunho só é exibido, nunca enviado.

## Como a IA funciona aqui

**Exemplo:** “Preciso pagar um depósito e apresentar fiador?” 

1. **Entender:** quando ativado, o modelo local propõe tipo e assunto em JSON. O código verifica o esquema, o escopo e o tema reconhecível; não deixa a pergunta modificar as fontes.
2. **Buscar:** o modo híbrido usa palavras e vetores locais para ordenar linhas do contrato e artigos da Lei do Inquilinato. A trilha separa “recuperado” de “confirmado”. O modo de comparação sem busca recebe as duas normas e as cinco primeiras linhas.
3. **Redigir:** usando só os trechos, o modelo propõe achados, unidades/categorias e IDs de linhas. Também escolhe e ordena perguntas pré-aprovadas; não tem autorização para escrever uma tese jurídica livre.
4. **Verificar:** o código checa a data, a origem, as linhas e o tipo de fato. Nos casos de reais, calcula os valores em centavos inteiros e exige referência explícita ao aluguel. Em garantias simultâneas, verifica as modalidades distintas e se parecem exigidas juntas. Se a proposta vier fora do esquema, sem base, ou da versão errada, retorna **“não confirmado”**. 
5. **Avaliar:** o harness roda fora da análise individual e mede as mesmas perguntas em três modos; não é uma etiqueta falsa de IA sobre o modo regras.

```text
TXT fictício → guarda do escopo e da versão → assunto estruturado [LLM local]
             → linhas + lei oficial [palavras e vetores, no modo híbrido]
             → proposta com fatos/linhas e perguntas pré-aprovadas [LLM]
             → recálculo independente + fonte + texto literal [código]
             → alerta & rascunho citados OU “não confirmado”
```

### Ativar o modo com IA

```sh
ollama pull qwen2.5:1.5b
ollama pull bge-m3:latest
LEASE_LOCAL_OLLAMA=1 npm start
```

No PowerShell: `$env:LEASE_LOCAL_OLLAMA="1"; npm start`. O daemon roda em loopback. O aplicativo não usa API paga nem registra arquivo ou pergunta. Se ativado, envia trechos do TXT apenas ao daemon local. Desative nuvem e confira a retenção configurada no seu Ollama. Para comparar tamanhos: [avaliação](docs/avaliacao.md).

## Resultados do modo regras

- **Desenvolvimento:** 93/93 no recorte estreito (44/44 recusas). Esses casos ajudam a manter o comportamento conhecido, não medem generalização.
- **Primeira rodada, holdout novo de 88 casos:** 69/88 exatos; 11/29 positivos e 58/59 recusas. O resultado inclui um falso alerta por menção comparativa a seguro de fiança em cláusula sobre seguro de incêndio. O relatório original é [preservado](docs/evidence/v2-holdout-primeira-rodada.json).
- Foi aplicada uma correção desse falso alerta. A repetição no **mesmo** holdout é só regressão, não um teste novo independente. Nessa repetição, 71/88 casos exatos, 0 falsos positivos e 17 falsos negativos por par caso–rótulo. Os números são deste recorte de contratos fictícios; não medem generalização. [Seleção de 20 exemplos](docs/revisao-20-casos.md).

## Resultados com IA

Resultados de um benchmark com casos fictícios e gabarito determinístico. A [amostra de 20 casos](docs/revisao-20-casos.md) permite conferir o gabarito; não representa revisão jurídica independente. Ollama local 0.40.18, Qwen 1.5B e 3B, com BGE-M3 no modo híbrido (semente 42, temperatura 0). Mesmo holdout de 88 contratos fictícios, sem ajuste dos prompts entre os quatro braços.

| Modo com IA | Exatos | Falsos positivos | Falsos negativos | Erros técnicos |
|---|---:|---:|---:|---:|
| qwen2.5:1.5b / fixed | 59/88 | 0 | 30 | 0 |
| qwen2.5:1.5b / hybrid | 59/88 | 0 | 30 | 0 |
| qwen2.5:3b / fixed | 59/88 | 0 | 30 | 0 |
| qwen2.5:3b / hybrid | 59/88 | 0 | 30 | 0 |

**Regras ficam como padrão.** Os modos com IA não devem decidir se um contrato é seguro: ausência de alerta não comprova segurança. Nenhum braço com IA apresentou alertas, portanto não há denominador para medir a fidelidade dessas respostas. [Relatório detalhado](docs/avaliacao-aluguel-privada.md) e [tempos por caso](docs/aluguel-por-caso.csv).

A configuração de CI usa `npm test`, eval offline das regras e `npm run eval -- --replay`. O replay recria as classificações a partir dos quatro arquivos de respostas locais em `docs/evidence/`; não roda o modelo novamente nem mede nova latência. O status de cada execução está em [Actions](https://github.com/brunostorti/o-que-estou-assinando/actions/workflows/offline.yml).

## Escopo, fontes e limites

- Só **contratos de aluguel residencial urbano no Brasil**, sem aditivos, propostas revogadas, anexos necessários, renegociação, despejo, indenização, multa, reajuste ou outros temas. A versão também não lê PDF ou imagem. Ausência de alerta não quer dizer contrato seguro.
- Fonte primária: [Lei 8.245/1991 compilada (Planalto)](https://www.planalto.gov.br/ccivil_03/leis/l8245compilado.htm), arts. 37 e 38. A base foi conferida em **03/12/2026**, com janela máxima de 30 dias para não reutilizar o catálogo indefinidamente. Trechos legais na tela são resumos; linhas do contrato são literais.
- O [STJ distingue locação comum de relação de consumo](https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias-antigas/2017/2017-03-17_09-38_Codigo-de-Defesa-do-Consumidor-nao-se-aplica-aos-contratos-de-locacao.aspx). O app não aplica o CDC automaticamente nem examina serviços prestados separadamente.
- Software experimental. Não use dados reais. Nenhuma reclamação, pergunta ou proposta é enviada a terceiros. O [registro de decisões](docs/decisoes.md) documenta as mudanças.

## Pastas

`src/`: regras, verificador de fatos, integração local e API.  
`web/`: visual responsivo, formulário, resultado e trilha.  
`demo/`: arquivo único para abrir offline.  
`tests/`: conjunto de desenvolvimento, holdout separado e testes de entrada.  
`scripts/`: build da demo, harness e replay de saídas.  
`docs/`: decisões, gabarito e reprodução.

Casos de aditivo, anexo, renovação e reajuste também são cobertos em [regressão de escopo](docs/regressao-de-escopo.md), com falsos positivos e negativos separados.
