const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const raiz = path.resolve(__dirname, '..');
const ler = (arquivo) => fs.readFileSync(path.join(raiz, arquivo), 'utf8');
const classe = ler('js/modules/classe.js');

function funcaoDeClasse(nome) {
  const inicio = classe.indexOf(`function ${nome}(`);
  assert.ok(inicio >= 0, `${nome} deve existir`);
  const resto = classe.slice(inicio);
  const fim = resto.indexOf('\n      function ', 1);
  return fim < 0 ? resto : resto.slice(0, fim);
}

function edicao(opcoes = {}, campo = '2024') {
  const contexto = {
    document: { getElementById: () => ({ value: campo }) },
    normalizarTextoClasse: (valor) => String(valor || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(),
  };
  vm.createContext(contexto);
  vm.runInContext(funcaoDeClasse('determinarEdicaoClerigo'), contexto);
  return contexto.determinarEdicaoClerigo('guerreiro', opcoes);
}

test('Guerreiro novo usa 2024 e ficha antiga sem edição conserva 2014', () => {
  assert.equal(edicao(), '2024');
  assert.equal(edicao({ dadosImportados: { classeData: '' } }), '2014');
  assert.equal(edicao({ dadosImportados: { classeData: JSON.stringify({ nome: 'Guerreiro' }) } }), '2014');
  assert.equal(edicao({ dadosImportados: { classeData: '' }, edicaoSalva: '2024' }), '2024');
  assert.equal(edicao({ dadosImportados: { classeData: JSON.stringify({ edicao: 2024 }) } }), '2024');
  assert.equal(edicao({}, '2014'), '2014');
});

test('subclasses 2024 são as quatro do PHB; PHB 2014 fica separado no nível 3', () => {
  const contexto = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(ler('js/data/personagem-opcoes.js'), contexto);
  const dados = contexto.window.DND_PERSONAGEM_OPTIONS;
  assert.deepEqual(Array.from(dados.subclasses.guerreiro), [
    'Mestre de Batalha', 'Campeão', 'Cavaleiro Arcano', 'Guerreiro Psiônico',
  ]);
  assert.deepEqual(Array.from(dados.subclassesLegado2014.guerreiro), [
    'Campeão', 'Mestre de Batalha', 'Cavaleiro Arcano',
  ]);
  assert.equal(dados.regrasSubclasse.guerreiro.nivel, 3);
  const seletor = ler('js/data/racas-subclasses.js');
  assert.match(seletor, /DND_PERSONAGEM_OPTIONS\.classes\.some\(\(\[slug\]\) => slug === classeNormalizada\)/);
});

test('carregadores não confundem backup 2014 com catálogo 2024', async () => {
  const inicio = classe.indexOf('async function carregarJSONClasse(');
  const fim = classe.indexOf('\n      // Helper para carregar JSON via XMLHttpRequest', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const antigo = { nome: 'Guerreiro', edicao: 2014 };
  const novo = { nome: 'Guerreiro', edicao: 2024 };
  const contexto = {
    window: { CLASSES_EMBUTIDAS: { guerreiro: novo }, CLASSES_LEGADAS_2014: { guerreiro: antigo } },
    console: { log() {} },
  };
  vm.createContext(contexto);
  vm.runInContext(classe.slice(inicio, fim), contexto);
  assert.equal(await contexto.carregarJSONClasse('../assets/data/classes/guerreiro-2014.backup.json', 'guerreiro'), antigo);
  assert.equal(await contexto.carregarJSONClasse('../assets/data/classes/caracteristica_guerreiro.json', 'guerreiro'), novo);
  assert.match(ler('js/modules/card-classe.js'), /barbaro\|bardo\|bruxo\|clerigo\|druida\|feiticeiro\|guerreiro\|ladino\|mago\|monge\|paladino\|patrulheiro/);
});

test('criação admite edição 2024 para qualquer classe e não injeta equipamento de Clérigo', () => {
  const criador = ler('js/modules/criar-personagem.js');
  const entrada = ler('js/modules/entrada-criacao.js');
  assert.match(criador, /else if \(classeValida\) \{\s*personagem\.classeRegrasEdicao = "2024"/);
  const opcoes = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(ler('js/data/personagem-opcoes.js'), opcoes);
  const inicio = entrada.indexOf('function validarPayloadCriacao(');
  const fim = entrada.indexOf('\nasync function processarModoEntradaCriacao(', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const contexto = { window: { DND_PERSONAGEM_OPTIONS: opcoes.window.DND_PERSONAGEM_OPTIONS } };
  vm.createContext(contexto);
  vm.runInContext(entrada.slice(inicio, fim), contexto);
  const ficha = { classeNomeID: 'guerreiro', classeRegrasEdicao: '2024',
    for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  assert.equal(contexto.validarPayloadCriacao(ficha), '');
  assert.equal(contexto.validarPayloadCriacao({ ...ficha, classeRegrasEdicao: '2014' }), '');
  assert.equal(contexto.validarPayloadCriacao({ ...ficha, classeNomeID: 'mago' }), '');
  assert.equal(contexto.prepararPayloadCriacaoComEquipamento(ficha), ficha);
});
