# Símbolos Sagrados — padrão e lista para expansão

## Item padrão

`holy-symbol` é o item genérico "Holy Symbol" / "Símbolo Sagrado (genérico)" em `../assets/data/itens/outros/focos-conjuracao.json`. O conceito existe nas regras de 2014 e 2024; o registro declara ambas as edições e as duas fontes. Seu custo e peso ficam `null`, pois variam conforme a forma escolhida. Ao criar **um novo Clérigo 2024**, a ficha adiciona uma instância desse item ao inventário. A pessoa pode editar/remover a instância e depois escolher uma forma específica; fichas antigas ou importadas não são alteradas. `holy-symbol` é ID de catálogo, não ID de instância do personagem.

## Formas oficiais para uma futura escolha

A tabela de equipamentos das [Basic Rules 2024](https://www.dndbeyond.com/sources/dnd/br-2024/equipment) apresenta três formas de Símbolo Sagrado:

| Forma (inglês) | Nome sugerido | Uso indicado | Custo | Peso |
| --- | --- | --- | --- | --- |
| Amulet | Amuleto | Vestido ou segurado | 5 PO | 1 lb. (0,5 kg) |
| Emblem | Emblema | Em tecido ou escudo | 5 PO | Não especificado |
| Reliquary | Relicário | Segurado | 5 PO | 2 lb. (1 kg) |

O catálogo legado de focos já contém `amulet`, `emblem` e `reliquary` como registros de 2014. Antes de oferecer essas formas automaticamente ao Clérigo 2024, confirmar metadados e apresentação por edição, sem duplicar IDs canônicos.

## Motivos para uma expansão temática

Se a intenção for cadastrar a **imagem religiosa** do símbolo, além da forma física, esta é uma seleção inicial representativa dos quatro domínios do Clérigo, **não um ranking de popularidade**. Os motivos e associações abaixo constam da tabela de divindades dos [Basic Rules 2014](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/appendix-b-gods-of-the-multiverse); não são novas regras de 2024.

| Divindade | Motivo resumido | Domínio associado na fonte |
| --- | --- | --- |
| Lathander | Estrada rumo ao nascer do sol | Vida, Luz |
| Selûne | Olhos circundados por sete estrelas | Vida |
| Mask | Máscara negra | Trapaça |
| Tymora | Moeda com a face para cima | Trapaça |
| Tempus | Espada flamejante erguida | Guerra |
| Tyr | Balança apoiada sobre um martelo de guerra | Guerra |

Forma física e motivo religioso são escolhas distintas: por exemplo, um amuleto pode trazer o símbolo de Lathander. Não transformar automaticamente uma divindade em item nem presumir a religião do personagem.
