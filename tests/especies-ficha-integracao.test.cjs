const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const raiz = path.resolve(__dirname, '..');
const codigo = fs.readFileSync(path.join(raiz, 'js/modules/especies-ficha.js'), 'utf8');
const catalogo = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/data/especies.json'), 'utf8'));

function ambiente(dadosPersonagem = {}, racaInicial = 'Meio-Elfo') {
  const eventos = new Map();
  const elemento = (extras = {}) => ({
    value: '', hidden: false, dataset: {}, options: [], listeners: {}, classList: { toggle() {}, add() {}, remove() {} },
    addEventListener(nome, callback, captura = false) { (this.listeners[nome] ||= []).push({ callback, captura }); },
    dispatchEvent(evento) {
      evento.stopImmediatePropagation = () => { evento.interrompido = true; };
      for (const item of [...(this.listeners[evento.type] || [])].sort((a, b) => Number(b.captura) - Number(a.captura))) {
        item.callback(evento);
        if (evento.interrompido) break;
      }
    },
    replaceChildren(...filhos) { this.options = filhos; this.value = ''; },
    add(opcao) { this.options.push(opcao); },
    querySelectorAll() { return []; }, append() {}, ...extras,
  });
  const raca = elemento({ value: racaInicial, options: [{ value: racaInicial }] });
  const linhagem = elemento();
  const info = elemento();
  const lista = elemento();
  const editionField = elemento({ value: '2024' });
  const editionSelect = elemento({ value: '2024' });
  const campos = { racaID: raca, subraca: linhagem, btnInfoEspecie: info, talentoRacaLista: lista,
    containerSubraca: elemento(), classeRegrasEdicao: editionField, edicaoRegras: editionSelect };
  const documento = {
    getElementById(id) { return campos[id] || null; },
    addEventListener(nome, callback) { eventos.set(nome, callback); },
    createElement() { return elemento(); },
  };
  const janela = { addEventListener(nome, callback) { eventos.set(nome, callback); },
    __salvarRascunhoAtivoFichaAgora() {}, alert() {}, DND_PERSONAGEM_OPTIONS: {
      races: [["Humano", "Humano"], ["Elfo", "Elfo"], ["Meio-Orc", "Meio-Orc"], ["Meio-Elfo", "Meio-Elfo"]],
    } };
  const contexto = vm.createContext({ document: documento, window: janela,
    personagem: dadosPersonagem,
    Option: function Option(texto, valor) { this.textContent = texto; this.value = valor; this.dataset = {}; },
    fetch: async () => ({ ok: true, json: async () => catalogo }),
    console, Event: class Event { constructor(type) { this.type = type; } },
  });
  vm.runInContext(codigo, contexto);
  return { eventos, raca, linhagem, info, editionField, editionSelect, personagem: dadosPersonagem, janela };
}

test('a ficha inicia em 2024 e preserva metadados legados sem exibi-los no seletor', async () => {
  const personagem = { racaID: 'Meio-Elfo', subraca: 'Legado personalizado', descricao: 'Não substituir' };
  const ficha = ambiente(personagem);
  await ficha.eventos.get('DOMContentLoaded')();
  assert.equal(typeof ficha.janela.FichaDnDEspecies?.abrirModal, 'function');
  assert.equal(ficha.editionSelect.value, '2024');
  assert.equal(ficha.editionField.value, '2024');
  assert.equal(ficha.raca.value, '');
  assert.equal(personagem.especieId, undefined);
  assert.equal(personagem.descricao, 'Não substituir');
  assert.ok(ficha.raca.options.some((opcao) => opcao.value === 'elf'));
  assert.ok(ficha.raca.options.some((opcao) => opcao.value === 'orc'));
});

test('a chave 2014 restaura o seletor antigo e a chave 2024 volta às espécies do catálogo', async () => {
  const personagem = {};
  const ficha = ambiente(personagem, '');
  await ficha.eventos.get('DOMContentLoaded')();
  ficha.editionSelect.value = '2014';
  ficha.editionSelect.dispatchEvent({ type: 'change' });
  assert.equal(ficha.editionField.value, '2014');
  assert.ok(ficha.raca.options.some((opcao) => opcao.value === 'Meio-Elfo'));
  assert.equal(ficha.raca.options.some((opcao) => opcao.value === 'elf'), false);
  ficha.editionSelect.value = '2024';
  ficha.editionSelect.dispatchEvent({ type: 'change' });
  assert.equal(ficha.editionField.value, '2024');
  assert.ok(ficha.raca.options.some((opcao) => opcao.value === 'elf' && opcao.textContent === 'Elfo'));
  assert.equal(ficha.raca.options.some((opcao) => opcao.value === 'Meio-Elfo'), false);
});

test('espécie e linhagem 2024 usam IDs ingleses e bloqueiam troca com propriedades importadas', async () => {
  const personagem = {};
  const ficha = ambiente(personagem, '');
  await ficha.eventos.get('DOMContentLoaded')();
  ficha.raca.value = 'elf';
  ficha.raca.dispatchEvent({ type: 'change' });
  assert.equal(personagem.especieId, 'elf');
  assert.equal(personagem.especieRegrasEdicao, '2024');
  assert.ok(ficha.linhagem.options.some((opcao) => opcao.value === 'drow'));
  ficha.linhagem.value = 'drow';
  ficha.linhagem.dispatchEvent({ type: 'change' });
  assert.equal(personagem.especieLinhagemId, 'drow');
  personagem.propriedadesEspecie = [{ id: 'elf-darkvision', especieId: 'elf' }];
  ficha.raca.value = 'orc';
  ficha.raca.dispatchEvent({ type: 'change', stopImmediatePropagation() {} });
  assert.equal(ficha.raca.value, 'elf');
  assert.equal(personagem.especieId, 'elf');
  assert.deepEqual(personagem.propriedadesEspecie, [{ id: 'elf-darkvision', especieId: 'elf' }]);
});
