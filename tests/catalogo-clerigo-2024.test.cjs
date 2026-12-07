const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const raiz = path.resolve(__dirname, '..');
const ler = (relativo) => JSON.parse(fs.readFileSync(path.join(raiz, relativo), 'utf8'));
const novo = ler('assets/data/classes/caracteristica_clerigo.json');
const legado = ler('assets/data/classes/clerigo-2014.backup.json');

test('catálogo novo identifica edição 2024 e contém somente os quatro domínios do livro', () => {
  assert.equal(novo.id, 'cleric');
  assert.equal(novo.nomeOriginal, 'Cleric');
  assert.equal(novo.sistema, 'dnd5e-2024');
  assert.deepEqual(Object.entries(novo.subclasses).map(([nome, dados]) => [nome, dados.id]), [
    ['Domínio da Vida', 'life-domain'],
    ['Domínio da Luz', 'light-domain'],
    ['Domínio da Trapaça', 'trickery-domain'],
    ['Domínio da Guerra', 'war-domain'],
  ]);
  assert.deepEqual(novo.subclasses['Domínio da Trapaça'].aliasesLegados, ['Domínio da Enganação']);
  assert.deepEqual(Object.keys(legado.subclasses).sort(), [
    'Domínio da Enganação', 'Domínio da Guerra', 'Domínio da Luz',
    'Domínio da Natureza', 'Domínio da Tempestade', 'Domínio da Vida',
    'Domínio do Conhecimento',
  ].sort());
});

test('progressão 2024 conserva níveis, magias preparadas e marcos distintos de 2014', () => {
  assert.equal(novo.niveis.length, 20);
  assert.deepEqual(novo.niveis.map((n) => Number.parseInt(n.nivel, 10)), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.deepEqual(novo.niveis.map((n) => n.magiasPreparadas), [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]);
  assert.deepEqual(novo.niveis.map((n) => n.usosCanalizarDivindade), [0, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4]);
  assert.match(novo.niveis[2].caracteristicas, /Domínio Divino/);
  assert.equal(novo.niveis[0].caracteristicas.includes('Domínio Divino'), false);
  assert.deepEqual(novo.niveis[19].magias, [4, 3, 3, 3, 3, 2, 2, 1, 1]);
});

test('lista de magias 2024 cobre truques e círculos de 1 a 9 com IDs estáveis', () => {
  assert.deepEqual(Object.keys(novo.listaMagiasIds), ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
  assert.deepEqual(Object.values(novo.listaMagiasIds).map((magias) => magias.length), [9, 15, 17, 21, 10, 15, 11, 9, 5, 5]);
  assert.ok(novo.listaMagiasIds[0].includes('sacred-flame'));
  assert.ok(novo.listaMagiasIds[3].includes('spirit-guardians'));
  assert.ok(novo.listaMagiasIds[9].includes('true-resurrection'));
  for (const magias of Object.values(novo.listaMagiasIds)) {
    for (const id of magias) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
});

test('todos os recursos exibidos têm descrição e referências estruturadas usam IDs ingleses', () => {
  for (const recurso of novo.caracteristicasClasse) {
    assert.equal(novo.descricoes[recurso.nome], recurso.descricao);
    assert.match(recurso.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
  for (const dominio of Object.values(novo.subclasses)) {
    for (const recurso of dominio.caracteristicas) {
      assert.equal(novo.descricoes[recurso.nome], recurso.descricao);
      assert.match(recurso.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
    for (const magias of Object.values(dominio.magiasDominioIds)) {
      for (const id of magias) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  }
  assert.deepEqual(novo.referencias.periciasIds, ['history', 'insight', 'medicine', 'persuasion', 'religion']);
  assert.deepEqual(novo.subclasses['Domínio da Trapaça'].caracteristicas[0].periciaId, 'stealth');
});

test('domínios de 2024 usam níveis 3/6/17 e suas listas de magias próprias', () => {
  const esperado = {
    'Domínio da Vida': {
      3: ['aid', 'bless', 'cure-wounds', 'lesser-restoration'],
      5: ['mass-healing-word', 'revivify'],
      7: ['aura-of-life', 'death-ward'],
      9: ['greater-restoration', 'mass-cure-wounds'],
    },
    'Domínio da Luz': {
      3: ['burning-hands', 'faerie-fire', 'scorching-ray', 'see-invisibility'],
      5: ['daylight', 'fireball'],
      7: ['arcane-eye', 'wall-of-fire'],
      9: ['flame-strike', 'scrying'],
    },
    'Domínio da Trapaça': {
      3: ['charm-person', 'disguise-self', 'invisibility', 'pass-without-trace'],
      5: ['hypnotic-pattern', 'nondetection'],
      7: ['confusion', 'dimension-door'],
      9: ['dominate-person', 'modify-memory'],
    },
    'Domínio da Guerra': {
      3: ['guiding-bolt', 'magic-weapon', 'shield-of-faith', 'spiritual-weapon'],
      5: ['crusaders-mantle', 'spirit-guardians'],
      7: ['fire-shield', 'freedom-of-movement'],
      9: ['hold-monster', 'steel-wind-strike'],
    },
  };
  for (const [nome, magias] of Object.entries(esperado)) {
    const dominio = novo.subclasses[nome];
    assert.deepEqual(dominio.magiasDominioIds, magias);
    assert.deepEqual([...new Set(dominio.caracteristicas.map((r) => r.nivel))], [3, 6, 17]);
    for (const nivel of [3, 6, 17]) {
      assert.deepEqual(dominio[nivel].add, dominio.caracteristicas.filter((r) => r.nivel === nivel).map((r) => r.nome));
    }
  }
});

test('as duas cópias embutidas usam exatamente o catálogo 2024', () => {
  for (const relativo of ['js/data/classes.js', 'assets/data/classes/classes-embutidas.js']) {
    const contexto = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(raiz, relativo), 'utf8'), contexto);
    assert.deepEqual(JSON.parse(JSON.stringify(contexto.window.CLASSES_EMBUTIDAS.clerigo)), novo);
    assert.deepEqual(JSON.parse(JSON.stringify(contexto.window.CLASSES_LEGADAS_2014.clerigo)), legado);
  }
});
