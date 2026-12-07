// Catálogo de manutenção do Feiticeiro do Player's Handbook (2024).
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.resolve(__dirname, '..');
const magia = require('../assets/data/classes/feiticeiro-magias-2024.json');
const habilidade = (id, nome, nivel, descricao, refs = {}) => ({ id, nome, nivel, descricao, ...refs });
const pontos = { '1': 2, '2': 3, '3': 5, '4': 6, '5': 7 };
const classe = [
  habilidade('spellcasting', 'Conjuração', 1, 'Use Carisma para as magias de Feiticeiro. Conhece quatro truques e prepara duas magias de círculo 1 no início. A tabela da classe aumenta esses totais. Ao ganhar um nível de Feiticeiro, pode trocar um truque e uma magia preparada por opções elegíveis da lista de Feiticeiro. Recupera espaços após Descanso Longo; pode usar Foco Arcano.', { atributoId: 'charisma', focoItemExemploId: 'crystal' }),
  habilidade('innate-sorcery', 'Feitiçaria Inata', 1, 'Com Ação Bônus, libera sua magia por 1 minuto: CD de suas magias de Feiticeiro aumenta em 1 e ataques com essas magias têm Vantagem. Dois usos por Descanso Longo.', { usos: 2, recuperacao: 'long-rest' }),
  habilidade('font-of-magic', 'Fonte de Magia', 2, 'Recebe Pontos de Feitiçaria iguais ao nível de Feiticeiro, recuperados em Descanso Longo. Sem ação, converte um espaço gasto em pontos iguais ao círculo; com Ação Bônus, gasta pontos para criar um espaço de até círculo 5. Espaços criados desaparecem no próximo Descanso Longo.', { custosEspacos: pontos }),
  habilidade('metamagic', 'Metamagia', 2, 'Escolha duas opções de Metamagia no nível 2, mais duas no nível 10 e mais duas no nível 17. Pode substituir uma opção conhecida ao ganhar nível de Feiticeiro. Em geral, apenas uma opção modifica cada conjuração, salvo exceções expressas.', { opcoesPorNivel: { '2': 2, '10': 4, '17': 6 } }),
  habilidade('sorcerer-subclass', 'Subclasse de Feiticeiro', 3, 'Escolha uma das quatro subclasses do Player’s Handbook 2024; suas características surgem nos níveis 3, 6, 14 e 18.'),
  habilidade('ability-score-improvement', 'Aumento no Valor de Atributo', 4, 'Recebe o talento Aumento no Valor de Atributo ou outro talento para o qual cumpra os pré-requisitos. Repete nos níveis 8, 12 e 16.', { talentoId: 'ability-score-improvement' }),
  habilidade('sorcerous-restoration', 'Restauração Feiticeira', 5, 'Ao concluir um Descanso Curto, recupera até metade do nível de Feiticeiro, arredondada para baixo, em Pontos de Feitiçaria gastos. Um uso por Descanso Longo.'),
  habilidade('sorcery-incarnate', 'Feitiçaria Encarnada', 7, 'Se não restam usos de Feitiçaria Inata, pode ativá-la gastando 2 Pontos de Feitiçaria. Enquanto ativa, pode aplicar até duas opções de Metamagia à mesma magia.'),
  habilidade('epic-boon', 'Dádiva Épica', 19, 'Recebe um talento de Dádiva Épica ou outro talento para o qual cumpra os pré-requisitos.'),
  habilidade('arcane-apotheosis', 'Apoteose Arcana', 20, 'Enquanto Feitiçaria Inata estiver ativa, uma opção de Metamagia usada em cada um de seus turnos não custa Pontos de Feitiçaria.'),
];
const metamagias = [
  habilidade('careful-spell', 'Magia Cuidadosa', 2, 'Gaste 1 ponto: até modificador de Carisma (mínimo uma) criaturas escolhidas têm sucesso automático na salvaguarda da magia e não recebem dano se o sucesso normalmente reduziria o dano pela metade.', { custoPontos: 1, atributoId: 'charisma' }),
  habilidade('distant-spell', 'Magia Distante', 2, 'Gaste 1 ponto: dobra alcance de uma magia com alcance mínimo de 1,5 m ou altera alcance Toque para 9 m.', { custoPontos: 1 }),
  habilidade('empowered-spell', 'Magia Potencializada', 2, 'Gaste 1 ponto: rerrole até modificador de Carisma (mínimo um) dados de dano da magia e use os novos resultados. Pode combinar com outra Metamagia.', { custoPontos: 1, atributoId: 'charisma', combinaComOutra: true }),
  habilidade('extended-spell', 'Magia Estendida', 2, 'Gaste 1 ponto: dobra duração de magia de pelo menos 1 minuto, até 24 horas. Se exigir Concentração, recebe Vantagem nas salvaguardas para mantê-la.', { custoPontos: 1 }),
  habilidade('heightened-spell', 'Magia Elevada', 2, 'Gaste 2 pontos: um alvo tem Desvantagem nas salvaguardas contra a magia.', { custoPontos: 2 }),
  habilidade('quickened-spell', 'Magia Acelerada', 2, 'Gaste 2 pontos: muda tempo de conjuração de Ação para Ação Bônus. Não pode ser usada se já conjurou magia de círculo 1+ no turno, nem conjurar tal magia depois no mesmo turno.', { custoPontos: 2 }),
  habilidade('seeking-spell', 'Magia Perseguidora', 2, 'Gaste 1 ponto após errar um ataque mágico: rerrole o d20 e use o novo resultado. Pode combinar com outra Metamagia.', { custoPontos: 1, combinaComOutra: true }),
  habilidade('subtle-spell', 'Magia Sutil', 2, 'Gaste 1 ponto: dispensa componentes verbais, somáticos e materiais, exceto materiais consumidos ou de custo especificado.', { custoPontos: 1 }),
  habilidade('transmuted-spell', 'Magia Transmutada', 2, 'Gaste 1 ponto: altere dano ácido, frio, fogo, elétrico, venenoso ou trovejante da magia para outro tipo dessa lista.', { custoPontos: 1, tiposDanoIds: ['acid', 'cold', 'fire', 'lightning', 'poison', 'thunder'] }),
  habilidade('twinned-spell', 'Magia Duplicada', 2, 'Gaste 1 ponto: se a magia pode atingir uma criatura adicional ao usar espaço de círculo superior, aumente seu círculo efetivo em 1 para esse fim.', { custoPontos: 1 }),
];
const subclasses = [
  {
    id: 'aberrant-sorcery', nomeOriginal: 'Aberrant Sorcery', nome: 'Feitiçaria Aberrante', aliasesLegados: ['Mente Aberrante'],
    magias: { 3: ['arms-of-hadar', 'calm-emotions', 'detect-thoughts', 'dissonant-whispers', 'mind-sliver'], 5: ['hunger-of-hadar', 'sending'], 7: ['evards-black-tentacles', 'summon-aberration'], 9: ['rarys-telepathic-bond', 'telekinesis'] },
    caracteristicas: [
      habilidade('psionic-spells', 'Magias Psiônicas', 3, 'Mantém sempre preparadas as magias da tabela desta subclasse; não contam no limite da classe.'),
      habilidade('telepathic-speech', 'Fala Telepática', 3, 'Com Ação Bônus, cria ligação telepática com criatura visível a até 9 m. Comunicam-se enquanto estiverem a até modificador de Carisma (mínimo 1) quilômetros; ambos precisam pensar em idioma compartilhado. Dura minutos iguais ao nível de Feiticeiro ou até criar outra ligação.', { atributoId: 'charisma' }),
      habilidade('psionic-sorcery', 'Feitiçaria Psiônica', 6, 'Pode conjurar magia de círculo 1+ da tabela Psiônica gastando espaço normal ou pontos de feitiçaria iguais ao círculo. Com pontos, dispensa componentes verbais e somáticos, e materiais não consumidos e sem custo especificado.'),
      habilidade('psychic-defenses', 'Defesas Psíquicas', 6, 'Resistência a dano psíquico e Vantagem em salvaguardas para evitar ou encerrar Enfeitiçado e Amedrontado.', { tipoDanoId: 'psychic', condicoesIds: ['charmed', 'frightened'] }),
      habilidade('revelation-in-flesh', 'Revelação na Carne', 14, 'Com Ação Bônus, gaste 1 ou mais pontos para ganhar um benefício por ponto durante 10 minutos: respirar e nadar sob água, voo com pairar, ver invisíveis a até 18 m sem cobertura total ou atravessar espaços de 2,5 cm e escapar de restrições comuns.'),
      habilidade('warping-implosion', 'Implosão Distorcedora', 18, 'Com ação Mágica, teleporte-se até 36 m. Criaturas a até 9 m do ponto de origem fazem salvaguarda de Força; na falha, sofrem 3d10 de dano de força e são puxadas para esse ponto; no sucesso, metade do dano. Um uso por Descanso Longo ou restaure o uso com 5 pontos.', { salvaguardaId: 'strength', tipoDanoId: 'force' }),
    ],
  },
  {
    id: 'clockwork-sorcery', nomeOriginal: 'Clockwork Sorcery', nome: 'Feitiçaria Mecânica', aliasesLegados: ['Alma Mecânica'],
    magias: { 3: ['aid', 'alarm', 'lesser-restoration', 'protection-from-evil-and-good'], 5: ['dispel-magic', 'protection-from-energy'], 7: ['freedom-of-movement', 'summon-construct'], 9: ['greater-restoration', 'wall-of-force'] },
    caracteristicas: [
      habilidade('clockwork-spells', 'Magias Mecânicas', 3, 'Mantém sempre preparadas as magias da tabela desta subclasse; não contam no limite da classe. Escolha uma manifestação de ordem ao conjurar magia de Feiticeiro.'),
      habilidade('restore-balance', 'Restaurar Equilíbrio', 3, 'Com Reação quando criatura visível a até 18 m for rolar d20 com Vantagem ou Desvantagem, ignore ambas para essa rolagem. Usos iguais ao modificador de Carisma (mínimo um), recuperados em Descanso Longo.', { atributoId: 'charisma' }),
      habilidade('bastion-of-law', 'Bastião da Lei', 6, 'Com ação Mágica, gaste de 1 a 5 pontos para proteger criatura visível a até 9 m com igual quantidade de d8. Ao sofrer dano, ela pode gastar dados para reduzir o dano pelo resultado. Dura até seu Descanso Longo ou nova aplicação.'),
      habilidade('trance-of-order', 'Transe da Ordem', 14, 'Com Ação Bônus, por 1 minuto ataques contra você não recebem Vantagem e resultados 9 ou menos nos seus Testes de d20 contam como 10. Um uso por Descanso Longo ou restaure o uso com 5 pontos.'),
      habilidade('clockwork-cavalcade', 'Cavalgada Mecânica', 18, 'Com ação Mágica, espíritos ocupam cubo de 9 m a partir de você: distribua até 100 PV de cura entre criaturas escolhidas, repare objetos inteiramente na área e encerre magias de círculo até 6 em criaturas/objetos escolhidos. Um uso por Descanso Longo ou restaure com 7 pontos.'),
    ],
  },
  {
    id: 'draconic-sorcery', nomeOriginal: 'Draconic Sorcery', nome: 'Feitiçaria Dracônica', aliasesLegados: ['Linhagem Dracônica', 'Dracônica'],
    magias: { 3: ['alter-self', 'chromatic-orb', 'command', 'dragons-breath'], 5: ['fear', 'fly'], 7: ['arcane-eye', 'charm-monster'], 9: ['legend-lore', 'summon-dragon'] },
    caracteristicas: [
      habilidade('draconic-resilience', 'Resiliência Dracônica', 3, 'PV máximos aumentam em 3, e mais 1 por nível posterior de Feiticeiro. Sem armadura, CA base é 10 + modificadores de Destreza e Carisma.', { atributosIds: ['dexterity', 'charisma'] }),
      habilidade('draconic-spells', 'Magias Dracônicas', 3, 'Mantém sempre preparadas as magias da tabela desta subclasse; não contam no limite da classe.'),
      habilidade('elemental-affinity', 'Afinidade Elemental', 6, 'Escolha ácido, frio, fogo, elétrico ou venenoso: ganha Resistência ao tipo e adiciona modificador de Carisma a uma rolagem de dano de cada magia sua desse tipo.', { atributoId: 'charisma', tiposDanoIds: ['acid', 'cold', 'fire', 'lightning', 'poison'] }),
      habilidade('dragon-wings', 'Asas de Dragão', 14, 'Com Ação Bônus, manifesta asas por 1 hora, ganhando voo de 18 m. Um uso por Descanso Longo; pode gastar 3 pontos para recuperar um uso.'),
      habilidade('dragon-companion', 'Companheiro Dracônico', 18, 'Pode conjurar Invocar Dragão sem componente material e uma vez por Descanso Longo sem espaço. Ao começar a conjuração, pode dispensar Concentração, reduzindo a duração dessa conjuração a 1 minuto.', { magiaId: 'summon-dragon' }),
    ],
  },
  {
    id: 'wild-magic-sorcery', nomeOriginal: 'Wild Magic Sorcery', nome: 'Feitiçaria Selvagem', aliasesLegados: ['Magia Selvagem', 'Feitiço Selvagem'],
    magias: {},
    caracteristicas: [
      habilidade('wild-magic-surge', 'Surto de Magia Selvagem', 3, 'Uma vez por turno, depois de conjurar magia de Feiticeiro com espaço, pode rolar d20. Em 20, role na tabela de Surtos de Magia Selvagem 2024. Os efeitos da tabela pertencem a esta edição.', { tabelaId: 'wild-magic-surge-2024' }),
      habilidade('tides-of-chaos', 'Marés do Caos', 3, 'Conceda a si mesmo Vantagem em um Teste de d20. Recupera o uso em Descanso Longo; antes disso, conjurar magia de Feiticeiro com espaço provoca automaticamente um Surto de Magia Selvagem e recupera o uso.'),
      habilidade('bend-luck', 'Dobrar a Sorte', 6, 'Com Reação quando criatura visível rola d20 para Teste de d20, gaste 1 ponto e role 1d4 para somar ou subtrair do resultado.', { custoPontos: 1 }),
      habilidade('controlled-chaos', 'Caos Controlado', 14, 'Ao rolar na tabela de Surtos de Magia Selvagem, role duas vezes e escolha qual resultado aplicar.'),
      habilidade('tamed-surge', 'Surto Domado', 18, 'Uma vez por Descanso Longo, escolha um resultado da tabela de Surtos de Magia Selvagem, exceto a última linha. Sub-rolagens exigidas pelo resultado ainda são aleatórias.', { tabelaId: 'wild-magic-surge-2024' }),
    ],
  },
];
const linhas = [
  [1, 'Conjuração, Feitiçaria Inata', 4, 2, [2]],
  [2, 'Fonte de Magia, Metamagia', 4, 4, [3]],
  [3, 'Subclasse de Feiticeiro', 4, 6, [4, 2]],
  [4, 'Aumento no Valor de Atributo', 5, 7, [4, 3]],
  [5, 'Restauração Feiticeira', 5, 9, [4, 3, 2]],
  [6, 'Característica de Subclasse', 5, 10, [4, 3, 3]],
  [7, 'Feitiçaria Encarnada', 5, 11, [4, 3, 3, 1]],
  [8, 'Aumento no Valor de Atributo', 5, 12, [4, 3, 3, 2]],
  [9, '—', 5, 14, [4, 3, 3, 3, 1]],
  [10, 'Metamagia', 6, 15, [4, 3, 3, 3, 2]],
  [11, '—', 6, 16, [4, 3, 3, 3, 2, 1]],
  [12, 'Aumento no Valor de Atributo', 6, 16, [4, 3, 3, 3, 2, 1]],
  [13, '—', 6, 17, [4, 3, 3, 3, 2, 1, 1]],
  [14, 'Característica de Subclasse', 6, 17, [4, 3, 3, 3, 2, 1, 1]],
  [15, '—', 6, 18, [4, 3, 3, 3, 2, 1, 1, 1]],
  [16, 'Aumento no Valor de Atributo', 6, 18, [4, 3, 3, 3, 2, 1, 1, 1]],
  [17, 'Metamagia', 6, 19, [4, 3, 3, 3, 2, 1, 1, 1, 1]],
  [18, 'Característica de Subclasse', 6, 20, [4, 3, 3, 3, 3, 1, 1, 1, 1]],
  [19, 'Dádiva Épica', 6, 21, [4, 3, 3, 3, 3, 2, 1, 1, 1]],
  [20, 'Apoteose Arcana', 6, 22, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
];
const surtos = [
  ['01-04', 'Por 1 minuto, role novamente na tabela no começo de cada turno; ignore este resultado nas novas rolagens.'],
  ['05-08', 'Criatura amistosa aparece em espaço livre a até 18 m, controlada pelo Mestre, e desaparece após 1 minuto.', { dado: '1d4', resultados: ['modron-duodrone', 'flumph', 'modron-monodrone', 'unicorn'] }],
  ['09-12', 'No começo de cada um de seus turnos durante 1 minuto, recupere 5 PV.'],
  ['13-16', 'Criaturas têm Desvantagem nas salvaguardas contra a próxima magia sua que exija salvaguarda dentro de 1 minuto.'],
  ['17-20', 'Role 1d8 para uma manifestação que dura 1 minuto, salvo indicação diferente.', { dado: '1d8', resultados: ['Música etérea audível a até 1,5 m.', 'Seu tamanho aumenta uma categoria.', 'Barba de penas até espirrar.', 'Precisa gritar para falar.', 'Borboletas ilusórias a até 3 m.', 'Olho na testa: Vantagem em Sabedoria (Percepção).', 'Bolhas rosadas ao falar.', 'Pele azul por 24 horas ou até Remover Maldição.'], periciaId: 'perception', atributoId: 'wisdom', magiaId: 'remove-curse' }],
  ['21-24', 'Por 1 minuto, suas magias que exigiriam Ação passam a exigir Ação Bônus.'],
  ['25-28', 'Vai ao Plano Astral até o fim do próximo turno e volta ao espaço anterior ou ao mais próximo desocupado.'],
  ['29-32', 'Na próxima magia sua que cause dano dentro de 1 minuto, use o valor máximo de cada dado de dano, sem rolar.'],
  ['33-36', 'Ganha Resistência a todos os danos por 1 minuto.'],
  ['37-40', 'Até o início do próximo turno, transforma-se em planta num vaso: fica Incapacitado e Vulnerável a todos os danos. Ao chegar a 0 PV, retorna à forma normal.', { condicaoId: 'incapacitated' }],
  ['41-44', 'Por 1 minuto, pode teleportar-se até 6 m com Ação Bônus em cada turno.'],
  ['45-48', 'Você e até três criaturas escolhidas a até 9 m ficam Invisíveis por 1 minuto; para cada criatura, termina ao atacar, causar dano ou conjurar.', { condicaoId: 'invisible' }],
  ['49-52', 'Escudo espectral concede +2 CA e imunidade a Mísseis Mágicos por 1 minuto.', { magiaId: 'magic-missile' }],
  ['53-56', 'Pode realizar uma Ação adicional neste turno.'],
  ['57-60', 'Conjura uma magia aleatória de 1d10; Concentração normalmente exigida não se aplica a este surto.', { dado: '1d10', magiasIds: ['confusion', 'fireball', 'fog-cloud', 'fly', 'grease', 'levitate', 'magic-missile', 'mirror-image', 'polymorph', 'see-invisibility'], observacao: 'Voar afeta criatura aleatória a até 18 m; Levitar e Metamorfosear afetam você; Mísseis Mágicos usa círculo 5; falhar na salvaguarda de Metamorfosear transforma você em cabra.' }],
  ['61-64', 'Por 1 minuto, objetos inflamáveis não mágicos tocados e não vestidos/carregados por outros pegam fogo e sofrem 1d4 de dano de fogo.', { tipoDanoId: 'fire' }],
  ['65-68', 'Se morrer dentro de 1 hora, revive imediatamente como pela magia Reencarnar.', { magiaId: 'reincarnate' }],
  ['69-72', 'Fica Amedrontado até o fim do próximo turno; o Mestre determina a fonte do medo.', { condicaoId: 'frightened' }],
  ['73-76', 'Teleporta-se até 18 m para espaço desocupado visível.'],
  ['77-80', 'Criatura aleatória a até 18 m fica Envenenada por 1d4 horas.', { condicaoId: 'poisoned' }],
  ['81-84', 'Emite luz plena em raio de 9 m por 1 minuto; criatura que termina o turno a até 1,5 m de você fica Cega até o fim do turno seguinte.', { condicaoId: 'blinded' }],
  ['85-88', 'Até três criaturas visíveis escolhidas a até 9 m sofrem 1d10 de dano necrótico cada; você recupera PV iguais ao dano necrótico total causado.', { tipoDanoId: 'necrotic' }],
  ['89-92', 'Até três criaturas visíveis escolhidas a até 9 m sofrem 4d10 de dano elétrico cada.', { tipoDanoId: 'lightning' }],
  ['93-96', 'Você e criaturas a até 9 m têm Vulnerabilidade a dano perfurante por 1 minuto.', { tipoDanoId: 'piercing' }],
  ['97-00', 'Role 1d6 para determinar o benefício.', { dado: '1d6', resultados: ['Você recupera 2d10 PV.', 'Aliado escolhido a até 90 m recupera 2d10 PV.', 'Você recupera seu espaço gasto de menor círculo.', 'Aliado escolhido a até 90 m recupera seu espaço gasto de menor círculo.', 'Você recupera todos os Pontos de Feitiçaria gastos.', 'Todos os efeitos do resultado 17-20 afetam você ao mesmo tempo.'] }],
].map(([faixa, descricao, detalhes = {}]) => ({ faixa, descricao, ...detalhes }));
const descricoes = Object.fromEntries([...classe, ...metamagias, ...subclasses.flatMap((s) => s.caracteristicas)].map((h) => [h.nome, h.descricao]));
const catalogo = {
  id: 'sorcerer', nomeOriginal: 'Sorcerer', nome: 'Feiticeiro', sistema: 'dnd5e-2024', edicao: 2024,
  fonte: { livro: "Player's Handbook (2024)", referenciaOficial: 'https://www.dndbeyond.com/classes/2190884-sorcerer', listaMagiasOficial: magia.fonte, tratamento: 'Paráfrases em português; IDs derivados dos nomes originais em inglês.' },
  referencias: { atributoPrincipalId: 'charisma', dadoVida: 'd6', salvaguardasIds: ['constitution', 'charisma'], periciasEscolha: 2, periciasIds: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'], proficienciaArmasIds: ['simple-weapons'], treinamentoArmaduraIds: [], equipamentoInicial: { opcaoA: [{ id: 'spear', quantidade: 1 }, { id: 'dagger', quantidade: 2 }, { id: 'crystal', quantidade: 1 }, { id: 'dungeoneers-pack', quantidade: 1 }, { id: 'gp', quantidade: 28 }], opcaoB: [{ id: 'gp', quantidade: 50 }] } },
  multiclasse: { dadoVida: 'd6', treinamentoArmaduraIds: [], observacao: 'Recebe as características de nível 1; espaços de magia seguem as regras de multiclasse.' },
  listaMagiasIds: magia.listas,
  TP_Subclasse: '{Subclasse}', Car_Subclasse: 'Subclasse de Feiticeiro',
  niveis: linhas.map(([nivel, caracteristicas, truques, magiasPreparadas, magias]) => ({ nivel: `${nivel}°`, proficiencia: `+${Math.floor((nivel - 1) / 4) + 2}`, caracteristicas, pontosFeiticaria: nivel === 1 ? 0 : nivel, truques, magiasPreparadas, magias, caracteristicasIds: classe.filter((h) => h.nivel === nivel || (h.id === 'ability-score-improvement' && [8, 12, 16].includes(nivel)) || (h.id === 'metamagic' && [10, 17].includes(nivel))).map((h) => h.id) })),
  caracteristicasClasse: classe,
  metamagias,
  tabelas: { 'wild-magic-surge-2024': { id: 'wild-magic-surge-2024', edicao: 2024, fonte: 'https://roll20.net/compendium/dnd5e/Subclasses:Wild%20Magic%20Sorcery?expansion=32231', dado: '1d100', resultados: surtos } },
  subclasses: Object.fromEntries(subclasses.map((s) => [s.nome, { id: s.id, nomeOriginal: s.nomeOriginal, aliasesLegados: s.aliasesLegados, magiasSubclasseIds: s.magias, caracteristicas: s.caracteristicas, ...Object.fromEntries([3, 6, 14, 18].map((nivel) => [nivel, { add: s.caracteristicas.filter((h) => h.nivel === nivel).map((h) => h.nome) }])) }])),
  descricoes,
  observacoes: ['Os IDs de magias ainda não catalogadas são referências futuras; nenhuma magia é concedida automaticamente por este JSON.', 'A tabela de Surtos de Magia Selvagem 2024 está em tabelas e não substitui a versão 2014.', 'Os IDs do equipamento inicial apontam para o catálogo atual de itens, ainda marcado como 2014; seus atributos e preços não foram migrados para 2024 nem são concedidos automaticamente por este JSON.'],
};

const destino = path.join(raiz, 'assets/data/classes/caracteristica_feiticeiro.json');
fs.writeFileSync(destino, `${JSON.stringify(catalogo, null, 2)}\n`);
const legado = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/data/classes/feiticeiro-2014.backup.json'), 'utf8'));
for (const relativo of ['js/data/classes.js', 'assets/data/classes/classes-embutidas.js']) {
  const arquivo = path.join(raiz, relativo);
  const atual = fs.readFileSync(arquivo, 'utf8');
  const marcador = '\nwindow.CLASSES_LEGADAS_2014 = ';
  const indiceMarcador = atual.indexOf(marcador);
  const bloco = indiceMarcador < 0 ? atual : atual.slice(0, indiceMarcador);
  const inicio = bloco.indexOf(',"feiticeiro":{');
  const fim = bloco.indexOf(',"guerreiro":{', inicio);
  if (inicio < 0 || fim < 0) throw new Error(`Bloco do Feiticeiro ausente: ${relativo}`);
  const legados = indiceMarcador < 0 ? {} : JSON.parse(atual.slice(indiceMarcador + marcador.length).replace(/;\s*$/, ''));
  legados.feiticeiro = legado;
  const atualizado = `${bloco.slice(0, inicio)},"feiticeiro":${JSON.stringify(catalogo, null, 2)}\n${bloco.slice(fim)}`;
  fs.writeFileSync(arquivo, `${atualizado}${marcador}${JSON.stringify(legados)};\n`);
}
console.log(destino);
