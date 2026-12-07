# Identificadores do catálogo de magias

## Regra para novos registros

Cada magia em `assets/data/magias/magias-nivel-0.json` até `magias-nivel-9.json` deve ter `id` estável derivado **do nome original em inglês**, em `kebab-case`: letras minúsculas, sem acentos ou apóstrofos e com palavras separadas por hífen. Exemplos: `Bless` → `bless`, `Cure Wounds` → `cure-wounds`, `Tasha's Caustic Brew` → `tashas-caustic-brew`. Nunca derive o ID da tradução, do nível ou da posição no arquivo.

Catálogos de classe e subclasse também podem referenciar pelo ID inglês uma magia **ainda não cadastrada** nos arquivos de magia. A referência é válida e deve permanecer estável; a resolução retorna `null` até haver registro. Não criar magias fictícias apenas para preencher a referência. Conceder ou preparar automaticamente uma magia exige seu registro completo e a edição de regras verificada.

`nomeOriginal` guarda o nome inglês que fundamenta o ID. `nome` permanece como rótulo de exibição existente; não deve ser usado como chave. IDs devem ser únicos em todos os dez arquivos, mesmo entre níveis diferentes. Antes de incluir ou renomear uma magia, verifique duplicatas e referências existentes. Uma correção de nome exibido não altera o ID.

## Migração dos dados existentes

Em 2026-12-03, os 113 registros existentes receberam `id` e `nomeOriginal`. Os 42 truques já tinham IDs `cantrip_001` a `cantrip_042`; cada valor anterior foi preservado no próprio registro em `idLegado`. Esse campo é alias de compatibilidade, não um novo ID canônico. O mapeamento completo e reproduzível está no script `../scripts/atribuir-ids-magias.cjs`; o teste `../tests/magias-ids.test.cjs` verifica formato, unicidade e aliases. Os níveis 2–9 tinham apenas nomes traduzidos, portanto seus nomes ingleses constam explicitamente no mapeamento do script.

Não reescrever automaticamente os JSONs de personagens: magias já salvas podem conter `cantrip_*`, IDs próprios ou conteúdo personalizado. Ao implementar resolução de referências por ID, consultar primeiro `id` e depois `idLegado`; preservar o registro original do personagem e documentar qualquer migração de persistência antes de executá-la. A adição destes campos ao catálogo **não concede magias automaticamente** nem muda a busca atual por nome na interface.

## Resolução e cobertura (2026-12-03)

`js/modules/magias.js` agora oferece `resolverMagiaCatalogoPorId(magias, id)` para listas já carregadas e `buscarMagiaCatalogoPorId(id)` para consulta assíncrona dos arquivos. A resolução é exata: procura primeiro `id`, depois `idLegado`, retorna `null` para ausência e rejeita aliases ambíguos. A pesquisa do seletor também aceita um ID exato; a busca por nome continua funcionando. Esses caminhos não alteram o ID nem os metadados de uma magia já salva na ficha.

Auditoria das referências de `assets/data/classes/caracteristica_clerigo.json` contra os 113 registros disponíveis: lista-base **27/117** presentes; domínios Vida **3/10**, Luz **5/10**, Trapaça **4/10** e Guerra **3/10**. A resolução de IDs não equivale a cobertura de conteúdo ou edição: a concessão automática de magias do Clérigo 2024 permanece bloqueada até completar e validar o catálogo de magias correspondente. Não criar registros fictícios para preencher as ausências.

## Edições e fontes

O catálogo de magias preexistente ainda não foi migrado integralmente para as regras de 2024. Este trabalho acrescentou identificadores, sem alterar descrição, efeito, classe, nível ou edição de cada magia. O mesmo ID identifica o nome da magia, não certifica que seu conteúdo seja de 2024. Em migrações futuras, registrar edição e fonte oficial por registro e validar a regra específica antes de atualizar efeitos. Para conteúdo novo de 2024, consultar as [Basic Rules 2024](https://www.dndbeyond.com/sources/dnd/br-2024) e o [Player's Handbook 2024](./PlayersHandbook2024.pdf).
