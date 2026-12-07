const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const raiz = path.resolve(__dirname, '..');
const ler = (rel) => JSON.parse(fs.readFileSync(path.join(raiz, rel), 'utf8'));
const novo = ler('assets/data/classes/caracteristica_feiticeiro.json');
const legado = ler('assets/data/classes/feiticeiro-2014.backup.json');
const anterior = ler('assets/data/classes/feiticeiro-pre-migracao.backup.json');

test('edições e subclasses oficiais ficam separadas sem perder o original', () => {
  assert.equal(novo.id, 'sorcerer');
  assert.equal(novo.edicao, 2024);
  assert.equal(legado.edicao, 2014);
  assert.deepEqual(Object.entries(novo.subclasses).map(([nome, dados]) => [nome, dados.id]), [
    ['Feitiçaria Aberrante', 'aberrant-sorcery'],
    ['Feitiçaria Mecânica', 'clockwork-sorcery'],
    ['Feitiçaria Dracônica', 'draconic-sorcery'],
    ['Feitiçaria Selvagem', 'wild-magic-sorcery'],
  ]);
  assert.deepEqual(Object.keys(legado.subclasses), ['Linhagem Dracônica', 'Magia Selvagem']);
  assert.ok(anterior.subclasses['Dracônica']);
});

test('progressão 2024 tem 20 níveis, subclasse no 3 e magias preparadas oficiais', () => {
  assert.deepEqual(novo.niveis.map((n) => Number.parseInt(n.nivel, 10)), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.deepEqual(novo.niveis.map((n) => n.magiasPreparadas), [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]);
  assert.deepEqual(novo.niveis.map((n) => n.truques), [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6]);
  assert.equal(novo.niveis[0].caracteristicas.includes('Subclasse'), false);
  assert.match(novo.niveis[2].caracteristicas, /Subclasse/);
  assert.match(legado.niveis[0].caracteristicas, /Origem Feiticeira/);
  assert.equal(legado.niveis[19].magiasConhecidas, 15);
});

test('subclasses, magias e surtos usam referências estruturadas e completas', () => {
  assert.deepEqual(Object.values(novo.listaMagiasIds).map((lista) => lista.length), [20, 22, 30, 21, 13, 13, 12, 8, 6, 5]);
  const ids = Object.values(novo.listaMagiasIds).flat();
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  for (const sub of Object.values(novo.subclasses)) {
    assert.deepEqual([...new Set(sub.caracteristicas.map((c) => c.nivel))], [3, 6, 14, 18]);
    for (const recurso of sub.caracteristicas) {
      assert.match(recurso.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      assert.equal(novo.descricoes[recurso.nome], recurso.descricao);
    }
  }
  assert.deepEqual(novo.subclasses['Feitiçaria Dracônica'].magiasSubclasseIds[3], ['alter-self', 'chromatic-orb', 'command', 'dragons-breath']);
  assert.equal(novo.tabelas['wild-magic-surge-2024'].resultados.length, 25);
  assert.equal(novo.tabelas['wild-magic-surge-2024'].resultados[0].faixa, '01-04');
  assert.equal(novo.tabelas['wild-magic-surge-2024'].resultados.at(-1).faixa, '97-00');
});

test('cópias embutidas correspondem aos dois catálogos por edição', () => {
  for (const relativo of ['js/data/classes.js', 'assets/data/classes/classes-embutidas.js']) {
    const contexto = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(raiz, relativo), 'utf8'), contexto);
    assert.deepEqual(JSON.parse(JSON.stringify(contexto.window.CLASSES_EMBUTIDAS.feiticeiro)), novo);
    assert.deepEqual(JSON.parse(JSON.stringify(contexto.window.CLASSES_LEGADAS_2014.feiticeiro)), legado);
    assert.ok(contexto.window.CLASSES_LEGADAS_2014.clerigo);
  }
});
