const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const classe = fs.readFileSync(path.join(root, 'js/modules/classe.js'), 'utf8');
const card = fs.readFileSync(path.join(root, 'js/modules/card-classe.js'), 'utf8');
const catalogo2024 = JSON.parse(fs.readFileSync(
  path.join(root, 'assets/data/classes/caracteristica_clerigo.json'), 'utf8',
));

function extrairFuncao(nome) {
  const inicio = classe.indexOf(`function ${nome}(`);
  assert.ok(inicio >= 0, `${nome} precisa existir`);
  const corpo = classe.slice(inicio);
  const proxima = corpo.indexOf('\n      function ', 1);
  return proxima < 0 ? corpo : corpo.slice(0, proxima);
}

function determinar(classeNome, opcoes = {}, valorCampo = '2024') {
  const contexto = {
    document: { getElementById: () => ({ value: valorCampo }) },
    normalizarTextoClasse: (valor) => String(valor || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(),
  };
  vm.createContext(contexto);
  vm.runInContext(extrairFuncao('determinarEdicaoClerigo'), contexto);
  return contexto.determinarEdicaoClerigo(classeNome, opcoes);
}

test('importação legada sem marcador conserva regras 2014, mesmo com padrão 2024', () => {
  const salvo = { nome: 'Clérigo', niveis: [{ nivel: '1°', caracteristicas: 'Domínio Divino' }] };
  assert.equal(determinar('clerigo', { dadosImportados: { classeData: JSON.stringify(salvo) } }), '2014');
});

test('importação 2024 usa marcador explícito ou metadado do catálogo', () => {
  assert.equal(determinar('clerigo', { dadosImportados: { classeData: '' }, edicaoSalva: '2024' }), '2024');
  const salvo = { nome: 'Clérigo', sistema: 'dnd5e-2024' };
  assert.equal(determinar('clerigo', { dadosImportados: { classeData: JSON.stringify(salvo) } }), '2024');
});

test('clérigo novo segue 2024 e seleção antiga na sessão segue 2014', () => {
  assert.equal(determinar('clerigo'), '2024');
  assert.equal(determinar('clerigo', {}, '2014'), '2014');
  assert.equal(determinar('mago'), '2024');
});

test('seletor oferece quatro domínios de 2024 no nível 3 e mantém sete legados separados', () => {
  const contexto = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data/personagem-opcoes.js'), 'utf8'), contexto);
  assert.deepEqual(Array.from(contexto.window.DND_PERSONAGEM_OPTIONS.subclasses.clerigo), [
    'Domínio da Vida', 'Domínio da Luz', 'Domínio da Trapaça', 'Domínio da Guerra',
  ]);
  assert.equal(contexto.window.DND_PERSONAGEM_OPTIONS.subclassesLegado2014.clerigo.length, 7);
  assert.equal(contexto.window.DND_PERSONAGEM_OPTIONS.regrasSubclasse.clerigo.nivel, 3);
});

test('card 2024 apresenta características de cada domínio nos níveis 3, 6 e 17', () => {
  const inicio = card.indexOf('function caracteristicasDoNivelClasse(');
  const fim = card.indexOf('\nfunction ', inicio + 1);
  assert.ok(inicio >= 0 && fim > inicio);
  const contexto = {
    window: {},
    dadosClasse: catalogo2024,
    nivelCaracteristicaValor: (valor) => parseInt(String(valor), 10),
  };
  vm.createContext(contexto);
  vm.runInContext(card.slice(inicio, fim), contexto);
  for (const [dominio, regras] of Object.entries(catalogo2024.subclasses)) {
    for (const nivel of [3, 6, 17]) {
      const registro = catalogo2024.niveis.find((item) => parseInt(item.nivel, 10) === nivel);
      const itens = contexto.caracteristicasDoNivelClasse(registro, dominio, regras);
      const nomes = itens.map((item) => item.nome);
      for (const esperado of regras[nivel]?.add || []) {
        assert.ok(nomes.includes(esperado), `${dominio} nível ${nivel}: ${esperado}`);
        assert.ok(catalogo2024.descricoes[esperado], `descrição ausente: ${esperado}`);
      }
    }
  }
});

test('carregador usa catálogo legado para backup e catálogo novo para caminho principal', async () => {
  const inicio = classe.indexOf('async function carregarJSONClasse(');
  const fim = classe.indexOf('\n      // Helper para carregar JSON via XMLHttpRequest', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const legado = JSON.parse(fs.readFileSync(
    path.join(root, 'assets/data/classes/clerigo-2014.backup.json'), 'utf8',
  ));
  const contexto = {
    window: { CLASSES_EMBUTIDAS: { clerigo: catalogo2024 }, CLASSES_LEGADAS_2014: { clerigo: legado } },
    console: { log() {} },
  };
  vm.createContext(contexto);
  vm.runInContext(classe.slice(inicio, fim), contexto);
  const antigo = await contexto.carregarJSONClasse(
    '../assets/data/classes/clerigo-2014.backup.json', 'clerigo',
  );
  const novo = await contexto.carregarJSONClasse(
    '../assets/data/classes/caracteristica_clerigo.json', 'clerigo',
  );
  assert.equal(Object.keys(antigo.subclasses).length, 7);
  assert.equal(Object.keys(novo.subclasses).length, 4);
  assert.equal(novo.sistema, 'dnd5e-2024');
});

test('ficha antiga sem classeData resolve o caminho do backup, nunca o JSON 2024', () => {
  assert.equal(determinar('clerigo', { dadosImportados: { classeData: '' } }), '2014');
  const inicio = classe.indexOf('function caminhoArquivoCaracteristica(');
  const fim = classe.indexOf('\n      function preencherSelectArquivosCaracteristica(', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const contexto = {};
  vm.createContext(contexto);
  vm.runInContext(classe.slice(inicio, fim), contexto);
  assert.equal(contexto.caminhoArquivoCaracteristica('clerigo-2014.backup.json'),
    '../assets/data/classes/clerigo-2014.backup.json');
});

test('seletor preserva domínio de suplemento importado ao recalcular nível legado', () => {
  const opcoesContexto = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data/personagem-opcoes.js'), 'utf8'), opcoesContexto);
  const options = opcoesContexto.window.DND_PERSONAGEM_OPTIONS;
  const lista = [];
  let valor = '';
  const select = {
    dataset: { pendingValue: 'Domínio da Ordem' },
    options: lista,
    get value() { return valor; },
    set value(v) { valor = lista.some((item) => item.value === v) ? v : ''; },
    set innerHTML(_) { lista.length = 0; valor = ''; },
  };
  const container = { classList: { add() {}, remove() {} } };
  const nivel = { value: '1' };
  const campos = {
    containerSubclasse: container, subclasse: select,
    classeNivelID: nivel, classeNomeID: { value: 'clerigo' },
    classeRegrasEdicao: { value: '2014' },
  };
  const inicio = fs.readFileSync(path.join(root, 'js/data/racas-subclasses.js'), 'utf8')
    .indexOf('function atualizarSubclasses(');
  const fonte = fs.readFileSync(path.join(root, 'js/data/racas-subclasses.js'), 'utf8');
  const fim = fonte.indexOf('\nfunction atualizarSubclasse(', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const contexto = {
    window: { DND_PERSONAGEM_OPTIONS: options },
    document: { getElementById: (id) => campos[id] },
    garantirCampoSubclasseComoSelect: () => select,
    normalizarChaveSubclasseClasse: (v) => String(v || '').toLowerCase(),
    SUBCLASSES: options.subclasses,
    obterRegraSubclasse: () => options.regrasSubclasse.clerigo,
    obterCustomizacaoFicha: () => '',
    adicionarOpcaoSubclasse: (_select, v) => lista.push({ value: v, textContent: v }),
    sincronizarResumoCaracteristicas: () => {},
  };
  vm.createContext(contexto);
  vm.runInContext(fonte.slice(inicio, fim), contexto);
  contexto.atualizarSubclasses('clerigo');
  assert.equal(select.value, 'Domínio da Ordem');
  assert.equal(lista.length, 9); // opção vazia + sete do livro + valor legado salvo
  nivel.value = '2';
  contexto.atualizarSubclasses('clerigo');
  assert.equal(select.value, 'Domínio da Ordem');
});

test('payload de criação do Clérigo aceita marcador 2024 e rejeita edição incoerente', () => {
  const fonte = fs.readFileSync(path.join(root, 'js/modules/entrada-criacao.js'), 'utf8');
  const inicio = fonte.indexOf('function validarPayloadCriacao(');
  const fim = fonte.indexOf('\nasync function processarModoEntradaCriacao(', inicio);
  assert.ok(inicio >= 0 && fim > inicio);
  const opcoesContexto = { window: {}, document: { addEventListener() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data/personagem-opcoes.js'), 'utf8'), opcoesContexto);
  const contexto = { window: { DND_PERSONAGEM_OPTIONS: opcoesContexto.window.DND_PERSONAGEM_OPTIONS } };
  vm.createContext(contexto);
  vm.runInContext(fonte.slice(inicio, fim), contexto);
  const base = { classeNomeID: 'clerigo', classeRegrasEdicao: '2024',
    for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 };
  assert.equal(contexto.validarPayloadCriacao(base), '');
  assert.equal(contexto.validarPayloadCriacao({ ...base, classeRegrasEdicao: '2014' }), '');
  assert.equal(contexto.validarPayloadCriacao({ ...base, classeNomeID: 'mago' }), '');
  assert.match(contexto.validarPayloadCriacao({ ...base, classeNomeID: 'classe-inexistente' }), /classe escolhida/);
  assert.match(fs.readFileSync(path.join(root, 'js/modules/criar-personagem.js'), 'utf8'),
    /else if \(classeValida\) \{\s*personagem\.classeRegrasEdicao = "2024"/);
});

test('página de criação solicita scripts versionados sem reaproveitar cache legado', () => {
  const html = fs.readFileSync(path.join(root, 'criar-personagem.html'), 'utf8');
  const inicio = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const versao = inicio.match(/CAMINHO_CRIACAO = "criar-personagem\.html\?v=([a-z0-9-]+)"/)?.[1];
  assert.ok(versao);
  assert.ok(versao.startsWith('classes-phb-2024-3'));
  assert.match(html, /src="js\/data\/personagem-opcoes\.js\?v=classes-phb-2024-1/);
  assert.match(html, /src="js\/modules\/criar-personagem\.js\?v=classes-phb-2024-3/);
});
