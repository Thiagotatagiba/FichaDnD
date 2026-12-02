# Relatório de Bugs — FichaDnD

> **Contexto de versão:** bugs e referências 2014 registrados aqui descrevem o comportamento esperado no escopo/data de cada relato; são evidência histórica, não uma declaração de que a ficha inteira ainda usa 2014. A migração para D&D 5e 2024 ocorre pouco a pouco. Ao corrigir, confirme a edição da área e siga a política de fontes e IDs em inglês do [README](../README.md#política-de-edição-e-identificadores).

Data: 2026-07-03

Resumo: levantamento inicial de problemas detectados por busca de marcadores (`TODO`, `FIXME`) e logs (`console.error`, `console.warn`, `throw`) no código-fonte. Cada item traz local, síntese e recomendação rápida.


### BUG — Combate: vestimentas e acessórios classificados como escudos

**Data:** 13/11/2026; investigação e correção em 16/11/2026
**Módulo:** Combate → Itens Equipados → Mão Secundária / Escudo
**Status:** Corrigido e validado por testes automatizados e interação na ficha oficial em Chromium integrado isolado
**Prioridade sugerida:** Alta (integridade das regras de equipamento)

#### Descrição

O seletor de equipamentos da mão secundária está apresentando itens da categoria **Vestimentas e Acessórios** como se fossem escudos.

Na captura de tela, os itens "Roupas Finas" e "Anel de Sinete" aparecem com o ícone de escudo, junto de equipamentos legítimos como "Escudo +2".

#### Passos para reproduzir

1. Abrir uma ficha que contenha vestimentas, acessórios e escudos no inventário.
2. Acessar a aba **Combate**.
3. Localizar **Itens Equipados → Armas**.
4. Abrir o seletor **Mão Secundária / Escudo**.
5. Observar que vestimentas e acessórios aparecem como opções de escudo.

#### Comportamento esperado

- Apenas itens compatíveis com a mão secundária devem aparecer no seletor.
- Escudos devem ser reconhecidos por sua categoria/tipo real, não pelo ícone ou pela presença de algum atributo genérico.
- Vestimentas e acessórios comuns não devem ser tratados como escudos.
- Itens especiais que efetivamente possam ser empunhados devem seguir regras explícitas de classificação.

#### Comportamento observado

O seletor mistura escudos, armas e itens da categoria Vestimentas e Acessórios, exibindo estes últimos com o ícone de escudo.

#### Diagnóstico

- O wrapper `#listaEscudos` contém `#listaEscudosItens` e `#listaVestimentas`. Os cards de vestimenta usam o template de escudo e mantêm `data-tipo="escudo"`.
- `coletarEscudos()` coleta ambos os grupos. O renderer da lista de escudos já filtrava `escudo_tipo === "Escudo"`, mas o seletor da mão secundária não repetia esse critério e oferecia todos os registros coletados.
- A falha é estrutural e pode afetar qualquer vestimenta/acessório representado pelo mesmo template, não somente os dois nomes da captura.

#### Impacto confirmado e hipóteses

- **Comportamento anterior — confirmação estática e regressão:** o resolver classificava valores de escudo sem validar o tipo do registro e consumia o índice da coleção agregada. Os testes RED reproduziram a inclusão de vestimentas e a aceitação indevida antes da correção.
- **CA e ocupação — navegador isolado:** na ficha oficial servida em `http://127.0.0.1:18031`, com dados sintéticos, arma Espada Curta na mão principal e Escudo Comum na secundária resultaram em CA 12 (base 10 + escudo +2). Remover o escudo retornou a CA a 10. Trocar para um escudo sintético +1 mostrou CA 11; retornar ao +2 mostrou 12. O painel de ataques acompanhou os mesmos totais.
- **Seleções inválidas e arma de duas mãos — navegador isolado:** Roupas Finas e Anel de Sinete foram criados como vestimentas sintéticas e não apareceram no seletor; armas e escudos genuínos permaneceram listados. Um valor legado apontando para o índice de vestimenta foi descartado e deixou CA 10/`escudoCA +0`. Ao selecionar Malho (propriedade Duas Mãos) como principal, o slot secundário foi limpo, as opções incompatíveis ficaram desabilitadas e o bônus do escudo foi removido; retornar à Espada Curta reabilitou as opções compatíveis.
- **Persistência:** após solicitação de exportação, o status informou que a exportação foi solicitada; não foi capturado evento de download e não se afirma que um arquivo foi salvo. O backup local sintético foi gravado no IndexedDB, a ficha recarregou com o aviso de backup restaurado e a aba Combate voltou com personagem, armas, vínculo do slot, escudo e CA 12; após o reload, Roupas Finas continuou fora do seletor. A recuperação manual por diálogo não foi usada como prova adicional.

#### Critérios de correção

- Identificar a causa da classificação incorreta.
- Corrigir a filtragem sem impedir armas válidas na mão secundária.
- Preservar itens e vínculos existentes.
- Adicionar testes de regressão para escudos, armas, vestimentas e acessórios.
- Verificar CA, ocupação das mãos, importação, exportação e backup.
- Validar a interface oficial em navegador isolado (executado em 2026-11-16; ver resultados abaixo).

**Evidências:** captura de tela original de 13/11/2026; interação DOM da ficha oficial em Chromium integrado ao VS Code, origem HTTP temporária isolada e dados sintéticos, em 16/11/2026. Não foi usada instância autônoma de Chrome nem perfil pessoal.

#### Correção e validação

- O seletor agora inclui somente registros com `escudo_tipo` igual a `Escudo` e nome válido, preservando o índice original do item para não quebrar os vínculos de slot.
- A validação e resolução de um valor de slot também conferem o tipo real do registro. Um valor legado que aponte para vestimenta não é aceito como escudo e não é usado para preencher os campos do escudo/CA.
- Testes: `node --test tests/seletor-equipamentos.test.cjs` — 2/2 aprovados; o mesmo teste foi executado antes da correção e falhou nos dois casos (itens indevidos no seletor e aceitação de item não escudo).
- `node --check js/modules/equipamentos.js` passou. Em 16/11/2026, `node --test tests/*.test.cjs` passou 254/254; `node --check` passou no módulo e teste do seletor; `git diff --check` passou.
- Cenários integrados: filtragem de Roupas Finas e Anel de Sinete; arma de uma mão com escudos +2/+1; remoção/troca e CA 10/12/11; arma de duas mãos Malho; seleção legada inválida; reload após backup local no IndexedDB. Todos os resultados observáveis foram coerentes com a correção. A captura automatizada do download manual não ocorreu; o download externo segue não verificado.

**Observação:** a correção está isolada em `equipamentos.js`; as alterações E2 preexistentes em `combate.js` e no HTML principal foram preservadas.

## Modais de XP e Level Up — correção aplicada

**Data:** 2026-10-22
**Estado:** Investigado — Concluído; Implementado — Concluído; Validado — Concluído para os cenários descritos.

### Diagnóstico e implementação

- `xpAddModal` tinha `aria-hidden="true"` no HTML sem alternância ao abrir. Agora o código define `false` ao abrir e `true` após fechar ou confirmar.
- `levelUpModal` não expunha semântica de diálogo. O contêiner da caixa agora declara `role="dialog"`, `aria-modal="true"` e `aria-labelledby="levelUpTitulo"`.
- Escape na rolagem de PV retornava `0` e o processamento ainda aplicava o modificador de Constituição. O cancelamento agora retorna `null`, e `processarLevelUp()` interrompe o processamento antes de alterar PV. A rolagem concluída continua aplicando dado e modificador.
- Foram preservados a animação da barra, `setXP()`, `atualizarXPENivel()`, os mecanismos de foco e a mitigação global de `aria-hidden`, que permanece usada por outros componentes.

**Arquivos de código alterados:** `js/data/racas-subclasses.js` e `ficha/Ficha_DnD_-_Tatagiba_1.0.html`. `css/xp-modal.css` e `css/base.css` foram inspecionados, mas não precisaram de alteração.

### Validação registrada

- **XP sem Level Up:** adição de 50 XP; permaneceu no nível 1, com PV em 8. Barra atualizada após a animação.
- **XP com Level Up concluído:** adição de 250 XP; chegou a 300 XP e nível 2. Rolagem 4 com modificador `+0` elevou PV de 8 para 12.
- **Cancelamento por Escape:** adição de 600 XP; chegou a 900 XP e nível 3. Escape fechou o modal e manteve PV em 12.
- **Acessibilidade e foco:** `aria-hidden` do modal XP foi `false` aberto e `true` fechado; diálogo Level Up expôs os três atributos esperados; foco inicial, restauração e contenção de Tab foram conferidos nos dois modais.
- **Console:** nenhum erro JavaScript ou aviso contendo `aria-hidden` foi observado nos cenários executados. Isso não confirma ausência do aviso em todos os contextos.
- **Verificações estáticas:** `node --check js/data/racas-subclasses.js`, diagnósticos do editor nos dois arquivos alterados e `git diff --check` passaram.

**Limitação:** os cenários funcionais foram executados manualmente no navegador; não foi executada uma suíte automatizada geral. O roadmap centraliza estado e próximas ações em [`../ROADMAP.md`](../ROADMAP.md).

## Transição das etapas do modal de ataque — correção aplicada

**Data:** 2026-10-23
**Estado:** Investigado — Concluído; Implementado — Concluído; Validado — estrutura inicial e transição visual confirmadas pelo usuário no Chrome; regressões adicionais pendentes.

### Diagnóstico e correção

- `alternarEtapaModalAtaque()` procura `modalAtaqueEtapaDado` e `modalAtaqueEtapaDano`; a primeira etapa não tinha contêiner com o ID esperado no HTML.
- A primeira alteração estrutural deixou fechamentos `div` na posição incorreta: a etapa de dano ficou fora de `.ataque-modal-corpo` e do contêiner visual `.ataque-modal`.
- Em `ficha/Ficha_DnD_-_Tatagiba_1.0.html`, a correção final mantém `modalAtaqueEtapaDado` em torno dos campos, opções, botões e histórico, e mantém as duas etapas dentro de `.ataque-modal-corpo`. O corpo, o modal e o overlay fecham após a etapa de dano.
- Não houve alteração em JavaScript, CSS, IDs internos, atributos `data-*`, handlers ou regras de combate.

### Validação registrada

- **Chrome — confirmação manual do usuário:** a transição está funcionando visualmente após a correção final.
- **DOM no estado inicial:** uma ocorrência de `modalAtaqueEtapaDado` dentro de `.ataque-modal-corpo`, visível; uma ocorrência de `modalAtaqueEtapaDano` dentro de `.ataque-modal-corpo`, oculta; uma ocorrência de `modalAtaqueOverlay`; um `.ataque-modal` dentro do overlay; e um `.ataque-modal-corpo` dentro do overlay.
- **Verificação estática anterior:** IDs únicos, aninhamento válido e `git diff --check` aprovado.
- **Ainda não confirmados individualmente:** fluxos de Fracasso, Cancelar ataque, Registrar dano e abrir um segundo ataque. Esta validação não cobre toda a matriz de compatibilidade da timeline.

## Importação/exportação JSON — round-trip executado

**Data:** 2026-10-22
**Fase:** 3 — Qualidade e confiabilidade.
**Estado:** Investigado — Concluído; Implementado — Não aplicável (validação apenas); Validado — Reprovado no critério de preservação completa.

### Fluxo e proteção dos dados

- Fluxo real usado: botão `Importar` → `importarFicha()`/`FileReader` → `aplicarDadosFicha()`; botão `Salvar` → `coletarDadosFicha()`/`salvarFicha()` gera JSON; o arquivo exportado foi reimportado pelo input da aplicação.
- A ficha principal carrega `js/core/storage.js` e `js/modules/importacao.js`; `CharacteristicStorage` não participa deste fluxo.
- Thrain e Waldo foram copiados para `%TEMP%\FichaDnD-roundtrip`. Exportações de teste foram guardadas fora do repositório como `Thrain_roundtrip_export.json` e `Waldo_roundtrip_export.json`.
- SHA-256 dos originais e respectivas cópias temporárias coincidiu antes/depois: Thrain `76C98818E181D2D67B1C57330EAE0B514C0DBD475A3E177A120B393B2899A40A`; Waldo `1D6F0A7F544CA48958A661F7122CBB5A1AA7E0532FF3CBB7A4F28D1264DD9FF7`. Os JSONs originais não foram modificados.

### Resultados por ficha

- **Thrain — Reprovado parcialmente:** importação, exportação do Blob e reimportação executadas. Identidade, classe guerreiro, nível 6, subclasse, XP, atributos, PV, magias em texto, talentos estruturados e coleções de equipamentos foram preservados; contagens: 8 armas, 5 armaduras, 3 escudos e 5 outros. Os campos originais `equipamentoArmas`, `equipamentoArmadura` e `equipamentoOutros` não aparecem no JSON exportado. Os arrays estruturados de equipamentos foram mantidos, mas não está confirmado se substituem semanticamente esses textos narrativos. Campos `classeData`/`subclasseData` vazios foram preenchidos a partir dos dados de classe durante o carregamento; diferença derivada observada, não classificada como perda.
- **Waldo — Reprovado:** identidade, classe clérigo, nível 1, subclasse, XP, atributos, PV, dados de vida, atributo de conjuração, textos JSON das magias, talentos/configuração e coleções de equipamentos foram preservados; contagens: 2 armas, 1 armadura, 1 escudo e 7 outros. Divergência funcional: o original registra `magia1Total=2` e `magia1Usado=0`, equivalentes a 2 espaços restantes; após importar, exportar e reimportar, `magia1Rest=0`. Os níveis 2–9 tinham total 0 e permaneceram em 0. A validação do recurso de magia nível 1 falhou.

### Comparação posterior dos campos narrativos de Thrain — 2026-10-23

Esta comparação complementa o resultado anterior e não o substitui: o round-trip de 2026-10-22 registrou que os três campos não apareciam no export daquele teste.

- **Arquivos comparados:** original `Thrain_Martelferro_Tatagiba_20260424.json`; cópia `%TEMP%\Thrain_validacao.json`; export `Thrain_Martelferro_Tatagiba_20261023 (2).json` encontrado em Downloads.
- **Integridade da cópia:** SHA-256 do original e da cópia coincidem: `76C98818E181D2D67B1C57330EAE0B514C0DBD475A3E177A120B393B2899A40A`.
- **Metadados observados:** a cópia foi criada em 2026-10-23 às 15:56:53 e o export em 2026-10-23 às 15:58:50. A sequência é compatível com o teste informado, mas não identifica qual arquivo foi selecionado no diálogo de importação.
- **Método informado:** comparação textual ordinal (`StringComparison.Ordinal`). Os três campos estão presentes e cada valor no export é exatamente igual ao valor do original e da cópia.

| Campo | Valor comparado | Original = cópia = export |
|---|---|---|
| `equipamentoArmas` | Possui arsenal variado: espada longa e maça de guerra para combate corpo a corpo, arco longo e besta leve para distância, alabarda para alcance, espada curta para dupla empunhadura, adaga e lança para arremesso. | Sim |
| `equipamentoArmadura` | Coleciona armaduras de todos os tipos: couro e couro batido para mobilidade, cota de escamas e meia-armadura para proteção balanceada, e armadura de placas para confrontos diretos. | Sim |
| `equipamentoOutros` | Leva poções de cura, munições para armas de projétil, rações de viagem e kit de escalada. | Sim |

**Conclusão:** comparação dos campos aprovada. A cópia foi confirmada como idêntica ao original pelo hash. Os arquivos disponíveis e seus horários são compatíveis com a sequência de cópia e exportação, mas não registram qual arquivo foi selecionado na interface; portanto, não comprovam por si só que o export resulte da importação controlada de `%TEMP%\Thrain_validacao.json`. O round-trip completo permanece pendente até esse vínculo ser confirmado. Nenhum JSON foi alterado durante a comparação.

### Campos e normalizações comparados

Foram comparados nome do personagem/jogador, classe/subclasse/nível, XP, seis atributos, PV atual/total/temporário, dados de vida, bônus de proficiência, campos de magia e espaços, talentos/características, configuração, dados de classe derivados e arrays de armas/armaduras/escudos/outros. As listas de equipamentos e magias de Waldo coincidiram semanticamente na serialização JSON.

- O valor de `magiaClasseConjuradora` não foi exportado como campo independente; classe e `magiaAtributoConjuracao` foram preservados. O comportamento de campo derivado não foi tratado como falha isolada.
- As fichas usam `magiaNUsado`, enquanto a UI atual oferece `magiaNRest` (“Espaço Restante”). Thrain tinha total/usado zero em todos os níveis, então não evidencia a conversão; Waldo evidencia a divergência. Conversão esperada: `restante = total - usado` para fichas legadas, preservando valores em formato atual.
- Nenhum erro ou warning do console foi observado nas importações/reimportações finais executadas.

### Limitações e próximos passos

- O botão Salvar da aplicação foi acionado e gerou o Blob JSON, armazenado em arquivo temporário pelo harness local; o navegador de teste abriu um diálogo de arquivo e não expôs o evento de download esperado. Portanto, o download nativo pelo navegador não foi validado.
- O estado inicial da ficha aparece como alterado ao abrir a página; para evitar uma confirmação que bloqueava o teste, o baseline em memória foi marcado como salvo antes da importação. A leitura e aplicação do arquivo continuaram sendo feitas pelo botão/input reais.
- Estado posterior: a conversão de slots legados em `js/core/storage.js` foi corrigida e validada em 2026-10-23; o registro atualizado está na seção “Conversão de espaços de magia legados — correção aplicada”. Em separado, decidir se os três campos narrativos de equipamento devem ser preservados ou são legado descartável; não presumir equivalência com os arrays estruturados.
- Não foram alterados HTML, CSS, JavaScript, fichas originais ou `expiracao.js`; nenhuma dependência foi instalada e nenhum commit foi feito. O roadmap centraliza o estado e as ações pendentes em [`../ROADMAP.md`](../ROADMAP.md).

## Conversão de espaços de magia legados — correção aplicada

**Data:** 2026-10-23
**Fase:** 3 — Qualidade e confiabilidade.
**Estado:** Investigado — Concluído; Implementado — Concluído; Validado — Concluído para os cenários descritos.

### Diagnóstico e implementação

- O fluxo real usa `normalizarDadosImportacao()` em `js/core/storage.js` antes de aplicar os valores aos campos HTML. As fichas atuais possuem `magia1Rest`…`magia9Rest`, inicializados em `0`; fichas legadas usam `magiaNUsado`.
- A normalização não convertia `magiaNUsado`; como o campo atual `Rest` já existia no DOM, a UI priorizava seu zero e o fallback legado de `obterEstadoEspacoMagia()` não era alcançado.
- `normalizarDadosImportacao()` percorre níveis 1–9 e, somente quando `magiaNRest` não está presente no JSON, calcula `total - usado`. Total e usado devem ser inteiros seguros representados por número ou string decimal composta somente por dígitos; espaços externos são aceitos. String vazia, notação exponencial, fração, negativos, caracteres inesperados, overflow e `usado > total` são inválidos.
- Se ambos os contadores estão ausentes, não há migração legada. Se apenas um está presente ou um valor está vazio/inválido, a normalização lança erro específico. `aplicarDadosFicha()` normaliza antes de ativar o bloqueio de Level Up; o importador mostra o erro e não aplica os campos. `Rest` atual mantém precedência.
- **Arquivos de código alterados:** `js/core/storage.js` e `js/modules/importacao.js`. Não houve alterações em HTML/CSS, no módulo de magias, nos JSONs originais ou em `expiracao.js`.

### Testes executados

- **Waldo legado pela interface:** `magia1Total=2`, `magia1Usado=0` importou como `magia1Rest=2`.
- **Conversão parcial e total, níveis 1–9:** fixture temporária com total 2 e uso alternando 0/1/2 importou como restante 2/1/0 em todos os nove níveis.
- **Formato atual:** fixture com `magiaNRest` e sem `magiaNUsado` preservou os valores fornecidos, incluindo nível 1 com restante 1.
- **Round-trip corrigido de Waldo:** a aplicação importou o original, o botão Salvar gerou Blob com total 2/restante 2, e a reimportação do JSON exportado manteve restante 2 sem conversão dupla.
- **Valores inválidos na normalização:** `2e1`, `1.5`, `abc`, `-1`, vazio, Total/Usado parcial, uso acima do total e inteiro fora da faixa segura foram recusados.
- **Valores inválidos pela interface:** uso 3/total 2, Usado vazio e Total ausente exibiram erro específico e mantiveram a ficha atual intacta, inclusive `bloqueandoLevelUp=false`. O catch do importador registra `console.error` para a rejeição esperada, além do alerta da UI.
- **Sem contadores de slot:** uma fixture sem Total/Usado foi importada sem conversão legada; o carregamento normal da classe preencheu os slots após a inicialização.
- **Precedência e espaços externos:** `Rest=1` foi preservado mesmo com `Usado` legado inválido; strings com espaços externos (`" 2 "`, `" 1 "`) converteram para 1 restante.
- **Thrain:** a importação manteve restantes em 0 nos níveis 1–9, sem warnings.
- **Verificações estáticas:** `node --check js/core/storage.js` e diagnósticos do editor sem erros. Os originais continuaram com os mesmos hashes SHA-256 registrados no relatório de round-trip anterior.

### Limitações e pendências

- Os fluxos foram executados manualmente no navegador com cópias em `%TEMP%\FichaDnD-roundtrip`, complementados por chamadas diretas de `normalizarDadosImportacao()`; não foi executada uma suíte automatizada geral.
- O Blob de exportação foi capturado pelo harness e salvo em arquivo temporário para reimportação. O download nativo do navegador continua sem validação.
- A divergência anterior de `magia1Rest` em Waldo foi corrigida para o caso reproduzido. Os campos narrativos `equipamentoArmas`, `equipamentoArmadura` e `equipamentoOutros` de Thrain continuam sem decisão/correção, conforme escopo separado.
- Nenhuma dependência foi instalada e nenhum commit foi realizado. O status geral e as pendências estão em [`../ROADMAP.md`](../ROADMAP.md).

## Correções aplicadas

- `index.html` — validação de importação semântica adicionada e mensagens de erro melhoradas.
- `ficha_tail.html` — fallback de talentos/magias implementado para não deixar a página inteira quebrar.
- `ficha/refatorar_ataque.js` — manipulações DOM agora usam remoção segura e `replaceChildren`.

## Itens críticos / erros em tempo de execução

- **Erro ao importar personagem** — [index.html](index.html#L407)
  - Sintoma: `console.error("Erro ao importar personagem:", erro)` no bloco `catch` durante importação de JSON. Usuário recebe mensagem genérica "Arquivo inválido".
  - Risco: JSON mal-formado faz falhar a importação sem detalhes; possível perda de contexto (nome do arquivo, erro específico).
  - Recomendação: apresentar detalhes reduzidos no console e mensagens de erro mais específicas na UI; validar estrutura antes de JSON.parse e mostrar campo problemático.
  - Status: Corrigido

- **Registro histórico: falha ao preparar interface de talentos** (referência original: `ficha_modal.html`, arquivo não presente no repositório atual)
  - Sintoma registrado: `console.error("Falha ao preparar interface de talentos:", erro)` num `try/catch` ao inicializar módulos de magias/talentos.
  - Risco: falha em um módulo pode deixar modais inacessíveis; falta de fallback para desabilitar parcialmente a UI.
  - Recomendação registrada à época: capturar causas específicas e aplicar fallback (desabilitar apenas a aba de talentos/magias), registrando informações para diagnóstico.
  - Status registrado à época: Corrigido. A reprodução atual não pode ser feita pelo caminho citado porque o arquivo não existe.

## Warnings e problemas de robustez

- **Elementos DOM faltantes na reorganização de ataque** — [ficha/refatorar_ataque.js](ficha/refatorar_ataque.js#L12)
  - Sintoma: `console.warn('Missing elements in .ataque-topo:', container);` quando elementos esperados não existem.
  - Risco: manipulações subsequentes (removeChild/appendChild) assumem presença dos nós — pode causar `HierarchyRequestError` ou `NotFoundError` se a árvore DOM mudou.
  - Recomendação: usar checagens defensivas antes de `removeChild`, ou `element.replaceWith`/`append` seguro; evitar `innerHTML = ''` sem garantir propriedade de nó.

- **Entrada inválida ao salvar características** — [js/CharacteristicStorage.js](js/CharacteristicStorage.js#L60)
  - Sintoma: `console.warn("[CharacteristicStorage] classesData não é array")` em `saveToJSON` quando `classesData` não é Array.
  - Risco: perda/normalização silenciosa de dados; funções a montante podem assumir estrutura válida e quebrar.
  - Recomendação: lançar erro ou retornar objeto de erro padronizado para que camada de UI trate a inconsistência, além de adicionar validação de esquema (AJV ou validação manual).

- **Fetch de arquivo de classe lança Error genérico** — [js/CharacteristicSystem.js](js/CharacteristicSystem.js#L36)
  - Sintoma: `throw new Error(`HTTP ${response.status}`);` ao falhar fetch; depois é capturado e re-lançado como `Não foi possível carregar a classe`.
  - Risco: quebra de fluxos assíncronos sem fallback; mensagens duplicadas tornam o diagnóstico mais difícil.
  - Recomendação: propagar um objeto Error com propriedades (`status`, `path`) e permitir que quem chama escolha fallback (carregar classe padrão, mostrar aviso no UI, etc.).

## Marcadores `TODO` / `FIXME` relevantes

- Ideias ainda não aprovadas ficam em `docs/TODO.md` e não são, por si só, bugs.
- `docs/TODO_MAGIA.md` e `docs/TODO_progress.md` são resumos históricos, não filas ativas. Tarefas aprovadas ficam no `ROADMAP.md`.

## Como reproduzir (passo-a-passo rápidos)

1. Abrir `index.html` no navegador e tentar importar um JSON corrompido (editar e inserir vírgula extra) → ver `Erro ao importar personagem` no console.
2. Referência histórica: um roteiro antigo citava a inicialização em `ficha_modal.html`; esse arquivo não está presente na árvore atual, portanto este não é um passo de reprodução atual.
3. Simular DOM alterado para `.ataque-topo` (remover elementos via DevTools) e recarregar a página para ver os `console.warn` de `refatorar_ataque.js`.

## Prioridade do levantamento inicial — referência histórica, não aprovada

As prioridades abaixo pertencem ao levantamento inicial e não são uma fila atual de execução. Verifique o estado de cada bug nas seções acima; tarefas aprovadas ficam somente no `../ROADMAP.md`.

- P1: Erro de importação (UX e perda de dados). P1: Falhas de inicialização de módulos (magias/talentos) que bloqueiam uso.
- P2: Robustez do DOM em `refatorar_ataque.js` e validações em `CharacteristicStorage`.
- P3: Melhorias de mensagens e instrumentação (erros com mais contexto, métricas locais).

## Recomendações gerais do levantamento — não aprovadas

As propostas abaixo vieram do levantamento inicial. Não são tarefas ativas; avalie-as contra o código atual e registre no Roadmap somente se forem aprovadas.

- Adicionar validação de esquema (JSON Schema) para importação/exportação de personagem.
- Padronizar erros: lançar `CustomError` com `code`/`meta` em vez de mensagens livres.
- Substituir manipulações arriscadas de DOM por APIs seguras e checagens antes de `removeChild`.
- Criar testes manuais automatizados (playwright / puppeteer) cobrindo importação, abertura de modais e fluxo de ataque.

---

_Relatório gerado automaticamente — revisão manual recomendada antes de criar issues individuais._

## Combate — modificador de dano negativo em ataque de ação bônus (2026-11-19)

- **Prioridade sugerida:** 4/5 — corrigir antes de considerar o fluxo de ataques validado.
- **Estado:** correção local implementada e coberta por testes puros/adaptador; reprodução funcional no navegador ainda pendente.
- **Sintoma:** `obterBonusDanoEfetivoModalAtaque()` retorna zero para qualquer ataque marcado como `Ação bônus`, sem preservar modificador de atributo negativo.
- **Reprodução lógica:** em uma ficha sintética com modificador de FOR −1, selecionar um ataque de duas armas como ação bônus. O resumo do dano remove o −1 do modificador; pelas regras D&D 5e 2014, o ataque adicional de duas armas omite o modificador positivo, mas conserva o negativo. O dano final nunca pode ficar abaixo de zero.
- **Localização:** cálculo puro em `js/domain/regras-combate.js`, adaptado por `ehAtaqueSecundarioComDuasArmas()` e `obterBonusDanoEfetivoModalAtaque()` em `js/modules/combate.js`.
- **Correção local:** o modificador positivo continua omitido no ataque bônus da mão secundária; modificador negativo é mantido. A exceção só se aplica quando os dois seletores contêm armas distintas; mão secundária com escudo ou mão principal vazia não ativa a exceção. Ataques bônus fora desse caso mantêm o comportamento anterior.
- **Risco/limite:** o navegador ainda não foi usado para reproduzir o caso ponta a ponta. O modelo atual também não valida automaticamente a propriedade Leve ou uma característica que permita empunhar armas não leves; essa elegibilidade continua sob escolha/validação existente e não foi ampliada nesta correção.
- **Referência:** D&D 5e Basic Rules 2014, seção Combat / Two-Weapon Fighting: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat.
- **Validação executada:** `node --test tests/regras-combate.test.cjs` passou 19/19, incluindo modificadores positivo/negativo, arma primária, mão principal vazia, escudo secundário e magia. `node --check` e `git diff --check` nos arquivos tocados passaram.
- **Próximo passo:** confirmar em navegador sintético dois ataques com armas distintas e modificador negativo/positivo; verificar que ação bônus de outra origem não recebe a regra de duas armas.

## Proficiência e Expertise das perícias — correção implementada, validação complementar pendente

**Data:** 2026-11-04 a 2026-11-05
**Estado:** Investigado — Concluído; Implementado — Concluído no código local; Validado — Parcialmente. O teste manual principal foi reportado como aprovado pelo usuário; os cenários complementares pela interface continuam pendentes.

### Diagnóstico confirmado

Os quatro estados eram mantidos em `data-proficiencia`, mas `coletarDadosFicha()` só serializa valores de campos com ID. Em meia proficiência, os checkboxes de `pericia*Prof` e `pericia*Expertise` ficam desmarcados, então o estado não podia ser recuperado por uma importação em página nova. A falha foi confirmada por inspeção do código e pelo comportamento de coleta/restauração exercitado em harness isolado; não foi feito round-trip na interface.

### Implementação

- Cada perícia recebe o campo oculto `pericia*Estado`, com valores inteiros `0` (nenhuma), `1` (proficiência), `2` (meia proficiência) e `3` (Expertise). O campo é coletado pelo mecanismo existente e sincronizado com `data-proficiencia` e os checkboxes visuais existentes.
- A importação dá precedência ao estado explícito. A normalização aceita somente `0` a `3` e rejeita valores inválidos antes de iniciar as mutações da ficha.
- Para JSONs anteriores sem o campo novo, o estado é reconstruído pelos checkboxes salvos. JSON legado completo sem Expertise limpa Expertise e deriva o estado de `pericia*Prof`; campos ausentes numa importação parcial não redefinem o estado da perícia correspondente.
- Os campos booleanos `pericia*Prof` e `pericia*Expertise` permanecem no JSON para compatibilidade com versões anteriores.

### Verificações executadas

- `node --check` em `js/modules/magias.js`, `js/modules/habilidades.js`, `js/modules/importacao.js` e `js/core/storage.js`; `git diff --check` sem apontamentos.
- Harness Node isolado com funções reais extraídas dos módulos e DOM simulado: estados `0` a `3`, representação sincronizada dos checkboxes, cálculos com bônus de proficiência `+2` e `+4`, recálculo após mudar o atributo sem perder o estado, coleta do campo persistido, restauração de payload no formato novo, JSON legado completo de proficiência e preservação de estado em importação parcial sem campos de perícia.
- Normalização isolada aceitou `0`–`3` e rejeitou `4`, `-1`, `1.5`, texto e `null`.
- A fixture `ficha/Personagens Ficha/Waldo_Malaphael_Tatagiba_20261104.json` foi lida sem alteração; o restaurador mapeou 18 perícias e seis proficiências do formato anterior.

### Validação manual reportada pelo usuário

O usuário exportou e importou a ficha de Waldo, conferiu visualmente o resultado e comparou com o JSON exportado. Relatou preservação de Enganação (estado 0, bônus +1), Acrobacia (estado 1, +4), Arcanismo (estado 2, +1) e Atletismo (estado 3, +3), além dos indicadores de círculo vazio, círculo preenchido, meio círculo e estrela. Esse teste principal está aprovado conforme relato do usuário e não foi repetido nesta sessão.

### Limitações e pendências

- O browser host de teste não estava disponível nesta sessão; a janela do Chrome foi listada, mas a automação bloqueou acesso ao conteúdo. A captura da janela do VS Code também falhou. Portanto, não foram executados recálculos pela interface, round-trip consecutivo, importação legada nem importação parcial nesta sessão.
- Permanecem pendentes a mudança do atributo relacionado, alteração do bônus de proficiência (incluindo arredondamento para baixo com bônus ímpar), comparação de duas exportações/importações consecutivas, JSON legado sem `pericia*Estado` e campos de Expertise, e importação parcial com preservação dos estados ausentes.
- A fixture de Waldo não foi modificada. O teste principal descrito acima é evidência manual relatada pelo usuário; os harnesses isolados anteriores não comprovam os cenários complementares pela interface. A validação funcional permanece aberta.

**Arquivos de código alterados nesta correção:** `js/modules/magias.js`, `js/modules/habilidades.js`, `js/modules/importacao.js` e `js/core/storage.js`. Nenhum JSON original foi modificado. Nenhum commit ou push foi feito.

## E2.1 — elegibilidade de duas armas e ataque bônus (2026-11-19)

**Estado:** cálculo e adaptação local implementados; testes focados aprovados; validação sintética no Chromium concluída para modificadores positivo/negativo e seleção com Ambidestro explícito. E2.1 ainda parcial até cumprir a matriz inteira do plano.

- **Regra coberta:** combate com duas armas requer armas corpo a corpo distintas, usadas com uma mão, e Leves; Ambidestro explicitamente registrado permite a exceção de arma de uma mão não Leve. Arma à distância e arma que exige duas mãos não se qualificam. Estilo de luta Ataque com Duas Armas só afeta o bônus positivo no dano, não a elegibilidade. O modificador positivo é omitido no ataque bônus secundário sem o estilo; o negativo é preservado.
- **Evidência:** Chromium integrado com ficha sintética, Clava e Maça nos seletores oficiais. Com modificador +3, o resumo do ataque bônus mostrou +0/sem modificador; com modificador −2, manteve −2. Maça foi desabilitada na mão secundária sem Ambidestro e habilitada com a característica sintética; Ataque Duas Armas explicitamente registrado habilitou +3 no dano. Nenhum JSON de personagem real foi usado.
- **Testes:** node --test tests/regras-combate.test.cjs tests/seletor-equipamentos.test.cjs — 26/26; node --check nos módulos/testes alterados — aprovado.
- **Limites:** o projeto não expõe estado de montaria; regras de equipamento que dependam disso não são inferidas. A leitura da característica é por nome explícito nos campos existentes, sem seleção automática de classe/subclasse. Não foi alterado esquema persistido.

## E2.4 — concentração após dano: validação integrada parcial (2026-11-19)

- **Confirmado no navegador:** com PV regulares 7 e PV temporários 3, concentração sintética ativa, o fluxo oficial “Registrar dano” e “Aplicar dano” reduziu temporários 3→2, preservou PV regulares em 7, registrou dano e abriu a salvaguarda oficial de CON. Total 15 manteve a concentração; em teste anterior um total insuficiente encerrou e removeu a concentração.
- **Confirmado em testes/casos anteriores desta execução:** resultado bem-sucedido mantém concentração; falha encerra a concentração e remove a condição associada; Escape não descarta teste pendente; fontes de dano formam fila separada; recast e respostas obsoletas não afetam a nova concentração.
- **Estado:** os critérios específicos de E2.4 no plano (CD por fonte, sucesso/falha/abandono, registro, PV temporários, fila de fontes, troca de concentração e fechamento seguro do modal) estão verificados por testes focados e cenários sintéticos no Chromium. E2.4 concluída nesta rodada. A conjuração iniciada pela interface/catálogo pode ser coberta em integração mais ampla, mas não é pendência para o aceite desta subetapa. G2 continua não aprovado.

## Triagem atual da suíte — 2026-11-19

- **Estado atual:** 203/217 aprovados; 14 falhos.
- **Seis falhas de harness preexistentes:** tests/importacao-rollback.test.cjs e cinco cenários em tests/importacao-f1-f2.test.cjs param ao tentar extrair function coletarOutros(), ausente/sem o delimitador esperado no código atual. Comparação com a linha de base limpa também tinha essas seis falhas. Não foi alterado o harness nesta tarefa.
- **Uma falha de integração visual preexistente:** teste de ordem do manifest SVG em tests/combate-2.0-integracao.test.cjs. Já falhava na linha de base limpa.
- **Duas falhas antigas do seletor foram corrigidas:** testes de exclusão de vestimentas e elegibilidade de Ambidestro agora passam na suíte focada e na suíte total.
- **Sete expectativas visuais adicionais atuais:** escudo/CA, espelhamento da mão secundária, cards de mãos, PV, card de iniciativa, isolamento de estilos, campos compatíveis. Elas não falhavam na linha de base limpa comparada; são divergências atuais dos testes de integração da apresentação Combate 2.0. Não foram alteradas neste trabalho de regras e exigem inspeção separada antes de qualificá-las como bug de runtime.
- **Próximo diagnóstico:** atualizar ou corrigir as expectativas visuais com evidência renderizada; revisar o contrato do extractor de rollback separadamente. Não reduzir/remover testes para fazer a suíte passar.

Sem alterações em JSON protegido, sem commit/push/merge/deploy. Não declarar E2 ou G2 concluído.

### Pendência normativa E2.1 — ação Ataque precedente (2026-11-19)

- **Achado por inspeção:** `ehAtaqueSecundarioComDuasArmas()` verifica origem arma, slot secundário, seleções numéricas distintas e elegibilidade das duas armas; o modificador é tratado conforme o tipo “Ação bônus”. Não há registro confiável de que o personagem já tenha executado a ação Ataque com a arma leve elegível no mesmo turno.
- **Impacto:** escolher “Ação bônus” para a arma secundária pode receber o cálculo de duas armas mesmo sem a ação Ataque precedente. A validade sequencial do ataque não pode ser demonstrada pela UI atual. Isso é um limite funcional confirmado por inspeção, embora não tenha sido reproduzido como fluxo bloqueado porque o controle de ações ainda não mantém esse estado.
- **Prioridade sugerida:** 4/5 para a correção de regras antes de considerar E2.1/G2 completos.
- **Correção recomendada:** integrar ao modelo de consumo de ações do turno (E2.6), validar que a ação Ataque anterior usou arma elegível e reiniciar o estado no avanço/fim do turno. Não criar persistência nem contador independente sem contrato.
- **Referência normativa:** [D&D 5e Basic Rules 2014 — Combat, Two-Weapon Fighting](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat), [Classes, Fighting Style: Two-Weapon Fighting](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes).
