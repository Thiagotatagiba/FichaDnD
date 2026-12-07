const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const raiz = path.resolve(__dirname, '..');

test('catálogo inclui Holy Symbol genérico com edição explícita e valores variáveis', () => {
  const catalogo = JSON.parse(fs.readFileSync(path.join(raiz, 'assets/data/itens/outros/focos-conjuracao.json'), 'utf8'));
  const item = catalogo.itens.find((registro) => registro.id === 'holy-symbol');
  assert.ok(item);
  assert.equal(item.nomeOriginal, 'Holy Symbol');
  assert.deepEqual(item.edicoes, [2014, 2024]);
  assert.equal(item.tipo, 'focos-conjuracao');
  assert.equal(item.grupo, 'simbolo-sagrado');
  assert.equal(item.custo.valor, null);
  assert.equal(item.pesoKg, null);
  assert.ok(item.fontes.some((fonte) => fonte.includes('/br-2024/equipment')));
});

test('novo Clérigo 2024 recebe símbolo genérico sem alterar payload ou importações', () => {
  const fonte = fs.readFileSync(path.join(raiz, 'js/modules/entrada-criacao.js'), 'utf8');
  const contexto = vm.createContext({ gerarId: () => 'instancia-teste' });
  vm.runInContext(fonte, contexto);
  const entrada = { classeNomeID: 'clerigo', classeRegrasEdicao: '2024' };
  contexto.entrada = entrada;
  const novo = vm.runInContext('prepararPayloadCriacaoComEquipamento(entrada)', contexto);
  assert.equal(entrada.outros, undefined);
  assert.equal(novo.outros.length, 1);
  assert.equal(novo.outros[0].id, 'instancia-teste');
  assert.equal(novo.outros[0].outro_catalogo_id, 'holy-symbol');
  assert.equal(novo.outros[0].outro_quantidade, '1');
  assert.equal(novo.outros[0].outro_preco_definido, 'false');
  assert.equal(novo.outros[0].outro_peso_definido, 'false');
  assert.match(fonte, /aplicarDadosFicha\(prepararPayloadCriacaoComEquipamento\(transporte\.payload\)\)/);
  for (const antigo of [
    { classeNomeID: 'clerigo' },
    { classeNomeID: 'clerigo', classeRegrasEdicao: '2014' },
    { classeNomeID: 'mago', classeRegrasEdicao: '2024' },
  ]) {
    contexto.entrada = antigo;
    assert.equal(vm.runInContext('prepararPayloadCriacaoComEquipamento(entrada)', contexto), antigo);
  }
});

test('entrada de criação aplica o símbolo padrão somente depois de validar o payload', async () => {
  const fonte = fs.readFileSync(path.join(raiz, 'js/modules/entrada-criacao.js'), 'utf8');
  const payload = { classeNomeID: 'clerigo', classeRegrasEdicao: '2024', for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  const aplicados = [];
  const contexto = vm.createContext({
    gerarId: () => 'instancia-criacao',
    URLSearchParams,
    sessionStorage: { removeItem() {} },
    window: {
      name: `DND_CREATE:${JSON.stringify({ token: 'abc', previousName: '', payload })}`,
      location: { search: '?modo=criacao&token=abc', pathname: '/ficha.html', hash: '' },
      history: { state: null, replaceState() {} },
      DND_PERSONAGEM_OPTIONS: { classes: [['clerigo']], races: [], alignments: [], regrasSubclasse: {} },
    },
    aplicarDadosFicha: async (dados) => { aplicados.push(dados); return true; },
  });
  vm.runInContext(fonte, contexto);
  assert.equal(await vm.runInContext('processarModoEntradaCriacao()', contexto), true);
  assert.equal(aplicados.length, 1);
  assert.equal(aplicados[0].outros[0].outro_catalogo_id, 'holy-symbol');
  assert.equal(payload.outros, undefined);
});
