const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const moduleSource = fs.readFileSync(path.join(root, "js/modules/antecedentes-ficha.js"), "utf8");
const htmlSource = fs.readFileSync(path.join(root, "ficha/FichaDnD_2024.html"), "utf8");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "assets/data/antecedentes-2024.json"), "utf8"));
const talentosCatalogoSource = fs.readFileSync(path.join(root, "assets/data/talentos-2024.json"), "utf8");
const instrumentosCatalogo = JSON.parse(fs.readFileSync(path.join(root, "assets/data/itens/outros/instrumentos-musicais.json"), "utf8"));

test("a aplicação do aumento usa os campos-fonte editáveis dos atributos", () => {
  assert.match(moduleSource, /function campoAtributo\(id\)\s*\{\s*return document\.getElementById\(`atrib_\$\{id\}`\);/);
  assert.doesNotMatch(moduleSource, /document\.getElementById\(atributo\)/);
  for (const id of ["for", "des", "con", "int", "sab", "car"]) {
    assert.match(htmlSource, new RegExp(`id="atrib_${id}"`));
  }
});

test("todos os antecedentes 2024 restringem o aumento aos seus três atributos", () => {
  assert.equal(catalog.antecedentes.length, 16);
  for (const antecedente of catalog.antecedentes) {
    assert.equal(antecedente.atributos.length, 3, antecedente.id);
    assert.equal(new Set(antecedente.atributos).size, 3, antecedente.id);
    for (const atributo of antecedente.atributos) {
      assert.match(atributo, /^(forca|destreza|constituicao|inteligencia|sabedoria|carisma)$/);
    }
  }
});

test("proficiências em perícias ficam na mesma linha e têm automação ligada", () => {
  assert.match(moduleSource, /renderizarDescricao\(descricao, tipo, antecedente\)/);
  assert.match(moduleSource, /document\.createElement\("strong"\)/);
  assert.match(moduleSource, /document\.createElement\("br"\)/);
  assert.match(moduleSource, /antecedente-pericias-linha/);
  assert.match(moduleSource, /width:max-content/);
  assert.match(moduleSource, /document\.createTextNode\(" · "\)/);
  assert.match(moduleSource, /linhaPericias\.append\(linha\)/);
  assert.match(moduleSource, /antecedente-feature-pericias/);
  assert.match(moduleSource, /antecedente-feature-colunas/);
  assert.match(moduleSource, /importarPericias\(id, antecedente\)/);
  assert.match(moduleSource, /importarFerramenta\(id, antecedente, seletorInstrumento/);
  assert.match(moduleSource, /importarEquipamento\(id, antecedente, seletorEquipamento/);
  assert.match(moduleSource, /antecedente-equipamento-escolha/);
  assert.match(moduleSource, /Pacote Inicial:/);
  assert.match(moduleSource, /Alternativa:/);
  assert.match(moduleSource, /borderRadius: "8px"/);
  assert.match(moduleSource, /font-family:system-ui/);
  assert.match(moduleSource, /antecedente-modal-lista\{gap:12px/);
  assert.match(moduleSource, /opcaoEquipamento/);
  assert.match(moduleSource, /registro\.opcaoEquipamento === "ouro"/);
  assert.match(moduleSource, /moedaPO/);
  assert.match(moduleSource, /nomeTalentoOrigem/);
  assert.match(moduleSource, /Você adquire o talento: /);
  assert.match(moduleSource, /document\.createElement\("em"\)/);
  assert.match(talentosCatalogoSource, /"id": "skilled"[\s\S]*?"nome": "Habilidoso"/);
  assert.match(moduleSource, /outro_catalogo_id/);
  assert.match(moduleSource, /origemCaracteristicaId/);
  assert.match(moduleSource, /tool-proficiency.*starting-equipment/);
  assert.match(moduleSource, /Kit de Falsificação/);
  assert.match(moduleSource, /ferramentasAntes/);
  assert.doesNotMatch(moduleSource, /ferramentaIds: \[ferramentaId\].*itens:/);
  assert.ok(instrumentosCatalogo.itens.some((item) => item.id === "other-musical-instrument" && item.nome === "Outros"));
  assert.match(moduleSource, /periciasAntes/);
  assert.doesNotMatch(moduleSource, /tipo !== "skill-proficiencies" && tipo !== "skill-proficiencies"/);
  for (const nome of ["Acrobacia", "Arcanismo", "Atletismo", "Atuação", "Enganação", "Furtividade", "História", "Intimidação", "Intuição", "Investigação", "Lidar com Animais", "Medicina", "Natureza", "Percepção", "Persuasão", "Prestidigitação", "Religião", "Sobrevivência"]) {
    assert.match(htmlSource, new RegExp(nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});
