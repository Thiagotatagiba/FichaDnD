// Fonte de manutenção do catálogo do Clérigo 2024. Execute com Node para regenerar o JSON.
const fs = require('node:fs');
const path = require('node:path');

const destino = path.resolve(__dirname, '../assets/data/classes/caracteristica_clerigo.json');
const habilidade = (id, nome, nivel, descricao, referencias = {}) => ({ id, nome, nivel, descricao, ...referencias });
const classe = [
  habilidade('spellcasting', 'Conjuração', 1, 'Você conjura magias de Clérigo usando Sabedoria. Conhece três truques no nível 1; aprende mais um nos níveis 4 e 10. Prepara quatro magias de círculo 1 no início e segue a coluna de magias preparadas da progressão. Pode trocar a lista após um Descanso Longo, dentro dos círculos para os quais possui espaços. Recupera espaços em Descanso Longo e pode usar um Símbolo Sagrado como foco.', { atributoId: 'wisdom', focoId: 'holy-symbol' }),
  habilidade('divine-order', 'Ordem Divina', 1, 'Escolha Protetor ou Taumaturgo. Protetor concede proficiência com armas marciais e treinamento em armaduras pesadas. Taumaturgo concede um truque adicional de Clérigo e adiciona o modificador de Sabedoria (mínimo +1) a testes de Inteligência de Arcanismo ou Religião.', { escolhas: [{ id: 'protector', nome: 'Protetor', proficienciaArmasIds: ['martial-weapons'], treinamentoArmaduraIds: ['heavy-armor'] }, { id: 'thaumaturge', nome: 'Taumaturgo', periciasIds: ['arcana', 'religion'], atributoId: 'wisdom' }] }),
  habilidade('channel-divinity', 'Canalizar Divindade', 2, 'Você dispõe inicialmente de dois usos. Recupera um uso gasto em Descanso Curto e todos em Descanso Longo; passa a três usos no nível 6 e quatro no nível 18. A CD dos efeitos é a CD das suas magias de Clérigo. Pode escolher Faísca Divina ou Expulsar Mortos-Vivos, além dos efeitos concedidos por domínio.', { usosPorNivel: { '2': 2, '6': 3, '18': 4 }, recuperacao: { descansoCurto: 1, descansoLongo: 'todos' } }),
  habilidade('divine-spark', 'Faísca Divina', 2, 'Com uma ação Mágica e um Símbolo Sagrado, escolha outra criatura visível a até 9 m. Role 1d8 + modificador de Sabedoria: cure esse total ou force uma salvaguarda de Constituição. O dano necrótico ou radiante escolhido é integral na falha e metade no sucesso. Os dados aumentam para 2d8 no nível 7, 3d8 no 13 e 4d8 no 18.', { focoId: 'holy-symbol', atributoId: 'wisdom', salvaguardaId: 'constitution', tiposDanoIds: ['necrotic', 'radiant'] }),
  habilidade('turn-undead', 'Expulsar Mortos-Vivos', 2, 'Com uma ação Mágica e um Símbolo Sagrado, mortos-vivos escolhidos a até 9 m fazem salvaguarda de Sabedoria. Na falha, ficam Amedrontados e Incapacitados por até 1 minuto e tentam se afastar. O efeito termina na criatura se ela sofrer dano, se você ficar Incapacitado ou morrer.', { focoId: 'holy-symbol', salvaguardaId: 'wisdom', condicoesIds: ['frightened', 'incapacitated'] }),
  habilidade('cleric-subclass', 'Domínio Divino', 3, 'Escolha um dos quatro domínios de 2024: Vida, Luz, Trapaça ou Guerra. Suas características são adquiridas nos níveis indicados pelo domínio.'),
  habilidade('ability-score-improvement', 'Incremento no Valor de Habilidade', 4, 'Adquira o talento Incremento no Valor de Habilidade ou outro talento para o qual cumpra os pré-requisitos. Esta característica retorna nos níveis 8, 12 e 16.', { talentoId: 'ability-score-improvement' }),
  habilidade('sear-undead', 'Cauterizar Mortos-Vivos', 5, 'Ao usar Expulsar Mortos-Vivos, role um número de d8 igual ao modificador de Sabedoria (mínimo 1d8). Cada morto-vivo que falhar na salvaguarda sofre dano radiante igual à soma, sem encerrar a expulsão.', { atributoId: 'wisdom', tipoDanoId: 'radiant' }),
  habilidade('blessed-strikes', 'Golpes Abençoados', 7, 'Escolha Golpe Divino ou Conjuração Potente. Golpe Divino acrescenta 1d8 de dano necrótico ou radiante a um ataque com arma que acerte, uma vez em cada um dos seus turnos. Conjuração Potente adiciona seu modificador de Sabedoria ao dano de truques de Clérigo.', { atributoId: 'wisdom', escolhasIds: ['divine-strike', 'potent-spellcasting'], tiposDanoIds: ['necrotic', 'radiant'] }),
  habilidade('divine-intervention', 'Intervenção Divina', 10, 'Com uma ação Mágica, conjure uma magia de Clérigo de círculo 5 ou menor que não exija Reação, sem gastar espaço ou componentes materiais. Volta a ficar disponível após Descanso Longo.'),
  habilidade('improved-blessed-strikes', 'Golpes Abençoados Aprimorados', 14, 'A opção escolhida no nível 7 melhora. Golpe Divino passa a causar 2d8 extras. Conjuração Potente permite conceder a você ou a outra criatura a até 18 m PV temporários iguais a duas vezes seu modificador de Sabedoria quando seu truque de Clérigo causa dano.', { atributoId: 'wisdom' }),
  habilidade('epic-boon', 'Dádiva Épica', 19, 'Adquira um talento de Dádiva Épica ou outro talento para o qual cumpra os pré-requisitos.', { categoriaTalentoId: 'epic-boon' }),
  habilidade('greater-divine-intervention', 'Intervenção Divina Maior', 20, 'Ao usar Intervenção Divina, você pode escolher Desejo. Nesse caso, só pode usar Intervenção Divina novamente após 2d4 Descansos Longos.', { magiaId: 'wish' }),
];

const dominios = [
  {
    id: 'life-domain', nomeOriginal: 'Life Domain', nome: 'Domínio da Vida',
    magias: { 3: ['aid', 'bless', 'cure-wounds', 'lesser-restoration'], 5: ['mass-healing-word', 'revivify'], 7: ['aura-of-life', 'death-ward'], 9: ['greater-restoration', 'mass-cure-wounds'] },
    caracteristicas: [
      habilidade('disciple-of-life', 'Discípulo da Vida', 3, 'Quando uma magia conjurada com espaço restaura PV, o alvo recupera PV adicionais no turno da conjuração iguais a 2 + círculo do espaço usado.'),
      habilidade('life-domain-spells', 'Magias do Domínio da Vida', 3, 'As magias listadas para cada nível de Clérigo ficam sempre preparadas e não contam no limite normal de magias preparadas.'),
      habilidade('preserve-life', 'Preservar Vida', 3, 'Com uma ação Mágica, um Símbolo Sagrado e um uso de Canalizar Divindade, distribua até cinco vezes seu nível de Clérigo em PV entre criaturas Feridas a até 9 m, inclusive você. Nenhuma delas pode ser curada acima da metade dos PV máximos por este efeito.', { focoId: 'holy-symbol', condicaoId: 'bloodied' }),
      habilidade('blessed-healer', 'Curandeiro Abençoado', 6, 'Após conjurar com espaço uma magia que restaure PV de outra criatura, você recupera PV iguais a 2 + círculo do espaço usado.'),
      habilidade('supreme-healing', 'Cura Suprema', 17, 'Ao rolar dados para restaurar PV por magia ou Canalizar Divindade, use o valor máximo de cada dado em vez de rolar.'),
    ],
  },
  {
    id: 'light-domain', nomeOriginal: 'Light Domain', nome: 'Domínio da Luz',
    magias: { 3: ['burning-hands', 'faerie-fire', 'scorching-ray', 'see-invisibility'], 5: ['daylight', 'fireball'], 7: ['arcane-eye', 'wall-of-fire'], 9: ['flame-strike', 'scrying'] },
    caracteristicas: [
      habilidade('light-domain-spells', 'Magias do Domínio da Luz', 3, 'As magias listadas para cada nível de Clérigo ficam sempre preparadas e não contam no limite normal de magias preparadas.'),
      habilidade('radiance-of-the-dawn', 'Resplendor da Aurora', 3, 'Com ação Mágica, Símbolo Sagrado e um uso de Canalizar Divindade, dissipe escuridão mágica em uma emanação de 9 m. Criaturas escolhidas na área fazem salvaguarda de Constituição; sofrem 2d10 + nível de Clérigo de dano radiante na falha, ou metade no sucesso.', { focoId: 'holy-symbol', salvaguardaId: 'constitution', tipoDanoId: 'radiant' }),
      habilidade('warding-flare', 'Clarão Protetor', 3, 'Com Reação, imponha Desvantagem à jogada de ataque de uma criatura visível a até 9 m. Usos iguais ao modificador de Sabedoria (mínimo um), recuperados em Descanso Longo.', { atributoId: 'wisdom' }),
      habilidade('improved-warding-flare', 'Clarão Protetor Aprimorado', 6, 'Recupere todos os usos de Clarão Protetor também em Descanso Curto. Sempre que o usar, o alvo do ataque pode ganhar PV temporários iguais a 2d6 + seu modificador de Sabedoria.', { atributoId: 'wisdom' }),
      habilidade('corona-of-light', 'Coroa de Luz', 17, 'Com uma ação Mágica, emita luz plena em 18 m e penumbra por mais 9 m durante 1 minuto, até dispensar. Inimigos na luz plena têm Desvantagem em salvaguardas contra Resplendor da Aurora e magias que causem dano de fogo ou radiante. Usos iguais ao modificador de Sabedoria (mínimo um), recuperados em Descanso Longo.', { atributoId: 'wisdom', tiposDanoIds: ['fire', 'radiant'] }),
    ],
  },
  {
    id: 'trickery-domain', nomeOriginal: 'Trickery Domain', nome: 'Domínio da Trapaça', aliasesLegados: ['Domínio da Enganação'],
    magias: { 3: ['charm-person', 'disguise-self', 'invisibility', 'pass-without-trace'], 5: ['hypnotic-pattern', 'nondetection'], 7: ['confusion', 'dimension-door'], 9: ['dominate-person', 'modify-memory'] },
    caracteristicas: [
      habilidade('blessing-of-the-trickster', 'Bênção do Trapaceiro', 3, 'Com uma ação Mágica, conceda a você ou a uma criatura voluntária a até 9 m Vantagem em testes de Destreza (Furtividade). A bênção dura até seu próximo Descanso Longo ou até você usá-la novamente.', { periciaId: 'stealth', atributoId: 'dexterity' }),
      habilidade('invoke-duplicity', 'Invocar Duplicidade', 3, 'Com Ação Bônus e um uso de Canalizar Divindade, crie uma ilusão visual sua em espaço desocupado visível a até 9 m. Ela dura até 1 minuto e termina se você a dispensar ou ficar Incapacitado. Você pode conjurar como se estivesse no espaço da ilusão, usando seus próprios sentidos. Se ambos estiverem a até 1,5 m de uma criatura que vê a ilusão, você tem Vantagem nos ataques contra ela. Com Ação Bônus, mova a ilusão até 9 m para um espaço desocupado visível a até 36 m de você.', { condicaoId: 'incapacitated' }),
      habilidade('trickery-domain-spells', 'Magias do Domínio da Trapaça', 3, 'As magias listadas para cada nível de Clérigo ficam sempre preparadas e não contam no limite normal de magias preparadas.'),
      habilidade('tricksters-transposition', 'Transposição do Trapaceiro', 6, 'Ao usar a Ação Bônus para criar ou mover sua ilusão de Invocar Duplicidade, você pode trocar de lugar com ela por teletransporte.'),
      habilidade('improved-duplicity', 'Duplicidade Aprimorada', 17, 'Você e aliados têm Vantagem nos ataques contra criaturas a até 1,5 m da ilusão. Quando a ilusão termina, você ou uma criatura escolhida a até 1,5 m dela recupera PV iguais ao seu nível de Clérigo.'),
    ],
  },
  {
    id: 'war-domain', nomeOriginal: 'War Domain', nome: 'Domínio da Guerra',
    magias: { 3: ['guiding-bolt', 'magic-weapon', 'shield-of-faith', 'spiritual-weapon'], 5: ['crusaders-mantle', 'spirit-guardians'], 7: ['fire-shield', 'freedom-of-movement'], 9: ['hold-monster', 'steel-wind-strike'] },
    caracteristicas: [
      habilidade('guided-strike', 'Golpe Guiado', 3, 'Quando você ou uma criatura a até 9 m errar uma jogada de ataque, gaste um uso de Canalizar Divindade para adicionar +10 à jogada, possivelmente transformando-a em acerto. Se beneficiar o ataque de outra criatura, use sua Reação.'),
      habilidade('war-domain-spells', 'Magias do Domínio da Guerra', 3, 'As magias listadas para cada nível de Clérigo ficam sempre preparadas e não contam no limite normal de magias preparadas.'),
      habilidade('war-priest', 'Sacerdote de Guerra', 3, 'Com Ação Bônus, faça um ataque com arma ou Desarmado. Usos iguais ao modificador de Sabedoria (mínimo um); recupere todos em Descanso Curto ou Longo.', { atributoId: 'wisdom' }),
      habilidade('war-gods-blessing', 'Bênção do Deus da Guerra', 6, 'Gaste um uso de Canalizar Divindade para conjurar Escudo da Fé ou Arma Espiritual sem gastar espaço. A magia não exige Concentração e dura 1 minuto; termina antes se você a conjurar novamente, ficar Incapacitado ou morrer.', { magiasIds: ['shield-of-faith', 'spiritual-weapon'], condicaoId: 'incapacitated' }),
      habilidade('avatar-of-battle', 'Avatar da Batalha', 17, 'Você tem Resistência a dano contundente, perfurante e cortante.', { tiposDanoIds: ['bludgeoning', 'piercing', 'slashing'] }),
    ],
  },
];

const linhas = [
  [1, 'Conjuração, Ordem Divina', 3, 4, 0, [2]],
  [2, 'Canalizar Divindade, Faísca Divina, Expulsar Mortos-Vivos', 3, 5, 2, [3]],
  [3, 'Domínio Divino', 3, 6, 2, [4, 2]],
  [4, 'Incremento no Valor de Habilidade', 4, 7, 2, [4, 3]],
  [5, 'Cauterizar Mortos-Vivos', 4, 9, 2, [4, 3, 2]],
  [6, '', 4, 10, 3, [4, 3, 3]],
  [7, 'Golpes Abençoados', 4, 11, 3, [4, 3, 3, 1]],
  [8, 'Incremento no Valor de Habilidade', 4, 12, 3, [4, 3, 3, 2]],
  [9, '', 4, 14, 3, [4, 3, 3, 3, 1]],
  [10, 'Intervenção Divina', 5, 15, 3, [4, 3, 3, 3, 2]],
  [11, '', 5, 16, 3, [4, 3, 3, 3, 2, 1]],
  [12, 'Incremento no Valor de Habilidade', 5, 16, 3, [4, 3, 3, 3, 2, 1]],
  [13, '', 5, 17, 3, [4, 3, 3, 3, 2, 1, 1]],
  [14, 'Golpes Abençoados Aprimorados', 5, 17, 3, [4, 3, 3, 3, 2, 1, 1]],
  [15, '', 5, 18, 3, [4, 3, 3, 3, 2, 1, 1, 1]],
  [16, 'Incremento no Valor de Habilidade', 5, 18, 3, [4, 3, 3, 3, 2, 1, 1, 1]],
  [17, '', 5, 19, 3, [4, 3, 3, 3, 2, 1, 1, 1, 1]],
  [18, '', 5, 20, 4, [4, 3, 3, 3, 3, 1, 1, 1, 1]],
  [19, 'Dádiva Épica', 5, 21, 4, [4, 3, 3, 3, 3, 2, 1, 1, 1]],
  [20, 'Intervenção Divina Maior', 5, 22, 4, [4, 3, 3, 3, 3, 2, 2, 1, 1]],
];

// Lista de magias do Clérigo no PHB 2024 (PDF, páginas 70–72).
// IDs em inglês; o catálogo de magias existente ainda precisa de mapeamento estável.
const listaMagiasIds = {
  0: ['guidance', 'light', 'mending', 'resistance', 'sacred-flame', 'spare-the-dying', 'thaumaturgy', 'toll-the-dead', 'word-of-radiance'],
  1: ['bane', 'bless', 'command', 'create-or-destroy-water', 'cure-wounds', 'detect-evil-and-good', 'detect-magic', 'detect-poison-and-disease', 'guiding-bolt', 'healing-word', 'inflict-wounds', 'protection-from-evil-and-good', 'purify-food-and-drink', 'sanctuary', 'shield-of-faith'],
  2: ['aid', 'augury', 'blindness-deafness', 'calm-emotions', 'continual-flame', 'enhance-ability', 'find-traps', 'gentle-repose', 'hold-person', 'lesser-restoration', 'locate-object', 'prayer-of-healing', 'protection-from-poison', 'silence', 'spiritual-weapon', 'warding-bond', 'zone-of-truth'],
  3: ['animate-dead', 'aura-of-vitality', 'beacon-of-hope', 'bestow-curse', 'clairvoyance', 'create-food-and-water', 'daylight', 'dispel-magic', 'feign-death', 'glyph-of-warding', 'magic-circle', 'mass-healing-word', 'meld-into-stone', 'protection-from-energy', 'remove-curse', 'revivify', 'sending', 'speak-with-dead', 'spirit-guardians', 'tongues', 'water-walk'],
  4: ['aura-of-life', 'aura-of-purity', 'banishment', 'control-water', 'death-ward', 'divination', 'freedom-of-movement', 'guardian-of-faith', 'locate-creature', 'stone-shape'],
  5: ['circle-of-power', 'commune', 'contagion', 'dispel-evil-and-good', 'flame-strike', 'geas', 'greater-restoration', 'hallow', 'insect-plague', 'legend-lore', 'mass-cure-wounds', 'planar-binding', 'raise-dead', 'scrying', 'summon-celestial'],
  6: ['blade-barrier', 'create-undead', 'find-the-path', 'forbiddance', 'harm', 'heal', 'heroes-feast', 'planar-ally', 'sunbeam', 'true-seeing', 'word-of-recall'],
  7: ['conjure-celestial', 'divine-word', 'etherealness', 'fire-storm', 'plane-shift', 'power-word-fortify', 'regenerate', 'resurrection', 'symbol'],
  8: ['antimagic-field', 'control-weather', 'earthquake', 'holy-aura', 'sunburst'],
  9: ['astral-projection', 'gate', 'mass-heal', 'power-word-heal', 'true-resurrection'],
};

const descricoes = Object.fromEntries([...classe, ...dominios.flatMap((d) => d.caracteristicas)].map((h) => [h.nome, h.descricao]));
for (const dominio of dominios) {
  descricoes[dominio.nome] = `Domínio divino de 2024: ${dominio.nomeOriginal}. Características nos níveis 3, 6 e 17.`;
}
const catalogo = {
  id: 'cleric', nomeOriginal: 'Cleric', nome: 'Clérigo', sistema: 'dnd5e-2024', edicao: 2024,
  fonte: { livro: "Player's Handbook (2024)", arquivo: 'docs/PlayersHandbook2024.pdf', paginasPdf: [68, 69, 70, 71, 72, 73, 74, 75, 76], referenciaOficial: 'https://www.dndbeyond.com/classes/2190877-cleric', tratamento: 'Resumos de regras em português; nomes originais e IDs preservados separadamente.' },
  referencias: { atributoPrincipalId: 'wisdom', dadoVida: 'd8', salvaguardasIds: ['wisdom', 'charisma'], periciasEscolha: 2, periciasIds: ['history', 'insight', 'medicine', 'persuasion', 'religion'], proficienciaArmasIds: ['simple-weapons'], treinamentoArmaduraIds: ['light-armor', 'medium-armor', 'shield'], equipamentoInicial: { opcaoA: [{ id: 'chain-shirt', quantidade: 1 }, { id: 'shield', quantidade: 1 }, { id: 'mace', quantidade: 1 }, { id: 'holy-symbol', quantidade: 1 }, { id: 'priests-pack', quantidade: 1 }, { id: 'gp', quantidade: 7 }], opcaoB: [{ id: 'gp', quantidade: 110 }] } },
  multiclasse: { dadoVida: 'd8', treinamentoArmaduraIds: ['light-armor', 'medium-armor', 'shield'], observacao: 'Ao entrar por multiclasse, recebe as características do nível 1; os espaços de magia seguem as regras de multiclasse.' },
  listaMagiasIds,
  TP_Subclasse: 'Domínio Divino', Car_Subclasse: 'Característica de Domínio',
  niveis: linhas.map(([nivel, caracteristicas, truques, magiasPreparadas, usosCanalizarDivindade, magias]) => ({ nivel: `${nivel}°`, proficiencia: `+${Math.floor((nivel - 1) / 4) + 2}`, caracteristicas, truques, magiasPreparadas, usosCanalizarDivindade, magias, caracteristicasIds: classe.filter((h) => h.nivel === nivel || (h.id === 'ability-score-improvement' && [8, 12, 16].includes(nivel))).map((h) => h.id) })),
  caracteristicasClasse: classe,
  subclasses: Object.fromEntries(dominios.map((d) => [d.nome, { id: d.id, nomeOriginal: d.nomeOriginal, ...(d.aliasesLegados ? { aliasesLegados: d.aliasesLegados } : {}), magiasDominioIds: d.magias, caracteristicas: d.caracteristicas, ...Object.fromEntries([3, 6, 17].filter((n) => d.caracteristicas.some((h) => h.nivel === n)).map((n) => [n, { add: d.caracteristicas.filter((h) => h.nivel === n).map((h) => h.nome) }])) }])),
  descricoes,
  observacoes: ['As magias de domínio usam IDs derivados do nome original inglês. Os registros existentes do catálogo de magias agora possuem IDs; ainda é necessário implementar a resolução das referências antes de automatizar a concessão.', 'Os campos niveis, subclasses por rótulo e descricoes mantêm compatibilidade com o card atual; os campos com sufixo Id(s) são as referências estáveis.'],
};

fs.writeFileSync(destino, `${JSON.stringify(catalogo, null, 2)}\n`, 'utf8');
const legado = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../assets/data/classes/clerigo-2014.backup.json'), 'utf8'));
for (const arquivo of ['../js/data/classes.js', '../assets/data/classes/classes-embutidas.js']) {
  const caminho = path.resolve(__dirname, arquivo);
  const atual = fs.readFileSync(caminho, 'utf8');
  const inicio = atual.indexOf(',"clerigo":{');
  const fim = atual.indexOf(',"druida":{', inicio);
  if (inicio < 0 || fim < 0) throw new Error(`Bloco do Clérigo não localizado em ${caminho}`);
  const marcador = '\nwindow.CLASSES_LEGADAS_2014 = ';
  const semLegado = atual.includes(marcador) ? atual.slice(0, atual.indexOf(marcador)) : atual;
  const fimSemLegado = semLegado.indexOf(',"druida":{', inicio);
  const atualizado = `${semLegado.slice(0, inicio)},"clerigo":${JSON.stringify(catalogo, null, 2)}\n${semLegado.slice(fimSemLegado)}`;
  fs.writeFileSync(caminho, `${atualizado}${marcador}${JSON.stringify({ clerigo: legado })};\n`, 'utf8');
}
console.log(destino);
