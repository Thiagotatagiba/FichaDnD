const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const catalogo = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/data/especies.json'), 'utf8'));
const especies = new Map(catalogo.especies.map((especie) => [especie.id, especie]));

test('PHB 2024: dez espécies com descrição e propriedades identificadas por nomes ingleses', () => {
  assert.equal(catalogo.sistema, 'dnd5e-2024');
  assert.deepEqual([...especies.keys()].sort(), [
    'aasimar', 'dragonborn', 'dwarf', 'elf', 'gnome',
    'goliath', 'halfling', 'human', 'orc', 'tiefling',
  ]);
  const ids = new Set();
  const verificar = (item) => {
    assert.match(item.id, /^[a-z]+(?:-[a-z]+)*$/);
    assert.ok(item.nomeOriginal);
    assert.ok(item.descricao);
    assert.ok(!ids.has(item.id), `ID duplicado: ${item.id}`);
    ids.add(item.id);
  };
  for (const especie of catalogo.especies) {
    verificar(especie);
    assert.ok(especie.propriedades.length >= 6);
    for (const propriedade of especie.propriedades) {
      verificar(propriedade);
      for (const opcao of propriedade.opcoes || []) {
        if (typeof opcao === 'object') verificar(opcao);
      }
    }
    for (const linhagem of especie.linhagens || []) {
      verificar(linhagem);
      for (const propriedade of linhagem.propriedades) verificar(propriedade);
    }
  }
});

test('linhagens e progressões principais correspondem às tabelas do PHB 2024', () => {
  assert.equal(especies.get('dragonborn').linhagens.length, 10);
  for (const linhagem of especies.get('dragonborn').linhagens) {
    const tipoEstruturado = linhagem.propriedades.find((x) => x.id === `${linhagem.id}-damage-type`)?.valor;
    assert.equal(linhagem.tipoDano, tipoEstruturado, `compatibilidade de ${linhagem.id}`);
  }
  assert.equal(especies.get('goliath').linhagens.length, 6);
  assert.deepEqual(especies.get('elf').linhagens.map((x) => x.id), ['drow', 'high-elf', 'wood-elf']);
  assert.deepEqual(especies.get('gnome').linhagens.map((x) => x.id), ['forest-gnome', 'rock-gnome']);
  assert.deepEqual(especies.get('tiefling').linhagens.map((x) => x.id), ['abyssal', 'chthonic', 'infernal']);
  const voo = especies.get('dragonborn').propriedades.find((x) => x.id === 'dragonborn-draconic-flight');
  assert.equal(voo.nivel, 5);
  const revelacao = especies.get('aasimar').propriedades.find((x) => x.id === 'aasimar-celestial-revelation');
  assert.equal(revelacao.nivel, 3);
  assert.equal(revelacao.opcoes.length, 3);
  const trevas = especies.get('tiefling').linhagens.find((x) => x.id === 'infernal').propriedades.find((x) => x.id === 'infernal-darkness');
  assert.equal(trevas.nivel, 5);
});
