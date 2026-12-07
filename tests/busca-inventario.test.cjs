const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const raiz = path.resolve(__dirname, '..');

test('o cabeçalho oferece busca exclusiva do inventário', () => {
  const html = fs.readFileSync(path.join(raiz, 'ficha/FichaDnD_2024.html'), 'utf8');
  assert.match(html, /class="inventario-cabecalho"[\s\S]*?id="inventarioBusca"/);
  assert.match(html, /js\/modules\/busca-inventario\.js/);
});

test('a busca ignora acentos e caixa, sem pesquisar descrição ou catálogo', () => {
  const { correspondeNomeInventario } = require('../js/modules/busca-inventario.js');
  assert.equal(correspondeNomeInventario(['Maça'], 'maca'), true);
  assert.equal(correspondeNomeInventario(['Estojo de Virotes', 'Virotes'], 'VIROTE'), true);
  assert.equal(correspondeNomeInventario(['Kit de Disfarce'], 'maça'), false);
});

test('filtra só cards possuídos e restaura a visualização ao limpar', () => {
  const classe = () => {
    const valores = new Set();
    return {
      contains: nome => valores.has(nome),
      toggle(nome, ativo) { if (ativo) valores.add(nome); else valores.delete(nome); },
    };
  };
  const card = nome => ({
    classList: classe(),
    matches: seletor => seletor === '.item-card',
    querySelectorAll: () => [{ textContent: nome }],
  });
  const arma = card('Maça');
  const outro = card('Kit de Disfarce');
  const secao = { classList: classe() };
  const colunaArmas = { classList: classe(), matches: () => true };
  const colunaOutros = { classList: classe(), matches: () => true };
  const listaArmas = {
    children: [arma],
    closest: seletor => seletor === '.inventario-coluna' ? colunaArmas : secao,
  };
  const listaOutros = {
    children: [outro],
    closest: seletor => seletor === '.inventario-coluna' ? colunaOutros : null,
  };
  const eventos = {};
  const campo = {
    value: '',
    addEventListener: (tipo, callback) => { (eventos[tipo] ||= []).push(callback); },
  };
  const resultado = { hidden: true, textContent: '' };
  const elementos = { inventarioBusca: campo, inventarioResultados: resultado,
    listaArmas, listaOutros };
  const document = {
    readyState: 'complete',
    getElementById: id => elementos[id] || null,
    querySelector: () => ({ children: [colunaArmas, colunaOutros],
      addEventListener: () => {} }),
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(raiz, 'js/modules/busca-inventario.js'), 'utf8'),
    { document, MutationObserver: class { observe() {} } },
  );
  const pesquisar = valor => {
    campo.value = valor;
    eventos.input.forEach(callback => callback({ stopPropagation() {} }));
  };
  pesquisar('maca');
  assert.equal(arma.classList.contains('inventario-filtro-oculto'), false);
  assert.equal(outro.classList.contains('inventario-filtro-oculto'), true);
  assert.equal(colunaOutros.classList.contains('inventario-filtro-oculto'), true);
  pesquisar('inexistente');
  assert.equal(resultado.hidden, false);
  pesquisar('');
  assert.equal(arma.classList.contains('inventario-filtro-oculto'), false);
  assert.equal(outro.classList.contains('inventario-filtro-oculto'), false);
  assert.equal(secao.classList.contains('inventario-filtro-oculto'), false);
  assert.equal(resultado.hidden, true);
});
