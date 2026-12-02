const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ler = (arquivo) => fs.readFileSync(path.join(__dirname, "..", arquivo), "utf8");
function regras() {
  const contexto = { window: {}, globalThis: {} };
  vm.runInNewContext(ler("js/domain/acoes-combate-2014.js"), contexto);
  return contexto.window.RegrasAcoesCombate2014;
}

test("Projeto 3: os seis cartões declaram custo e regra de duração/requisito", () => {
  const { ACOES } = regras();
  assert.deepEqual(Object.keys(ACOES), ["Esquivar", "Desengajar", "Disparada", "Ajudar", "Esconder", "Preparar"]);
  for (const acao of Object.values(ACOES)) {
    assert.equal(acao.custo, "Ação");
    assert.ok(acao.efeito.length > 20);
    assert.ok(acao.duracao.length > 0);
    assert.ok(acao.requisitos.length > 0);
  }
  assert.match(ACOES.Preparar.requisitos, /concentração/i);
  assert.match(ACOES.Esconder.efeito, /mesa decide/i);
});

test("Projeto 3: Disparada adiciona o deslocamento sem apagar movimento já gasto", () => {
  const rules = regras();
  assert.equal(rules.deslocamentoEmPes("9m"), 30);
  assert.equal(rules.deslocamentoEmPes("25 ft"), 25);
  assert.equal(rules.deslocamentoEmPes("inválido"), null);
  const recursos = { movimentoTotal: 30, movimentoGasto: 12 };
  assert.deepEqual(JSON.parse(JSON.stringify(rules.calcularDisparada(recursos, "9m"))), {
    movimentoTotal: 60,
    movimentoGasto: 12,
    movimentoDashAdicional: 30,
  });
  assert.equal(recursos.movimentoTotal, 30, "cálculo é puro e não altera estado recebido");
});

test("Projeto 3: estrutura implementa registro manual, preparação, perícia e atalhos pendentes", () => {
  const layout = ler("js/modules/combate-layout-v2.js");
  const module = ler("js/modules/combate-outras-acoes.js");
  const html = ler("ficha/Ficha_DnD_-_Tatagiba_1.0.html");
  const css = ler("css/combate-2.0.css");
  assert.match(layout, /\["Ação", "Ação bônus", "Reação"\]/);
  assert.match(layout, /Ataque de Oportunidade · Reação/);
  assert.match(layout, /window\.abrirModalTestePericiaCombate/);
  assert.doesNotMatch(layout, /registrarAcaoVisual/);
  assert.match(module, /desabilitada|esgotada/i);
  assert.match(module, /Preparação de magia/);
  assert.match(module, /consumir\?\.\(dados\.custo\)/);
  assert.match(module, /Gatilho perceptível/);
  assert.match(module, /Registrar teste/);
  assert.doesNotMatch(module, /Rolagem automática:|1 e 20 são apenas faces do dado/);
  assert.doesNotMatch(module, /<label>Atributo|<label>CD \(opcional\)/);
  assert.match(module, /animarRolagemNoCampo\(campo, 1, 20, 1000, 60\)/);
  assert.match(module, /class="botao-dado"/);
  assert.match(module, /criarBotaoHistoricoDado/);
  assert.match(module, /localeCompare\([^\n]*"pt-BR"/);
  assert.match(module, /<select name="pericia"/);
  assert.match(module, /option\.textContent\s*=\s*nome\.replace/);
  assert.doesNotMatch(module, /<input name="pericia"|<datalist/);
  assert.doesNotMatch(layout, /Movimento gasto \(pés\)|combat-v2-movement-control/);
  assert.doesNotMatch(css, /combat-v2-movement-control|combat-v2-movement-remaining/);
  const resistance = ler("js/modules/combate.js").match(/function confirmarTesteResistencia\([\s\S]*?(?=\nfunction abrirItemCard)/)?.[0] || "";
  assert.ok(resistance);
  assert.doesNotMatch(resistance, /consumirAcaoManualTurno/);
  const opportunity = module.match(/function avisarAtaqueOportunidadePendente\([\s\S]*?\n  \}/)?.[0] || "";
  assert.ok(opportunity);
  assert.doesNotMatch(opportunity, /consumir|adicionarRegistroHistoricoCombate/);
  assert.match(html, /acoes-combate-2014\.js/);
  assert.match(html, /combate-outras-acoes\.js/);
  assert.match(html, /Sem custo de ação/);
});
