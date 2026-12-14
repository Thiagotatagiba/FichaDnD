const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function card(extra = {}) {
  return {
    dataset: {}, _dadosOriginais: {}, removed: false,
    remove() { this.removed = true; },
    ...extra,
  };
}

function harnessInventario() {
  const buckets = new Map([
    ['#listaArmas', [card()]],
    ['#listaArmaduras', [card()]],
    ['#listaEscudos', [card()]],
    ['#listaVestimentas', [card()]],
    ['#listaOutros', [card()]],
    ['#listaMunicoes', [card()]],
  ]);
  const atualizacoes = [];
  const context = vm.createContext({
    document: {
      querySelectorAll(selector) {
        const bucketId = selector.split(' ')[0];
        return (buckets.get(bucketId) || []).filter((item) => !item.removed);
      },
    },
    window: Object.fromEntries([
      'atualizarResumosArmas', 'atualizarListaArmasEquipamento', 'atualizarTodasMunicoesArmas',
      'atualizarResumoMunicoes', 'atualizarResumosOutros', 'atualizarPesoAtualInventario',
      'sincronizarEquipamentosCombate',
    ].map((name) => [name, () => atualizacoes.push(name)])),
  });
  vm.runInContext(read('js/modules/inventario-origem.js'), context);
  return { api: context.window.FichaDnDInventarioOrigem, buckets, atualizacoes };
}

test('tag interna persiste no item e a exclusão remove só itens da origem exata em todos os inventários', () => {
  const { api, buckets, atualizacoes } = harnessInventario();
  const arms = buckets.get('#listaArmas');
  const armor = buckets.get('#listaArmaduras');
  const shield = buckets.get('#listaEscudos');
  const clothing = buckets.get('#listaVestimentas');
  const vestimentaConcedida = card();
  clothing.push(vestimentaConcedida);
  const others = buckets.get('#listaOutros');
  const ammo = buckets.get('#listaMunicoes');

  api.marcar(arms[0], { tipo: 'class', entidadeId: 'cleric', caracteristicaId: 'starting-equipment' });
  api.marcar(armor[0], { tipo: 'background', entidadeId: 'acolyte', caracteristicaId: 'acolyte-starting-equipment' });
  api.marcar(vestimentaConcedida, { tipo: 'background', entidadeId: 'acolyte', caracteristicaId: 'acolyte-starting-equipment' });
  // Formato legado já persistido em fichas anteriores.
  shield[0]._dadosOriginais = { origemAntecedenteId: 'acolyte', origemCaracteristicaId: 'acolyte-starting-equipment' };
  clothing[0]._dadosOriginais = { origemAntecedenteId: 'sage', origemCaracteristicaId: 'sage-starting-equipment' };
  api.marcar(others[0], { tipo: 'background', entidadeId: 'acolyte', caracteristicaId: 'acolyte-tool-proficiency' });
  api.marcar(ammo[0], { tipo: 'background', entidadeId: 'acolyte', caracteristicaId: 'acolyte-starting-equipment' });

  assert.deepEqual(JSON.parse(arms[0].dataset.itemInicialOrigem), {
    tipo: 'class', entidadeId: 'cleric', caracteristicaId: 'starting-equipment',
  });
  assert.equal(arms[0]._dadosOriginais.itemInicialOrigem.entidadeId, 'cleric');
  assert.equal(api.remover({ tipo: 'background', entidadeId: 'acolyte', caracteristicaId: 'acolyte-starting-equipment' }), 4);
  assert.equal(armor[0].removed, true);
  assert.equal(vestimentaConcedida.removed, true);
  assert.equal(shield[0].removed, true);
  assert.equal(ammo[0].removed, true);
  assert.equal(clothing[0].removed, false, 'outra característica do mesmo inventário fica intacta');
  assert.equal(others[0].removed, false, 'outra característica do mesmo antecedente fica intacta');
  assert.equal(arms[0].removed, false, 'item de Classe nunca é removido ao excluir propriedade do Antecedente');
  assert.equal(atualizacoes.includes('atualizarPesoAtualInventario'), true);
});

test('coletor de munições inclui a tag interna para persistência e restauração', () => {
  const source = read('js/modules/municoes-catalogo.js');
  const start = source.indexOf('function obterCamposMunicao(card) {');
  const end = source.indexOf('\nfunction coletarMunicoes()', start);
  assert.ok(start >= 0 && end > start);
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  const origem = { tipo: 'class', entidadeId: 'fighter', caracteristicaId: 'starting-equipment' };
  const resultado = context.obterCamposMunicao({
    dataset: { id: 'ammo-1' },
    _dadosOriginais: { itemInicialOrigem: origem },
    querySelectorAll: () => [{ dataset: { campo: 'municao_quantidade' }, value: '20' }],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(resultado.itemInicialOrigem)), origem);
  assert.equal(resultado.municao_quantidade, '20');
});

test('itens sem tag e itens de outra característica não são apagados junto com o equipamento inicial', () => {
  const { api, buckets } = harnessInventario();
  const target = buckets.get('#listaOutros')[0];
  const preexistente = buckets.get('#listaEscudos')[0];
  const outraOrigem = buckets.get('#listaArmas')[0];
  api.marcar(target, { tipo: 'class', entidadeId: 'fighter', caracteristicaId: 'starting-equipment' });
  api.marcar(outraOrigem, { tipo: 'class', entidadeId: 'fighter', caracteristicaId: 'class-basics' });

  assert.equal(api.remover({ tipo: 'class', entidadeId: 'fighter', caracteristicaId: 'starting-equipment' }), 1);
  assert.equal(target.removed, true);
  assert.equal(preexistente.removed, false, 'item anterior sem tag permanece');
  assert.equal(outraOrigem.removed, false, 'item marcado com outra característica permanece');
});
