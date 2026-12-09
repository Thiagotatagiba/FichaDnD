// Catálogo de manutenção do Guerreiro, Player's Handbook (2024).
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname, '..');
const recurso = (id, nome, nivel, descricao, refs = {}) => ({ id, nome, nivel, descricao, ...refs });

const classe = [
  recurso('fighting-style', 'Estilo de Luta', 1, 'Escolha um talento da categoria Estilo de Luta para o qual cumpra os pré-requisitos. Ao ganhar nível de Guerreiro, pode trocar o talento escolhido por outro Estilo de Luta.', { categoriaTalentoId: 'fighting-style' }),
  recurso('second-wind', 'Segundo Fôlego', 1, 'Com Ação Bônus, recupere 1d10 + nível de Guerreiro em PV. Recupera um uso gasto em Descanso Curto e todos em Descanso Longo. Os usos aumentam conforme a tabela da classe.', { usosPorNivel: { 1: 2, 4: 3, 10: 4 } }),
  recurso('weapon-mastery', 'Maestria em Armas', 1, 'Escolha três tipos de armas simples ou marciais para usar suas propriedades de Maestria. Ao concluir Descanso Longo, pode substituir uma escolha. O número de escolhas cresce conforme a tabela.', { usosPorNivel: { 1: 3, 4: 4, 10: 5, 16: 6 }, proficienciaArmasIds: ['simple-weapons', 'martial-weapons'] }),
  recurso('action-surge', 'Surto de Ação', 2, 'No seu turno, realiza uma ação adicional, exceto a ação Mágica. Recupera em Descanso Curto ou Longo. No nível 17, tem dois usos entre descansos, no máximo um por turno.', { usosPorNivel: { 2: 1, 17: 2 } }),
  recurso('tactical-mind', 'Mente Tática', 2, 'Após falhar em teste de atributo, pode gastar uso de Segundo Fôlego para somar 1d10 ao resultado. Se ainda falhar, não gasta o uso.'),
  recurso('fighter-subclass', 'Subclasse de Guerreiro', 3, 'Escolha um arquétipo do Player’s Handbook 2024. Características surgem nos níveis 3, 7, 10, 15 e 18.'),
  recurso('ability-score-improvement', 'Aumento no Valor de Atributo', 4, 'Recebe o talento Aumento no Valor de Atributo ou outro talento elegível; repete nos níveis 6, 8, 12, 14 e 16.', { talentoId: 'ability-score-improvement' }),
  recurso('extra-attack', 'Ataque Extra', 5, 'Ao realizar a ação Atacar, faça dois ataques em vez de um. Passa a três ataques no nível 11 e quatro no nível 20.', { ataquesPorNivel: { 5: 2, 11: 3, 20: 4 } }),
  recurso('tactical-shift', 'Mudança Tática', 5, 'Ao ativar Segundo Fôlego com Ação Bônus, pode mover-se até metade de seu deslocamento sem provocar Ataques de Oportunidade.'),
  recurso('indomitable', 'Indomável', 9, 'Ao falhar em uma salvaguarda, pode rerrolá-la somando seu nível de Guerreiro; deve usar o novo resultado. Um uso por Descanso Longo, dois no nível 13 e três no 17.', { usosPorNivel: { 9: 1, 13: 2, 17: 3 } }),
  recurso('tactical-master', 'Mestre Tático', 9, 'Ao atacar com arma cuja Maestria você usa, pode substituir a propriedade dessa arma por Empurrar, Debilitar ou Lentidão nesse ataque.', { maestriasIds: ['push', 'sap', 'slow'] }),
  recurso('studied-attacks', 'Ataques Estudados', 13, 'Após errar uma jogada de ataque contra criatura, tem Vantagem na próxima jogada de ataque contra ela antes do fim do próximo turno.'),
  recurso('epic-boon', 'Dádiva Épica', 19, 'Recebe um talento de Dádiva Épica ou outro talento para o qual cumpra os pré-requisitos.'),
];
const dadosManobras = [
  ['ambush', 'Emboscada', 'Acrescenta Dado de Superioridade a teste de Destreza (Furtividade) ou rolagem de Iniciativa.', { periciaId: 'stealth', atributoId: 'dexterity' }],
  ['bait-and-switch', 'Isca e Troca', 'Troca de lugar com aliado voluntário adjacente sem provocar Ataques de Oportunidade; aumenta CA de um dos dois com o dado até início do próximo turno.'],
  ['commanders-strike', 'Ataque do Comandante', 'Ao tomar a ação Atacar, substitui um ataque e usa Ação Bônus para ordenar a aliado que ataque com Reação, somando o dado ao dano se acertar.'],
  ['commanding-presence', 'Presença de Comando', 'Soma Dado de Superioridade a teste de Carisma (Intimidação, Atuação ou Persuasão).', { atributoId: 'charisma', periciasIds: ['intimidation', 'performance', 'persuasion'] }],
  ['disarming-attack', 'Ataque Desarmante', 'Após acertar ataque com arma, soma dado ao dano e força salvaguarda de Força para fazer o alvo largar objeto.', { salvaguardaId: 'strength' }],
  ['distracting-strike', 'Ataque Distrativo', 'Após acertar ataque com arma, soma dado ao dano e concede Vantagem ao próximo ataque de outro combatente contra esse alvo.'],
  ['evasive-footwork', 'Passos Evasivos', 'Com Ação Bônus, realiza Desengajar e soma Dado de Superioridade à CA até o início do próximo turno.'],
  ['feinting-attack', 'Ataque Fingido', 'Com Ação Bônus, obtém Vantagem no próximo ataque contra alvo próximo neste turno; se acertar, soma dado ao dano.'],
  ['goading-attack', 'Ataque Provocador', 'Após acertar ataque com arma, soma dado ao dano; alvo falha salvaguarda de Sabedoria e tem Desvantagem em ataques contra outros até fim do próximo turno.', { salvaguardaId: 'wisdom' }],
  ['lunging-attack', 'Ataque de Investida', 'Com Ação Bônus, realiza Disparada. Se mover ao menos 1,5 m em linha reta imediatamente antes de acertar um ataque corpo a corpo da ação Atacar neste turno, soma o dado ao dano.'],
  ['maneuvering-attack', 'Ataque de Manobra', 'Após acertar ataque com arma, soma dado ao dano e permite que aliado se mova com Reação sem provocar Ataque de Oportunidade do alvo.'],
  ['menacing-attack', 'Ataque Ameaçador', 'Após acertar ataque com arma, soma dado ao dano; alvo falha salvaguarda de Sabedoria e fica Amedrontado até fim do próximo turno.', { salvaguardaId: 'wisdom', condicaoId: 'frightened' }],
  ['parry', 'Aparar', 'Com Reação ao sofrer dano de ataque corpo a corpo, reduz o dano em Dado de Superioridade + modificador de Força ou Destreza à sua escolha.', { atributosIds: ['strength', 'dexterity'] }],
  ['precision-attack', 'Ataque Preciso', 'Após errar jogada de ataque, soma Dado de Superioridade ao resultado, potencialmente transformando o erro em acerto.'],
  ['pushing-attack', 'Ataque de Empurrão', 'Após acertar ataque com arma, soma dado ao dano; alvo de tamanho adequado falha salvaguarda de Força e é empurrado.', { salvaguardaId: 'strength' }],
  ['rally', 'Reagrupar', 'Com Ação Bônus, aliado a até 9 m que possa ver ou ouvir você recebe PV temporários iguais ao Dado de Superioridade + metade do nível de Guerreiro, arredondada para baixo.'],
  ['riposte', 'Ripostar', 'Com Reação após inimigo errar ataque corpo a corpo contra você, realiza ataque corpo a corpo e soma o dado ao dano se acertar.'],
  ['sweeping-attack', 'Ataque Giratório', 'Após acertar ataque corpo a corpo, causa dano igual ao Dado de Superioridade a outra criatura próxima ao alvo.'],
  ['tactical-assessment', 'Avaliação Tática', 'Soma Dado de Superioridade a teste de Inteligência (Investigação ou História) ou Sabedoria (Intuição).', { periciasIds: ['investigation', 'history', 'insight'] }],
  ['trip-attack', 'Ataque Derrubador', 'Após acertar ataque com arma, soma dado ao dano; alvo de tamanho adequado falha salvaguarda de Força e fica Caído.', { salvaguardaId: 'strength', condicaoId: 'prone' }],
];
const manobras = dadosManobras.map(([id, nome, descricao, refs = {}]) => ({ id, nomeOriginal: id.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join(' '), nome, descricao, ...refs }));
const cavaleiroMagias = [
  [3, 2, 3, [2]], [4, 2, 4, [3]], [5, 2, 4, [3]], [6, 2, 4, [3]],
  [7, 2, 5, [4, 2]], [8, 2, 6, [4, 2]], [9, 2, 6, [4, 2]],
  [10, 3, 7, [4, 3]], [11, 3, 8, [4, 3]], [12, 3, 8, [4, 3]],
  [13, 3, 9, [4, 3, 2]], [14, 3, 10, [4, 3, 2]], [15, 3, 10, [4, 3, 2]],
  [16, 3, 11, [4, 3, 3]], [17, 3, 11, [4, 3, 3]], [18, 3, 12, [4, 3, 3]],
  [19, 3, 12, [4, 3, 3, 1]], [20, 3, 13, [4, 3, 3, 1]],
].map(([nivel, truques, magiasPreparadas, espacos]) => ({ nivel, truques, magiasPreparadas, espacos }));
const subclasses = [
  {
    id: 'battle-master', nomeOriginal: 'Battle Master', nome: 'Mestre de Batalha',
    caracteristicas: [
      recurso('combat-superiority', 'Superioridade em Combate', 3, 'Aprende três manobras e recebe quatro Dados de Superioridade d8. Um dado gasto retorna em Descanso Curto ou Longo. Aprende mais duas manobras nos níveis 7, 10 e 15; recebe um dado adicional nos níveis 7 e 15. CD de manobras: 8 + Proficiência + Força ou Destreza. Dados tornam-se d10 no nível 10 e d12 no 18.', { manobrasConhecidasPorNivel: { 3: 3, 7: 5, 10: 7, 15: 9 }, dadosPorNivel: { 3: 4, 7: 5, 15: 6 }, tamanhoDadoPorNivel: { 3: 'd8', 10: 'd10', 18: 'd12' }, atributosCdIds: ['strength', 'dexterity'] }),
      recurso('student-of-war', 'Estudante da Guerra', 3, 'Adquire proficiência em uma ferramenta de artesão e uma perícia da lista de Guerreiro à sua escolha.', { ferramentaEscolha: 1, periciaEscolha: 1 }),
      recurso('know-your-enemy', 'Conheça seu Inimigo', 7, 'Com Ação Bônus, estuda criatura visível a até 9 m e descobre suas imunidades, resistências e vulnerabilidades. Um uso por Descanso Longo ou gaste Dado de Superioridade para usar novamente.'),
      recurso('improved-combat-superiority', 'Superioridade em Combate Aprimorada', 10, 'Seus Dados de Superioridade tornam-se d10.'),
      recurso('relentless', 'Implacável', 15, 'Uma vez por turno, usa uma manobra sem gastar Dado de Superioridade; nesse uso, rola d8.'),
      recurso('ultimate-combat-superiority', 'Superioridade em Combate Suprema', 18, 'Seus Dados de Superioridade tornam-se d12.'),
    ],
    manobras,
  },
  {
    id: 'champion', nomeOriginal: 'Champion', nome: 'Campeão',
    caracteristicas: [
      recurso('improved-critical', 'Crítico Aprimorado', 3, 'Ataques com armas e golpes desarmados causam Acerto Crítico em 19 ou 20 no d20.'),
      recurso('remarkable-athlete', 'Atleta Extraordinário', 3, 'Vantagem em Iniciativa e testes de Força (Atletismo). Após um Acerto Crítico, pode mover-se até metade do deslocamento sem provocar Ataques de Oportunidade.', { periciaId: 'athletics', atributoId: 'strength' }),
      recurso('additional-fighting-style', 'Estilo de Luta Adicional', 7, 'Recebe outro talento da categoria Estilo de Luta à sua escolha.', { categoriaTalentoId: 'fighting-style' }),
      recurso('heroic-warrior', 'Guerreiro Heroico', 10, 'Em combate, ao iniciar turno sem Inspiração Heroica, recebe Inspiração Heroica.'),
      recurso('superior-critical', 'Crítico Superior', 15, 'Ataques com armas e golpes desarmados causam Acerto Crítico em 18–20 no d20.'),
      recurso('survivor', 'Sobrevivente', 18, 'Vantagem em salvaguardas contra morte; resultados 18–20 contam como 20. No início de turno, se estiver Sangrando e com ao menos 1 PV, recupera 5 + modificador de Constituição em PV.', { atributoId: 'constitution', condicaoId: 'bloodied' }),
    ],
  },
  {
    id: 'eldritch-knight', nomeOriginal: 'Eldritch Knight', nome: 'Cavaleiro Arcano',
    caracteristicas: [
      recurso('spellcasting', 'Conjuração de Cavaleiro Arcano', 3, 'Conjura magias da lista de Mago usando Inteligência. Começa com dois truques e três magias preparadas de círculo 1; usa a tabela própria para progressão. Pode trocar uma magia preparada ao ganhar nível de Guerreiro. Usa Foco Arcano.', { atributoId: 'intelligence', listaMagiasId: 'wizard', focoItemExemploId: 'crystal' }),
      recurso('war-bond', 'Vínculo de Guerra', 3, 'Após ritual de 1 hora, vincula até duas armas. Não pode ser desarmado da arma vinculada enquanto não estiver Incapacitado e pode invocá-la para a mão com Ação Bônus se estiver no mesmo plano.', { condicaoId: 'incapacitated' }),
      recurso('war-magic', 'Magia de Guerra', 7, 'Ao tomar a ação Atacar, pode substituir um dos ataques pela conjuração de um truque de Mago com tempo de conjuração de uma ação.'),
      recurso('eldritch-strike', 'Golpe Sobrenatural', 10, 'Ao acertar criatura com ataque de arma, ela tem Desvantagem na próxima salvaguarda contra magia sua antes do fim de seu próximo turno.'),
      recurso('arcane-charge', 'Carga Arcana', 15, 'Ao usar Surto de Ação, pode teleportar-se até 9 m para espaço desocupado visível antes ou depois da ação adicional.'),
      recurso('improved-war-magic', 'Magia de Guerra Aprimorada', 18, 'Ao tomar a ação Atacar, pode substituir dois ataques por conjuração de magia de Mago de círculo 1 ou 2 com tempo de conjuração de uma ação.'),
    ],
    progressaoMagias: cavaleiroMagias,
  },
  {
    id: 'psi-warrior', nomeOriginal: 'Psi Warrior', nome: 'Guerreiro Psiônico',
    caracteristicas: [
      recurso('psionic-power', 'Poder Psiônico', 3, 'Recebe Dados de Energia Psiônica conforme tabela própria. Recupera um dado gasto em Descanso Curto e todos em Descanso Longo. Pode gastar dados em Campo Protetor, Golpe Psiônico e Movimento Telecinético.', { atributoId: 'intelligence' }),
      recurso('protective-field', 'Campo Protetor', 3, 'Com Reação, gaste dado para reduzir dano recebido por você ou criatura visível a até 9 m em dado + modificador de Inteligência (mínimo 1).', { atributoId: 'intelligence' }),
      recurso('psionic-strike', 'Golpe Psiônico', 3, 'Uma vez por turno, após acertar ataque com arma em alvo a até 9 m, gaste dado e cause dano adicional de força igual ao dado + modificador de Inteligência.', { atributoId: 'intelligence', tipoDanoId: 'force' }),
      recurso('telekinetic-movement', 'Movimento Telecinético', 3, 'Com ação Mágica, mova objeto solto até Grande ou criatura voluntária a até 9 m para espaço livre visível a até 9 m. Um uso por Descanso Curto ou Longo; pode gastar dado para restaurar o uso.'),
      recurso('telekinetic-adept', 'Adepto Telecinético', 7, 'Recebe Salto Psiônico e Impulso Telecinético.'),
      recurso('psi-powered-leap', 'Salto Psiônico', 7, 'Com Ação Bônus, ganha voo igual ao dobro do deslocamento até o fim do turno. Um uso por Descanso Curto ou Longo; pode gastar dado para restaurar o uso.'),
      recurso('telekinetic-thrust', 'Impulso Telecinético', 7, 'Ao causar dano com Golpe Psiônico, alvo falha salvaguarda de Força (CD 8 + Proficiência + Inteligência) e fica Caído ou é movido 3 m horizontalmente.', { atributoId: 'intelligence', salvaguardaId: 'strength', condicaoId: 'prone' }),
      recurso('guarded-mind', 'Mente Protegida', 10, 'Resistência a dano psíquico. Ao iniciar turno Enfeitiçado ou Amedrontado, pode gastar um dado para encerrar todos os efeitos que causam essas condições.', { tipoDanoId: 'psychic', condicoesIds: ['charmed', 'frightened'] }),
      recurso('bulwark-of-force', 'Baluarte de Força', 15, 'Com Ação Bônus, concede Meia Cobertura por 1 minuto a até modificador de Inteligência (mínimo uma) criaturas a até 9 m, até ficar Incapacitado. Um uso por Descanso Longo; pode gastar dado para restaurar o uso.', { atributoId: 'intelligence', condicaoId: 'incapacitated' }),
      recurso('telekinetic-master', 'Mestre Telecinético', 18, 'Mantém Telecinese preparada; conjura sem espaço nem componentes usando Inteligência. Enquanto mantém Concentração nela, pode atacar com arma como Ação Bônus em cada turno. Um uso por Descanso Longo; pode gastar dado para restaurar o uso.', { magiaId: 'telekinesis', atributoId: 'intelligence' }),
    ],
    dadosPsi: [{ nivel: 3, dado: 'd6', quantidade: 4 }, { nivel: 5, dado: 'd8', quantidade: 6 }, { nivel: 9, dado: 'd8', quantidade: 8 }, { nivel: 11, dado: 'd10', quantidade: 8 }, { nivel: 13, dado: 'd10', quantidade: 10 }, { nivel: 17, dado: 'd12', quantidade: 12 }],
  },
];
const marcos = {
  1: 'Estilo de Luta, Segundo Fôlego, Maestria em Armas', 2: 'Surto de Ação, Mente Tática', 3: 'Subclasse de Guerreiro',
  4: 'Aumento no Valor de Atributo', 5: 'Ataque Extra, Mudança Tática', 6: 'Aumento no Valor de Atributo',
  7: 'Característica de Subclasse', 8: 'Aumento no Valor de Atributo', 9: 'Indomável, Mestre Tático',
  10: 'Característica de Subclasse', 11: 'Dois Ataques Extras', 12: 'Aumento no Valor de Atributo',
  13: 'Indomável, Ataques Estudados', 14: 'Aumento no Valor de Atributo', 15: 'Característica de Subclasse',
  16: 'Aumento no Valor de Atributo', 17: 'Surto de Ação, Indomável', 18: 'Característica de Subclasse',
  19: 'Dádiva Épica', 20: 'Três Ataques Extras',
};
const todos = [...classe, ...subclasses.flatMap((s) => s.caracteristicas)];
const catalogo = {
  id: 'fighter', nomeOriginal: 'Fighter', nome: 'Guerreiro',
  descricao: 'Especialista em combate que domina armas, armaduras e técnicas para adaptar-se a diferentes desafios e funções no grupo.',
  sistema: 'dnd5e-2024', edicao: 2024,
  fonte: { livro: "Player's Handbook (2024)", referenciaOficial: 'https://www.dndbeyond.com/classes/2190879-fighter', subclasses: 'https://www.dndbeyond.com/posts/1746-2024-fighter-vs-2014-fighter-whats-new', tratamento: 'Paráfrases em português; IDs derivados de nomes originais ingleses.' },
  referencias: { atributosPrincipaisIds: ['strength', 'dexterity'], dadoVida: 'd10', salvaguardasIds: ['strength', 'constitution'], periciasEscolha: 2, periciasIds: ['acrobatics', 'animal-handling', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'], proficienciaArmasIds: ['simple-weapons', 'martial-weapons'], treinamentoArmaduraIds: ['light-armor', 'medium-armor', 'heavy-armor', 'shield'], equipamentoInicial: { opcaoA: [{ id: 'chain-mail', quantidade: 1 }, { id: 'greatsword', quantidade: 1 }, { id: 'flail', quantidade: 1 }, { id: 'javelin', quantidade: 8 }, { id: 'dungeoneers-pack', quantidade: 1 }, { id: 'gp', quantidade: 4 }], opcaoB: [{ id: 'studded-leather', quantidade: 1 }, { id: 'scimitar', quantidade: 1 }, { id: 'shortsword', quantidade: 1 }, { id: 'longbow', quantidade: 1 }, { id: 'arrow', quantidade: 20 }, { id: 'quiver', quantidade: 1 }, { id: 'dungeoneers-pack', quantidade: 1 }, { id: 'gp', quantidade: 11 }], opcaoC: [{ id: 'gp', quantidade: 155 }] } },
  multiclasse: { dadoVida: 'd10', proficienciaArmasIds: ['martial-weapons'], treinamentoArmaduraIds: ['light-armor', 'medium-armor', 'shield'], observacao: 'Na multiclasse, armadura pesada não é concedida por esta entrada.' },
  TP_Subclasse: '{Subclasse}', Car_Subclasse: 'Subclasse de Guerreiro',
  niveis: Array.from({ length: 20 }, (_, indice) => { const nivel = indice + 1; return { nivel: `${nivel}°`, proficiencia: `+${Math.floor((nivel - 1) / 4) + 2}`, caracteristicas: marcos[nivel], usosSegundoFolego: nivel >= 10 ? 4 : nivel >= 4 ? 3 : 2, maestriasArmas: nivel >= 16 ? 6 : nivel >= 10 ? 5 : nivel >= 4 ? 4 : 3, truques: '–', magias: [], caracteristicasIds: classe.filter((r) => r.nivel === nivel || (r.id === 'ability-score-improvement' && [6, 8, 12, 14, 16].includes(nivel)) || (r.id === 'indomitable' && [13, 17].includes(nivel)) || (r.id === 'action-surge' && nivel === 17) || (r.id === 'extra-attack' && [11, 20].includes(nivel))).map((r) => r.id) }; }),
  caracteristicasClasse: classe,
  subclasses: Object.fromEntries(subclasses.map((s) => [s.nome, { id: s.id, nomeOriginal: s.nomeOriginal, caracteristicas: s.caracteristicas, ...(s.manobras ? { manobras: s.manobras } : {}), ...(s.progressaoMagias ? { progressaoMagias: s.progressaoMagias } : {}), ...(s.dadosPsi ? { dadosPsi: s.dadosPsi } : {}), ...Object.fromEntries([3, 7, 10, 15, 18].map((nivel) => [nivel, { add: s.caracteristicas.filter((r) => r.nivel === nivel).map((r) => r.nome) }])) }])),
  descricoes: Object.fromEntries(todos.map((r) => [r.nome, r.descricao])),
  observacoes: ['O equipamento referencia IDs do catálogo atual, ainda marcado 2014. Este JSON não concede itens automaticamente nem migra atributos/preços de equipamento para 2024.', 'Magias do Cavaleiro Arcano usam a lista de Mago e IDs ingleses; o catálogo geral de magias ainda está incompleto.'],
};
fs.writeFileSync(path.join(raiz, 'assets/data/classes/caracteristica_guerreiro.json'), `${JSON.stringify(catalogo, null, 2)}\n`);
const legado = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/data/classes/guerreiro-2014.backup.json'), 'utf8'));
for (const rel of ['js/data/classes.js', 'assets/data/classes/classes-embutidas.js']) {
  const arquivo = path.join(raiz, rel);
  const atual = fs.readFileSync(arquivo, 'utf8');
  const marcador = '\nwindow.CLASSES_LEGADAS_2014 = ';
  const m = atual.indexOf(marcador);
  const bloco = m < 0 ? atual : atual.slice(0, m);
  const inicio = bloco.indexOf(',"guerreiro":{');
  const fim = bloco.indexOf(',"ladino":{', inicio);
  if (inicio < 0 || fim < 0) throw new Error(`Bloco Guerreiro ausente em ${rel}`);
  const legados = m < 0 ? {} : JSON.parse(atual.slice(m + marcador.length).replace(/;\s*$/, ''));
  legados.guerreiro = legado;
  fs.writeFileSync(arquivo, `${bloco.slice(0, inicio)},"guerreiro":${JSON.stringify(catalogo, null, 2)}\n${bloco.slice(fim)}${marcador}${JSON.stringify(legados)};\n`);
}
console.log('Guerreiro 2024 e cópias embutidas atualizados.');
