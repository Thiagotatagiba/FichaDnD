const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const raiz = path.resolve(__dirname, '..');
const classe = fs.readFileSync(path.join(raiz, 'js/modules/classe.js'), 'utf8');

function extrairFuncao(nome) {
  const inicio = classe.indexOf(`function ${nome}(`);
  assert.ok(inicio >= 0, `${nome} deve existir`);
  const resto = classe.slice(inicio);
  const proxima = resto.indexOf('\n      function ', 1);
  return proxima < 0 ? resto : resto.slice(0, proxima);
}

function determinar(nome, opcoes = {}, campo = '2024') {
  const contexto = {
    document: { getElementById: () => ({ value: campo }) },
    normalizarTextoClasse: (valor) => String(valor || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(),
  };
  vm.createContext(contexto);
  vm.runInContext(extrairFuncao('determinarEdicaoClerigo'), contexto);
  return contexto.determinarEdicaoClerigo(nome, opcoes);
}

test('Feiticeiro novo usa 2024; ficha importada sem marcador permanece em 2014', () => {
  assert.equal(determinar('feiticeiro'), '2024');
  assert.equal(determinar('feiticeiro', { dadosImportados: { classeData: '' } }), '2014');
  assert.equal(determinar('feiticeiro', { dadosImportados: { classeData: JSON.stringify({ nome: 'Feiticeiro' }) } }), '2014');
  assert.equal(determinar('feiticeiro', { dadosImportados: { classeData: '' }, edicaoSalva: '2024' }), '2024');
  assert.equal(determinar('feiticeiro', { dadosImportados: { classeData: JSON.stringify({ sistema: 'dnd5e-2024' }) } }), '2024');
  assert.equal(determinar('mago'), '');
});

test('opções 2024 de Feiticeiro são quatro no nível 3, com opções PHB 2014 isoladas', () => {
  const contexto = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(raiz, 'js/data/personagem-opcoes.js'), 'utf8'), contexto);
  const opcoes = contexto.window.DND_PERSONAGEM_OPTIONS;
  assert.deepEqual(Array.from(opcoes.subclasses.feiticeiro), [
    'Feitiçaria Aberrante', 'Feitiçaria Mecânica', 'Feitiçaria Dracônica', 'Feitiçaria Selvagem',
  ]);
  assert.deepEqual(Array.from(opcoes.subclassesLegado2014.feiticeiro), [
    'Linhagem Dracônica', 'Magia Selvagem',
  ]);
  assert.equal(opcoes.regrasSubclasse.feiticeiro.nivel, 3);
});

test('carregador separa backup 2014 do catálogo embutido 2024', async () => {
  const inicio = classe.indexOf('async function carregarJSONClasse(');
  const fim = classe.indexOf('\n      // Helper para carregar JSON via XMLHttpRequest', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const antigo = { nome: 'Feiticeiro', edicao: 2014 };
  const novo = { nome: 'Feiticeiro', sistema: 'dnd5e-2024' };
  const contexto = {
    window: { CLASSES_EMBUTIDAS: { feiticeiro: novo }, CLASSES_LEGADAS_2014: { feiticeiro: antigo } },
    console: { log() {} },
  };
  vm.createContext(contexto);
  vm.runInContext(classe.slice(inicio, fim), contexto);
  assert.equal(await contexto.carregarJSONClasse('../assets/data/classes/feiticeiro-2014.backup.json', 'feiticeiro'), antigo);
  assert.equal(await contexto.carregarJSONClasse('../assets/data/classes/caracteristica_feiticeiro.json', 'feiticeiro'), novo);
});

test('payload de criação marca Feiticeiro 2024 e não injeta símbolo sagrado', () => {
  const criador = fs.readFileSync(path.join(raiz, 'js/modules/criar-personagem.js'), 'utf8');
  const entrada = fs.readFileSync(path.join(raiz, 'js/modules/entrada-criacao.js'), 'utf8');
  assert.match(criador, /classe\.value === "feiticeiro"[\s\S]*?personagem\.classeRegrasEdicao = "2024"/);
  const opcoesContexto = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(raiz, 'js/data/personagem-opcoes.js'), 'utf8'), opcoesContexto);
  const inicio = entrada.indexOf('function validarPayloadCriacao(');
  const fim = entrada.indexOf('\nasync function processarModoEntradaCriacao(', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const contexto = { window: { DND_PERSONAGEM_OPTIONS: opcoesContexto.window.DND_PERSONAGEM_OPTIONS } };
  vm.createContext(contexto);
  vm.runInContext(entrada.slice(inicio, fim), contexto);
  const ficha = { classeNomeID: 'feiticeiro', classeRegrasEdicao: '2024',
    for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  assert.equal(contexto.validarPayloadCriacao(ficha), '');
  assert.match(contexto.validarPayloadCriacao({ ...ficha, classeRegrasEdicao: '2014' }), /edição/);
  assert.equal(contexto.prepararPayloadCriacaoComEquipamento(ficha), ficha);
});
