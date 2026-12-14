const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const fonte = fs.readFileSync(path.join(root, 'js/modules/classe-identidade.js'), 'utf8');
const catalogo = JSON.parse(fs.readFileSync(
  path.join(root, 'assets/data/classes/caracteristica_clerigo.json'), 'utf8',
));

function criarCheckbox() {
  return {
    checked: false,
    dataset: {},
    dispatchEvent() {},
  };
}

function criarContexto(escolhaId = '') {
  const elementos = new Map([
    ['profArmaMarciais', criarCheckbox()],
    ['profArmaduraPesadas', criarCheckbox()],
    ['periciaArcanismoProf', criarCheckbox()],
    ['periciaReligiaoProf', criarCheckbox()],
  ]);
  const pessoa = {
    propriedadesClasse: {
      classeId: 'cleric',
      edicao: 2024,
      caracteristicasIds: ['divine-order'],
      caracteristicasSubclasseIds: [],
      caracteristicasImportadasIds: escolhaId ? ['divine-order'] : [],
      escolhas: escolhaId ? { 'divine-order': [escolhaId] } : {},
    },
  };
  const window = {
    CLASSES_EMBUTIDAS: { clerigo: catalogo },
    personagem: pessoa,
    document: { getElementById: (id) => elementos.get(id) || null },
    addEventListener() {},
    atualizarPericias() {},
    montarTabela() {},
    __salvarRascunhoAtivoFichaAgora() {},
  };
  const contexto = { window, Event: class Event {} };
  vm.createContext(contexto);
  vm.runInContext(fonte, contexto);
  return { contexto, pessoa, elementos };
}

test('Ordem Divina Protetor aplica armas marciais e armaduras pesadas', () => {
  const { contexto, elementos, pessoa } = criarContexto('protector');
  assert.equal(contexto.window.FichaDnDClasseIdentidade.aplicarEfeitosEscolhasClasse(pessoa), true);
  assert.equal(elementos.get('profArmaMarciais').checked, true);
  assert.equal(elementos.get('profArmaduraPesadas').checked, true);
  assert.equal(pessoa.propriedadesClasse.efeitosAutomaticos['divine-order'].escolhaId, 'protector');
  assert.equal(pessoa.propriedadesClasse.efeitosAutomaticos['divine-order'].truquesAdicionais, 0);
});

test('Ordem Divina Taumaturgo aplica perícias, modificador mínimo e truque adicional', () => {
  const { contexto, elementos, pessoa } = criarContexto('thaumaturge');
  contexto.window.FichaDnDClasseIdentidade.aplicarEfeitosEscolhasClasse(pessoa);
  assert.equal(elementos.get('periciaArcanismoProf').checked, true);
  assert.equal(elementos.get('periciaReligiaoProf').checked, true);
  const bonusArcana = pessoa.propriedadesClasse.modificadoresPericiasAutomaticos.arcana;
  assert.equal(bonusArcana.atributoId, 'wisdom');
  assert.equal(bonusArcana.minimo, 1);
  assert.equal(bonusArcana.origem, 'divine-order');
  assert.equal(pessoa.propriedadesClasse.efeitosAutomaticos['divine-order'].truquesAdicionais, 1);
});

test('trocar Taumaturgo por Protetor remove somente os efeitos automáticos anteriores', () => {
  const estado = criarContexto('thaumaturge');
  const api = estado.contexto.window.FichaDnDClasseIdentidade;
  api.aplicarEfeitosEscolhasClasse(estado.pessoa);
  estado.pessoa.propriedadesClasse.escolhas['divine-order'] = ['protector'];
  api.aplicarEfeitosEscolhasClasse(estado.pessoa);
  assert.equal(estado.elementos.get('periciaArcanismoProf').checked, false);
  assert.equal(estado.elementos.get('periciaReligiaoProf').checked, false);
  assert.equal(estado.pessoa.propriedadesClasse.modificadoresPericiasAutomaticos, undefined);
  assert.equal(estado.elementos.get('profArmaMarciais').checked, true);
  assert.equal(estado.elementos.get('profArmaduraPesadas').checked, true);
});

test('remover Ordem Divina desfaz as proficiências aplicadas automaticamente', () => {
  const estado = criarContexto('protector');
  const api = estado.contexto.window.FichaDnDClasseIdentidade;
  api.aplicarEfeitosEscolhasClasse(estado.pessoa);
  estado.pessoa.propriedadesClasse.caracteristicasImportadasIds = [];
  api.aplicarEfeitosEscolhasClasse(estado.pessoa);
  assert.equal(estado.elementos.get('profArmaMarciais').checked, false);
  assert.equal(estado.elementos.get('profArmaduraPesadas').checked, false);
  assert.equal(Object.keys(estado.pessoa.propriedadesClasse.efeitosAutomaticos['divine-order']).length, 0);
});
