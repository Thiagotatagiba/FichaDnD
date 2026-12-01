const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'js/modules/card-classe.js'), 'utf8');
const catalogo = JSON.parse(fs.readFileSync(
  path.join(root, 'assets/data/classes/caracteristica_clerigo.json'), 'utf8',
));

const niveisDeDominio = [1, 2, 6, 8, 17];
const caracteristicasEsperadas = {
  'Domínio da Vida': [
    ['Discípulo da Vida', 'Proficiência com Armaduras Pesadas'],
    ['Preservar Vida'], ['Curandeiro Abençoado'], ['Golpe Divino (Vida)'], ['Cura Suprema'],
  ],
  'Domínio da Guerra': [
    ['Sacerdote de Guerra', 'Proficiência com Armas Marciais', 'Proficiência com Armaduras Pesadas'],
    ['Golpe Guiado'], ['Bênção do Deus da Guerra'], ['Golpe Divino (Guerra)'], ['Avatar da Batalha'],
  ],
  'Domínio da Enganação': [
    ['Bênção do Trapaceiro'], ['Invocar Duplicidade'], ['Manto de Sombras'],
    ['Golpe Divino (Enganação)'], ['Duplicidade Aprimorada'],
  ],
  'Domínio do Conhecimento': [
    ['Bênçãos do Conhecimento'], ['Canalizar Divindade: Conhecimento das Eras'],
    ['Ler Pensamentos'], ['Conjuração Potente'], ['Visões do Passado'],
  ],
};

function listaDeClasses() {
  const names = new Set();
  return {
    add: (name) => names.add(name),
    remove: (name) => names.delete(name),
    contains: (name) => names.has(name),
    values: () => [...names],
    toggle(name, force = !names.has(name)) {
      if (force) names.add(name);
      else names.delete(name);
      return force;
    },
  };
}

function linhaTabela() {
  return {
    classList: listaDeClasses(),
    children: [],
    set innerHTML(html) {
      this.children = [...html.matchAll(/<td>([\s\S]*?)<\/td>/g)]
        .map((match) => ({ innerHTML: match[1] }));
    },
    cloneNode() {
      const copia = linhaTabela();
      copia.children = this.children.map((cell) => ({ ...cell }));
      this.classList.values().forEach((name) => copia.classList.add(name));
      return copia;
    },
  };
}

function elemento(tag = 'div') {
  const atributos = {};
  const filhos = [];
  const classes = listaDeClasses();
  return {
    tagName: tag.toUpperCase(),
    classList: classes,
    className: '',
    dataset: {},
    children: filhos,
    style: {},
    hidden: false,
    textContent: '',
    id: '',
    appendChild(filho) { filhos.push(filho); return filho; },
    append(...novos) { filhos.push(...novos); },
    replaceChildren(...novos) { filhos.splice(0, filhos.length, ...novos); },
    setAttribute(nome, valor) { atributos[nome] = String(valor); },
    getAttribute(nome) { return atributos[nome] ?? null; },
    addEventListener() {},
    focus() {},
    querySelectorAll(seletor) {
      const encontrados = [];
      const visitar = (alvo) => {
        if ((seletor === '[id]' && alvo.id) ||
            (seletor === '[aria-labelledby]' && alvo.getAttribute('aria-labelledby'))) {
          encontrados.push(alvo);
        }
        alvo.children?.forEach(visitar);
      };
      filhos.forEach(visitar);
      return encontrados;
    },
    cloneNode() {
      const copia = elemento(tag);
      copia.className = this.className;
      copia.id = this.id;
      copia.textContent = this.textContent;
      copia.hidden = this.hidden;
      copia.dataset = { ...this.dataset };
      Object.entries(atributos).forEach(([nome, valor]) => copia.setAttribute(nome, valor));
      filhos.forEach((filho) => copia.appendChild(filho.cloneNode(true)));
      return copia;
    },
  };
}

function montarCard() {
  const linhas = [];
  const descricoesAbertas = new Set();
  function abrirNaConsulta(dialog) {
    descricoesAbertas.add(dialog);
  }
  function criarDialogo() {
    const texto = { h3: {}, p: {} };
    const listeners = new Map();
    return {
      localName: 'dialog',
      attributes: {},
      open: false,
      querySelector(selector) { return texto[selector] ?? null; },
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(name, listener) { listeners.set(name, listener); },
      showModal() { this.open = true; },
      close() {
        this.open = false;
        listeners.get('close')?.();
      },
      remove() { descricoesAbertas.delete(this); },
    };
  }

  const tbody = {
    set innerHTML(value) { assert.equal(value, ''); linhas.length = 0; },
    appendChild: (child) => linhas.push(child),
    querySelectorAll(selector) { assert.equal(selector, 'tr'); return linhas; },
  };
  const tabela = {
    cloneNode(deep) {
      assert.equal(deep, true);
      const corpo = {
        id: 'tbodyClasse',
        removeAttribute(name) { delete this[name]; },
      };
      return {
        linhas: linhas.map((linha) => linha.cloneNode()),
        querySelector(selector) { assert.equal(selector, 'tbody'); return corpo; },
      };
    },
  };
  const consulta = {
    tabelas: [],
    set innerHTML(value) { assert.equal(value, ''); this.tabelas.length = 0; },
    appendChild(child) {
      if (child.localName === 'dialog') abrirNaConsulta(child);
      else this.tabelas.push(child);
    },
    replaceChildren(child) { this.tabelas = [child]; },
  };
  const overlay = {
    classList: listaDeClasses(),
    attributes: { 'aria-hidden': 'true' },
    setAttribute(name, value) { this.attributes[name] = value; },
    appendChild: abrirNaConsulta,
  };
  const escritasPersistentes = [];
  let valorPersistido = '';
  const campos = {
    tbodyClasse: tbody,
    tituloClasse: {},
    nivelClasseAtualCard: {},
    nomeSubclasse: {},
    listaNiveisClasse: elemento(),
    cardNivelClasse: elemento(),
    tituloCardNivelClasse: elemento(),
    subtituloCardNivelClasse: elemento(),
    seloNivelClasse: elemento(),
    avisoNivelFuturoClasse: elemento(),
    listaCaracteristicasNivelClasse: elemento(),
    dadosProgressaoNivelClasse: elemento(),
    anterior: elemento('button'),
    proximo: elemento('button'),
    classeNivelID: { value: '6' },
    selectSubclasse: { value: '' },
    subclasse: { value: 'Escolha original do personagem' },
    caracteristicaClasseSubclasse: {
      get value() { return valorPersistido; },
      set value(value) { escritasPersistentes.push(value); valorPersistido = value; },
    },
    consultaCaracteristicaClasseConteudo: consulta,
    consultaCaracteristicaClasseOverlay: overlay,
    modalTitulo: {},
    modalTexto: {},
    modal: { style: {} },
  };
  const navegacao = elemento('nav');
  navegacao.className = 'classe-navegacao-niveis';
  campos.listaNiveisClasse.id = 'listaNiveisClasse';
  navegacao.appendChild(campos.anterior);
  navegacao.appendChild(campos.listaNiveisClasse);
  navegacao.appendChild(campos.proximo);
  const tituloCard = elemento('h3');
  tituloCard.id = 'tituloCardNivelClasse';
  const subtituloCard = elemento('p');
  subtituloCard.id = 'subtituloCardNivelClasse';
  const seloCard = elemento('strong');
  seloCard.id = 'seloNivelClasse';
  const avisoCard = elemento('div');
  avisoCard.id = 'avisoNivelFuturoClasse';
  const caracteristicasCard = elemento('div');
  caracteristicasCard.id = 'listaCaracteristicasNivelClasse';
  const progressaoCard = elemento('div');
  progressaoCard.id = 'dadosProgressaoNivelClasse';
  const cardNivel = elemento('article');
  cardNivel.className = 'classe-card-nivel';
  [tituloCard, subtituloCard, seloCard, avisoCard, caracteristicasCard, progressaoCard]
    .forEach((filho) => cardNivel.appendChild(filho));
  campos.tituloCardNivelClasse = tituloCard;
  campos.subtituloCardNivelClasse = subtituloCard;
  campos.seloNivelClasse = seloCard;
  campos.avisoNivelFuturoClasse = avisoCard;
  campos.listaCaracteristicasNivelClasse = caracteristicasCard;
  campos.dadosProgressaoNivelClasse = progressaoCard;
  const personagem = { subclasse: campos.subclasse.value, xp: 15000, pvAtual: 24 };
  const context = vm.createContext({
    catalogo,
    window: { personagem },
    nivelCaracteristicaValor: (nivel) => parseInt(nivel, 10),
    document: {
      addEventListener() {},
      createElement(tag) {
        if (tag === 'dialog') return criarDialogo();
        if (tag === 'tr') return linhaTabela();
        return elemento(tag);
      },
      body: { appendChild: abrirNaConsulta },
      getElementById: (id) => campos[id] ?? null,
      querySelector(selector) {
        if (selector === '#cardClasseContainer .classe-navegacao-niveis') return navegacao;
        if (selector === '#cardClasseContainer .classe-card-nivel') return cardNivel;
        if (selector === '.classe-nivel-anterior') return campos.anterior;
        if (selector === '.classe-nivel-proximo') return campos.proximo;
        return null;
      },
      querySelectorAll(selector) {
        assert.equal(selector, '#tbodyClasse tr');
        return linhas;
      },
    },
  });
  vm.runInContext(source, context);
  vm.runInContext('dadosClasse = catalogo; montarTabela();', context);

  function clicarCaracteristica(linha, titulo) {
    const acao = [...linha.children[2].innerHTML.matchAll(
      /<span class="tag" onclick="([^"]+)">([^<]+)<\/span>/g,
    )].find((match) => match[2] === titulo);
    assert.ok(acao, `A característica "${titulo}" deve abrir o modal`);
    vm.runInContext(acao[1], context);
  }

  return {
    consulta,
    campos,
    linhas,
    overlay,
    escritasPersistentes,
    pessoa: personagem,
    escolher(dominio) {
      campos.selectSubclasse.value = dominio;
      context.aplicarSubclasse();
    },
    abrir() {
      context.abrirConsultaCaracteristicaClasse();
      assert.equal(overlay.attributes['aria-hidden'], 'false');
      assert.equal(consulta.tabelas.length, 1);
      return consulta.tabelas[0];
    },
    fechar() { context.fecharConsultaCaracteristicaClasse(); },
    descrever(linha, titulo) {
      clicarCaracteristica(linha, titulo);
      assert.equal(descricoesAbertas.size, 1);
      const [dialogo] = descricoesAbertas;
      assert.equal(dialogo.open, true);
      assert.equal(dialogo.querySelector('h3').textContent, titulo);
      const descricao = dialogo.querySelector('p').textContent;
      dialogo.close();
      assert.equal(descricoesAbertas.size, 0);
      assert.equal(overlay.attributes['aria-hidden'], 'false');
      return descricao;
    },
    descreverNoCard(linha, titulo) {
      clicarCaracteristica(linha, titulo);
      assert.equal(descricoesAbertas.size, 0);
      assert.equal(campos.modal.style.display, 'flex');
      assert.equal(campos.modalTitulo.textContent, titulo);
      const descricao = campos.modalTexto.textContent;
      context.fecharModal();
      assert.equal(campos.modal.style.display, 'none');
      return descricao;
    },
  };
}

function nomesDaLinha(linha) {
  return [...linha.children[2].innerHTML.matchAll(/<span[^>]*>([^<]+)<\/span>/g)]
    .map((match) => match[1]);
}

function nomesDaTabela(linhas) {
  return linhas.map(nomesDaLinha);
}

for (const [dominio, esperadas] of Object.entries(caracteristicasEsperadas)) {
  test(`consulta rápida mantém conteúdo do card com ${dominio}`, () => {
    const card = montarCard();
    const base = nomesDaTabela(card.linhas);
    card.escolher(dominio);
    const tabelaPrincipal = nomesDaTabela(card.linhas);
    const consulta = card.abrir();

    assert.equal(consulta.children.length, 2);
    assert.equal(consulta.children[0].className, 'classe-navegacao-niveis');
    assert.equal(consulta.children[0].children[1].children.length, 20);
    assert.equal(consulta.children[1].className, 'classe-card-nivel');
    for (const [index, nivel] of niveisDeDominio.entries()) {
      const nomes = nomesDaLinha(card.linhas[nivel - 1]);
      const preservadas = base[nivel - 1].filter(
        (nome) => nome !== catalogo.TP_Subclasse && nome !== catalogo.Car_Subclasse,
      );
      assert.deepEqual(nomes.sort(), [
        ...preservadas,
        ...(nivel === 1 ? [dominio] : []),
        ...esperadas[index],
      ].sort(), `características no nível ${nivel}`);
      for (const nome of esperadas[index]) {
        assert.equal(card.descrever(card.linhas[nivel - 1], nome), catalogo.descricoes[nome]);
      }
    }
    assert.deepEqual(nomesDaTabela(card.linhas), tabelaPrincipal);
    assert.equal(card.descrever(card.linhas[0], dominio), catalogo.descricoes[dominio]);
    assert.match(catalogo.descricoes[dominio], /\nNível 9 —/);
  });
}

test('consulta sem domínio conserva a tabela-base e não grava seleção', () => {
  const card = montarCard();
  const tabelaPrincipal = nomesDaTabela(card.linhas);
  const consulta = card.abrir();

  assert.equal(consulta.children[0].className, 'classe-navegacao-niveis');
  assert.equal(consulta.children[1].className, 'classe-card-nivel');
  assert.deepEqual(nomesDaTabela(card.linhas), tabelaPrincipal);
  assert.deepEqual(nomesDaLinha(card.linhas[0]), ['Conjuração', 'Domínio Divino']);
  assert.ok(nomesDaLinha(card.linhas[1]).includes('Característica de Domínio'));
  assert.deepEqual(card.escritasPersistentes, []);
});

test('reabrir consulta após troca de domínio e nível conserva seleção e estado', () => {
  const card = montarCard();
  const estadoOriginal = { ...card.pessoa };
  card.escolher('Domínio da Vida');
  card.abrir();
  card.fechar();
  assert.equal(card.overlay.attributes['aria-hidden'], 'true');
  assert.equal(card.overlay.classList.contains('ativo'), false);

  const novoDominio = 'Domínio da Guerra';
  card.escolher(novoDominio);
  card.campos.classeNivelID.value = '17';
  const selecoesDoUsuario = [...card.escritasPersistentes];
  const recentes = card.abrir();
  const esperado = [
    'Incremento no Valor de Habilidade',
    'Destruir Mortos-Vivos (ND 1)',
    'Golpe Divino (Guerra)',
  ];

  assert.equal(card.campos.nivelClasseAtualCard.textContent, 'Nível 17');
  assert.equal(recentes.children[1].className, 'classe-card-nivel');
  assert.deepEqual(card.linhas.map((linha) => linha.classList.values().at(0)),
    Array.from({ length: 20 }, (_, index) => index < 16 ? 'linha-passada'
      : index === 16 ? 'linha-atual' : 'linha-futura'),
  );
  assert.deepEqual(nomesDaLinha(card.linhas[7]), esperado);
  card.fechar();
  card.abrir();
  assert.deepEqual(nomesDaLinha(card.linhas[7]), esperado);
  assert.equal(card.campos.selectSubclasse.value, novoDominio);
  assert.equal(card.campos.nomeSubclasse.textContent, novoDominio);
  assert.equal(card.campos.caracteristicaClasseSubclasse.value, novoDominio);
  assert.equal(card.campos.subclasse.value, estadoOriginal.subclasse);
  assert.deepEqual(card.escritasPersistentes, selecoesDoUsuario);
  assert.deepEqual(card.pessoa, estadoOriginal);
});

test('fechar a consulta mantém acessível a descrição pelo modal do card principal', () => {
  const card = montarCard();
  const caracteristica = 'Visões do Passado';
  card.escolher('Domínio do Conhecimento');
  card.abrir();
  const texto = card.descrever(card.linhas[16], caracteristica);
  card.fechar();

  assert.match(texto, /\n\nObjeto\./);
  assert.equal(card.descreverNoCard(card.linhas[16], caracteristica), texto);
});
