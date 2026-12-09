const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "ficha/FichaDnD_2024.html"), "utf8");
const equipamentos = fs.readFileSync(path.join(root, "js/modules/equipamentos.js"), "utf8");

test("resumo soma gemas possuídas sem avaliar as legadas", () => {
  const fonte = fs.readFileSync(path.join(root, "js/modules/resumo-gemas.js"), "utf8");
  const contexto = { document: { addEventListener() {} }, window: {} };
  vm.runInNewContext(fonte, contexto);
  const resumo = contexto.window.calcularResumoGemas(3, [
    { tipo: "gemas-tesouro-2024", quantidade: 2, preco: 50, moeda: "po", precoDefinido: true },
    { categoria: "Gema", quantidade: 1, preco: "", moeda: "po", precoDefinido: false },
    { tipo: "outros", quantidade: 4, preco: 10, moeda: "po", precoDefinido: true },
  ]);
  assert.equal(resumo.quantidadeTotal, 6);
  assert.equal(resumo.quantidadeCadastrada, 3);
  assert.equal(resumo.valorEstimadoPO, 100);
});

test("moedas pesam 0,01 kg por peça somente com automação ativada; quantidade zero não pesa", () => {
  const inicio = equipamentos.indexOf("function atualizarPesoAtualInventario()");
  const fim = equipamentos.indexOf("\n// Regra 2024:", inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const inicioMoedas = equipamentos.indexOf("function calcularPesoMoedasKg(");
  const fimMoedas = equipamentos.indexOf("\ndocument.addEventListener", inicioMoedas);
  const calcularPesoMoedasKg = vm.runInNewContext(`${equipamentos.slice(inicioMoedas, fimMoedas)}; calcularPesoMoedasKg`);
  const capacidade = { textContent: "", classList: { toggle() {} } };
  const aviso = { textContent: "", hidden: true };
  const campos = { pesoAtual: { value: "" }, pesoMax: { value: "1" }, pesoCapacidadeResumo: capacidade,
    pesoSemInformacaoAviso: aviso, incluirPesoMoedasNoPesoAtual: { checked: false }, moedaPC: { value: "50" } };
  let outros = [{ outro_tipo: "Outros", outro_quantidade: "0", outro_peso: "5" }];
  const contexto = {
    document: { getElementById: (id) => campos[id] },
    coletarArmas: () => [], coletarArmaduras: () => [], coletarEscudos: () => [],
    coletarOutros: () => outros,
    coletarMunicoes: () => [], getValorPesoItem: Number,
    calcularPesoMoedasKg,
  };
  const atualizar = vm.runInNewContext(`${equipamentos.slice(inicio, fim)}; atualizarPesoAtualInventario`, contexto);
  atualizar();
  assert.equal(campos.pesoAtual.value, 0);
  campos.incluirPesoMoedasNoPesoAtual.checked = true;
  atualizar();
  assert.equal(campos.pesoAtual.value, "0.5");
  assert.match(capacidade.textContent, /Restam 0,5 kg/);
  outros = [{ outro_tipo: "Outros", outro_quantidade: "1", outro_peso: "", outro_peso_definido: "false" }];
  atualizar();
  assert.equal(aviso.hidden, false);
  assert.match(aviso.textContent, /1 item/);
  assert.match(html, /id="incluirPesoMoedasNoPesoAtual" type="checkbox"/);
  assert.match(html, /class="itens-painel-unidade">kg</);
});

test("automação pertence ao JSON do personagem mesmo estando nas configurações", () => {
  const storage = fs.readFileSync(path.join(root, "js/core/storage.js"), "utf8");
  const inicio = storage.indexOf("function campoEhPersistenteDaFicha(");
  const fim = storage.indexOf("\nfunction carregarFicha(", inicio);
  const persistente = vm.runInNewContext(`${storage.slice(inicio, fim)}; campoEhPersistenteDaFicha`);
  assert.equal(persistente({ id: "incluirPesoMoedasNoPesoAtual", type: "checkbox", closest: () => ({}) }), true);
  assert.match(html, /Desativado por padrão/);
});
