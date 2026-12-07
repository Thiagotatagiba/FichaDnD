const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const pasta = path.join(__dirname, '..', 'assets', 'data', 'magias');
const slug = (nome) => nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

test('todos os registros de magia possuem ID inglês estável e sem colisões', () => {
  const vistos = new Set();
  for (let nivel = 0; nivel <= 9; nivel++) {
    const magias = JSON.parse(fs.readFileSync(path.join(pasta, `magias-nivel-${nivel}.json`), 'utf8'));
    for (const magia of magias) {
      const nomeOriginal = magia.nomeOriginal || magia.nome.match(/\(([^()]*)\)$/)?.[1];
      assert.ok(nomeOriginal, `Nome original ausente: ${magia.nome}`);
      assert.equal(magia.id, slug(nomeOriginal), magia.nome);
      assert.ok(!vistos.has(magia.id), `ID repetido: ${magia.id}`);
      vistos.add(magia.id);
    }
  }
  assert.equal(vistos.size, 113);
});

test('IDs numéricos dos truques continuam disponíveis como aliases legados', () => {
  const magias = JSON.parse(fs.readFileSync(path.join(pasta, 'magias-nivel-0.json'), 'utf8'));
  assert.equal(magias.length, 42);
  magias.forEach((magia, indice) => assert.equal(magia.idLegado, `cantrip_${String(indice + 1).padStart(3, '0')}`));
});

test('resolução procura ID canônico, depois legado, e não inventa magias ausentes', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'modules', 'magias.js'), 'utf8');
  const contexto = vm.createContext({});
  vm.runInContext(codigo, contexto);
  const nivelZero = JSON.parse(fs.readFileSync(path.join(pasta, 'magias-nivel-0.json'), 'utf8'));
  const nivelUm = JSON.parse(fs.readFileSync(path.join(pasta, 'magias-nivel-1.json'), 'utf8'));
  contexto.catalogoTeste = [...nivelZero, ...nivelUm];
  assert.equal(vm.runInContext('resolverMagiaCatalogoPorId(catalogoTeste, "sacred-flame").id', contexto), 'sacred-flame');
  assert.equal(vm.runInContext('resolverMagiaCatalogoPorId(catalogoTeste, "cantrip_008").id', contexto), 'sacred-flame');
  assert.equal(vm.runInContext('resolverMagiaCatalogoPorId(catalogoTeste, "bless").id', contexto), 'bless');
  assert.equal(vm.runInContext('resolverMagiaCatalogoPorId(catalogoTeste, "guidance")', contexto), null);
  assert.equal(nivelZero[7].id, 'sacred-flame');
});

test('ID canônico prevalece sobre alias e alias ambíguo é rejeitado', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'modules', 'magias.js'), 'utf8');
  const contexto = vm.createContext({});
  vm.runInContext(codigo, contexto);
  contexto.catalogoTeste = [{ id: 'alpha', idLegado: 'antigo' }, { id: 'antigo' }];
  assert.equal(vm.runInContext('resolverMagiaCatalogoPorId(catalogoTeste, "antigo").id', contexto), 'antigo');
  contexto.catalogoTeste = [{ id: 'alpha', idLegado: 'antigo' }, { id: 'beta', idLegado: 'antigo' }];
  assert.throws(() => vm.runInContext('resolverMagiaCatalogoPorId(catalogoTeste, "antigo")', contexto), /ambíguo/i);
});

test('consulta por ID carrega o catálogo e a busca do seletor aceita alias legado', async () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'modules', 'magias.js'), 'utf8');
  const nivelZero = JSON.parse(fs.readFileSync(path.join(pasta, 'magias-nivel-0.json'), 'utf8'));
  const contexto = vm.createContext({
    fetch: async (url) => ({ ok: true, json: async () => url.endsWith('magias-nivel-0.json') ? nivelZero : [] }),
    normalizarTextoComparacao: (texto) => String(texto || '').toLowerCase(),
  });
  vm.runInContext(codigo, contexto);
  const encontrada = await vm.runInContext('buscarMagiaCatalogoPorId("cantrip_008")', contexto);
  assert.equal(encontrada.id, 'sacred-flame');
  assert.equal(await vm.runInContext('buscarMagiaCatalogoPorId("guidance")', contexto), null);
  vm.runInContext(`
    estadoModalSelecaoMagia.magias = catalogoTeste;
    estadoModalSelecaoMagia.nivel = 0;
    estadoModalSelecaoMagia.classeSelecionada = 'todas';
    estadoModalSelecaoMagia.busca = 'cantrip_008';
  `, Object.assign(contexto, { catalogoTeste: nivelZero }));
  assert.equal(vm.runInContext('obterMagiasCatalogoFiltradas()[0].id', contexto), 'sacred-flame');
});

test('normalização de magia salva mantém ID legado e metadados personalizados', () => {
  const codigo = fs.readFileSync(path.join(__dirname, '..', 'js', 'modules', 'magias.js'), 'utf8');
  const contexto = vm.createContext({ gerarId: () => 'novo' });
  vm.runInContext(codigo, contexto);
  contexto.registroSalvo = { id: 'cantrip_008', nome: 'Chama Sagrada personalizada', notasMesa: 'Mantida' };
  const magia = vm.runInContext('normalizarMagiaRegistro(registroSalvo, 0)', contexto);
  assert.equal(magia.id, 'cantrip_008');
  assert.equal(magia.nome, 'Chama Sagrada personalizada');
  assert.equal(magia.notasMesa, 'Mantida');
});
