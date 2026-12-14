const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function harness() {
  const saves = { count: 0 };
  const talentos = { renders: 0 };
  const remocoesOrigem = [];
  const classe = {
    id: 'fighter', edicao: 2024,
    niveis: [
      { nivel: 1, caracteristicasIds: ['feature-one'] },
      { nivel: 3, caracteristicasIds: ['feature-three'] },
    ],
    caracteristicasClasse: [
      { id: 'feature-one', nome: 'Feature One', descricao: 'Catalog text one.' },
      { id: 'feature-three', nome: 'Feature Three', descricao: 'Catalog text three.' },
    ],
    subclasses: {
      champion: { id: 'champion', caracteristicas: [{ id: 'champion-feature', nivel: 3 }] },
    },
  };
  const personagem = {
    propriedadesClasse: {
      classeId: 'fighter', caracteristicasIds: ['feature-one'], caracteristicasSubclasseIds: [],
    },
  };
  const context = vm.createContext({
    Event,
    personagem,
    window: {
      personagem,
      CLASSES_EMBUTIDAS: { guerreiro: classe },
      inicializarTalentos() { talentos.renders += 1; },
      __salvarRascunhoAtivoFichaAgora() { saves.count += 1; },
      FichaDnDInventarioOrigem: { remover(origem) { remocoesOrigem.push(origem); return 1; } },
    },
  });
  vm.runInContext(read('js/modules/classe-identidade.js'), context);
  return { api: context.window.FichaDnDClasseIdentidade, classe, personagem, saves, talentos, remocoesOrigem };
}

test('importar uma característica registra só seu ID e permite removê-la sem duplicação', () => {
  const { api, personagem, saves, talentos } = harness();
  assert.equal(api.definirCaracteristicaImportada('feature-one', true), true);
  assert.equal(api.estaCaracteristicaImportada('feature-one'), true);
  assert.deepEqual(Array.from(personagem.propriedadesClasse.caracteristicasImportadasIds), ['feature-one']);
  assert.deepEqual(Array.from(personagem.talentosEstruturados.classe, (item) => item.id), ['feature-one']);
  assert.equal(talentos.renders, 1, 'a lista de propriedades reidrata da referência ao importar');
  assert.equal(api.definirCaracteristicaImportada('feature-one', true), true);
  assert.deepEqual(Array.from(personagem.propriedadesClasse.caracteristicasImportadasIds), ['feature-one']);
  assert.equal(api.definirCaracteristicaImportada('feature-one', false), true);
  assert.equal(api.estaCaracteristicaImportada('feature-one'), false);
  assert.equal(api.definirCaracteristicaImportada('feature-three', true), false, 'não aceita característica futura/não adquirida');
  assert.equal(saves.count, 3);
});

test('excluir Equipamento Inicial da Classe remove apenas os itens marcados e libera nova importação', () => {
  const { api, classe, personagem, remocoesOrigem } = harness();
  classe.referencias = { equipamentoInicial: { opcaoA: [] } };
  const props = personagem.propriedadesClasse;
  props.caracteristicasIds.push('starting-equipment');
  props.caracteristicasImportadasIds ||= [];
  props.caracteristicasImportadasIds.push('starting-equipment');
  props.equipamentoInicialOpcaoId = 'option-a';
  props.equipamentoInicialInventarioOpcaoId = 'option-a';
  props.equipamentoInicialImportado = true;

  assert.equal(api.definirCaracteristicaImportada('starting-equipment', false), true);
  assert.deepEqual(JSON.parse(JSON.stringify(remocoesOrigem)), [{ tipo: 'class', entidadeId: 'fighter', caracteristicaId: 'starting-equipment' }]);
  assert.equal(props.equipamentoInicialImportado, false);
  assert.equal(Object.hasOwn(props, 'equipamentoInicialInventarioOpcaoId'), false);
  assert.equal(props.equipamentoInicialOpcaoId, 'option-a', 'a opção fica selecionada para permitir importar novamente');
});

test('característica visível Conjuração resolve para o ID spellcasting do catálogo 2024', () => {
  const catalogo = JSON.parse(read('assets/data/classes/caracteristica_clerigo.json'));
  const source = read('js/modules/card-classe.js');
  const start = source.indexOf('function caracteristicasDoNivelClasse(');
  const end = source.indexOf('\nfunction estadoBotaoImportacaoClasse(', start);
  assert.ok(start >= 0 && end > start);
  const context = vm.createContext({
    window: {
      personagem: { propriedadesClasse: { classeId: 'cleric' } },
      FichaDnDClasseIdentidade: { porId: () => catalogo },
    },
    dadosClasse: catalogo,
    nivelCaracteristicaValor: (nivel) => Number.parseInt(String(nivel).replace(/\D/g, ''), 10) || 1,
  });
  vm.runInContext(source.slice(start, end), context);
  const feature = Array.from(context.caracteristicasDoNivelClasse(catalogo.niveis[0], '', {}))
    .find((item) => item.nome === 'Conjuração');
  assert.equal(feature.id, 'spellcasting');
  assert.match(feature.descricao, /Símbolo Sagrado/);
});

test('ao reconstruir propriedades, mantém importações válidas e elimina IDs fora do nível', () => {
  const { api, classe } = harness();
  const props = api.construir(classe, 1, '', {
    classeId: 'fighter',
    caracteristicasImportadasIds: ['feature-one', 'feature-three', 'unknown'],
  });
  assert.deepEqual(Array.from(props.caracteristicasImportadasIds), ['feature-one']);
});

test('reidrata na lista da ficha apenas as características escolhidas para importar', () => {
  const { api, classe } = harness();
  const props = api.construir(classe, 3, '', {
    classeId: 'fighter', caracteristicasImportadasIds: ['feature-three'],
  });
  const lista = api.reidratarTalentosClasse(props);
  assert.deepEqual(Array.from(lista, (item) => item.id), ['feature-three']);
  assert.equal(lista[0].descricao, 'Catalog text three.');
});

test('card da característica tem ação por ID e mantém fora da ficha o conteúdo do catálogo', () => {
  const card = read('js/modules/card-classe.js');
  const html = read('ficha/FichaDnD_2024.html');
  assert.match(card, /classe-caracteristica-importar/);
  assert.match(card, /alternarImportacaoCaracteristicaClasse\(item\.id\)/);
  assert.match(card, /Registrar somente o ID/);
  assert.doesNotMatch(html, /id="caracteristicaClasseImportar"|id="caracteristicaClasseArquivo"/);
});

test('reidrata as perícias importadas nos selects ao reconstruir o card de traços básicos', () => {
  const source = read('js/modules/card-classe.js');
  const start = source.indexOf('function periciasEscolhidasSalvasClasse(');
  const end = source.indexOf('\nfunction importarPericiasSelecionadasClasse(', start);
  assert.ok(start >= 0 && end > start);
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  const ids = context.periciasEscolhidasSalvasClasse({ periciasEscolhidasIds: ['history', 'insight'] });
  const selects = [
    { value: '', options: [{ value: '' }, { value: 'history' }, { value: 'insight' }] },
    { value: '', options: [{ value: '' }, { value: 'history' }, { value: 'insight' }] },
  ];
  context.restaurarPericiasEscolhidasClasse(selects, ids);
  assert.deepEqual(selects.map((select) => select.value), ['history', 'insight']);
  assert.deepEqual(Array.from(context.periciasEscolhidasSalvasClasse({ escolhas: { 'class-basics': ['medicine', 'religion'] } })), ['medicine', 'religion']);
  assert.match(source, /container\.appendChild\(wrapper\);\s*\/\/ Reaplica depois de conectar[\s\S]*?restaurarPericiasEscolhidasClasse\(selectsPericias, escolhido\)/);
  assert.match(source, /\[pessoa\?\.propriedadesClasse, window\.personagem\?\.propriedadesClasse\][\s\S]*?\.filter\(\(props\) => props\?\.classeId === dadosClasse\.id\)[\s\S]*?\.find\(\(ids\) => ids\.length\)/);
});

test('preserva o estado vivo dos selects quando clona o card para o modal de consulta', () => {
  const source = read('js/modules/card-classe.js');
  const start = source.indexOf('function copiarEstadoControlesCloneClasse(');
  const end = source.indexOf('\nfunction atualizarConteudoConsultaRapidaClasse(', start);
  assert.ok(start >= 0 && end > start);
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  const selectOriginal = {
    tagName: 'SELECT', multiple: false, value: 'history', disabled: true,
    options: [{ value: '', selected: false }, { value: 'history', selected: true }],
  };
  const selectClonado = {
    tagName: 'SELECT', multiple: false, value: '', disabled: false,
    options: [{ value: '', selected: true }, { value: 'history', selected: false }],
  };
  const radioOriginal = { tagName: 'INPUT', type: 'radio', value: 'option-a', checked: true, disabled: true };
  const radioClonado = { tagName: 'INPUT', type: 'radio', value: 'option-a', checked: false, disabled: false };
  const origem = { querySelectorAll: () => [selectOriginal, radioOriginal] };
  const copia = { querySelectorAll: () => [selectClonado, radioClonado] };
  context.copiarEstadoControlesCloneClasse(origem, copia);
  assert.equal(selectClonado.value, 'history');
  assert.equal(selectClonado.disabled, true);
  assert.equal(radioClonado.checked, true);
  assert.equal(radioClonado.disabled, true);
  assert.match(source, /copiarEstadoControlesCloneClasse\(card, cardConsulta\)/);
});

test('botão de Traços Básicos exige todas as perícias e rejeita escolhas repetidas', () => {
  const source = read('js/modules/card-classe.js');
  const start = source.indexOf('function atualizarBotaoImportacaoTracosClasse(');
  const end = source.indexOf('\nfunction atualizarDuplicidadePericiasModalClasse(', start);
  assert.ok(start >= 0 && end > start);
  const context = vm.createContext({ dadosClasse: { referencias: { periciasEscolha: 2 } } });
  vm.runInContext(source.slice(start, end), context);
  const botao = { setAttribute() {} };
  const select = (value) => ({ value });
  context.atualizarBotaoImportacaoTracosClasse(botao, [select(''), select('')], true, false);
  assert.equal(botao.disabled, true, 'sem perícias, o botão não pode ser acionado');
  context.atualizarBotaoImportacaoTracosClasse(botao, [select('history'), select('history')], true, false);
  assert.equal(botao.disabled, true, 'duas perícias iguais não habilitam o botão');
  context.atualizarBotaoImportacaoTracosClasse(botao, [select('history'), select('insight')], true, false);
  assert.equal(botao.disabled, false, 'duas perícias distintas habilitam o botão');
  context.atualizarBotaoImportacaoTracosClasse(botao, [select('history'), select('insight')], true, true);
  assert.equal(botao.disabled, true, 'após importar, o botão volta a ficar bloqueado');
});

test('sincronização da classe prefere escolhas atuais às propriedades antigas da importação', () => {
  const source = read('js/modules/classe.js');
  const start = source.indexOf('function propriedadesClasseAnteriores(');
  const end = source.indexOf('\n      // Catálogos ativos', start);
  assert.ok(start >= 0 && end > start);
  const context = vm.createContext({});
  vm.runInContext(source.slice(start, end), context);
  const atual = { classeId: 'cleric', periciasEscolhidasIds: ['history', 'insight'] };
  const antiga = { classeId: 'cleric', periciasEscolhidasIds: [] };
  assert.equal(context.propriedadesClasseAnteriores({ propriedadesClasse: atual }, { propriedadesClasse: antiga }, 'cleric'), atual);
  assert.equal(context.propriedadesClasseAnteriores({ propriedadesClasse: { classeId: 'fighter' } }, { propriedadesClasse: antiga }, 'cleric'), antiga);
  assert.match(source, /propriedadesClasseAnteriores\(pessoa, dadosImportados, classeData\.id\)/);
});

test('as 12 classes ativas são PHB 2024 e cada uma mantém seu backup 2014', () => {
  const slugs = ['barbaro', 'bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro', 'guerreiro', 'ladino', 'mago', 'monge', 'paladino', 'patrulheiro'];
  const ids = new Set();
  for (const slug of slugs) {
    const catalogo = JSON.parse(read(`assets/data/classes/caracteristica_${slug}.json`));
    const backup = JSON.parse(read(`assets/data/classes/${slug}-2014.backup.json`));
    assert.equal(catalogo.edicao, 2024, slug);
    assert.ok(catalogo.id && catalogo.nomeOriginal, `ID inglês ausente: ${slug}`);
    assert.ok(!ids.has(catalogo.id), `ID duplicado: ${catalogo.id}`);
    assert.equal(Object.keys(catalogo.subclasses || {}).length, 4, `subclasses PHB 2024: ${slug}`);
    assert.ok(backup.nome, `backup 2014 inválido: ${slug}`);
    ids.add(catalogo.id);
  }
});

test('equipamento inicial concede munição do catálogo uma vez e mantém só IDs no estado da classe', async () => {
  const ammo = JSON.parse(read('assets/data/itens/municoes.json')).itens.find((item) => item.id === 'arrows');
  const classe = {
    id: 'fighter', edicao: 2024, niveis: [], subclasses: {}, caracteristicasClasse: [],
    referencias: { periciasEscolha: 0, periciasIds: [], equipamentoInicial: {
      opcaoA: [{ id: 'arrow', quantidade: 20 }, { id: 'quiver', quantidade: 1 }, { id: 'gp', quantidade: 11 }],
      opcaoC: [{ id: 'gp', quantidade: 155 }],
    } },
  };
  const personagem = { propriedadesClasse: {
    classeId: 'fighter', caracteristicasIds: ['class-basics', 'starting-equipment'],
    caracteristicasSubclasseIds: [], equipamentoInicialOpcaoId: 'option-a',
  } };
  const inventario = [];
  const moedaPO = { value: '3', dispatchEvent() {} };
  const context = vm.createContext({
    personagem, Event,
    document: {
      querySelectorAll: () => inventario,
      getElementById: (id) => id === 'moedaPO' ? moedaPO : null,
    },
    window: {
      personagem, CLASSES_EMBUTIDAS: { guerreiro: classe },
      __salvarRascunhoAtivoFichaAgora() {}, inicializarTalentos() {},
      atualizarTodasMunicoesArmas() {}, atualizarResumoMunicoes() {},
      atualizarPesoAtualInventario() {}, atualizarResumosArmas() {}, atualizarResumosOutros() {},
      FichaDnDInventarioOrigem: {
        marcar(card, origem) { card.origem = origem; return true; },
        remover(origem) {
          const correspondentes = inventario.filter((card) => card.origem?.tipo === origem.tipo && card.origem?.entidadeId === origem.entidadeId && card.origem?.caracteristicaId === origem.caracteristicaId);
          correspondentes.forEach((card) => card.remove());
          return correspondentes.length;
        },
      },
    },
    estadoCatalogoArmas: { dados: { itens: [] } },
    estadoCatalogoArmaduras: { dados: { itens: [] } },
    estadoCatalogoEscudos: { dados: { itens: [] } },
    estadoCatalogoMunicoes: { itens: [ammo] },
    estadoCatalogoOutros: { itens: [] },
    carregarCatalogoArmas: async () => {}, carregarCatalogoArmaduras: async () => {},
    carregarCatalogoEscudos: async () => {}, carregarCatalogoMunicoes: async () => {}, carregarCatalogoOutros: async () => {},
    adicionarMunicao(dados) {
      const card = { dados, querySelector: () => null, remove() { inventario.splice(inventario.indexOf(card), 1); } };
      inventario.push(card); return card;
    },
  });
  vm.runInContext(read('js/modules/classe-identidade.js'), context);
  const api = context.window.FichaDnDClasseIdentidade;
  assert.equal(api.definirEquipamentoInicial('option-c'), true, 'permite opções A/B/C declaradas pelo catálogo');
  assert.equal(api.definirEquipamentoInicial('option-a'), true);
  assert.equal(await api.importarEquipamentoInicial(), true);
  assert.equal(inventario.length, 1, 'as flechas são concedidas como um único lote de munição; a aljava não duplica o recipiente');
  assert.equal(inventario[0].dados.municao_catalogo_id, 'arrows');
  assert.equal(inventario[0].dados.municao_quantidade, 20);
  assert.equal(moedaPO.value, '14');
  assert.equal(personagem.propriedadesClasse.equipamentoInicialInventarioOpcaoId, 'option-a');
  assert.equal(api.construir(classe, 1, '', personagem.propriedadesClasse).equipamentoInicialInventarioOpcaoId, 'option-a');
  assert.deepEqual(Object.keys(personagem.propriedadesClasse).sort(), [
    'caracteristicasIds', 'caracteristicasImportadasIds', 'caracteristicasSubclasseIds',
    'classeId', 'equipamentoInicialImportado', 'equipamentoInicialInventarioOpcaoId', 'equipamentoInicialOuroConcedido', 'equipamentoInicialOpcaoId',
  ].sort());

  assert.equal(api.definirCaracteristicaImportada('starting-equipment', false), true, 'excluir a característica libera uma nova importação');
  assert.equal(api.estaCaracteristicaImportada('starting-equipment'), false);
  assert.equal(inventario.length, 0, 'a exclusão remove a munição vinculada à origem, sem depender do ID do catálogo');
  assert.equal(moedaPO.value, '3', 'o ouro concedido pela mesma propriedade também é revertido');
  assert.equal(Object.hasOwn(personagem.propriedadesClasse, 'equipamentoInicialOuroConcedido'), false);
  assert.equal(api.definirEquipamentoInicial('option-c'), true, 'permite selecionar a opção de dinheiro após excluir a importação');
  assert.equal(await api.importarEquipamentoInicial(), true);
  assert.equal(inventario.length, 0, 'opção de dinheiro não cria armas, munições ou outros itens');
  assert.equal(moedaPO.value, '158');
  assert.equal(api.definirCaracteristicaImportada('starting-equipment', false), true);
  assert.equal(moedaPO.value, '3', 'a exclusão também reverte o ouro da opção monetária');
  assert.equal(api.definirEquipamentoInicial('option-a'), true);
  assert.equal(await api.importarEquipamentoInicial(), true);
  assert.equal(inventario.length, 1, 'reimportar após excluir recria os itens da propriedade');
  assert.equal(moedaPO.value, '14');
  assert.equal(api.definirEquipamentoInicial('option-b'), false, 'não permite trocar a opção depois dos itens terem sido concedidos');
});

test('todas as opções de equipamento atualmente cadastradas resolvem para IDs dos catálogos', () => {
  const dir = path.join(root, 'assets/data/itens');
  const arquivos = [];
  const percorrer = (pasta) => fs.readdirSync(pasta, { withFileTypes: true }).forEach((entrada) => {
    const caminho = path.join(pasta, entrada.name);
    entrada.isDirectory() ? percorrer(caminho) : caminho.endsWith('.json') && arquivos.push(caminho);
  });
  percorrer(dir);
  const ids = new Set();
  arquivos.forEach((arquivo) => {
    const catalogo = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    (catalogo.itens || []).forEach((item) => ids.add(item.id));
  });
  const aliases = { arrow: 'arrows', arrows: 'arrows', flechas: 'arrows', bolt: 'crossbow-bolts', bolts: 'crossbow-bolts', virotes: 'crossbow-bolts' };
  const classes = fs.readdirSync(path.join(root, 'assets/data/classes')).filter((arquivo) => /^caracteristica_.*\.json$/.test(arquivo));
  classes.forEach((arquivo) => {
    const classe = JSON.parse(read(`assets/data/classes/${arquivo}`));
    Object.values(classe.referencias?.equipamentoInicial || {}).forEach((itens) => {
      const temFlechas = itens.some((item) => ['arrow', 'arrows', 'flechas'].includes(item.id));
      itens.forEach((item) => {
        if (item.id === 'gp' || (temFlechas && item.id === 'quiver')) return;
        assert.ok(ids.has(aliases[item.id] || item.id), `${arquivo}: item ${item.id} sem correspondente no catálogo`);
      });
    });
  });
});

test('falha parcial ao conceder equipamento faz rollback dos itens e moedas', async () => {
  const ammo = JSON.parse(read('assets/data/itens/municoes.json')).itens.find((item) => item.id === 'arrows');
  const classe = {
    id: 'fighter', edicao: 2024, niveis: [], subclasses: {}, caracteristicasClasse: [],
    referencias: { periciasEscolha: 0, periciasIds: [], equipamentoInicial: { opcaoA: [
      { id: 'arrows', quantidade: 20 }, { id: 'test-pack', quantidade: 1 }, { id: 'gp', quantidade: 7 },
    ] } },
  };
  const personagem = { propriedadesClasse: {
    classeId: 'fighter', caracteristicasIds: ['starting-equipment'], caracteristicasSubclasseIds: [],
    equipamentoInicialOpcaoId: 'option-a',
  } };
  const inventario = [];
  const moedaPO = { value: '2', dispatchEvent() {} };
  const context = vm.createContext({
    personagem, Event,
    document: { querySelectorAll: () => inventario, getElementById: (id) => id === 'moedaPO' ? moedaPO : null },
    window: {
      personagem, CLASSES_EMBUTIDAS: { guerreiro: classe }, __salvarRascunhoAtivoFichaAgora() {}, inicializarTalentos() {},
      atualizarTodasMunicoesArmas() {}, atualizarResumoMunicoes() {}, atualizarPesoAtualInventario() {},
      atualizarResumosArmas() {}, atualizarResumosOutros() {},
      FichaDnDInventarioOrigem: { marcar(card, origem) { card.origem = origem; return true; } },
    },
    estadoCatalogoArmas: { dados: { itens: [] } }, estadoCatalogoArmaduras: { dados: { itens: [] } },
    estadoCatalogoEscudos: { dados: { itens: [] } }, estadoCatalogoMunicoes: { itens: [ammo] },
    estadoCatalogoOutros: { itens: [{ id: 'test-pack', nome: 'Pacote' }] },
    carregarCatalogoArmas: async () => {}, carregarCatalogoArmaduras: async () => {}, carregarCatalogoEscudos: async () => {},
    carregarCatalogoMunicoes: async () => {}, carregarCatalogoOutros: async () => {},
    adicionarMunicao(dados) {
      const card = { dados, querySelector: () => null, remove() { inventario.splice(inventario.indexOf(card), 1); } };
      inventario.push(card); return card;
    },
    aplicarItemCatalogoOutro() {},
  });
  vm.runInContext(read('js/modules/classe-identidade.js'), context);
  await assert.rejects(context.window.FichaDnDClasseIdentidade.importarEquipamentoInicial(), /Não foi possível adicionar Pacote/);
  assert.equal(inventario.length, 0);
  assert.equal(moedaPO.value, '2');
  assert.equal(personagem.propriedadesClasse.equipamentoInicialImportado, undefined);
  assert.equal(personagem.propriedadesClasse.equipamentoInicialInventarioOpcaoId, undefined);
});
