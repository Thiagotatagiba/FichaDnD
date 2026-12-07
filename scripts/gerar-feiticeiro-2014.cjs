// Backup jogável do Feiticeiro do Player's Handbook (2014); original pré-migração preservado separadamente.
const fs = require('node:fs');
const path = require('node:path');
const base = require('../assets/data/classes/caracteristica_feiticeiro.json');
const habilidade = (id, nome, nivel, descricao, refs = {}) => ({ id, nome, nivel, descricao, ...refs });
const classe = [
  habilidade('spellcasting', 'Conjuração', 1, 'Carisma rege as magias. Conhece quatro truques e duas magias de círculo 1; os totais seguintes são os da coluna Magias Conhecidas de 2014. Ao subir de nível, pode trocar uma magia conhecida por outra magia de Feiticeiro de círculo acessível.', { atributoId: 'charisma' }),
  habilidade('sorcerous-origin', 'Origem Feiticeira', 1, 'Escolha Linhagem Dracônica ou Magia Selvagem no nível 1.'),
  habilidade('font-of-magic', 'Fonte de Magia', 2, 'Recebe Pontos de Feitiçaria iguais ao nível, recuperados em Descanso Longo. Com Ação Bônus, converte espaços em pontos ou pontos em espaços de até círculo 5.', { custosEspacos: { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 } }),
  habilidade('metamagic', 'Metamagia', 3, 'Escolha duas opções no nível 3, outra no 10 e outra no 17. Normalmente somente uma opção pode modificar cada magia.'),
  habilidade('ability-score-improvement', 'Aumento no Valor de Atributo', 4, 'Aumente um atributo em 2 ou dois atributos em 1, respeitando máximo 20; repete nos níveis 8, 12, 16 e 19.', { talentoId: 'ability-score-improvement' }),
  habilidade('sorcerous-restoration', 'Restauração Feiticeira', 20, 'Recupera 4 Pontos de Feitiçaria gastos ao concluir Descanso Curto.'),
];
const origens = [
  {
    nome: 'Linhagem Dracônica', id: 'draconic-bloodline', nomeOriginal: 'Draconic Bloodline', aliasesLegados: ['Dracônica'],
    caracteristicas: [
      habilidade('dragon-ancestor', 'Ancestral Dracônico', 1, 'Escolha um tipo de dragão. Aprende idioma Dracônico e dobra seu bônus de proficiência em testes de Carisma para interagir com dragões, quando aplicável.', { atributoId: 'charisma', idiomaId: 'draconic', tiposDanoIds: ['acid', 'cold', 'fire', 'lightning', 'poison'] }),
      habilidade('draconic-resilience', 'Resiliência Dracônica', 1, 'PV máximo aumenta em 1 e mais 1 a cada nível posterior de Feiticeiro. Sem armadura, CA é 13 + modificador de Destreza.', { atributoId: 'dexterity' }),
      habilidade('elemental-affinity', 'Afinidade Elemental', 6, 'Adiciona modificador de Carisma a uma rolagem de dano de magia do tipo ligado ao ancestral. Pode gastar 1 ponto para ganhar resistência a esse tipo por 1 hora.', { atributoId: 'charisma' }),
      habilidade('dragon-wings', 'Asas de Dragão', 14, 'Com Ação Bônus, cria asas de dragão e ganha deslocamento de voo igual ao deslocamento atual; pode dispensá-las com Ação Bônus. Armadura e vestuário podem limitar o uso.'),
      habilidade('draconic-presence', 'Presença Dracônica', 18, 'Com Ação e 5 pontos, cria aura de 18 m de admiração ou medo por até 1 minuto, com Concentração. Inimigos na aura fazem salvaguarda de Sabedoria ou ficam Enfeitiçados/Amedrontados; sucesso concede imunidade por 24 horas.', { salvaguardaId: 'wisdom', condicoesIds: ['charmed', 'frightened'] }),
    ],
  },
  {
    nome: 'Magia Selvagem', id: 'wild-magic', nomeOriginal: 'Wild Magic', aliasesLegados: ['Feitiço Selvagem'],
    caracteristicas: [
      habilidade('wild-magic-surge', 'Surto de Magia Selvagem', 1, 'Uma vez por turno após conjurar magia de Feiticeiro de círculo 1+, o Mestre pode pedir d20; em 1, role na tabela de Surtos de Magia Selvagem 2014.', { tabelaId: 'wild-magic-surge-2014' }),
      habilidade('tides-of-chaos', 'Marés do Caos', 1, 'Ganha Vantagem em uma jogada de ataque, teste de atributo ou salvaguarda. Recupera em Descanso Longo; o Mestre pode provocar um surto após uma magia de Feiticeiro de círculo 1+ para restaurar o uso.'),
      habilidade('bend-luck', 'Dobrar a Sorte', 6, 'Com Reação, após outra criatura visível fazer teste, ataque ou salvaguarda, gaste 2 pontos e role 1d4 para somar ou subtrair do resultado.', { custoPontos: 2 }),
      habilidade('controlled-chaos', 'Caos Controlado', 14, 'Ao rolar na tabela de Surtos de Magia Selvagem, role duas vezes e escolha um dos resultados.'),
      habilidade('spell-bombardment', 'Bombardeio Mágico', 18, 'Uma vez por turno, ao rolar o dano de uma magia e obter o máximo em um dos dados, role esse dado novamente e some o resultado ao dano.'),
    ],
  },
];
const conhecidos = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15];
const truq = [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6];
const slots18 = [4, 3, 3, 3, 3, 1, 1, 1, 1];
const slots19 = [4, 3, 3, 3, 3, 2, 1, 1, 1];
const slots20 = [4, 3, 3, 3, 3, 2, 2, 1, 1];
const marco = { 1: 'Conjuração, Origem Feiticeira', 2: 'Fonte de Magia', 3: 'Metamagia', 4: 'Aumento no Valor de Atributo', 6: 'Característica de Origem', 8: 'Aumento no Valor de Atributo', 10: 'Metamagia', 12: 'Aumento no Valor de Atributo', 14: 'Característica de Origem', 16: 'Aumento no Valor de Atributo', 17: 'Metamagia', 18: 'Característica de Origem', 19: 'Aumento no Valor de Atributo', 20: 'Restauração Feiticeira' };
const niveis = base.niveis.map((linha, indice) => {
  const nivel = indice + 1;
  return { nivel: `${nivel}°`, proficiencia: linha.proficiencia, caracteristicas: marco[nivel] || '—', pontosFeiticaria: nivel === 1 ? 0 : nivel, truques: truq[indice], magiasConhecidas: conhecidos[indice], magias: nivel === 18 ? slots18 : nivel === 19 ? slots19 : nivel === 20 ? slots20 : linha.magias, caracteristicasIds: classe.filter((h) => h.nivel === nivel || (h.id === 'ability-score-improvement' && [8, 12, 16, 19].includes(nivel)) || (h.id === 'metamagic' && [10, 17].includes(nivel))).map((h) => h.id) };
});
const descricoes = Object.fromEntries([...classe, ...origens.flatMap((s) => s.caracteristicas)].map((h) => [h.nome, h.descricao]));
const backup = {
  id: 'sorcerer', nomeOriginal: 'Sorcerer', nome: 'Feiticeiro', sistema: 'dnd5e-2014', edicao: 2014,
  fonte: { livro: "Player's Handbook (2014)", referenciaOficial: 'https://www.dndbeyond.com/classes/6-sorcerer', tratamento: 'Paráfrases em português para preservar as regras legadas; pré-migração preservada em arquivo separado.' },
  referencias: { atributoPrincipalId: 'charisma', dadoVida: 'd6', salvaguardasIds: ['constitution', 'charisma'], periciasEscolha: 2, periciasIds: ['arcana', 'deception', 'insight', 'intimidation', 'persuasion', 'religion'], proficienciaArmasIds: ['dagger', 'dart', 'sling', 'quarterstaff', 'light-crossbow'], treinamentoArmaduraIds: [] },
  TP_Subclasse: '{Subclasse}', Car_Subclasse: 'Origem Feiticeira', niveis,
  caracteristicasClasse: classe,
  subclasses: Object.fromEntries(origens.map((s) => [s.nome, { id: s.id, nomeOriginal: s.nomeOriginal, aliasesLegados: s.aliasesLegados, caracteristicas: s.caracteristicas, ...Object.fromEntries([1, 6, 14, 18].map((nivel) => [nivel, { add: s.caracteristicas.filter((h) => h.nivel === nivel).map((h) => h.nome) }])) }])),
  descricoes,
  observacoes: ['Este backup é para fichas da edição 2014. A tabela de Surtos 2014 não deve ser substituída pela de 2024.', 'A cópia literal do arquivo antes da migração está em feiticeiro-pre-migracao.backup.json.'],
};
fs.writeFileSync(path.resolve(__dirname, '../assets/data/classes/feiticeiro-2014.backup.json'), `${JSON.stringify(backup, null, 2)}\n`);
