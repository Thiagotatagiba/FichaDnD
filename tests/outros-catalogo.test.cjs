const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const root = path.resolve(__dirname, "..");
const dir = path.join(root, "assets/data/itens/outros");
const registro = JSON.parse(
  fs.readFileSync(path.join(dir, "registro.json"), "utf8"),
);
const catalogos = registro.catalogos.map((entrada) => ({
  entrada,
  dados: JSON.parse(fs.readFileSync(path.join(dir, entrada.arquivo), "utf8")),
}));
const vm = require("node:vm");

test("consumir reduz uma unidade, registra no histórico e respeita zero", () => {
  const fonte = fs.readFileSync(path.join(root, "js/modules/outros-catalogo.js"), "utf8");
  const inicio = fonte.indexOf("function consumirOutroDoCard(");
  const fim = fonte.indexOf("\nfunction tipoCatalogoOutro", inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  let quantidade = 2;
  const eventos = [];
  const contexto = {
    itemLegadoOutro: () => ({ nome: "Tocha", consumivel: true, quantidade }),
    camposOutro: () => ({ set: (campo, valor) => {
      assert.equal(campo, "quantidade");
      quantidade = valor;
    } }),
    adicionarRegistroHistoricoCombate: (...args) => eventos.push(args),
    atualizarResumosOutros() {},
    atualizarPesoAtualInventario() {},
    atualizarListaArmasEquipamento() {},
  };
  const consumir = vm.runInNewContext(`${fonte.slice(inicio, fim)}; consumirOutroDoCard`, contexto);
  consumir({});
  consumir({});
  consumir({});
  assert.equal(quantidade, 0);
  assert.equal(eventos.length, 2);
  assert.match(eventos[0][1], /Tocha: 2 → 1/);
});

test("registro de Outros carrega catálogos separados e cada item pertence ao tipo declarado", () => {
  assert.equal(registro.versaoSchema, 1);
  assert.equal(registro.sistema, "dnd5e-2014");
  assert.equal(
    new Set(registro.catalogos.map((c) => c.tipo)).size,
    registro.catalogos.length,
  );
  for (const { entrada, dados } of catalogos) {
    assert.equal(dados.versaoSchema, 1, entrada.arquivo);
    assert.equal(
      dados.sistema,
      entrada.tipo === "gemas-tesouro-2024" ? "dnd5e-2024" : "dnd5e-2014",
      entrada.arquivo,
    );
    assert.ok(Array.isArray(dados.itens), entrada.arquivo);
    for (const item of dados.itens)
      assert.equal(item.tipo, entrada.tipo, `${entrada.arquivo}: ${item.id}`);
  }
});

test("catálogo 2024 contém todas as 52 gemas por faixa de valor, com IDs ingleses", () => {
  const gemas = catalogos.find((c) => c.entrada.tipo === "gemas-tesouro-2024")?.dados;
  assert.ok(gemas, "categoria de gemas ausente");
  assert.equal(gemas.itens.length, 52);
  const faixas = new Map([[10, 12], [50, 12], [100, 10], [500, 6], [1000, 8], [5000, 4]]);
  for (const [valor, quantidade] of faixas) {
    assert.equal(gemas.itens.filter((item) => item.custo.valor === valor).length, quantidade);
  }
  for (const item of gemas.itens) {
    assert.equal(item.tipo, "gemas-tesouro-2024");
    assert.equal(item.custo.moeda, "po");
    assert.equal(item.pesoKg, null);
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(item.nomeOriginal && item.nome);
  }
  assert.equal(gemas.itens.find((item) => item.id === "diamond")?.custo.valor, 5000);
});

test("carregador aceita a edição 2024 declarada na categoria de gemas", async () => {
  const fonte = fs.readFileSync(path.join(root, "js/modules/outros-catalogo.js"), "utf8");
  const inicio = fonte.indexOf("async function carregarCatalogoOutros()");
  const fim = fonte.indexOf("\nfunction atualizarResumosOutros()", inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const estadoCatalogoOutros = { registro: null, itens: [] };
  const fetch = async (url) => {
    const arquivo = url.split("/").at(-1).split("?")[0];
    return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(dir, arquivo), "utf8")) };
  };
  const carregar = vm.runInNewContext(`${fonte.slice(inicio, fim)}; carregarCatalogoOutros`, { estadoCatalogoOutros, fetch });
  await carregar();
  assert.equal(estadoCatalogoOutros.itens.filter((item) => item.tipo === "gemas-tesouro-2024").length, 52);
});

test("catálogos têm IDs únicos, valores rastreáveis e somente itens comuns", () => {
  const ids = new Set();
  for (const { entrada, dados } of catalogos)
    for (const item of dados.itens) {
      assert.ok(
        item.id && item.nome,
        `${entrada.arquivo} contém item sem ID/nome`,
      );
      assert.ok(!ids.has(item.id), `ID duplicado: ${item.id}`);
      ids.add(item.id);
      assert.equal(
        item.raridade,
        "comum",
        `${item.id} não deveria ser mágico nesta entrega`,
      );
      assert.ok(
        item.custo &&
          (item.custo.valor === null ||
            (Number.isFinite(item.custo.valor) && item.custo.valor >= 0)),
      );
      assert.ok(
        item.pesoKg === null ||
          (Number.isFinite(item.pesoKg) && item.pesoKg >= 0),
      );
    }
  assert.equal(
    catalogos.find((c) => c.entrada.tipo === "pocoes").dados.itens.length,
    0,
  );
});

test("instrumentos têm proficiência individual e opção de foco arcano sem automatizar regras", () => {
  const instrumentos = catalogos.find(
    (c) => c.entrada.tipo === "instrumentos-musicais",
  ).dados.itens;
  assert.ok(instrumentos.length > 0);
  assert.equal(
    new Set(instrumentos.map((item) => item.proficienciaId)).size,
    instrumentos.length,
  );
  assert.ok(instrumentos.every((item) => item.podeSerFocoArcano === true));
  assert.doesNotMatch(
    fs.readFileSync(path.join(root, "js/modules/outros-catalogo.js"), "utf8"),
    /proficienciaId.*(?:somar|bonus|bônus)/i,
  );
});

test("criação personalizada pede um tipo e limita proficiência a ferramentas/kits e instrumentos", () => {
  const fonte = fs.readFileSync(
    path.join(root, "js/modules/outros-catalogo.js"),
    "utf8",
  );
  assert.match(
    fonte,
    /data-acao="criar"\]\'\)\.onclick = abrirEscolhaTipoOutro/,
  );
  assert.match(
    fonte,
    /function tipoAceitaProficienciaOutro\(tipo\)\s*\{\s*return tipo === "ferramentas-kits" \|\| tipo === "instrumentos-musicais";/,
  );
  assert.match(
    fonte,
    /modal\.querySelector\("\.outro-campo-proficiencia"\)\?\.remove\(\)/,
  );
  assert.doesNotMatch(
    fonte,
    /querySelector\('\[data-editor="proficiencia"\]'\)/,
  );
});

test("card de consumível mostra quantidade em selo e mantém edição no modal", () => {
  const fonte = fs.readFileSync(
    path.join(root, "js/modules/outros-catalogo.js"),
    "utf8",
  );
  const renderer = fonte.slice(
    fonte.indexOf("function atualizarResumosOutros()"),
    fonte.indexOf("function capturarOutro()"),
  );
  assert.match(renderer, /if \(item\.consumivel\) \{[\s\S]*?"outro-quantidade-selo"/);
  assert.doesNotMatch(renderer, /document\.createElement\("input"\)/);
  assert.match(fonte, /f\.set\("quantidade", valor\);[\s\S]*?atualizarResumosOutros\(\)/);
  assert.match(fonte, /if \(item\.consumivel\) \{[\s\S]*?elOutro\("span", "Quantidade"\)/);
  assert.match(fonte, /linhaResumo\.append\(quantidade\)[\s\S]*?linhaResumo\.append\(valores\)[\s\S]*?details\.append\(linhaResumo\)/);
  assert.match(fonte, /remover\.className = "inventario-remover-icone"/);
  assert.match(fonte, /class="magia-modal-acoes"><button type="button" class="modal-fechar-xp"/);
  assert.match(fonte, /class="modal-fechar-xp" data-acao="fechar"/);
  assert.doesNotMatch(fonte, /class="magia-modal-botao modal-fechar-xp"/);
  assert.match(
    fs.readFileSync(path.join(root, "css/card-itens.css"), "utf8"),
    /\.outro-modal-quantidade\s*\{[^}]*margin:\s*0;/,
  );
  assert.match(
    fs.readFileSync(path.join(root, "css/card-itens.css"), "utf8"),
    /\.inventario-modal-acoes-inferior \.inventario-editar-icone\s*\{/,
  );
  for (const arquivo of [
    "armas-catalogo.js",
    "armaduras-catalogo.js",
    "escudos-catalogo.js",
    "vestimentas-catalogo.js",
  ]) {
    const fonteCatalogo = fs.readFileSync(
      path.join(root, "js/modules", arquivo),
      "utf8",
    );
    assert.match(fonteCatalogo, /editar\.className = "inventario-editar-icone"/);
    assert.match(fonteCatalogo, /acoesRemocao\.append\(editar, remover\)/);
    assert.match(fonteCatalogo, /class="modal-fechar-xp" data-acao="fechar"/);
    assert.doesNotMatch(fonteCatalogo, /class="magia-modal-botao modal-fechar-xp"/);
  }
  const municoes = fs.readFileSync(
    path.join(root, "js/modules/municoes-catalogo.js"),
    "utf8",
  );
  assert.match(municoes, /close\.className="modal-fechar-xp"/);
  assert.doesNotMatch(municoes, /close\.className="magia-modal-botao modal-fechar-xp"/);
  assert.match(
    municoes,
    /detailActions\.className="inventario-modal-acoes-inferior municao-detalhe-acoes";detailActions\.append\(edit,remove\)/,
  );
});

test("proficiência de ferramentas usa ID do catálogo e mantém compatibilidade legada", () => {
  const fonte = fs.readFileSync(
    path.join(root, "js/modules/outros-catalogo.js"),
    "utf8",
  );
  const contexto = vm.createContext({
    document: { addEventListener() {}, getElementById: () => null },
    window: {},
  });
  vm.runInContext(fonte, contexto);
  contexto.itensFerramentas = [
    {
      id: "thieves-tools",
      tipo: "ferramentas-kits",
      proficienciaId: "tool-proficiency-legacy",
    },
    { id: "climbers-kit", tipo: "ferramentas-kits", proficienciaId: null },
  ];

  assert.equal(
    vm.runInContext(
      'obterIdProficienciaOutro({ id: "thieves-tools", tipo: "ferramentas-kits" }, itensFerramentas)',
      contexto,
    ),
    "thieves-tools",
  );
  assert.equal(
    vm.runInContext(
      'obterIdProficienciaOutro({ id: "climbers-kit", tipo: "ferramentas-kits" }, itensFerramentas)',
      contexto,
    ),
    "",
  );
  assert.equal(
    vm.runInContext(
      'obterIdProficienciaOutro({ id: "", tipo: "ferramentas-kits", proficienciaId: "tool-proficiency-legacy" }, itensFerramentas)',
      contexto,
    ),
    "tool-proficiency-legacy",
  );
});

test("seletor de ferramentas pesquisa o catálogo sem oferecer itens sem proficiência", () => {
  const fonte = fs.readFileSync(
    path.join(root, "js/modules/ferramentas-proficiencias.js"),
    "utf8",
  );
  const html = fs.readFileSync(
    path.join(root, "ficha/FichaDnD_2024.html"),
    "utf8",
  );
  const contexto = vm.createContext({
    document: { getElementById: () => null },
    window: {},
  });
  vm.runInContext(fonte, contexto);
  contexto.catalogoFerramentas = catalogos.find(
    ({ entrada }) => entrada.tipo === "ferramentas-kits",
  ).dados.itens;

  const resultado = JSON.parse(
    vm.runInContext(
      'JSON.stringify(filtrarFerramentasComProficiencia([{ id: "ferramenta-a", nome: "Ferramenta A", proficienciaId: "tool-a" }, { id: "kit-b", nome: "Kit B", proficienciaId: null }, { id: "kit-c", nome: "Kit C", proficienciaId: "  " }]))',
      contexto,
    ),
  );
  assert.deepEqual(resultado, [
    { id: "ferramenta-a", nome: "Ferramenta A", proficienciaId: "tool-a" },
  ]);
  assert.match(fonte, /ferramentas-kits\.json/);
  assert.match(html, /id="ferramentasBusca"/);
  assert.match(html, /id="ferramentasFiltro"/);
  assert.match(html, /id="ferramentasOpcoes"/);
  assert.match(fonte, /instrumentos-musicais\.json/);
  assert.match(fonte, /catalogoTipo/);
  assert.match(fonte, /window\.__atualizarTagsFerramentas/);
  const catalogoElegivel = JSON.parse(
    vm.runInContext(
      "JSON.stringify(filtrarFerramentasComProficiencia(catalogoFerramentas))",
      contexto,
    ),
  );
  assert.ok(catalogoElegivel.some((item) => item.id === "thieves-tools"));
  assert.ok(!catalogoElegivel.some((item) => item.id === "climbers-kit"));

  const fonteImportacao = fs.readFileSync(
    path.join(root, "js/modules/importacao.js"),
    "utf8",
  );
  assert.match(fonteImportacao, /window\.__atualizarTagsFerramentas\(\)/);
});
