// ===== Classe, caracteristicas e magia =====
function inferirAtributoConjuracaoPorClasse(nomeClasse) {
  const nomeNormalizado = normalizarTextoComparacao(nomeClasse);

  const mapa = {
    artifice: "int",
    artificeiro: "int",
    artificer: "int",
    bardo: "car",
    bard: "car",
    bruxo: "car",
    warlock: "car",
    clerigo: "sab",
    cleric: "sab",
    druida: "sab",
    druid: "sab",
    feiticeiro: "car",
    sorcerer: "car",
    mago: "int",
    wizard: "int",
    paladino: "car",
    paladin: "car",
    patrulheiro: "sab",
    ranger: "sab",
  };

  return mapa[nomeNormalizado] || "";
}

function sincronizarCamposMagia(forcarClasse = false, forcarAtributo = false) {
  const campoClasseBase = document.getElementById("classeNomeID");
  const campoClasseMagia = document.getElementById("magiaClasseConjuradora");
  const campoAtributoMagia = document.getElementById("magiaAtributoConjuracao");

  if (
    campoClasseBase &&
    campoClasseMagia &&
    (forcarClasse || !campoClasseMagia.value.trim())
  ) {
    const optionSelecionada =
      campoClasseBase.selectedOptions?.[0] ||
      campoClasseBase.options[campoClasseBase.selectedIndex];

    const textoClasse = optionSelecionada?.text?.trim() || "";

    campoClasseMagia.value = textoClasse;
  }

  const classeReferencia =
    campoClasseMagia?.value.trim() || campoClasseBase?.value.trim() || "";

  if (campoAtributoMagia && (forcarAtributo || !campoAtributoMagia.value)) {
    campoAtributoMagia.value =
      inferirAtributoConjuracaoPorClasse(classeReferencia);
  }
}

function formatarRotuloAtributo(chaveAtributo) {
  const chaveNormalizada = normalizarChaveAtributo(chaveAtributo);

  // ===== Conjuração por classe (sincronização automática) =====
  // Mapeamento: classe selecionada -> atributo de conjuração
  // Classes sem atributo retornam vazio "" (sem usar "-")
  const ATRIBUTO_CONJURACAO_POR_CLASSE = {
    barbaro: "",
    guerreiro: "",
    ladino: "",
    monge: "",
    paladino: "",
    patrulheiro: "",
    bardo: "car",
    bruxo: "car",
    feiticeiro: "car",
    mago: "int",
    druida: "sab",
    clerigo: "sab",
  };

  // Garante readonly por automação (caso algo tenha removido)
  const campoClasseMagia = document.getElementById("magiaClasseConjuradora");
  if (campoClasseMagia) campoClasseMagia.setAttribute("readonly", "readonly");

  // Listener: change de classe
  const campoClasseBase = document.getElementById("classeNomeID");

  // Initial sync (sem depender do estado anterior)
  atualizarConjuracaoPorClasse();

  const mapa = {
    for: "FOR",
    des: "DES",
    con: "CON",
    int: "INT",
    sab: "SAB",
    car: "CAR",
  };

  return mapa[chaveNormalizada] || "";
}

const NIVEIS_MAGIA = Array.from({ length: 10 }, (_, indice) => indice);
const OPCOES_ESCOLA_MAGIA = [
  "Abjuração",
  "Adivinhação",
  "Conjuração",
  "Encantamento",
  "Evocação",
  "Ilusão",
  "Necromancia",
  "Transmutação",
];
const OPCOES_TIPO_DANO_MAGIA = [
  "Ácido",
  "Concussão",
  "Cortante",
  "Elétrico",
  "Fogo",
  "Força",
  "Frio",
  "Necrótico",
  "Perfurante",
  "Psíquico",
  "Radiante",
  "Trovejante",
  "Veneno",
  "Variável",
];
const OPCOES_RESOLUCAO_MAGIA = ["Ataque", "Teste de Resistência", "Automático"];
const OPCOES_TESTE_RESISTENCIA_MAGIA = [
  "FOR",
  "DES",
  "CON",
  "INT",
  "SAB",
  "CAR",
];
const OPCOES_CLASSES_MAGIA = [
  { valor: "artifice", rotulo: "Artífice" },
  { valor: "barbaro", rotulo: "Bárbaro" },
  { valor: "bardo", rotulo: "Bardo" },
  { valor: "bruxo", rotulo: "Bruxo" },
  { valor: "clerigo", rotulo: "Clérigo" },
  { valor: "druida", rotulo: "Druida" },
  { valor: "feiticeiro", rotulo: "Feiticeiro" },
  { valor: "guerreiro", rotulo: "Guerreiro" },
  { valor: "ladino", rotulo: "Ladino" },
  { valor: "mago", rotulo: "Mago" },
  { valor: "monge", rotulo: "Monge" },
  { valor: "paladino", rotulo: "Paladino" },
  { valor: "patrulheiro", rotulo: "Patrulheiro" },
];
const PREFIXO_SLOT_ESCUDO = "__escudo__";
const estadoModalMagia = {
  nivel: 0,
  indice: null,
  modo: "visualizar",
  origemCombate: false,
};
const estadoModalUsoMagia = {
  magia: null,
  nivelMinimo: 1,
  ultimoFoco: null,
  origemCombate: false,
};
const estadoModalSelecaoMagia = {
  nivel: 0,
  magias: [],
  magiaSelecionada: null,
  classeSelecionada: "todas",
  busca: "",
  ultimoFoco: null,
};
let concentracaoAtiva = null;
let sequenciaInstanciaConcentracao = 0;
let sequenciaInstanciaEfeito = 0;
let efeitosMagicosPendentesVolateis = [];
let ultimoResultadoConcentracao = null;
let ultimoFocoModalConcentracao = null;
const TALENTOS_CONFIG = {
  classe: {
    campoId: "talentoClasse",
    listaId: "talentoClasseLista",
    rotulo: "Classe",
    resumoId: "talentoClasseResumo",
  },
  arquetipo: {
    campoId: "talentoArquetipo",
    listaId: "talentoArquetipoLista",
    rotulo: "Subclasse",
    resumoId: "talentoArquetipoResumo",
  },
  raca: {
    campoId: "talentoRaca",
    listaId: "talentoRacaLista",
    rotulo: "Raça",
    resumoId: "talentoRacaResumo",
  },
  antecedente: {
    campoId: "talentoAntecedente",
    listaId: "talentoAntecedenteLista",
    rotulo: "Antecedente",
    resumoId: "talentoAntecedenteResumo",
  },
  outros: {
    campoId: "talentoOutro",
    listaId: "talentoOutroLista",
    rotulo: "Outros Talentos",
    resumoId: null,
  },
};
const estadoModalTalento = {
  categoria: null,
  indice: null,
  modo: "visualizar",
  itemOriginal: null,
  novoItem: false,
  somenteLeitura: false,
};
let ultimoFocoModalMagia = null;
let ultimoFocoModalTalento = null;
let estadoCombate = {
  maoPrincipal: {
    item: null,
    modo: "vazio",
  },
  maoSecundaria: {
    item: null,
    ativa: true,
  },
};
let estadoMenuEmpunhadura = {
  slot: null,
  ancoraId: null,
};

function obterTextoCampoTalento(id) {
  return String(document.getElementById(id)?.value || "").trim();
}

function obterOrigemTalento(categoria) {
  const config = TALENTOS_CONFIG[categoria];
  if (!config) return "";

  if (config.resumoId) {
    const campoResumo = document.getElementById(config.resumoId);
    if (campoResumo) {
      const valor = (
        "value" in campoResumo
          ? campoResumo.value
          : campoResumo.textContent || ""
      ).trim();
      if (valor) return valor;
    }
  }

  return config.rotulo;
}

function obterSubtituloTalento(categoria, talento) {
  const config = TALENTOS_CONFIG[categoria];
  const tipoPadrao = categoria === "outros" ? "Talento" : "Característica";
  const tipo = talento?.tipo?.trim() || config?.rotulo || tipoPadrao;
  const origem = obterOrigemTalento(categoria) || talento?.origem?.trim();
  return origem ? `${tipo}: ${origem}` : tipo;
}

function normalizarItemTalento(item, categoria) {
  if (!item) {
    return {
      nome: "",
      descricao: "",
      tipo:
        TALENTOS_CONFIG[categoria]?.rotulo ||
        (categoria === "outros" ? "Talento" : "Característica"),
      origem: obterOrigemTalento(categoria),
    };
  }

  if (typeof item === "string") {
    return {
      nome: item.trim(),
      descricao: "",
      tipo:
        TALENTOS_CONFIG[categoria]?.rotulo ||
        (categoria === "outros" ? "Talento" : "Característica"),
      origem: obterOrigemTalento(categoria),
    };
  }

  return {
    ...item,
    nome: String(item.nome || item.titulo || "").trim(),
    descricao: String(item.descricao || "").trim(),
    tipo: String(
      item.tipo ??
        (TALENTOS_CONFIG[categoria]?.rotulo ||
          (categoria === "outros" ? "Talento" : "Característica")),
    ).trim(),
    origem: String(item.origem ?? obterOrigemTalento(categoria)).trim(),
  };
}

function converterTextoParaTalentos(texto, categoria) {
  return String(texto || "")
    .split(/\r?\n|;|,/)
    .map((parte) => parte.trim())
    .filter(Boolean)
    .map((nome) => normalizarItemTalento({ nome, descricao: "" }, categoria));
}

function normalizarListaTalentos(valor, categoria) {
  if (Array.isArray(valor)) {
    return valor
      .map((item) => normalizarItemTalento(item, categoria))
      .filter((item) => item.nome);
  }

  if (typeof valor === "string") {
    return converterTextoParaTalentos(valor, categoria);
  }

  return [];
}

// Preparação de importação sem DOM: conserva categorias e propriedades
// desconhecidas e normaliza apenas os formatos conhecidos que a ficha renderiza.
function prepararTalentosImportacao(dados = {}) {
  const possuiEstrutura = Object.prototype.hasOwnProperty.call(
    dados,
    "talentosEstruturados",
  );
  const base =
    dados.talentosEstruturados &&
    typeof dados.talentosEstruturados === "object" &&
    !Array.isArray(dados.talentosEstruturados)
      ? { ...dados.talentosEstruturados }
      : {};
  if (possuiEstrutura && dados.talentosEstruturados === null) return null;

  Object.entries(TALENTOS_CONFIG).forEach(([categoria, config]) => {
    let valor;
    if (Object.prototype.hasOwnProperty.call(base, categoria)) {
      valor = base[categoria];
    } else if (Object.prototype.hasOwnProperty.call(dados, config.campoId)) {
      valor = dados[config.campoId];
    } else {
      return;
    }

    if (valor === null) {
      base[categoria] = null;
      return;
    }
    const padrao = config.rotulo || (categoria === "outros" ? "Talento" : "Característica");
    const normalizarItem = (item) => {
      if (typeof item === "string") {
        return { nome: item.trim(), descricao: "", tipo: padrao, origem: padrao };
      }
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { nome: "", descricao: "", tipo: padrao, origem: padrao };
      }
      return {
        ...item,
        nome: String(item.nome ?? item.titulo ?? "").trim(),
        descricao: String(item.descricao ?? "").trim(),
        tipo: String(item.tipo ?? padrao).trim(),
        origem: String(item.origem ?? padrao).trim(),
      };
    };
    const itens = Array.isArray(valor)
      ? valor.map(normalizarItem)
      : typeof valor === "string"
        ? valor
            .split(/\r?\n|;|,/)
            .filter((nome) => nome.trim())
            .map((nome) => normalizarItem(nome))
        : [];
    // Não descartar objetos só porque o nome está ausente: podem carregar
    // metadados desconhecidos que devem sobreviver ao próximo round-trip.
    base[categoria] = itens;
  });

  return base;
}

function montarTalentosEstruturados(dados = {}) {
  const base =
    dados &&
    typeof dados.talentosEstruturados === "object" &&
    dados.talentosEstruturados
      ? dados.talentosEstruturados
      : {};

  const estrutura = {};
  Object.keys(TALENTOS_CONFIG).forEach((categoria) => {
    const config = TALENTOS_CONFIG[categoria];
    const valorEstruturado = base[categoria];
    const valorLegado =
      dados[config.campoId] ?? obterTextoCampoTalento(config.campoId);
    estrutura[categoria] = normalizarListaTalentos(
      valorEstruturado !== undefined ? valorEstruturado : valorLegado,
      categoria,
    );
  });

  return estrutura;
}

function sincronizarCamposTalentos() {
  Object.entries(TALENTOS_CONFIG).forEach(([categoria, config]) => {
    const campo = document.getElementById(config.campoId);
    if (!campo) return;

    campo.value = (talentosEstruturados[categoria] || [])
      .map((item) => item.nome)
      .filter(Boolean)
      .join(", ");
  });
}

function montarModalTalento() {
  if (document.getElementById("talentoModalOverlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "talentoModalOverlay";
  overlay.className = "talento-modal-overlay modal-overlay-base";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
                <div class="talento-modal modal-base" role="dialog" aria-modal="true" aria-labelledby="talentoModalTitulo">
                    <div class="talento-modal-header modal-header-base">
                        <div>
                            <p id="talentoModalEyebrow" class="talento-modal-eyebrow" hidden></p>
                            <div id="talentoModalTitulo" class="talento-modal-titulo">Talento</div>
                            <div id="talentoModalSubtitulo" class="talento-modal-subtitulo"></div>
                        </div>
                        <div class="talento-modal-acoes">
                            <button type="button" class="talento-modal-fechar modal-close-base talento-modal-acao-icone" id="talentoModalEditar" title="Editar">✏️</button>
                            <button type="button" class="talento-modal-fechar modal-close-base talento-modal-acao-icone" id="talentoModalExcluir" title="Excluir">🗑️</button>
                            <button type="button" class="talento-modal-fechar modal-close-base" id="talentoModalSalvar">💾 Salvar</button>
                            <button type="button" class="talento-modal-fechar modal-fechar-xp" id="talentoModalFechar" aria-label="Fechar talento">×</button>
                        </div>
                    </div>
                    <div id="talentoModalCorpo" class="talento-modal-corpo modal-body-base"></div>
                    <footer id="talentoModalRodape" class="talento-modal-rodape"></footer>
                </div>
            `;

  document.body.appendChild(overlay);
}

function renderTalentos() {
  if (!window.document) return;
  sincronizarCamposTalentos();

  Object.entries(TALENTOS_CONFIG).forEach(([categoria, config]) => {
    const lista = document.getElementById(config.listaId);
    if (!lista) return;

    lista.replaceChildren();
    const itens = talentosEstruturados[categoria] || [];

    itens.forEach((talento, indice) => {
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "talento-item";
      botao.textContent = talento.nome;
      botao.title =
        String(talento?.descricao || "").trim() || "Sem descrição cadastrada.";
      botao.addEventListener("click", () =>
        abrirModalTalento(talento, categoria, indice),
      );
      lista.appendChild(botao);
    });

    const botaoNovo = document.createElement("button");
    botaoNovo.type = "button";
    botaoNovo.className = "talento-botao-add";
    botaoNovo.textContent =
      categoria === "outros" ? "+ novo talento" : "+ nova característica";
    botaoNovo.addEventListener("click", () =>
      adicionarNovaCaracteristica(categoria),
    );
    lista.appendChild(botaoNovo);
  });

  window.FichaDnDAntecedentes?.reconciliarLista?.();
  window.FichaDnDEspecies?.reconciliarLista?.();
}

function renderizarTabelaTracosBasicos(talento, conteudo, bloco) {
  const classeId = window.personagem?.propriedadesClasse?.classeId;
  const nomeClasse = window.FichaDnDClasseIdentidade?.porId(classeId)?.nome || "Classe";
  const rotulos = {
    "Atributo primário": "Atributo Primário",
    "Dado de Vida": "Dado de Ponto de Vida",
    Salvaguardas: "Proficiências em Salvaguarda",
    Perícias: "Proficiências em Perícias",
    Armas: "Proficiências com Armas",
    Armaduras: "Treinamento com Armadura",
  };
  const titulo = document.createElement("h3");
  titulo.className = "talento-modal-tracos-titulo-livro";
  titulo.textContent = `Traços Básicos do ${nomeClasse}`;
  const tabela = document.createElement("table");
  tabela.className = "talento-modal-tracos-tabela-livro";
  const corpoTabela = document.createElement("tbody");
  String(talento?.descricao || "").split("\n").map((linha) => linha.trim()).filter(Boolean).forEach((linha) => {
    const separador = linha.indexOf(":");
    const chave = separador < 0 ? "" : linha.slice(0, separador).trim();
    const valor = separador < 0 ? linha : linha.slice(separador + 1).trim();
    const tr = document.createElement("tr");
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = rotulos[chave] || chave;
    const td = document.createElement("td");
    td.textContent = valor;
    tr.append(th, td);
    corpoTabela.appendChild(tr);
  });
  tabela.appendChild(corpoTabela);
  conteudo.classList.add("talento-modal-conteudo-tracos-basicos");
  bloco.classList.add("talento-modal-bloco-tracos-basicos");
  bloco.append(titulo, tabela);
}

function renderizarVisualizacaoTalento(talento) {
  const corpo = document.getElementById("talentoModalCorpo");
  if (!corpo) return;

  if (estadoModalTalento.categoria === "classe" && (talento?.descricao || talento?.escolhaClasse?.descricao)) {
    corpo.replaceChildren();
    const conteudo = document.createElement("div");
    conteudo.className = "talento-modal-conteudo talento-modal-conteudo-classe";
    const bloco = document.createElement("div");
    bloco.className = "talento-modal-bloco talento-modal-bloco-classe";
    if (talento?.id === "class-basics") {
      renderizarTabelaTracosBasicos(talento, conteudo, bloco);
      conteudo.appendChild(bloco);
      corpo.appendChild(conteudo);
      return;
    }
    const descricao = document.createElement("div");
    descricao.className = "talento-modal-descricao-classe";
    const descricaoClasse = talento?.escolhaClasse?.nome && talento?.escolhaClasse?.descricao
      ? `**${talento.escolhaClasse.nome}:** ${talento.escolhaClasse.descricao}`
      : talento.descricao;
    String(descricaoClasse).split(/\n\s*\n/).map((paragrafo) => paragrafo.trim()).filter(Boolean).forEach((texto) => {
      const p = document.createElement("p");
      texto.split(/\*\*([^*]+)\*\*/g).forEach((parte, indice) => {
        if (!parte) return;
        if (indice % 2 === 1) {
          const strong = document.createElement("strong");
          strong.textContent = parte;
          p.appendChild(strong);
        } else {
          p.appendChild(document.createTextNode(parte));
        }
      });
      descricao.appendChild(p);
    });
    bloco.appendChild(descricao);
    conteudo.appendChild(bloco);
    corpo.appendChild(conteudo);
    return;
  }

  const possuiResumo = typeof talento?.resumo === "string" && talento.resumo.trim();
  const beneficios = Array.isArray(talento?.beneficiosResumo) ? talento.beneficiosResumo.filter((item) => typeof item === "string" && item.trim()) : [];
  if (talento?.escolhaClasse?.nome && talento.escolhaClasse?.descricao) {
    corpo.replaceChildren();
    const visualizacao = document.createElement("div");
    visualizacao.className = "talento-modal-conteudo";
    const lista = document.createElement("ul");
    lista.className = "talento-modal-classe-escolha";
    const beneficio = document.createElement("li");
    const nome = document.createElement("strong");
    nome.textContent = `${talento.escolhaClasse.nome}:`;
    beneficio.append(nome, document.createTextNode(` ${talento.escolhaClasse.descricao}`));
    lista.appendChild(beneficio);
    visualizacao.appendChild(lista);
    corpo.appendChild(visualizacao);
  } else if (talento?.origemAntecedente && possuiResumo && beneficios.length) {
    corpo.replaceChildren();
    const visualizacao = document.createElement("div");
    visualizacao.className = "talento-modal-conteudo talento-modal-origem-conteudo";

    const resumo = document.createElement("section");
    resumo.className = "talento-modal-origem-resumo";
    const rotuloResumo = document.createElement("span");
    rotuloResumo.textContent = "RESUMO DO BENEFÍCIO";
    const textoResumo = document.createElement("p");
    textoResumo.textContent = talento.resumo;
    resumo.append(rotuloResumo, textoResumo);

    const secaoBeneficios = document.createElement("section");
    secaoBeneficios.className = "talento-modal-origem-beneficios";
    const tituloBeneficios = document.createElement("h3");
    tituloBeneficios.textContent = "O que este talento concede";
    const listaBeneficios = document.createElement("ul");
    beneficios.forEach((beneficio) => {
      const item = document.createElement("li");
      item.textContent = beneficio;
      listaBeneficios.appendChild(item);
    });
    secaoBeneficios.append(tituloBeneficios, listaBeneficios);

    if (talento.listaMagias) {
      const listaMagias = document.createElement("p");
      listaMagias.className = "talento-modal-origem-escolha";
      listaMagias.textContent = `Lista de magias concedida por este antecedente: ${talento.listaMagias}.`;
      secaoBeneficios.appendChild(listaMagias);
    }

    const aviso = document.createElement("p");
    aviso.className = "talento-modal-origem-aviso";
    aviso.textContent = "Esta consulta explica o benefício; escolhas e efeitos ainda não são aplicados automaticamente pela ficha.";

    visualizacao.append(resumo, secaoBeneficios, aviso);
    corpo.appendChild(visualizacao);
  } else {
    corpo.innerHTML = `
                  <div class="talento-modal-conteudo">
                      <div class="talento-modal-bloco">
                          <div id="talentoModalDescricaoTexto"></div>
                      </div>
                  </div>
              `;

    const descricao = corpo.querySelector("#talentoModalDescricaoTexto");
    if (!descricao) return;
    if (talento?.descricao) {
      descricao.textContent = talento.descricao;
    } else {
      descricao.className = "talento-modal-sem-descricao";
      descricao.textContent = "Sem descrição cadastrada.";
    }
  }

  if (typeof talento?.fonteOficial === "string" && talento.fonteOficial.startsWith("https://")) {
    const link = document.createElement("a");
    link.href = talento.fonteOficial;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Consultar referência oficial";
    link.className = "talento-modal-fonte-oficial";
    link.style.display = "inline-block";
    link.style.marginTop = "10px";
    link.style.color = "#8b4513";
    link.style.fontWeight = "700";
    if (talento?.origemAntecedente) {
      link.classList.add("talento-modal-origem-fonte");
      corpo.querySelector(".talento-modal-origem-conteudo")?.appendChild(link);
    } else {
      corpo.querySelector(".talento-modal-bloco")?.appendChild(link);
    }
  }
}

function renderizarFormularioTalento(talento) {
  const corpo = document.getElementById("talentoModalCorpo");
  if (!corpo) return;

  corpo.innerHTML = `
                <div class="talento-modal-formulario">
                    <label for="talentoModalNomeInput">Titulo
                        <input id="talentoModalNomeInput" type="text">
                    </label>
                    <label for="talentoModalDescricaoInput">Descricao
                        <textarea id="talentoModalDescricaoInput"></textarea>
                    </label>
                    <fieldset class="talento-ativacao-config">
                      <legend>Característica ativa (desligada por padrão)</legend>
                      <label><input id="talentoAtivacaoHabilitada" type="checkbox"> Habilitar configuração de uso</label>
                      <label>Fórmula de dano/cura <input id="talentoAtivacaoFormula" type="text" placeholder="Ex.: 1d8 + modificador"></label>
                      <label>Efeitos <textarea id="talentoAtivacaoEfeitos" placeholder="Descreva os efeitos configurados"></textarea></label>
                      <label>Usos máximos <input id="talentoAtivacaoUsos" type="number" min="1" step="1" placeholder="Sem limite configurado"></label>
                      <label>Recarga <select id="talentoAtivacaoRecarga"><option value="nenhuma">Não definida</option><option value="descanso_curto">Descanso curto</option><option value="descanso_longo">Descanso longo</option></select></label>
                    </fieldset>
                </div>
            `;
  document.getElementById("talentoModalNomeInput").value = String(
    talento?.nome || "",
  );
  document.getElementById("talentoModalDescricaoInput").value = String(
    talento?.descricao || "",
  );
  const ativacao = talento?.ativacao || {};
  document.getElementById("talentoAtivacaoHabilitada").checked = ativacao.habilitada === true;
  document.getElementById("talentoAtivacaoFormula").value = String(ativacao.formula || "");
  document.getElementById("talentoAtivacaoEfeitos").value = String(ativacao.efeitos || "");
  document.getElementById("talentoAtivacaoUsos").value = ativacao.usosMaximos == null ? "" : String(ativacao.usosMaximos);
  document.getElementById("talentoAtivacaoRecarga").value = ["descanso_curto", "descanso_longo"].includes(ativacao.recarga) ? ativacao.recarga : "nenhuma";
}

function abrirModalTalento(
  talento,
  categoria,
  indice = null,
  modo = "visualizar",
  opcoes = {},
) {
  const overlay = document.getElementById("talentoModalOverlay");
  if (!overlay) return;
  const cartaoModal = overlay.querySelector(".talento-modal");

  ultimoFocoModalTalento =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  estadoModalTalento.categoria = categoria;
  estadoModalTalento.indice = indice;
  estadoModalTalento.modo = modo;
  estadoModalTalento.itemOriginal = normalizarItemTalento(talento, categoria);
  estadoModalTalento.novoItem = indice === null;
  estadoModalTalento.somenteLeitura = opcoes.somenteLeitura === true;
  cartaoModal?.classList.toggle("talento-modal-origem-detalhe", Boolean(talento?.origemAntecedente));

  const titulo = document.getElementById("talentoModalTitulo");
  const subtitulo = document.getElementById("talentoModalSubtitulo");
  const botaoSalvar = document.getElementById("talentoModalSalvar");
  const botaoEditar = document.getElementById("talentoModalEditar");
  const botaoExcluir = document.getElementById("talentoModalExcluir");
  const cabecalhoAcoes = overlay.querySelector(".talento-modal-header .talento-modal-acoes");
  const rodape = document.getElementById("talentoModalRodape");
  const classe = categoria === "classe";
  overlay.classList.toggle("talento-modal-classe", classe);
  const eyebrow = document.getElementById("talentoModalEyebrow");
  if (eyebrow) {
    eyebrow.hidden = !classe;
    eyebrow.textContent = classe ? "Característica de classe" : "";
  }
  if (classe && rodape && cabecalhoAcoes) {
    [botaoEditar, botaoExcluir, botaoSalvar].filter(Boolean).forEach((botao) => {
      botao.dataset.rotuloPadrao ??= botao.innerHTML;
      rodape.appendChild(botao);
    });
    if (botaoEditar) { botaoEditar.textContent = "Editar"; botaoEditar.classList.add("talento-modal-rodape-editar"); }
    if (botaoExcluir) { botaoExcluir.textContent = "Excluir da ficha"; botaoExcluir.classList.add("talento-modal-rodape-excluir"); }
    if (botaoSalvar) { botaoSalvar.textContent = "Salvar"; botaoSalvar.classList.add("talento-modal-rodape-salvar"); }
  } else if (rodape && cabecalhoAcoes) {
    [botaoEditar, botaoExcluir, botaoSalvar].filter(Boolean).forEach((botao) => {
      if (botao.dataset.rotuloPadrao) botao.innerHTML = botao.dataset.rotuloPadrao;
      botao.classList.remove("talento-modal-rodape-editar", "talento-modal-rodape-excluir", "talento-modal-rodape-salvar");
      cabecalhoAcoes.insertBefore(botao, document.getElementById("talentoModalFechar"));
    });
  }

  if (titulo)
    titulo.textContent =
      talento?.nome || (categoria === "outros" ? "Talento" : "Característica");
  if (classe) {
    const origem = String(talento?.origem || document.getElementById("talentoClasseResumo")?.textContent || "");
    const nivel = origem.match(/Nv\s*(\d+)/i)?.[1] || document.getElementById("classeNivelID")?.value;
    const classeId = window.personagem?.propriedadesClasse?.classeId;
    const nomeClasse = window.FichaDnDClasseIdentidade?.porId(classeId)?.nome || origem.replace(/\s*Nv\s*\d+\s*/i, "").trim() || "Classe";
    if (subtitulo) subtitulo.textContent = `${nomeClasse}${nivel ? ` · Nível ${nivel}` : ""}`;
  } else if (subtitulo)
    subtitulo.textContent = talento?.origemAntecedente
      ? `Talento de Origem · ${talento.origemAntecedente}`
      : obterSubtituloTalento(categoria, talento);
  if (botaoSalvar)
    botaoSalvar.style.display = modo === "editar" ? "inline-flex" : "none";
  if (botaoEditar)
    botaoEditar.style.display = modo === "visualizar" && !estadoModalTalento.somenteLeitura ? "inline-flex" : "none";
  if (botaoExcluir)
    botaoExcluir.style.display = modo === "visualizar" && !estadoModalTalento.somenteLeitura ? "inline-flex" : "none";
  if (modo === "editar") renderizarFormularioTalento(talento);
  else renderizarVisualizacaoTalento(talento);

  overlay.classList.add("ativo");
  overlay.setAttribute("aria-hidden", "false");
  if (modo === "editar")
    document.getElementById("talentoModalNomeInput")?.focus();
  else document.getElementById("talentoModalFechar")?.focus();
}

window.FichaDnDTalentos = Object.freeze({
  abrirConsultaOrigin(talento) {
    abrirModalTalento(talento, "outros", null, "visualizar", { somenteLeitura: true });
  },
  contemId(id) {
    return Object.values(talentosEstruturados || {}).some((itens) =>
      Array.isArray(itens) && itens.some((item) => item?.id === id)
    );
  },
});

function modalTalentoTemAlteracoes() {
  if (estadoModalTalento.modo !== "editar") return false;
  const original = estadoModalTalento.itemOriginal || {};
  const editaveis = obterCamposEditaveisTalento();
  return Object.entries(editaveis).some(([chave, valor]) => {
    if (chave === "ativacao") return JSON.stringify(valor || null) !== JSON.stringify(original.ativacao || null);
    return valor !== String(original[chave] || "").trim();
  });
}

function obterCamposEditaveisTalento() {
  const campos = {
    nome: String(
      document.getElementById("talentoModalNomeInput")?.value || "",
    ).trim(),
    descricao: String(
      document.getElementById("talentoModalDescricaoInput")?.value || "",
    ).trim(),
  };
  const controleHabilitado = document.getElementById("talentoAtivacaoHabilitada");
  if (controleHabilitado) {
    const habilitada = controleHabilitado.checked === true;
    const maximo = Number.parseInt(document.getElementById("talentoAtivacaoUsos")?.value, 10);
    campos.ativacao = habilitada ? {
      ...(estadoModalTalento.itemOriginal?.ativacao || {}),
      habilitada: true,
      formula: String(document.getElementById("talentoAtivacaoFormula")?.value || "").trim(),
      efeitos: String(document.getElementById("talentoAtivacaoEfeitos")?.value || "").trim(),
      usosMaximos: Number.isInteger(maximo) && maximo > 0 ? maximo : null,
      recarga: ["descanso_curto", "descanso_longo"].includes(document.getElementById("talentoAtivacaoRecarga")?.value)
        ? document.getElementById("talentoAtivacaoRecarga").value : "nenhuma",
    } : estadoModalTalento.itemOriginal?.ativacao
      ? { ...estadoModalTalento.itemOriginal.ativacao, habilitada: false }
      : undefined;
    if (campos.ativacao === undefined) delete campos.ativacao;
  }
  return campos;
}

function garantirEstadoUsosCaracteristicas() {
  if (typeof estadoCombateIniciativa === "undefined" || !estadoCombateIniciativa) return null;
  if (!Array.isArray(estadoCombateIniciativa.caracteristicasAtivas)) estadoCombateIniciativa.caracteristicasAtivas = [];
  return estadoCombateIniciativa.caracteristicasAtivas;
}

function sincronizarUsosCaracteristicas() {
  const usos = garantirEstadoUsosCaracteristicas();
  if (!usos) return;
  Object.entries(talentosEstruturados || {}).forEach(([categoria, itens]) => {
    if (!Array.isArray(itens)) return;
    itens.forEach((item) => {
      const config = item?.ativacao;
      if (config?.habilitada !== true || !Number.isInteger(config.usosMaximos) || config.usosMaximos < 1) return;
      if (!config.id) config.id = globalThis.crypto?.randomUUID?.() || `caracteristica-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      let estado = usos.find((registro) => registro?.id === config.id);
      if (!estado) {
        estado = { id: config.id, origem: { categoria, nome: item.nome }, usosRestantes: config.usosMaximos };
        usos.push(estado);
      } else {
        estado.origem = { categoria, nome: item.nome };
        estado.usosRestantes = Math.min(config.usosMaximos, Math.max(0, Number.parseInt(estado.usosRestantes, 10) || 0));
      }
      estado.usosMaximos = config.usosMaximos;
      estado.recarga = config.recarga || "nenhuma";
    });
  });
}

function consumirUsoCaracteristica(id) {
  const estado = garantirEstadoUsosCaracteristicas()?.find((item) => item?.id === id);
  if (!estado || !Number.isInteger(estado.usosRestantes) || estado.usosRestantes < 1) return false;
  estado.usosRestantes -= 1;
  return true;
}

function configuracoesAtivasPorIdCaracteristica() {
  const configuracoes = new Map();
  Object.values(talentosEstruturados || {}).forEach((itens) => {
    if (!Array.isArray(itens)) return;
    itens.forEach((item) => {
      const ativacao = item?.ativacao;
      if (ativacao?.habilitada === true && typeof ativacao.id === "string" && ativacao.id.trim() &&
          Number.isInteger(ativacao.usosMaximos) && ativacao.usosMaximos > 0) {
        configuracoes.set(ativacao.id, ativacao);
      }
    });
  });
  return configuracoes;
}

function contarUsosCaracteristicasRecuperaveis(tipoDescanso) {
  if (!["descanso_curto", "descanso_longo"].includes(tipoDescanso)) return 0;
  const configuracoes = configuracoesAtivasPorIdCaracteristica();
  return (garantirEstadoUsosCaracteristicas() || []).reduce((total, estado) => {
    const config = configuracoes.get(estado?.id);
    if (!config || config.recarga !== tipoDescanso) return total;
    const restantes = Math.min(config.usosMaximos, Math.max(0, Number.parseInt(estado.usosRestantes, 10) || 0));
    return total + config.usosMaximos - restantes;
  }, 0);
}

function recuperarUsosCaracteristicas(tipoDescanso) {
  if (!["descanso_curto", "descanso_longo"].includes(tipoDescanso)) return 0;
  const configuracoes = configuracoesAtivasPorIdCaracteristica();
  let recuperados = 0;
  (garantirEstadoUsosCaracteristicas() || []).forEach((estado) => {
    const config = configuracoes.get(estado?.id);
    if (!config || config.recarga !== tipoDescanso) return;
    const restantes = Math.min(config.usosMaximos, Math.max(0, Number.parseInt(estado.usosRestantes, 10) || 0));
    recuperados += config.usosMaximos - restantes;
    estado.usosMaximos = config.usosMaximos;
    estado.usosRestantes = config.usosMaximos;
    estado.recarga = config.recarga;
  });
  return recuperados;
}

if (typeof window !== "undefined") {
  window.FichaDnDCaracteristicasAtivas = { consumirUso: consumirUsoCaracteristica, recuperarUsos: recuperarUsosCaracteristicas };
}

function fecharModalTalento() {
  const overlay = document.getElementById("talentoModalOverlay");
  if (!overlay) return;

  if (modalTalentoTemAlteracoes()) {
    const desejaSair = window.confirm(
      "Existem alterações não salvas. Deseja sair mesmo?",
    );
    if (!desejaSair) return;
  }

  const focoAtual = document.activeElement;
  if (focoAtual instanceof HTMLElement && overlay.contains(focoAtual)) {
    focoAtual.blur();
  }

  overlay.classList.remove("ativo");
  overlay.setAttribute("aria-hidden", "true");

  if (
    ultimoFocoModalTalento instanceof HTMLElement &&
    document.contains(ultimoFocoModalTalento)
  ) {
    ultimoFocoModalTalento.focus();
  }
  ultimoFocoModalTalento = null;
  estadoModalTalento.categoria = null;
  estadoModalTalento.indice = null;
  estadoModalTalento.modo = "visualizar";
  estadoModalTalento.itemOriginal = null;
  estadoModalTalento.novoItem = false;
  estadoModalTalento.somenteLeitura = false;
}

function adicionarNovaCaracteristica(categoria) {
  const item = normalizarItemTalento(
    {
      nome: "",
      descricao: "",
      tipo: categoria === "outros" ? "Talento" : "Característica",
      origem: obterOrigemTalento(categoria),
    },
    categoria,
  );

  abrirModalTalento(item, categoria, null, "editar");
}

window.adicionarNovaCaracteristica = adicionarNovaCaracteristica;

function salvarModalTalento() {
  const categoria = estadoModalTalento.categoria;
  if (!categoria) return;

  const campoNome = document.getElementById("talentoModalNomeInput");
  const editaveis = obterCamposEditaveisTalento();
  const { nome } = editaveis;
  if (!nome) {
    campoNome?.focus();
    return;
  }

  const itemOriginal = estadoModalTalento.itemOriginal || {};
  const item = normalizarItemTalento(
    {
      ...itemOriginal,
      ...editaveis,
      tipo:
        itemOriginal.tipo ??
        (categoria === "outros" ? "Talento" : "Característica"),
      origem: itemOriginal.origem ?? obterOrigemTalento(categoria),
    },
    categoria,
  );

  talentosEstruturados[categoria] = talentosEstruturados[categoria] || [];
  if (
    Number.isInteger(estadoModalTalento.indice) &&
    talentosEstruturados[categoria][estadoModalTalento.indice]
  ) {
    talentosEstruturados[categoria][estadoModalTalento.indice] = item;
  } else {
    talentosEstruturados[categoria].push(item);
    estadoModalTalento.indice = talentosEstruturados[categoria].length - 1;
  }

  renderTalentos();
  sincronizarUsosCaracteristicas();
  estadoModalTalento.itemOriginal = item;
  estadoModalTalento.modo = "visualizar";
  fecharModalTalento();
}

function editarTalentoAtual() {
  const categoria = estadoModalTalento.categoria;
  const indice = estadoModalTalento.indice;
  if (!categoria) return;
  const item = Number.isInteger(indice)
    ? talentosEstruturados[categoria]?.[indice]
    : estadoModalTalento.itemOriginal;
  abrirModalTalento(
    item || estadoModalTalento.itemOriginal,
    categoria,
    indice,
    "editar",
  );
}

function excluirTalentoAtual() {
  const categoria = estadoModalTalento.categoria;
  const indice = estadoModalTalento.indice;
  if (!categoria || !Number.isInteger(indice)) return;
  const desejaExcluir = window.confirm("Deseja excluir este item?");
  if (!desejaExcluir) return;

  const item = talentosEstruturados[categoria]?.[indice];
  const identidadeClasse = window.FichaDnDClasseIdentidade;
  if (
    categoria === "classe" &&
    item?.id &&
    identidadeClasse?.estaCaracteristicaImportada?.(item.id) &&
    identidadeClasse.definirCaracteristicaImportada(item.id, false)
  ) {
    window.atualizarBotoesImportacaoCaracteristicaClasse?.(item.id);
    fecharModalTalento();
    return;
  }

  talentosEstruturados[categoria].splice(indice, 1);
  renderTalentos();
  fecharModalTalento();
}

function inicializarTalentos(dados = {}, opcoes = {}) {
  try {
    if (opcoes.preparado) {
      if (
        dados.talentosEstruturados &&
        typeof dados.talentosEstruturados === "object" &&
        !Array.isArray(dados.talentosEstruturados)
      ) {
        // O preparo já validou e normalizou as categorias conhecidas sem DOM.
        // Atribuição direta mantém categorias e metadados adicionais.
        talentosEstruturados = dados.talentosEstruturados;
      } else {
        // Importação substitui a ficha: ausência ou null limpa a interface e o
        // estado exportável, sem recorrer ao DOM para reconstruir valores.
        talentosEstruturados = {};
      }
    } else {
      talentosEstruturados = montarTalentosEstruturados(dados);
    }
    renderTalentos();
    sincronizarUsosCaracteristicas();
  } catch (erro) {
    console.error("Falha ao inicializar talentos:", erro);
  }
}

function criarValorSlotEscudo(indice) {
  return `${PREFIXO_SLOT_ESCUDO}${indice}`;
}

function extrairIndiceSlotEscudo(valor) {
  const texto = String(valor || "");
  if (!texto.startsWith(PREFIXO_SLOT_ESCUDO)) return null;
  const indice = parseInt(texto.slice(PREFIXO_SLOT_ESCUDO.length), 10);
  return Number.isInteger(indice) ? indice : null;
}

function criarMagiaPadrao(nivel) {
  return {
    id: gerarId(),
    nivel,
    preparada: false,
    nome: "",
    escola: "",
    tempo_conjuracao: "",
    alcance: "",
    duracao: "",
    propriedades: {
      dano: false,
      cura: false,
      concentracao: false,
    },
    componentes: {
      verbal: false,
      somatico: false,
      material: false,
      material_descricao: "",
    },
    resolucao: "",
    teste_resistencia: "",
    efeitos: [],
    descricao: "",
    proximos_niveis: "",
    momento_dano: "imediato",
  };
}

function normalizarMagiaRegistro(registro, nivel) {
  const base = criarMagiaPadrao(nivel);
  const tags = Array.isArray(registro?.tags)
    ? registro.tags
    : String(registro?.tags || "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
  const propriedades = {
    dano: !!registro?.propriedades?.dano || tags.includes("dano"),
    cura: !!registro?.propriedades?.cura || tags.includes("cura"),
    concentracao:
      !!registro?.propriedades?.concentracao || tags.includes("concentracao"),
  };
  const componentes = {
    verbal: !!registro?.componentes?.verbal || tags.includes("verbal"),
    somatico: !!registro?.componentes?.somatico || tags.includes("somatico"),
    material: !!registro?.componentes?.material || tags.includes("material"),
    material_descricao: String(registro?.componentes?.material_descricao || "").trim(),
  };

  const efeitos = Array.isArray(registro?.efeitos)
    ? registro.efeitos
        .map((efeito) => ({
          ...efeito,
          tipo: efeito?.tipo || "",
          formula: efeito?.formula || "",
          dano_tipo: efeito?.dano_tipo || efeito?.danoTipo || "",
          regra: efeito?.regra || "",
        }))
        .filter(
          (efeito) =>
            efeito.tipo || efeito.formula || efeito.dano_tipo || efeito.regra,
        )
    : [];

  if (registro?.danoFormula || registro?.danoTipo) {
    efeitos.push({
      tipo: "dano",
      formula: registro.danoFormula || "",
      dano_tipo: registro.danoTipo || "",
      regra: "",
    });
  }

  if (registro?.curaRegra) {
    efeitos.push({
      tipo: "cura",
      formula: "",
      dano_tipo: "",
      regra: registro.curaRegra,
    });
  }

  return {
    ...base,
    ...registro,
    id: registro?.id || base.id,
    nivel,
    preparada: !!registro?.preparada,
    momento_dano: registro?.momento_dano === "posterior" ? "posterior" : "imediato",
    propriedades,
    componentes,
    resolucao: registro?.resolucao || "",
    teste_resistencia: registro?.teste_resistencia || "",
    efeitos,
  };
}

function obterCampoArmazenamentoMagia(nivel) {
  return document.getElementById(`magia${nivel}Texto`);
}

function lerMagiasNivel(nivel) {
  const campo = obterCampoArmazenamentoMagia(nivel);
  if (!campo) return [];

  const valorBruto = String(campo.value || "").trim();
  if (!valorBruto) return [];

  try {
    const dados = JSON.parse(valorBruto);
    if (Array.isArray(dados)) {
      return dados.map((registro) => normalizarMagiaRegistro(registro, nivel));
    }
  } catch (erro) {
    return valorBruto
      .split(/\r?\n/)
      .map((linha) => linha.trim())
      .filter(Boolean)
      .map((nome) => normalizarMagiaRegistro({ nome }, nivel));
  }

  return [];
}

function salvarMagiasNivel(nivel, magias) {
  const campo = obterCampoArmazenamentoMagia(nivel);
  if (!campo) return;

  campo.value = JSON.stringify(magias, null, 2);
}

function obterContainerListaMagias(nivel) {
  return document.getElementById(`magia${nivel}Lista`);
}

function obterModalMagiaOverlay() {
  return document.getElementById("magiaModalOverlay");
}

function obterRotuloNivelMagia(nivel) {
  return nivel === 0 ? "Truque" : `Nível ${nivel}`;
}

function escaparHtmlMagia(valor) {
  return String(valor || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function obterNomePersonagemHistoricoMagia() {
  return (
    String(
      document.getElementById("nomePersonagem")?.value || "Personagem",
    ).trim() || "Personagem"
  );
}

function obterEstadoEspacoMagia(nivel) {
  // Versões mais recentes da ficha podem expor o contador como
  // `magia{nivel}Rest` (restantes) em vez de `magia{nivel}Usado`.
  const campoTotal = document.getElementById(`magia${nivel}Total`);
  const campoRest = document.getElementById(`magia${nivel}Rest`);
  const campoUsado = document.getElementById(`magia${nivel}Usado`);

  const total = Math.max(0, parseInt(campoTotal?.value, 10) || 0);

  // Prioriza `Rest`, caso exista.
  if (campoRest) {
    const restante = Math.max(0, parseInt(campoRest?.value, 10) || 0);
    return {
      nivel,
      total,
      restante,
      usado: Math.max(0, total - restante),
      campoTotal,
      campoRest,
      campoUsado,
    };
  }

  const usado = Math.max(0, parseInt(campoUsado?.value, 10) || 0);
  return {
    nivel,
    total,
    usado,
    restante: Math.max(0, total - usado),
    campoTotal,
    campoUsado,
  };
}

function obterEspacosDisponiveisParaMagia(nivelMagia) {
  const nivelMinimo = Math.max(1, parseInt(nivelMagia, 10) || 1);
  return NIVEIS_MAGIA.filter((nivel) => nivel >= nivelMinimo)
    .map(obterEstadoEspacoMagia)
    .filter(
      (espaco) =>
        espaco.restante > 0 &&
        // aceita tanto Rest quanto legado Usado
        (espaco.campoRest || espaco.campoUsado),
    );
}

function consumirEspacoMagia(nivelSlot) {
  const espaco = obterEstadoEspacoMagia(nivelSlot);
  if (espaco.restante <= 0) return false;

  // Se a ficha estiver usando `Rest` (magia{nivel}Rest), apenas decrementa.
  if (espaco.campoRest) {
    espaco.campoRest.value = String(Math.max(0, espaco.restante - 1));
    espaco.campoRest.dispatchEvent(new Event("input", { bubbles: true }));
    espaco.campoRest.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  // Legado: usa `Usado` (magia{nivel}Usado).
  if (!espaco.campoUsado) return false;

  espaco.campoUsado.value = String(espaco.usado + 1);
  espaco.campoUsado.dispatchEvent(new Event("input", { bubbles: true }));
  espaco.campoUsado.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

function obterTipoAcaoMagia(magia, aplicacaoEfeito = false) {
  if (aplicacaoEfeito) return "Efeito";
  const tempo = String(magia?.tempo_conjuracao || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (/\breacao\b/.test(tempo)) return "Reação";
  if (/\bbonus\b/.test(tempo)) return "Ação bônus";
  if (/\bacao\b/.test(tempo)) return "Ação";
  // Tempos longos ou desconhecidos não devem ser registrados como uma ação.
  return "Conjuração";
}

function podeConsumirAcaoMagiaNoCombate(magia, origemCombate) {
  if (!origemCombate || typeof estadoCombateIniciativa === "undefined" || !estadoCombateIniciativa.ativo) return true;
  const tipoAcao = obterTipoAcaoMagia(magia);
  if (!["Ação", "Ação bônus", "Reação"].includes(tipoAcao)) return true;
  return typeof RegrasCombate !== "undefined" && typeof RegrasCombate.consumirAcaoTurno === "function" &&
    !!RegrasCombate.consumirAcaoTurno(estadoCombateIniciativa.recursosTurno, tipoAcao);
}

function consumirAcaoMagiaNoCombate(magia, origemCombate) {
  if (!podeConsumirAcaoMagiaNoCombate(magia, origemCombate)) {
    const status = document.getElementById("combateRecursosTurnoStatus");
    if (status) status.textContent = `${obterTipoAcaoMagia(magia)} já foi usada neste turno.`;
    return false;
  }
  if (!origemCombate || typeof estadoCombateIniciativa === "undefined" || !estadoCombateIniciativa.ativo) return true;
  const tipoAcao = obterTipoAcaoMagia(magia);
  if (!["Ação", "Ação bônus", "Reação"].includes(tipoAcao)) return true;
  return typeof consumirAcaoTurnoCombate === "function" && consumirAcaoTurnoCombate(tipoAcao);
}

function registrarHistoricoMagia(magia, nivelSlot = null, gatilhoReacao = null) {
  const nomeMagiaOriginal = magia?.nome || "Magia";
  const nomeMagia = escaparHtmlMagia(nomeMagiaOriginal);

  const ehTruque = !Number.isInteger(nivelSlot);
  const tipoHistorico = ehTruque ? "Truque" : `Magia NV ${nivelSlot}`;

  // MVP (requisito):
  // - Truque: valor = apenas o nome da magia
  // - Magia: valor = nome completo da magia (inclui tags/título/\n mantém o padrão de exibição atual)
  const valorHistorico = nomeMagia;

  // (tipo usa o SLOT UTILIZADO via nivelSlot; truque não consome slot)
  adicionarRegistroHistoricoCombate(tipoHistorico, valorHistorico, "", obterTipoAcaoMagia(magia), {
    evento: "ativacao",
    origem: { tipo: "magia", id: magia.id || null, nome: nomeMagiaOriginal },
    consumo: { nivelSlot: Number.isInteger(nivelSlot) ? nivelSlot : null },
    timeline: {
      titulo: tipoHistorico,
      nome: nomeMagiaOriginal,
      iconeNome: "🪄",
      concentrando: magiaExigeConcentracao(magia),
      ...(gatilhoReacao ? { gatilhoReacao } : {}),
    },
    ...(gatilhoReacao ? { gatilhoReacao } : {}),
  });
}

function abrirHistoricoCombateMagia() {
  // Mantém a navegação principal de retorno ao combate sem trocar para o histórico.
  const abaCombate = [...document.querySelectorAll(".tab")].find((tab) =>
    String(tab.textContent || "")
      .trim()
      .toLowerCase()
      .includes("combate"),
  );
  if (abaCombate instanceof HTMLElement) {
    trocarAba("combate", abaCombate);
  }

}

function conjurarTruque(magia) {
  const origemCombate = estadoModalMagia.origemCombate;
  const ataqueResolvidoPeloModal = origemCombate && magiaPossuiDano(magia) && !magiaTemDanoPosterior(magia);
  if (!ataqueResolvidoPeloModal && !consumirAcaoMagiaNoCombate(magia, origemCombate)) return false;
  if (!ataqueResolvidoPeloModal) {
    registrarHistoricoMagia(magia);
  }
  iniciarConcentracaoMagia(magia);
  registrarEfeitoMagicoPendente(magia, null);
  fecharModalMagia();
  estadoModalMagia.origemCombate = origemCombate;
  resolverCombateMagia(magia, null);
  estadoModalMagia.origemCombate = false;
}

function magiaPossuiDano(magia) {
  if (magia?.propriedades?.dano) return true;
  return (magia?.efeitos || []).some((efeito) => efeito?.tipo === "dano");
}

function magiaTemDanoPosterior(magia) {
  const gatilho = magia?.gatilho_aplicacao;
  const gatilhoPosterior = gatilho && ["manual", "rodada", "turno", "condicao"].includes(gatilho.tipo);
  return magiaPossuiDano(magia) && (gatilhoPosterior || magia.momento_dano === "posterior");
}

function obterInstanciasEfeitosAtivos() {
  if (typeof estadoCombateIniciativa !== "undefined" && estadoCombateIniciativa) {
    if (!Array.isArray(estadoCombateIniciativa.efeitosAtivos)) {
      estadoCombateIniciativa.efeitosAtivos = [];
    }
    return estadoCombateIniciativa.efeitosAtivos;
  }
  return efeitosMagicosPendentesVolateis;
}

function criarIdInstanciaAtiva(prefixo) {
  sequenciaInstanciaEfeito += 1;
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid || `${prefixo}-${Date.now()}-${sequenciaInstanciaEfeito}-${Math.random().toString(36).slice(2, 10)}`;
}

function listarEfeitosMagicosPendentes() {
  return obterInstanciasEfeitosAtivos()
    .filter((instancia) => instancia?.tipo === "magia" && instancia.estado === "ativa")
    .map((instancia) => ({
      id: instancia.id,
      magia: instancia.dadosAplicacao?.magia,
      nivelSlot: instancia.dadosAplicacao?.nivelSlot ?? null,
      instancia,
    }))
    .filter((efeito) => efeito.magia && typeof efeito.magia === "object");
}

function registrarEfeitoMagicoPendente(magia, nivelSlot) {
  if (!magiaTemDanoPosterior(magia)) return;
  const definicao = JSON.parse(JSON.stringify(magia));
  const concentracaoId = magiaExigeConcentracao(magia)
    ? concentracaoAtiva?.instanciaId || null
    : null;
  obterInstanciasEfeitosAtivos().push({
    id: criarIdInstanciaAtiva("efeito"),
    tipo: "magia",
    origem: { tipo: "magia", id: magia.id || null, nome: String(magia.nome || "Magia") },
    referenciaDefinicao: { tipo: "magia", id: magia.id || null, nivel: Number(magia.nivel) || 0 },
    estado: "ativa",
    duracao: { tipo: "descricao", valor: String(magia.duracao || "") },
    gatilho: magia.gatilho_aplicacao && ["manual", "rodada", "turno", "condicao"].includes(magia.gatilho_aplicacao.tipo)
      ? JSON.parse(JSON.stringify(magia.gatilho_aplicacao))
      : { tipo: "manual", descricao: "Aplicação posterior confirmada pelo usuário" },
    dadosAplicacao: { magia: definicao, nivelSlot: Number.isInteger(nivelSlot) ? nivelSlot : null },
    concentracaoInstanciaId: concentracaoId,
    criadaEm: new Date().toISOString(),
  });
  atualizarSubAbaMagiasCombate();
}

function removerEfeitosDaConcentracao(concentracao) {
  const instanciaConcentracao = concentracao && typeof concentracao === "object"
    ? concentracao
    : null;
  const chaveLegada = typeof concentracao === "string" ? concentracao : instanciaConcentracao?.chave;
  const lista = obterInstanciasEfeitosAtivos();
  const agora = new Date().toISOString();
  lista.forEach((instancia) => {
    if (instancia?.tipo !== "magia" || instancia.estado !== "ativa") return;
    const vinculada = instanciaConcentracao?.instanciaId && instancia.concentracaoInstanciaId
      ? instancia.concentracaoInstanciaId === instanciaConcentracao.instanciaId
      : magiaExigeConcentracao(instancia.dadosAplicacao?.magia) && chaveLegada &&
        obterChaveConcentracaoMagia(instancia.dadosAplicacao?.magia) === chaveLegada;
    if (vinculada) {
      instancia.estado = "encerrada";
      instancia.encerradaEm = agora;
      instancia.motivoEncerramento = "Concentração encerrada";
    }
  });
}

function removerInstanciaEfeitoAtivo(id) {
  const lista = obterInstanciasEfeitosAtivos();
  const indice = lista.findIndex((instancia) => instancia?.id === id);
  if (indice < 0) return false;
  lista[indice] = {
    ...lista[indice],
    estado: "encerrada",
    encerradaEm: new Date().toISOString(),
    motivoEncerramento: "Encerrada manualmente",
  };
  return true;
}

function restaurarInstanciasAtivasMagia(estado = {}) {
  const lista = Array.isArray(estado.efeitosAtivos) ? estado.efeitosAtivos : [];
  efeitosMagicosPendentesVolateis = lista.map((instancia) => JSON.parse(JSON.stringify(instancia)));
  concentracaoAtiva = estado.concentracaoAtiva && typeof estado.concentracaoAtiva === "object"
    ? JSON.parse(JSON.stringify(estado.concentracaoAtiva))
    : null;
  if (typeof estadoCombateIniciativa !== "undefined" && estadoCombateIniciativa) {
    estadoCombateIniciativa.efeitosAtivos = efeitosMagicosPendentesVolateis;
    estadoCombateIniciativa.concentracaoAtiva = concentracaoAtiva
      ? JSON.parse(JSON.stringify(concentracaoAtiva))
      : null;
  }
  migrarConcentracaoLegadaDoCampo();
  if (typeof sincronizarCondicaoConcentracao === "function") sincronizarCondicaoConcentracao();
  if (
    typeof atualizarSubAbaMagiasCombate === "function" &&
    typeof HTMLElement !== "undefined" &&
    document.getElementById("subabaCombateMagia") instanceof HTMLElement
  ) atualizarSubAbaMagiasCombate();
}

function criarListaEfeitosMagicosPendentes() {
  const lista = document.createElement("section");
  lista.className = "magia-card-detalhe-efeitos";
  const titulo = document.createElement("strong");
  titulo.textContent = "Efeitos disponíveis — aplicação manual";
  lista.appendChild(titulo);
  const aviso = document.createElement("small");
  aviso.textContent = "Confirme manualmente o gatilho descrito antes de aplicar. Gatilhos por rodada, turno ou condição não são automáticos. As instâncias ativas são salvas na ficha.";
  lista.appendChild(aviso);
  listarEfeitosMagicosPendentes().forEach(({ id, magia, nivelSlot, instancia }) => {
    const linha = document.createElement("div");
    linha.className = "magia-efeito-pendente";
    const nome = document.createElement("span");
    nome.textContent = `${magia.nome} · ${nivelSlot === null ? "Truque" : `Espaço NV ${nivelSlot}`} · Gatilho: ${instancia.gatilho?.descricao || instancia.gatilho?.tipo || "manual"}`;
    const aplicar = document.createElement("button");
    aplicar.type = "button";
    aplicar.className = "magia-modal-botao";
    aplicar.textContent = "Aplicar efeito";
    aplicar.title = "Confirme o gatilho da magia. Não consome espaço; pode repetir enquanto o efeito durar.";
    aplicar.addEventListener("click", () => abrirModalDanoMagia(magia, { mostrarCD: false, nivelSlot, aplicacaoEfeito: true }));
    const encerrar = document.createElement("button");
    encerrar.type = "button";
    encerrar.className = "magia-modal-botao";
    encerrar.textContent = "Encerrar efeito";
    encerrar.addEventListener("click", () => {
      removerInstanciaEfeitoAtivo(id);
      atualizarSubAbaMagiasCombate();
    });
    linha.appendChild(nome);
    linha.appendChild(aplicar);
    linha.appendChild(encerrar);
    lista.appendChild(linha);
  });
  return lista;
}

function obterEfeitoDanoMagia(magia) {
  return (
    (magia?.efeitos || []).find((efeito) => efeito?.tipo === "dano") || null
  );
}

function obterChaveAtributoConjuracao() {
  const valor = String(
    document.getElementById("magiaAtributoConjuracao")?.value || "",
  ).trim();
  const chave = valor.slice(0, 3).toLowerCase();
  return ["for", "des", "con", "int", "sab", "car"].includes(chave)
    ? chave
    : "";
}

function obterBonusAtaqueMagicoAtual() {
  const valor = String(
    document.getElementById("magiaAtaqueMagico")?.value || "",
  ).replace(/\+/g, "");
  const bonus = parseInt(valor, 10);
  return Number.isInteger(bonus) ? bonus : 0;
}

function parsearFormulaDanoMagia(formula) {
  const texto = String(formula || "").trim();
  const match = texto.match(
    /^(\d+)d(\d+)(?:\s*([+-])\s*(\d+|for|des|con|int|sab|car))?\s*$/i,
  );
  if (!match) return null;

  let bonus = 0;
  let rotuloBonus = "";
  const operador = match[3] === "-" ? -1 : 1;
  const termo = String(match[4] || "").toLowerCase();

  if (termo) {
    if (["for", "des", "con", "int", "sab", "car"].includes(termo)) {
      bonus = operador * (getModificadorBaseAtributo(termo) || 0);
      rotuloBonus = termo.toUpperCase();
    } else {
      bonus = operador * (parseInt(termo, 10) || 0);
      rotuloBonus = String(Math.abs(bonus));
    }
  }

  return {
    qtd: parseInt(match[1], 10),
    faces: parseInt(match[2], 10),
    formulaDado: `${parseInt(match[1], 10)}d${parseInt(match[2], 10)}`,
    bonus,
    rotuloBonus,
  };
}

function criarArmaVirtualMagia(magia) {
  const efeitoDano = obterEfeitoDanoMagia(magia);
  const infoDano = parsearFormulaDanoMagia(efeitoDano?.formula || "");
  const chaveAtributo = obterChaveAtributoConjuracao();
  const rotuloAtributo = chaveAtributo.toUpperCase();
  const bonusAtaque = obterBonusAtaqueMagicoAtual();
  const modBase = getModificadorBaseAtributo(chaveAtributo) || 0;

  return {
    nome: magia?.nome || "Magia",
    tipo: "magia",
    propriedade: magia?.resolucao || "",
    chaveAtributo,
    ataque: chaveAtributo,
    dano: infoDano?.formulaDado || efeitoDano?.formula || "",
    danoFormula: infoDano?.formulaDado || efeitoDano?.formula || "",
    danoTipo: efeitoDano?.dano_tipo || "",
    danoBonusMagia: infoDano?.bonus || (/^\d+$/.test(efeitoDano?.formula || "") ? Number(efeitoDano.formula) : 0),
    danoBonusRotuloMagia: infoDano?.rotuloBonus || "",
    magiaOriginal: { ...magia },
    proficiente: true,
    usaMunicao: false,
    calculoMagia: {
      rotuloAtributo,
      totalAtaque: bonusAtaque,
      textoResumo: formatarBonusAtaqueModal(bonusAtaque),
      modBase,
      bonusProf: bonusAtaque - modBase,
    },
  };
}

function resolverCombateMagia(magia, nivelSlot = null) {
  if (!estadoModalMagia.origemCombate || !magiaPossuiDano(magia) || magiaTemDanoPosterior(magia)) {
    abrirHistoricoCombateMagia();
    return;
  }

  const resolucao = String(magia?.resolucao || "");
  if (resolucao === "Ataque") {
    abrirModalAtaqueMagia(magia, nivelSlot);
    return;
  }

  if (resolucao.toLowerCase().includes("teste")) {
    abrirModalDanoMagia(magia, { mostrarCD: true, nivelSlot });
    return;
  }

  if (resolucao === "Automático") {
    abrirModalDanoMagia(magia, { mostrarCD: false, nivelSlot });
    return;
  }

  // Dano automático não abre um modal de rolagem para registrar o uso.
  registrarHistoricoMagia(magia, nivelSlot);
  abrirHistoricoCombateMagia();
}

function formatarTagsMagia(tags) {
  return (tags || []).map((tag) => String(tag || "").trim()).filter(Boolean);
}

function renderizarCardDetalheMagia(
  magia,
  mostrarAcao = true,
  acaoAdicionar = null,
) {
  const container = document.createElement("div");
  container.className = "magia-card-detalhe";

  const header = document.createElement("div");
  header.className = "magia-card-detalhe-header";

  const nome = document.createElement("div");
  nome.className = "magia-card-detalhe-nome";
  nome.textContent = magia.nome || "";

  header.appendChild(nome);

  if (acaoAdicionar) {
    const botaoAdicionar = document.createElement("button");
    botaoAdicionar.type = "button";
    botaoAdicionar.className = "magia-card-detalhe-adicionar";
    botaoAdicionar.textContent = "Adicionar à Magia";
    botaoAdicionar.addEventListener("click", acaoAdicionar);
    header.appendChild(botaoAdicionar);
  }

  const info = document.createElement("div");
  info.className = "magia-card-detalhe-info";
  info.innerHTML = `
                <div><strong>Tempo:</strong> ${magia.tempo_conjuracao || "-"}</div>
                <div><strong>Alcance:</strong> ${magia.alcance || "-"}</div>
                <div><strong>Duração:</strong> ${magia.duracao || "-"}</div>
                <div><strong>Escola:</strong> ${magia.escola || "-"}</div>
                <div><strong>Componentes:</strong> ${
                  [
                    magia?.componentes?.verbal ? "V" : "",
                    magia?.componentes?.somatico ? "S" : "",
                    magia?.componentes?.material
                      ? `M${magia.componentes.material_descricao ? ` (${escaparHtmlMagia(magia.componentes.material_descricao)})` : ""}`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(", ") || "-"
                }</div>
            `;

  const propriedades = document.createElement("div");
  propriedades.className = "magia-card-detalhe-propriedades";
  [
    magia?.propriedades?.dano ? "dano" : "",
    magia?.propriedades?.cura ? "cura" : "",
    magia?.propriedades?.concentracao ? "concentração" : "",
    magia?.resolucao ? magia.resolucao.toLowerCase() : "",
  ]
    .filter(Boolean)
    .forEach((tag) => {
      const item = document.createElement("span");
      item.className = "magia-card-detalhe-tag";
      item.textContent = tag;
      propriedades.appendChild(item);
    });

  const efeitos = document.createElement("div");
  efeitos.className = "magia-card-detalhe-efeitos";

  if (magia.resolucao === "Ataque") {
    const ataqueMagico =
      document.getElementById("magiaAtaqueMagico")?.value || "-";
    const linhaAtaque = document.createElement("div");
    linhaAtaque.textContent = `Ataque Mágico: ${ataqueMagico}`;
    efeitos.appendChild(linhaAtaque);
  } else if (String(magia.resolucao || "").includes("Teste")) {
    const linhaTeste = document.createElement("div");
    linhaTeste.textContent = `Teste de Resistência: ${magia.teste_resistencia || "-"}`;
    efeitos.appendChild(linhaTeste);
  }

  if (Array.isArray(magia.efeitos) && magia.efeitos.length) {
    magia.efeitos.forEach((efeito) => {
      const linha = document.createElement("div");
      if (efeito.tipo === "dano") {
        linha.textContent = `Dano: ${efeito.formula || "-"}${efeito.dano_tipo ? ` (${efeito.dano_tipo})` : ""}`;
      } else if (efeito.tipo === "cura") {
        linha.textContent = `Cura: ${efeito.formula || efeito.regra || "-"}`;
      } else {
        linha.textContent = efeito.regra || efeito.formula || "";
      }
      efeitos.appendChild(linha);
    });
  } else {
    efeitos.textContent = "Sem efeitos cadastrados.";
  }

  const descricao = document.createElement("div");
  descricao.className = "magia-card-detalhe-descricao";
  descricao.textContent = [
    magia.descricao || "",
    magia.proximos_niveis ? `Próximos níveis: ${magia.proximos_niveis}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  if (!mostrarAcao) {
    container.appendChild(header);
    container.appendChild(info);
    if (propriedades.childNodes.length) {
      container.appendChild(propriedades);
    }
    container.appendChild(efeitos);
    container.appendChild(descricao);
    return container;
  }

  const botaoUso = document.createElement("button");
  botaoUso.type = "button";
  botaoUso.id = "magiaModalConjurarUsarBtn";
  const ehTruque = Number(magia?.nivel) === 0;
  botaoUso.className = ehTruque ? "btn-conjurar-magia" : "btn-usar-magia";
  botaoUso.textContent = ehTruque ? "Usar Truque" : "Usar Magia";

  botaoUso.addEventListener("click", () => {
    const ehTruque = Number(magia?.nivel) === 0;

    if (ehTruque) {
      conjurarTruque(magia);
      return;
    }

    abrirModalUsarMagia(magia, {
      origemCombate: estadoModalMagia.origemCombate,
    });
  });

  container.appendChild(header);
  container.appendChild(info);
  if (propriedades.childNodes.length) {
    container.appendChild(propriedades);
  }
  container.appendChild(efeitos);
  container.appendChild(descricao);

  const headerInfo = document.querySelector(
    "#magiaModalOverlay .magia-modal-topo-info",
  );
  const headerAcoes = document.querySelector(
    "#magiaModalOverlay .magia-modal-acoes",
  );
  document.getElementById("magiaModalConjurarUsarBtn")?.remove();

  if (headerInfo) {
    headerInfo.insertBefore(botaoUso, headerInfo.children[1] || null);
  } else if (headerAcoes) {
    headerAcoes.insertBefore(botaoUso, headerAcoes.firstChild);
  }

  return container;
}

function montarModalMagia() {
  if (obterModalMagiaOverlay()) return;

  const overlay = document.createElement("div");
  overlay.id = "magiaModalOverlay";
  overlay.className = "magia-modal-overlay modal-overlay-base oculto";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
                <div class="magia-modal modal-base" role="dialog" aria-modal="true" aria-labelledby="magiaModalTitulo">
                    <div class="magia-modal-topo modal-header-base">
                        <div class="magia-modal-topo-info">
                            <div id="magiaModalTitulo" class="magia-modal-titulo">Magia</div>
                            <div class="magia-modal-meta">
                                <div id="magiaModalNivel" class="magia-modal-nivel">Truque</div>
                                <label class="magia-modal-preparada-topo" for="magiaModalPreparada">
                                    <input id="magiaModalPreparada" type="checkbox">
                                    <span>Magia Preparada</span>
                                </label>
                            </div>
                        </div>
                        <div class="magia-modal-acoes">
                            <button type="button" class="magia-modal-botao modal-close-base" id="magiaModalEditar">Editar</button>
                            <button type="button" class="magia-modal-botao modal-close-base perigo oculto" id="magiaModalExcluir">Excluir magia</button>
                            <button type="button" class="magia-modal-botao modal-close-base primario oculto" id="magiaModalSalvar">💾 Salvar</button>
                            <button type="button" class="magia-modal-botao modal-fechar-xp" id="magiaModalFechar" aria-label="Fechar magia">×</button>
                        </div>
                    </div>
                    <div id="magiaModalVisualizacao" style="display: block;"></div>
                    <form id="magiaModalFormulario" class="magia-formulario oculto" hidden style="display: none;">
                        <div class="magia-formulario-bloco">
                            <div class="magia-formulario-bloco-titulo">Dados básicos</div>
                        <div class="magia-formulario-grid">
                            <div class="magia-formulario-campo col-3">
                                <label for="magiaModalEscola">Escola</label>
                                <select id="magiaModalEscola"></select>
                            </div>
                            <div class="magia-formulario-campo col-9">
                                <label for="magiaModalNome">Nome da Magia</label>
                                <input id="magiaModalNome" type="text">
                            </div>
                            <div class="magia-formulario-campo col-3">
                                <label for="magiaModalTempo">Tempo de Conjuração</label>
                                <input id="magiaModalTempo" type="text">
                            </div>
                            <div class="magia-formulario-campo col-3">
                                <label for="magiaModalAlcance">Alcance</label>
                                <input id="magiaModalAlcance" type="text">
                            </div>
                            <div class="magia-formulario-campo col-3">
                                <label for="magiaModalDuracao">Duração</label>
                                <input id="magiaModalDuracao" type="text">
                            </div>
                            <div class="magia-formulario-campo concentracao-inline">
                                <label for="magiaModalPropConcentracao">
                                    <input id="magiaModalPropConcentracao" type="checkbox"> Concentração
                                </label>
                            </div>
                            <div class="magia-formulario-campo completo">
                                <label>Componentes</label>
                                <div class="magia-componentes-checks">
                                    <label><input id="magiaModalCompVerbal" type="checkbox"> Verbal</label>
                                    <label><input id="magiaModalCompSomatico" type="checkbox"> Somático</label>
                                    <label><input id="magiaModalCompMaterial" type="checkbox"> Material</label>
                                    <div class="magia-material-inline oculto" id="magiaModalCampoMaterial" hidden>
                                        <input id="magiaModalMaterialDescricao" type="text" aria-label="Material necessário" placeholder="Material necessário">
                                    </div>
                                </div>
                            </div>
                        </div>
                        </div>
                        <div class="magia-formulario-bloco">
                            <div class="magia-formulario-bloco-titulo">Propriedades e efeitos</div>
                        <div class="magia-formulario-grid">
                            <div class="magia-formulario-campo completo">
                                <label>Propriedades</label>
                                <div class="magia-propriedades-checks">
                                    <label><input id="magiaModalPropDano" type="checkbox"> Dano</label>
                                    <label><input id="magiaModalPropCura" type="checkbox"> Cura</label>
                                </div>
                            </div>
                            <div class="magia-formulario-campo col-3 oculto" id="magiaModalCampoDanoFormula">
                                <label for="magiaModalDanoFormula">Fórmula de Dano</label>
                                <input id="magiaModalDanoFormula" type="text" placeholder="Ex: 3d6">
                            </div>
                            <div class="magia-formulario-campo completo oculto" id="magiaModalCampoMomentoDano">
                                <label for="magiaModalMomentoDano">Quando o dano acontece</label>
                                <select id="magiaModalMomentoDano">
                                    <option value="imediato">Na conjuração</option>
                                    <option value="posterior">Depois, ao aplicar o efeito manualmente</option>
                                </select>
                                <label for="magiaModalGatilhoTipo">Gatilho posterior (opcional)</label>
                                <select id="magiaModalGatilhoTipo">
                                    <option value="">Gatilho manual padrão</option>
                                    <option value="rodada">Por rodada</option>
                                    <option value="turno">Por turno</option>
                                    <option value="condicao">Condição definida</option>
                                </select>
                                <input id="magiaModalGatilhoDescricao" type="text" placeholder="Descreva quando o efeito pode ser aplicado">
                            </div>
                            <div class="magia-formulario-campo col-3 oculto" id="magiaModalCampoDanoTipo">
                                <label for="magiaModalDanoTipo">Tipo de Dano</label>
                                <select id="magiaModalDanoTipo"></select>
                            </div>
                            <div class="magia-formulario-campo col-3 oculto" id="magiaModalCampoResolucao">
                                <label for="magiaModalResolucao">Resolução de dano</label>
                                <select id="magiaModalResolucao"></select>
                            </div>
                            <div class="magia-formulario-campo col-3 oculto" id="magiaModalCampoAtaqueMagico">
                                <label for="magiaModalAtaqueMagico">Ataque Mágico</label>
                                <input id="magiaModalAtaqueMagico" type="text" readonly>
                            </div>
                            <div class="magia-formulario-campo col-4 oculto" id="magiaModalCampoTesteResistencia">
                                <label for="magiaModalTesteResistencia">Teste de Resistência</label>
                                <select id="magiaModalTesteResistencia"></select>
                            </div>
                            <div class="magia-formulario-campo col-8 oculto" id="magiaModalCampoCuraRegra">
                                <label for="magiaModalCuraRegra">Cura</label>
                                <input id="magiaModalCuraRegra" type="text" placeholder="Ex: 2d4 +2">
                            </div>
                        </div>
                        </div>
                        <div class="magia-formulario-bloco">
                            <div class="magia-formulario-bloco-titulo">Descrição</div>
                        <div class="magia-formulario-grid">
                            <div class="magia-formulario-campo completo">
                                <label for="magiaModalDescricao">Descrição</label>
                                <textarea id="magiaModalDescricao"></textarea>
                            </div>
                            <div class="magia-formulario-campo completo">
                                <label for="magiaModalProximosNiveis">Próximos níveis</label>
                                <input id="magiaModalProximosNiveis" type="text" placeholder="Ex: +1d6 de dano por nível acima do 2">
                            </div>
                        </div>
                        </div>
                    </form>
                </div>
            `;

  document.body.appendChild(overlay);
}

function obterModalSelecaoMagiaOverlay() {
  return document.getElementById("magiaSelecaoModalOverlay");
}

function montarModalSelecaoMagia() {
  if (obterModalSelecaoMagiaOverlay()) return;

  const overlay = document.createElement("div");
  overlay.id = "magiaSelecaoModalOverlay";
  overlay.className = "magia-slot-modal-overlay oculto";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <div class="magia-slot-modal magia-selecao-modal" role="dialog" aria-modal="true" aria-labelledby="magiaSelecaoModalTitulo">
      <div class="magia-selecao-cabecalho">
        <button type="button" class="magia-selecao-criar" id="magiaSelecaoModalCriar">Criar magia</button>
        <div id="magiaSelecaoModalTitulo" class="magia-slot-modal-titulo">Adicionar magia</div>
        <button type="button" class="magia-selecao-fechar" id="magiaSelecaoModalFechar" aria-label="Fechar janela" title="Fechar">×</button>
      </div>
      <div id="magiaSelecaoModalTexto" class="magia-slot-modal-texto"></div>
      <div class="magia-selecao-filtros">
        <div>
          <label class="magia-selecao-classe" for="magiaSelecaoModalClasse">Classe das magias</label>
          <select id="magiaSelecaoModalClasse" class="magia-selecao-classe-select"></select>
        </div>
        <div>
          <label class="magia-selecao-classe" for="magiaSelecaoModalBusca">Pesquisar magia</label>
          <input id="magiaSelecaoModalBusca" class="magia-selecao-busca" type="search" placeholder="Digite o nome da magia" autocomplete="off">
        </div>
      </div>
      <div class="magia-selecao-conteudo">
        <div id="magiaSelecaoModalLista" class="magia-selecao-lista"></div>
        <div id="magiaSelecaoModalDetalhes" class="magia-selecao-detalhes"></div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  document
    .getElementById("magiaSelecaoModalFechar")
    ?.addEventListener("click", fecharModalSelecaoMagia);
  document
    .getElementById("magiaSelecaoModalCriar")
    ?.addEventListener("click", () => {
      const nivel = estadoModalSelecaoMagia.nivel;
      fecharModalSelecaoMagia();
      adicionarMagiaManual(nivel);
    });
  document
    .getElementById("magiaSelecaoModalClasse")
    ?.addEventListener("change", (evento) => {
      estadoModalSelecaoMagia.classeSelecionada = evento.target.value;
      estadoModalSelecaoMagia.magiaSelecionada =
        obterMagiasCatalogoFiltradas()[0] || null;
      renderizarCatalogoMagias();
    });
  document
    .getElementById("magiaSelecaoModalBusca")
    ?.addEventListener("input", (evento) => {
      estadoModalSelecaoMagia.busca = evento.target.value;
      estadoModalSelecaoMagia.magiaSelecionada =
        obterMagiasCatalogoFiltradas()[0] || null;
      renderizarCatalogoMagias();
    });
}

function preencherFiltroClassesMagia() {
  const select = document.getElementById("magiaSelecaoModalClasse");
  if (!select) return;

  select.replaceChildren();
  const todas = document.createElement("option");
  todas.value = "todas";
  todas.textContent = "Todas as classes";
  select.appendChild(todas);
  OPCOES_CLASSES_MAGIA.forEach(({ valor, rotulo }) => {
    const opcao = document.createElement("option");
    opcao.value = valor;
    opcao.textContent = rotulo;
    select.appendChild(opcao);
  });
}

function obterClassePersonagem() {
  return normalizarTextoComparacao(
    document.getElementById("classeNomeID")?.value || "",
  );
}

function obterTituloAdicaoMagia(nivel) {
  return nivel === 0
    ? "Adicionar novo Truque"
    : `Adicionar nova Magia Nível ${nivel}`;
}

function obterClasseFiltroInicial() {
  const classePersonagem = obterClassePersonagem();
  return OPCOES_CLASSES_MAGIA.some(({ valor }) => valor === classePersonagem)
    ? classePersonagem
    : "todas";
}

function obterClassesMagia(magia) {
  const classes = magia?.classes ?? magia?.classe;
  if (Array.isArray(classes)) return classes.map(normalizarTextoComparacao);
  if (typeof classes === "string") {
    return classes.split(",").map(normalizarTextoComparacao).filter(Boolean);
  }
  return [];
}

function obterMagiasCatalogoFiltradas() {
  const classe = estadoModalSelecaoMagia.classeSelecionada;
  const busca = normalizarTextoComparacao(estadoModalSelecaoMagia.busca);
  const magiaPorId = resolverMagiaCatalogoPorId(
    estadoModalSelecaoMagia.magias,
    estadoModalSelecaoMagia.busca,
  );
  return estadoModalSelecaoMagia.magias
    .filter((magia) => {
      if (Number(magia.nivel) !== Number(estadoModalSelecaoMagia.nivel))
        return false;
      if (classe !== "todas") {
        const classes = obterClassesMagia(magia);
        if (classes.length && !classes.includes(classe)) return false;
      }
      return !busca || magia === magiaPorId || normalizarTextoComparacao(magia.nome).includes(busca);
    })
    .sort((primeira, segunda) =>
      String(primeira.nome || "").localeCompare(
        String(segunda.nome || ""),
        "pt-BR",
      ),
    );
}

function renderizarCatalogoMagias() {
  const lista = document.getElementById("magiaSelecaoModalLista");
  const detalhes = document.getElementById("magiaSelecaoModalDetalhes");
  if (!lista || !detalhes) return;

  lista.replaceChildren();
  detalhes.replaceChildren();
  const magiasFiltradas = obterMagiasCatalogoFiltradas();
  if (!magiasFiltradas.includes(estadoModalSelecaoMagia.magiaSelecionada)) {
    estadoModalSelecaoMagia.magiaSelecionada = magiasFiltradas[0] || null;
  }
  if (!magiasFiltradas.length) {
    const vazio = document.createElement("div");
    vazio.className = "magia-vazia";
    vazio.textContent = "Nenhuma magia encontrada com esses filtros.";
    lista.appendChild(vazio);
    return;
  }

  magiasFiltradas.forEach((magia) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "magia-selecao-item";
    botao.classList.toggle(
      "selecionado",
      magia === estadoModalSelecaoMagia.magiaSelecionada,
    );
    botao.innerHTML = `<strong>${escaparHtmlMagia(magia.nome)}</strong><span>${escaparHtmlMagia(obterRotuloNivelMagia(magia.nivel))}${magia.escola ? ` · ${escaparHtmlMagia(magia.escola)}` : ""}</span>`;
    botao.addEventListener("click", () => {
      estadoModalSelecaoMagia.magiaSelecionada = magia;
      renderizarCatalogoMagias();
    });
    lista.appendChild(botao);
  });

  if (estadoModalSelecaoMagia.magiaSelecionada) {
    detalhes.appendChild(
      renderizarCardDetalheMagia(
        estadoModalSelecaoMagia.magiaSelecionada,
        false,
        () =>
          adicionarMagiaDoCatalogo(estadoModalSelecaoMagia.magiaSelecionada),
      ),
    );
  }
}

function resolverMagiaCatalogoPorId(magias, id) {
  const chave = String(id || "").trim().toLowerCase();
  if (!chave || !Array.isArray(magias)) return null;
  for (const campo of ["id", "idLegado"]) {
    const encontradas = magias.filter((magia) =>
      String(magia?.[campo] || "").trim().toLowerCase() === chave,
    );
    if (encontradas.length > 1) throw new Error(`ID de magia ambíguo: ${chave}`);
    if (encontradas.length === 1) return encontradas[0];
  }
  return null;
}

async function carregarRegistrosCatalogoMagias() {
  const respostas = await Promise.all(
    NIVEIS_MAGIA.map((nivel) =>
      fetch(`../assets/data/magias/magias-nivel-${nivel}.json`),
    ),
  );
  if (!respostas.every((resposta) => resposta.ok)) {
    throw new Error("Um ou mais catálogos de nível não foram encontrados.");
  }
  const dadosPorNivel = await Promise.all(
    respostas.map((resposta) => resposta.json()),
  );
  return dadosPorNivel.flatMap((dados, indice) =>
    normalizarCatalogoMagias(dados, indice),
  );
}

async function buscarMagiaCatalogoPorId(id) {
  return resolverMagiaCatalogoPorId(await carregarRegistrosCatalogoMagias(), id);
}

async function carregarCatalogoMagias() {
  estadoModalSelecaoMagia.magias = [];
  try {
    estadoModalSelecaoMagia.magias = await carregarRegistrosCatalogoMagias();
  } catch (erro) {
    console.error(
      "Não foi possível carregar os catálogos de magias por nível.",
      erro,
    );
  }
  renderizarCatalogoMagias();
}

function normalizarCatalogoMagias(dados, nivelPadrao = null) {
  if (Array.isArray(dados)) {
    return dados.map((magia) => ({
      ...magia,
      nivel:
        magia.nivel !== undefined && magia.nivel !== null
          ? Number(magia.nivel)
          : nivelPadrao,
    }));
  }

  if (!dados || typeof dados !== "object") return [];
  if (Array.isArray(dados.magias)) {
    return normalizarCatalogoMagias(dados.magias, dados.nivel ?? nivelPadrao);
  }

  return Object.entries(dados).flatMap(([nivel, magias]) =>
    normalizarCatalogoMagias(magias, Number(nivel)),
  );
}

function abrirModalSelecaoMagia(nivel) {
  const overlay = obterModalSelecaoMagiaOverlay();
  if (!overlay) return;

  estadoModalSelecaoMagia.nivel = nivel;
  estadoModalSelecaoMagia.ultimoFoco =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const texto = document.getElementById("magiaSelecaoModalTexto");
  const titulo = document.getElementById("magiaSelecaoModalTitulo");
  const selectClasse = document.getElementById("magiaSelecaoModalClasse");
  estadoModalSelecaoMagia.classeSelecionada = obterClasseFiltroInicial();
  estadoModalSelecaoMagia.busca = "";
  if (selectClasse)
    selectClasse.value = estadoModalSelecaoMagia.classeSelecionada;
  const campoBusca = document.getElementById("magiaSelecaoModalBusca");
  if (campoBusca) campoBusca.value = "";
  estadoModalSelecaoMagia.magiaSelecionada =
    obterMagiasCatalogoFiltradas()[0] || null;
  if (titulo) titulo.textContent = obterTituloAdicaoMagia(nivel);
  if (texto)
    texto.textContent = `Escolha uma magia para adicionar em ${obterRotuloNivelMagia(nivel)}.`;
  renderizarCatalogoMagias();
  overlay.classList.add("ativo");
  overlay.classList.remove("oculto");
  overlay.setAttribute("aria-hidden", "false");
  document.getElementById("magiaSelecaoModalFechar")?.focus();
}

function fecharModalSelecaoMagia() {
  const overlay = obterModalSelecaoMagiaOverlay();
  if (!overlay) return;

  overlay.classList.remove("ativo");
  overlay.classList.add("oculto");
  overlay.setAttribute("aria-hidden", "true");
  if (
    estadoModalSelecaoMagia.ultimoFoco instanceof HTMLElement &&
    document.contains(estadoModalSelecaoMagia.ultimoFoco)
  ) {
    estadoModalSelecaoMagia.ultimoFoco.focus();
  }
  estadoModalSelecaoMagia.ultimoFoco = null;
  estadoModalSelecaoMagia.magiaSelecionada = null;
}

function obterModalUsoMagiaOverlay() {
  return document.getElementById("magiaSlotModalOverlay");
}

function montarModalUsoMagia() {
  if (obterModalUsoMagiaOverlay()) return;

  const overlay = document.createElement("div");
  overlay.id = "magiaSlotModalOverlay";
  overlay.className = "magia-slot-modal-overlay oculto";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
                <div class="magia-slot-modal" role="dialog" aria-modal="true" aria-labelledby="magiaSlotModalTitulo">
                    <div id="magiaSlotModalTitulo" class="magia-slot-modal-titulo">Usar magia</div>
                    <div class="magia-slot-modal-texto">Escolha o espaço utilizado:</div>
                    <div id="magiaSlotModalOpcoes" class="magia-slot-opcoes"></div>
                    <label id="magiaSlotGatilhoReacaoCampo" class="magia-slot-gatilho-reacao" for="magiaSlotGatilhoReacao" hidden>
                      Gatilho da reação
                      <input id="magiaSlotGatilhoReacao" type="text" maxlength="180" autocomplete="off" placeholder="Ex.: você é atingido por um ataque" />
                    </label>
                    <div class="magia-modal-acoes">
                        <button type="button" class="magia-modal-botao" id="magiaSlotModalCancelar">Cancelar</button>
                        <button type="button" class="magia-modal-botao primario" id="magiaSlotModalConfirmar">Confirmar</button>
                    </div>
                </div>
            `;

  document.body.appendChild(overlay);
}

function renderizarOpcoesSlotMagia(magia) {
  const container = document.getElementById("magiaSlotModalOpcoes");
  const botaoConfirmar = document.getElementById("magiaSlotModalConfirmar");
  if (!container) return;

  const espacos = obterEspacosDisponiveisParaMagia(magia?.nivel || 1);
  container.replaceChildren();

  if (!espacos.length) {
    const vazio = document.createElement("div");
    vazio.className = "magia-slot-modal-texto";
    vazio.textContent = "Nenhum espaço de magia disponível.";
    container.appendChild(vazio);
    if (botaoConfirmar) botaoConfirmar.disabled = true;
    return;
  }

  espacos.forEach((espaco, indice) => {
    const id = `magiaSlotOpcao${espaco.nivel}`;
    const label = document.createElement("label");
    label.className = "magia-slot-opcao";
    label.setAttribute("for", id);

    const input = document.createElement("input");
    input.type = "radio";
    input.name = "magiaSlotNivel";
    input.id = id;
    input.value = String(espaco.nivel);
    input.checked = indice === 0;

    const texto = document.createElement("span");
    texto.textContent = `Nível ${espaco.nivel} (${espaco.restante} restantes)`;

    label.appendChild(input);
    label.appendChild(texto);
    container.appendChild(label);
  });

  if (botaoConfirmar) botaoConfirmar.disabled = false;
}

function abrirModalUsarMagia(magia, opcoes = {}) {
  const overlay = obterModalUsoMagiaOverlay();
  if (!overlay || !magia) return;

  estadoModalUsoMagia.magia = { ...magia };
  estadoModalUsoMagia.origemCombate = !!opcoes.origemCombate;
  estadoModalUsoMagia.nivelMinimo = Math.max(1, parseInt(magia.nivel, 10) || 1);
  estadoModalUsoMagia.ultimoFoco =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  const titulo = document.getElementById("magiaSlotModalTitulo");
  if (titulo) titulo.textContent = `Usar "${magia.nome || "Magia"}"`;
  const campoGatilho = document.getElementById("magiaSlotGatilhoReacaoCampo");
  if (campoGatilho) campoGatilho.hidden = obterTipoAcaoMagia(magia) !== "Reação" || !opcoes.origemCombate;
  const entradaGatilho = document.getElementById("magiaSlotGatilhoReacao");
  if (entradaGatilho) entradaGatilho.value = "";

  renderizarOpcoesSlotMagia(magia);

  overlay.classList.add("ativo");
  overlay.classList.remove("oculto");
  overlay.style.zIndex = "11000";
  overlay.setAttribute("aria-hidden", "false");

  const primeiroSlot = overlay.querySelector('input[name="magiaSlotNivel"]');
  if (primeiroSlot instanceof HTMLElement) primeiroSlot.focus();
  else document.getElementById("magiaSlotModalCancelar")?.focus();
}

function fecharModalUsarMagia() {
  const overlay = obterModalUsoMagiaOverlay();
  if (!overlay) return;

  const focoAtual = document.activeElement;
  if (focoAtual instanceof HTMLElement && overlay.contains(focoAtual)) {
    focoAtual.blur();
  }

  overlay.classList.remove("ativo");
  overlay.classList.add("oculto");
  overlay.setAttribute("aria-hidden", "true");

  if (
    estadoModalUsoMagia.ultimoFoco instanceof HTMLElement &&
    document.contains(estadoModalUsoMagia.ultimoFoco)
  ) {
    estadoModalUsoMagia.ultimoFoco.focus();
  }

  estadoModalUsoMagia.magia = null;
  const gatilhoReacao = document.getElementById("magiaSlotGatilhoReacao");
  if (gatilhoReacao) gatilhoReacao.value = "";
  estadoModalUsoMagia.nivelMinimo = 1;
  estadoModalUsoMagia.ultimoFoco = null;
  estadoModalUsoMagia.origemCombate = false;
}

function obterSlotSelecionadoModalMagia() {
  const selecionado = document.querySelector(
    '#magiaSlotModalOpcoes input[name="magiaSlotNivel"]:checked',
  );
  const nivelSlot = parseInt(selecionado?.value, 10);
  return Number.isInteger(nivelSlot) ? nivelSlot : null;
}

function confirmarUsoMagia() {
  const magia = estadoModalUsoMagia.magia;
  const nivelSlot = obterSlotSelecionadoModalMagia();
  if (!magia || !Number.isInteger(nivelSlot)) return;
  if (nivelSlot < estadoModalUsoMagia.nivelMinimo) return;

  const origemCombate = estadoModalUsoMagia.origemCombate;
  const ataqueResolvidoPeloModal = origemCombate && magiaPossuiDano(magia) && !magiaTemDanoPosterior(magia);
  const tipoAcao = obterTipoAcaoMagia(magia);
  const gatilhoReacao = tipoAcao === "Reação" && origemCombate
    ? String(document.getElementById("magiaSlotGatilhoReacao")?.value || "").trim()
    : "";
  if (!ataqueResolvidoPeloModal && tipoAcao === "Reação" && origemCombate && !gatilhoReacao) {
    const status = document.getElementById("combateRecursosTurnoStatus");
    if (status) status.textContent = "Descreva o gatilho que permite esta reação antes de confirmar.";
    document.getElementById("magiaSlotGatilhoReacao")?.focus();
    return;
  }
  if (!ataqueResolvidoPeloModal && !podeConsumirAcaoMagiaNoCombate(magia, origemCombate)) {
    const status = document.getElementById("combateRecursosTurnoStatus");
    if (status) status.textContent = `${obterTipoAcaoMagia(magia)} já foi usada neste turno; o espaço de magia foi preservado.`;
    return;
  }

  const consumiu = consumirEspacoMagia(nivelSlot);
  if (!consumiu) {
    renderizarOpcoesSlotMagia(magia);
    return;
  }

  if (!ataqueResolvidoPeloModal) {
    if (!consumirAcaoMagiaNoCombate(magia, origemCombate)) return;
    registrarHistoricoMagia(magia, nivelSlot, gatilhoReacao || null);
  }
  iniciarConcentracaoMagia(magia, nivelSlot);
  registrarEfeitoMagicoPendente(magia, nivelSlot);
  atualizarMagias();
  fecharModalUsarMagia();
  fecharModalMagia();
  if (origemCombate) {
    estadoModalMagia.origemCombate = true;
    resolverCombateMagia(magia, nivelSlot);
    estadoModalMagia.origemCombate = false;
  } else {
    abrirHistoricoCombateMagia();
  }
}

function prepararInterfaceNivelMagia(nivel) {
  const campo = obterCampoArmazenamentoMagia(nivel);
  if (!campo) return;

  campo.classList.add("magia-storage");
  const campoTotal = document.getElementById(`magia${nivel}Total`);
  const campoRest = document.getElementById(`magia${nivel}Rest`);
  if (campoTotal && campoRest) {
    campoTotal.dataset.valorAnterior = campoTotal.value || "0";
    const atualizarEspacosMagia = () => {
      const totalAnterior = parseInt(campoTotal.dataset.valorAnterior, 10) || 0;
      const total = Math.max(0, parseInt(campoTotal.value, 10) || 0);
      const restante = Math.max(0, parseInt(campoRest.value, 10) || 0);

      if (totalAnterior === 0 && restante === 0 && total > 0) {
        campoRest.value = String(total);
      } else if (restante > total) {
        campoRest.value = String(total);
      }

      campoTotal.dataset.valorAnterior = String(total);
      atualizarSubAbaMagiasCombate();
    };
    campoTotal.addEventListener("input", atualizarEspacosMagia);
    campoTotal.addEventListener("change", atualizarEspacosMagia);
    campoRest.addEventListener("input", atualizarEspacosMagia);
    campoRest.addEventListener("change", atualizarEspacosMagia);
  }
  if (document.getElementById(`magia${nivel}Lista`)) return;

  const lista = document.createElement("div");
  lista.id = `magia${nivel}Lista`;
  lista.className = "magia-lista";
  campo.parentNode.insertBefore(lista, campo);

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "magia-botao-add";
  botao.textContent = nivel === 0 ? "Novo Truque" : `Nova Magia NV${nivel}`;
  botao.addEventListener("click", () => abrirModalSelecaoMagia(nivel));

  const cabecalho = campo
    .closest(".magia-card")
    ?.querySelector(
      nivel === 0 ? ".magia-cabecalho-truques" : ".magia-cabecalho",
    );
  cabecalho?.insertBefore(botao, cabecalho.children[1] || null);
}

function inicializarGerenciadorMagias() {
  montarModalMagia();
  montarModalSelecaoMagia();
  preencherFiltroClassesMagia();
  montarModalUsoMagia();
  carregarCatalogoMagias();
  preencherSelectMagia("magiaModalEscola", OPCOES_ESCOLA_MAGIA);
  preencherSelectMagia("magiaModalDanoTipo", OPCOES_TIPO_DANO_MAGIA);
  preencherSelectMagia("magiaModalResolucao", OPCOES_RESOLUCAO_MAGIA);
  preencherSelectMagia(
    "magiaModalTesteResistencia",
    OPCOES_TESTE_RESISTENCIA_MAGIA,
  );
  NIVEIS_MAGIA.forEach(prepararInterfaceNivelMagia);
  renderizarTodasMagias();
}

function preencherSelectMagia(id, opcoes) {
  const select = document.getElementById(id);
  if (!select) return;

  select.innerHTML = "";

  const vazio = document.createElement("option");
  vazio.value = "";
  vazio.textContent = "-";
  select.appendChild(vazio);

  opcoes.forEach((opcao) => {
    const item = document.createElement("option");
    item.value = opcao;
    item.textContent = opcao;
    select.appendChild(item);
  });
}

function obterResumoStatusMagico() {
  return {
    atributo:
      String(
        document.getElementById("magiaAtributoConjuracao")?.value || "-",
      ).toUpperCase() || "-",
    cd: String(document.getElementById("magiaCD")?.value || "-").trim() || "-",
    ataque:
      String(
        document.getElementById("magiaAtaqueMagico")?.value || "-",
      ).trim() || "-",
  };
}

function criarLinhaStatusMagico() {
  const status = obterResumoStatusMagico();
  const linha = document.createElement("div");
  linha.className = "magia-status-magico";

  [
    ["Conj.", status.atributo],
    ["CD", status.cd],
    ["Atq.", status.ataque],
  ].forEach(([rotulo, valor]) => {
    const item = document.createElement("span");
    item.className = "magia-status-magico-item";

    const label = document.createElement("span");
    label.className = "magia-status-magico-rotulo";
    label.textContent = rotulo;

    const texto = document.createElement("span");
    texto.textContent = valor;

    item.appendChild(label);
    item.appendChild(texto);
    linha.appendChild(item);
  });

  return linha;
}

function obterNomeConcentracao(magia = concentracaoAtiva?.magia) {
  return String(magia?.nome || "magia").trim() || "magia";
}

function obterChaveConcentracaoMagia(magia) {
  if (!magia) return "";
  return [
    Number(magia.nivel) || 0,
    String(magia.nome || "")
      .trim()
      .toLowerCase(),
  ].join("::");
}

function migrarConcentracaoLegadaDoCampo() {
  if (concentracaoAtiva) return;
  const campo = document.getElementById("ataqueCondicao");
  const match = String(campo?.value || "").match(/(?:^|,\s*)Concentrado\s*\[([^\]]+)\]/i);
  if (!match) return;
  const nome = match[1].trim();
  const instanciaId = `concentracao-legada-${Date.now()}`;
  concentracaoAtiva = {
    instanciaId,
    chave: obterChaveConcentracaoMagia({ nivel: 0, nome }),
    iniciadaEm: new Date().toISOString(),
    nivelSlot: null,
    magia: { id: null, nome, nivel: 0, propriedades: { concentracao: true }, legadoSemDefinicao: true },
  };
  if (typeof estadoCombateIniciativa !== "undefined" && estadoCombateIniciativa) {
    estadoCombateIniciativa.concentracaoAtiva = JSON.parse(JSON.stringify(concentracaoAtiva));
  }
}

function magiaExigeConcentracao(magia) {
  return !!magia?.propriedades?.concentracao;
}

function magiaEstaConcentrada(magia) {
  return (
    !!concentracaoAtiva &&
    obterChaveConcentracaoMagia(magia) === concentracaoAtiva.chave
  );
}

function registrarHistoricoConcentracao(acao, magia, icone) {
  const rotulos = {
    perdida: "Perdida",
    encerrada: "Encerrada",
    mantida: "Mantida",
  };
  const rotulo = rotulos[acao] || String(acao || "Atualizada");
  adicionarRegistroHistoricoCombate(
    "Concentração",
    `${rotulo}: ${obterNomeConcentracao(magia)}`,
    icone,
    "",
    {
      timeline: {
        simples: true,
        exibirBadge: false,
        texto: `${icone || "🌀"} Concentração ${rotulo}`,
      },
    },
  );
}

function removerRotuloConcentracaoCondicoes(texto) {
  return String(texto || "")
    .replace(/(?:^|,\s*)Concentrado\s*\[[^\]]*\]/g, "")
    .replace(/^\s*,\s*|,\s*$/g, "").trim();
}

function sincronizarCondicaoConcentracao() {
  if (typeof projetarCondicoesAtivasParaCampo === "function") projetarCondicoesAtivasParaCampo();
  if (typeof window !== "undefined") window.FichaDnDCombateLayoutV2?.atualizar();
}

function iniciarConcentracaoMagia(magia, nivelSlot = null) {
  if (!magiaExigeConcentracao(magia)) return;

  if (concentracaoAtiva) removerEfeitosDaConcentracao(concentracaoAtiva);

  concentracaoAtiva = {
    magia: { ...magia },
    iniciadaEm: new Date().toISOString(),
    nivelSlot,
    chave: obterChaveConcentracaoMagia(magia),
    instanciaId: criarIdInstanciaAtiva("concentracao"),
  };
  if (typeof estadoCombateIniciativa !== "undefined" && estadoCombateIniciativa) {
    estadoCombateIniciativa.concentracaoAtiva = JSON.parse(JSON.stringify(concentracaoAtiva));
  }
  ultimoResultadoConcentracao = null;

  sincronizarCondicaoConcentracao();
  atualizarSubAbaMagiasCombate();
}

function encerrarConcentracao(motivo = "encerrada", opcoes = {}) {
  if (!concentracaoAtiva) return;

  const magia = concentracaoAtiva.magia;
  removerEfeitosDaConcentracao(concentracaoAtiva);
  concentracaoAtiva = null;
  if (typeof estadoCombateIniciativa !== "undefined" && estadoCombateIniciativa) {
    estadoCombateIniciativa.concentracaoAtiva = null;
  }
  ultimoResultadoConcentracao = motivo === "perdida" ? "falha" : null;
  sincronizarCondicaoConcentracao();

  if (opcoes.registrarHistorico !== false) {
    registrarHistoricoConcentracao(motivo, magia, "❌");
  }

  atualizarSubAbaMagiasCombate();
}

function criarHudConcentracao() {
  if (!concentracaoAtiva) return null;

  const nome = obterNomeConcentracao();
  const hud = document.createElement("div");
  hud.className = "magia-concentracao-hud";

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "magia-concentracao-botao";
  if (ultimoResultadoConcentracao === "sucesso") {
    botao.classList.add("feedback-sucesso");
    ultimoResultadoConcentracao = null;
  } else if (ultimoResultadoConcentracao === "falha") {
    botao.classList.add("feedback-falha");
    ultimoResultadoConcentracao = null;
  }
  botao.textContent = `🌀 ${nome}`;
  botao.title = `Você está concentrando na magia ${nome}`;
  botao.addEventListener("click", abrirModalEncerrarConcentracao);

  hud.appendChild(botao);
  return hud;
}

function abrirModalEncerrarConcentracao() {
  if (!concentracaoAtiva) return;

  montarModalEncerrarConcentracao();
  const overlay = document.getElementById("concentracaoModalOverlay");
  const texto = document.getElementById("concentracaoModalTexto");
  if (!overlay || !texto) return;

  const nome = obterNomeConcentracao();
  texto.textContent = `Deseja encerrar a concentração em ${nome}?`;
  ultimoFocoModalConcentracao =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  overlay.classList.remove("oculto");
  overlay.classList.add("ativo");
  overlay.setAttribute("aria-hidden", "false");
  document.getElementById("concentracaoModalCancelar")?.focus();
}

function fecharModalEncerrarConcentracao() {
  const overlay = document.getElementById("concentracaoModalOverlay");
  if (!overlay) return;

  overlay.classList.remove("ativo");
  overlay.classList.add("oculto");
  overlay.setAttribute("aria-hidden", "true");

  if (
    ultimoFocoModalConcentracao instanceof HTMLElement &&
    document.contains(ultimoFocoModalConcentracao)
  ) {
    ultimoFocoModalConcentracao.focus();
  }
  ultimoFocoModalConcentracao = null;
}

function montarModalEncerrarConcentracao() {
  if (document.getElementById("concentracaoModalOverlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "concentracaoModalOverlay";
  overlay.className = "ataque-modal-overlay modal-overlay-base oculto";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
          <div class="ataque-modal modal-base" role="dialog" aria-modal="true" aria-labelledby="concentracaoModalTitulo">
            <div class="ataque-modal-corpo">
              <div id="concentracaoModalTitulo" class="ataque-modal-titulo">Concentração</div>
              <div id="concentracaoModalTexto" class="magia-vazia"></div>
              <div class="ataque-modal-acoes">
                <button type="button" class="ataque-botao" id="concentracaoModalCancelar">Cancelar</button>
                <button type="button" class="ataque-botao" id="concentracaoModalEncerrar">Encerrar</button>
              </div>
            </div>
          </div>
        `;

  document.body.appendChild(overlay);

  document
    .getElementById("concentracaoModalCancelar")
    ?.addEventListener("click", fecharModalEncerrarConcentracao);
  document
    .getElementById("concentracaoModalEncerrar")
    ?.addEventListener("click", () => {
      encerrarConcentracao("encerrada");
      fecharModalEncerrarConcentracao();
    });
}

function abrirTesteConcentracaoPorDano(dano) {
  if (!concentracaoAtiva || !(dano > 0)) return;

  const cd = Math.max(10, Math.floor(dano / 2));
  const nome = obterNomeConcentracao();
  abrirModalTesteResistencia({
    atributo: "con",
    titulo: `Teste para manter concentração em ${nome}`,
    contextoConcentracao: {
      cd,
      magia: concentracaoAtiva.magia,
      chave: concentracaoAtiva.chave,
      instanciaId: concentracaoAtiva.instanciaId,
    },
  });
}

function renderizarTodasMagias() {
  NIVEIS_MAGIA.forEach(renderizarListaMagiasNivel);
  atualizarSubAbaMagiasCombate();
}

function alternarGrupoMagia(grupo) {
  if (!grupo) return;
  const fechado = grupo.classList.toggle("fechado");
  grupo.classList.toggle("aberto", !fechado);

  const seta = grupo.querySelector(".magia-grupo-seta");
  if (seta) seta.textContent = fechado ? "▶" : "▼";

  const header = grupo.querySelector(".magia-grupo-header");
  if (header) header.setAttribute("aria-expanded", fechado ? "false" : "true");
}

function criarHeaderGrupoMagia(nivel, slotsTexto = "") {
  const header = document.createElement("div");
  header.className = "magia-grupo-header";
  header.setAttribute("role", "button");
  header.tabIndex = 0;

  const seta = document.createElement("span");
  seta.className = "magia-grupo-seta";
  seta.textContent = "▼";

  const titulo = document.createElement("span");
  titulo.className = "magia-grupo-titulo";
  titulo.textContent = nivel === 0 ? "Truques" : `Nível ${nivel}`;

  header.appendChild(seta);
  header.appendChild(titulo);

  if (slotsTexto) {
    const slots = document.createElement("span");
    slots.className = "magia-grupo-slots";
    slots.textContent = slotsTexto;
    header.appendChild(slots);
  }

  header.addEventListener("click", () =>
    alternarGrupoMagia(header.closest(".magia-grupo-nivel")),
  );
  header.addEventListener("keydown", (evento) => {
    if (evento.key !== "Enter" && evento.key !== " ") return;
    evento.preventDefault();
    alternarGrupoMagia(header.closest(".magia-grupo-nivel"));
  });

  return header;
}

function aplicarEstadoInicialGrupoMagia(grupo, aberto) {
  grupo.classList.toggle("aberto", aberto);
  grupo.classList.toggle("fechado", !aberto);

  const seta = grupo.querySelector(".magia-grupo-seta");
  if (seta) seta.textContent = aberto ? "▼" : "▶";

  const header = grupo.querySelector(".magia-grupo-header");
  if (header) header.setAttribute("aria-expanded", aberto ? "true" : "false");
}

function atualizarContadorMagiasPreparadas() {
  let totalPreparadas = 0;
  let totalDisponiveis = 0;

  for (let nivel = 1; nivel <= 9; nivel++) {
    const magias = lerMagiasNivel(nivel);
    magias.forEach((magia) => {
      const temNome = String(magia.nome || "").trim();
      if (temNome) {
        totalDisponiveis++;
        if (magia.preparada) totalPreparadas++;
      }
    });
  }

  const contador = document.getElementById("magiaContadorPreparadas");
  if (contador) {
    contador.textContent = totalPreparadas;
  }
}

function renderizarListaMagiasNivel(nivel) {
  const container = obterContainerListaMagias(nivel);
  if (!container) return;

  const magias = lerMagiasNivel(nivel);
  container.replaceChildren();

  if (!magias.length) {
    const vazio = document.createElement("div");
    vazio.className = "magia-vazia";
    vazio.textContent = "Nenhuma magia cadastrada.";
    container.appendChild(vazio);
    return;
  }

  magias.forEach((magia, indice) => {
    const item = document.createElement("div");
    item.className = "magia-item";

    const ehTruque = nivel === 0;
    if (!ehTruque) {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "magia-item-preparada";
      checkbox.checked = !!magia.preparada;
      checkbox.setAttribute(
        "aria-label",
        `Magia preparada: ${magia.nome || "sem nome"}`,
      );
      checkbox.addEventListener("change", () => {
        const registros = lerMagiasNivel(nivel);
        if (!registros[indice]) return;
        registros[indice].preparada = checkbox.checked;
        salvarMagiasNivel(nivel, registros);
        renderizarListaMagiasNivel(nivel);
        atualizarSubAbaMagiasCombate();
        atualizarContadorMagiasPreparadas();
      });
      item.appendChild(checkbox);
    }

    const nome = document.createElement("button");
    nome.type = "button";
    nome.className = "magia-item-nome";
    if (!magia.nome) {
      nome.classList.add("vazia");
      nome.innerHTML = "&nbsp;";
      nome.setAttribute(
        "aria-label",
        `Abrir magia vazia de ${obterRotuloNivelMagia(nivel)}`,
      );
    } else {
      nome.textContent = magia.nome;
    }
    nome.addEventListener("click", () =>
      abrirModalMagia(nivel, indice, "visualizar"),
    );

    const editar = document.createElement("button");
    editar.type = "button";
    editar.className = "magia-item-editar";
    editar.innerHTML = `<span class="magia-item-editar-icone">✏</span><span>Edição</span>`;
    editar.setAttribute(
      "aria-label",
      `Editar magia ${magia.nome || "sem nome"}`,
    );
    editar.addEventListener("click", () =>
      abrirModalMagia(nivel, indice, "editar"),
    );

    item.appendChild(nome);
    item.appendChild(editar);
    container.appendChild(item);
  });

  atualizarContadorMagiasPreparadas();
}

function obterMagiasPreparadasCombate() {
  return NIVEIS_MAGIA.flatMap((nivel) =>
    lerMagiasNivel(nivel)
      .map((magia, indice) => ({ ...magia, indiceLista: indice }))
      .filter((magia) => {
        const temNome = String(magia.nome || "").trim();
        if (!temNome) return false;
        const ehTruque = nivel === 0;
        return ehTruque || magia.preparada;
      }),
  ).sort((a, b) => {
    if ((a.nivel ?? 0) !== (b.nivel ?? 0))
      return (a.nivel ?? 0) - (b.nivel ?? 0);
    return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
  });
}

function atualizarSubAbaMagiasCombate() {
  const container = document.getElementById("subabaCombateMagia");
  if (!container) return;

  const magias = obterMagiasPreparadasCombate();
  container.replaceChildren();
  container.appendChild(criarLinhaStatusMagico());
  const hudConcentracao = criarHudConcentracao();
  if (hudConcentracao) container.appendChild(hudConcentracao);
  if (listarEfeitosMagicosPendentes().length) container.appendChild(criarListaEfeitosMagicosPendentes());

  atualizarContadorMagiasPreparadas();

  if (!magias.length) {
    const vazio = document.createElement("div");
    vazio.className = "subaba-vazia";
    vazio.textContent = "Nenhuma magia preparada no momento.";
    container.appendChild(vazio);
    return;
  }

  const lista = document.createElement("div");
  lista.className = "magia-combate-lista";

  NIVEIS_MAGIA.forEach((nivelGrupo) => {
    const magiasNivel = magias.filter(
      (magia) => Number(magia.nivel) === nivelGrupo,
    );
    const espaco = nivelGrupo > 0 ? obterEstadoEspacoMagia(nivelGrupo) : null;
    const deveMostrarGrupo =
      magiasNivel.length ||
      nivelGrupo === 0 ||
      nivelGrupo === 1 ||
      (espaco && espaco.total > 0);
    if (!deveMostrarGrupo) return;

    const grupo = document.createElement("section");
    grupo.className = "magia-grupo-nivel";
    grupo.dataset.nivel = String(nivelGrupo);

    const header = criarHeaderGrupoMagia(
      nivelGrupo,
      espaco ? `${espaco.restante}/${espaco.total}` : "",
    );
    const corpo = document.createElement("div");
    corpo.className = "magia-grupo-corpo";

    if (!magiasNivel.length) {
      const vazio = document.createElement("div");
      vazio.className = "magia-vazia";
      vazio.textContent = "Nenhuma magia preparada.";
      corpo.appendChild(vazio);
    }

    magiasNivel.forEach((magia) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "magia-combate-item";
      const concentrando = magiaEstaConcentrada(magia);
      item.classList.toggle("concentrando", concentrando);
      item.addEventListener("click", () =>
        abrirModalMagia(magia.nivel, magia.indiceLista, "visualizar", {
          origemCombate: true,
        }),
      );

      const topo = document.createElement("div");
      topo.className = "magia-combate-topo";

      const nome = document.createElement("div");
      nome.className = "magia-combate-nome";
      nome.textContent = magia.nome;

      const nivel = document.createElement("span");
      nivel.className = "magia-card-detalhe-tag magia-combate-nivel";
      nivel.textContent = obterRotuloNivelMagia(magia.nivel);

      topo.appendChild(nome);
      if (concentrando) {
        const indicador = document.createElement("span");
        indicador.className = "magia-combate-concentracao";
        indicador.textContent = "🌀";
        indicador.title = `Você está concentrando na magia ${magia.nome}`;
        topo.appendChild(indicador);
      }
      topo.appendChild(nivel);

      item.appendChild(topo);
      corpo.appendChild(item);
    });

    grupo.appendChild(header);
    grupo.appendChild(corpo);
    lista.appendChild(grupo);
    aplicarEstadoInicialGrupoMagia(
      grupo,
      nivelGrupo === 0 || nivelGrupo === 1 || magiasNivel.length > 0,
    );
  });

  container.appendChild(lista);
}

function obterMagiaDoEstadoModal() {
  const magias = lerMagiasNivel(estadoModalMagia.nivel);
  return (
    magias[estadoModalMagia.indice] || criarMagiaPadrao(estadoModalMagia.nivel)
  );
}

function preencherFormularioMagia(magia) {
  document.getElementById("magiaModalNome").value = magia.nome || "";
  document.getElementById("magiaModalPreparada").checked = !!magia.preparada;
  document.getElementById("magiaModalEscola").value = magia.escola || "";
  document.getElementById("magiaModalTempo").value =
    magia.tempo_conjuracao || "";
  document.getElementById("magiaModalAlcance").value = magia.alcance || "";
  document.getElementById("magiaModalDuracao").value = magia.duracao || "";
  document.getElementById("magiaModalDescricao").value = magia.descricao || "";
  document.getElementById("magiaModalProximosNiveis").value =
    magia.proximos_niveis || "";
  document.getElementById("magiaModalCompVerbal").checked =
    !!magia?.componentes?.verbal;
  document.getElementById("magiaModalCompSomatico").checked =
    !!magia?.componentes?.somatico;
  document.getElementById("magiaModalCompMaterial").checked =
    !!magia?.componentes?.material;
  document.getElementById("magiaModalMaterialDescricao").value =
    magia?.componentes?.material_descricao || "";
  document.getElementById("magiaModalPropDano").checked =
    !!magia?.propriedades?.dano;
  document.getElementById("magiaModalPropCura").checked =
    !!magia?.propriedades?.cura;
  document.getElementById("magiaModalPropConcentracao").checked =
    !!magia?.propriedades?.concentracao;
  document.getElementById("magiaModalResolucao").value = magia.resolucao || "";
  document.getElementById("magiaModalTesteResistencia").value =
    magia.teste_resistencia || "";

  const efeitoDano =
    (magia.efeitos || []).find((efeito) => efeito.tipo === "dano") || {};
  const efeitoCura =
    (magia.efeitos || []).find((efeito) => efeito.tipo === "cura") || {};

  document.getElementById("magiaModalDanoFormula").value =
    efeitoDano.formula || "";
  document.getElementById("magiaModalMomentoDano").value = magia.momento_dano || "imediato";
  document.getElementById("magiaModalGatilhoTipo").value = magia.gatilho_aplicacao?.tipo || "";
  document.getElementById("magiaModalGatilhoDescricao").value = magia.gatilho_aplicacao?.descricao || "";
  document.getElementById("magiaModalDanoTipo").value =
    efeitoDano.dano_tipo || "";
  document.getElementById("magiaModalCuraRegra").value =
    efeitoCura.regra || efeitoCura.formula || "";
  atualizarVisibilidadeFormularioMagia();
}

function lerFormularioMagia() {
  const magiaOriginal = obterMagiaDoEstadoModal();
  const danoFormula = document
    .getElementById("magiaModalDanoFormula")
    .value.trim();
  const danoTipo = document.getElementById("magiaModalDanoTipo").value.trim();
  const curaRegra = document.getElementById("magiaModalCuraRegra").value.trim();
  const gatilhoTipo = document.getElementById("magiaModalGatilhoTipo").value;
  const gatilhoDescricao = document.getElementById("magiaModalGatilhoDescricao").value.trim();
  const resolucao = document.getElementById("magiaModalResolucao").value;
  const propriedades = {
    dano: document.getElementById("magiaModalPropDano").checked,
    cura: document.getElementById("magiaModalPropCura").checked,
    concentracao: document.getElementById("magiaModalPropConcentracao").checked,
  };
  const componentes = {
    verbal: document.getElementById("magiaModalCompVerbal").checked,
    somatico: document.getElementById("magiaModalCompSomatico").checked,
    material: document.getElementById("magiaModalCompMaterial").checked,
    material_descricao: document.getElementById("magiaModalMaterialDescricao").value.trim(),
  };
  // O formulário edita apenas o primeiro dano e a primeira cura.
  // Os demais efeitos e seus metadados devem permanecer intactos.
  const efeitos = (magiaOriginal.efeitos || [])
    .filter((efeito) =>
      efeito.tipo === "dano" ? propriedades.dano :
      efeito.tipo === "cura" ? propriedades.cura : true,
    )
    .map((efeito) => ({ ...efeito }));

  if (propriedades.dano && (danoFormula || danoTipo || resolucao)) {
    const efeitoDano = efeitos.find((efeito) => efeito.tipo === "dano");
    if (efeitoDano) {
      efeitoDano.formula = danoFormula;
      efeitoDano.dano_tipo = danoTipo;
    } else {
      efeitos.push({ tipo: "dano", formula: danoFormula, dano_tipo: danoTipo, regra: "" });
    }
  }

  if (propriedades.cura && curaRegra) {
    const efeitoCura = efeitos.find((efeito) => efeito.tipo === "cura");
    if (efeitoCura) {
      if (curaRegra !== (efeitoCura.regra || efeitoCura.formula || "")) {
        // Mantém o campo de origem quando a cura foi cadastrada como fórmula.
        if (efeitoCura.regra || !efeitoCura.formula) efeitoCura.regra = curaRegra;
        else efeitoCura.formula = curaRegra;
      }
    } else {
      efeitos.push({ tipo: "cura", formula: "", dano_tipo: "", regra: curaRegra });
    }
  }

  return normalizarMagiaRegistro(
    {
      ...magiaOriginal,
      nome: document.getElementById("magiaModalNome").value.trim(),
      preparada: document.getElementById("magiaModalPreparada").checked,
      escola: document.getElementById("magiaModalEscola").value.trim(),
      tempo_conjuracao: document.getElementById("magiaModalTempo").value.trim(),
      alcance: document.getElementById("magiaModalAlcance").value.trim(),
      duracao: document.getElementById("magiaModalDuracao").value.trim(),
      propriedades,
      componentes,
      resolucao,
      momento_dano: document.getElementById("magiaModalMomentoDano").value,
      gatilho_aplicacao: gatilhoTipo ? { tipo: gatilhoTipo, descricao: gatilhoDescricao } : null,
      teste_resistencia: document.getElementById("magiaModalTesteResistencia")
        .value,
      efeitos,
      descricao: document.getElementById("magiaModalDescricao").value.trim(),
      proximos_niveis: document
        .getElementById("magiaModalProximosNiveis")
        .value.trim(),
    },
    estadoModalMagia.nivel,
  );
}

function atualizarAtaqueMagicoModalMagia() {
  const campo = document.getElementById("magiaModalAtaqueMagico");
  const campoOrigem = document.getElementById("magiaAtaqueMagico");
  if (!campo) return;

  campo.value = campoOrigem?.value || "";
}

function atualizarCabecalhoModalMagia(magia = obterMagiaDoEstadoModal()) {
  document.getElementById("magiaModalNivel").textContent =
    obterRotuloNivelMagia(magia?.nivel ?? estadoModalMagia.nivel);
  document.getElementById("magiaModalTitulo").textContent =
    magia?.nome || "Magia";
}

function alternarCampoModalMagia(id, exibir) {
  const container = document.getElementById(id);
  if (!container) return;

  container.classList.toggle("oculto", !exibir);
  container.hidden = !exibir;
  container.style.display = exibir ? "flex" : "none";
}

function ocultarCamposCondicionaisModalMagia() {
  [
    "magiaModalCampoDanoFormula",
    "magiaModalCampoDanoTipo",
    "magiaModalCampoResolucao",
    "magiaModalCampoCuraRegra",
    "magiaModalCampoAtaqueMagico",
    "magiaModalCampoTesteResistencia",
  ].forEach((id) => alternarCampoModalMagia(id, false));
}

function validarFormularioMagia() {
  const nome = document.getElementById("magiaModalNome")?.value.trim();
  const habilitaDano = document.getElementById("magiaModalPropDano")?.checked;
  const habilitaCura = document.getElementById("magiaModalPropCura")?.checked;
  const danoFormula = document
    .getElementById("magiaModalDanoFormula")
    ?.value.trim();
  const danoTipo = document.getElementById("magiaModalDanoTipo")?.value.trim();
  const resolucao = document.getElementById("magiaModalResolucao")?.value;
  const testeResistencia = document.getElementById(
    "magiaModalTesteResistencia",
  )?.value;
  const curaRegra = document
    .getElementById("magiaModalCuraRegra")
    ?.value.trim();

  if (!nome) {
    alert("Informe o nome da magia antes de salvar.");
    document.getElementById("magiaModalNome")?.focus();
    return false;
  }

  if (habilitaDano) {
    if (!resolucao) {
      alert("Escolha como o dano da magia e resolvido.");
      document.getElementById("magiaModalResolucao")?.focus();
      return false;
    }

    if (!danoFormula) {
      alert("Magias com dano precisam de uma formula de dano.");
      document.getElementById("magiaModalDanoFormula")?.focus();
      return false;
    }

    if (!danoTipo) {
      alert("Selecione o tipo de dano da magia.");
      document.getElementById("magiaModalDanoTipo")?.focus();
      return false;
    }

    if (String(resolucao || "").includes("Teste") && !testeResistencia) {
      alert(
        "Selecione o teste de resistencia para magias com dano por salvaguarda.",
      );
      document.getElementById("magiaModalTesteResistencia")?.focus();
      return false;
    }
  }

  if (habilitaCura && !curaRegra) {
    alert("Magias com cura precisam de uma regra ou formula de cura.");
    document.getElementById("magiaModalCuraRegra")?.focus();
    return false;
  }

  return true;
}

function atualizarVisibilidadeFormularioMagia() {
  alternarCampoModalMagia("magiaModalCampoMomentoDano", !!document.getElementById("magiaModalPropDano")?.checked);
  alternarCampoModalMagia(
    "magiaModalCampoMaterial",
    !!document.getElementById("magiaModalCompMaterial")?.checked,
  );
  const habilitaDano = document.getElementById("magiaModalPropDano")?.checked;
  const habilitaCura = document.getElementById("magiaModalPropCura")?.checked;
  const resolucao = document.getElementById("magiaModalResolucao")?.value;
  const danoComResolucao = !!habilitaDano && !!String(resolucao || "").trim();

  document
    .getElementById("magiaModalCampoDanoFormula")
    ?.classList.toggle("oculto", !danoComResolucao);
  document
    .getElementById("magiaModalCampoDanoTipo")
    ?.classList.toggle("oculto", !danoComResolucao);
  document
    .getElementById("magiaModalCampoResolucao")
    ?.classList.toggle("oculto", !habilitaDano);
  document
    .getElementById("magiaModalCampoCuraRegra")
    ?.classList.toggle("oculto", !habilitaCura);
  document
    .getElementById("magiaModalCampoAtaqueMagico")
    ?.classList.toggle("oculto", !(habilitaDano && resolucao === "Ataque"));
  document
    .getElementById("magiaModalCampoTesteResistencia")
    ?.classList.toggle(
      "oculto",
      !(habilitaDano && resolucao === "Teste de Resistência"),
    );

  alternarCampoModalMagia("magiaModalCampoDanoFormula", danoComResolucao);
  alternarCampoModalMagia("magiaModalCampoDanoTipo", danoComResolucao);
  alternarCampoModalMagia("magiaModalCampoResolucao", !!habilitaDano);
  alternarCampoModalMagia("magiaModalCampoCuraRegra", !!habilitaCura);
  alternarCampoModalMagia(
    "magiaModalCampoAtaqueMagico",
    !!habilitaDano && resolucao === "Ataque",
  );
  alternarCampoModalMagia(
    "magiaModalCampoTesteResistencia",
    !!habilitaDano && String(resolucao || "").includes("Teste"),
  );
  atualizarAtaqueMagicoModalMagia();
}

function alternarModoModalMagia(modo) {
  const visualizacao = document.getElementById("magiaModalVisualizacao");
  const formulario = document.getElementById("magiaModalFormulario");
  const botaoEditar = document.getElementById("magiaModalEditar");
  const botaoExcluir = document.getElementById("magiaModalExcluir");
  const botaoSalvar = document.getElementById("magiaModalSalvar");
  const botaoUso = document.getElementById("magiaModalConjurarUsarBtn");

  estadoModalMagia.modo = modo;

  if (visualizacao) {
    visualizacao.hidden = modo !== "visualizar";
    visualizacao.classList.toggle("oculto", modo !== "visualizar");
    visualizacao.style.display = modo === "visualizar" ? "block" : "none";
  }

  if (formulario) {
    formulario.hidden = modo !== "editar";
    formulario.className =
      modo === "editar" ? "magia-formulario" : "magia-formulario oculto";
    formulario.style.display = modo === "editar" ? "flex" : "none";
  }

  botaoEditar?.classList.toggle("oculto", modo !== "visualizar");
  botaoExcluir?.classList.toggle("oculto", modo !== "editar");
  botaoSalvar?.classList.toggle("oculto", modo !== "editar");
  botaoUso?.classList.toggle("oculto", modo !== "visualizar");
}

function renderizarVisualizacaoModalMagia(magia) {
  const container = document.getElementById("magiaModalVisualizacao");
  if (!container) return;

  container.replaceChildren();
  container.appendChild(renderizarCardDetalheMagia(magia));
}

function abrirModalMagia(nivel, indice, modo = "visualizar", opcoes = {}) {
  const overlay = obterModalMagiaOverlay();
  if (!overlay) return;

  ultimoFocoModalMagia =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  estadoModalMagia.nivel = nivel;
  estadoModalMagia.indice = indice;
  estadoModalMagia.origemCombate = !!opcoes.origemCombate;

  const magia = obterMagiaDoEstadoModal();
  atualizarCabecalhoModalMagia(magia);
  preencherFormularioMagia(magia);
  renderizarVisualizacaoModalMagia(magia);
  alternarModoModalMagia(modo);

  overlay.classList.add("ativo");
  overlay.classList.remove("oculto");
  overlay.setAttribute("aria-hidden", "false");
  const destinoFoco =
    modo === "editar"
      ? document.getElementById("magiaModalNome")
      : document.getElementById("magiaModalFechar");
  destinoFoco?.focus();
}

function fecharModalMagia() {
  const overlay = obterModalMagiaOverlay();
  if (!overlay) return;

  const focoAtual = document.activeElement;
  if (focoAtual instanceof HTMLElement && overlay.contains(focoAtual)) {
    focoAtual.blur();
  }

  overlay.classList.remove("ativo");
  overlay.classList.add("oculto");
  overlay.setAttribute("aria-hidden", "true");

  if (
    ultimoFocoModalMagia instanceof HTMLElement &&
    document.contains(ultimoFocoModalMagia)
  ) {
    ultimoFocoModalMagia.focus();
  }
  ultimoFocoModalMagia = null;
  estadoModalMagia.origemCombate = false;
}

function salvarModalMagia() {
  if (!validarFormularioMagia()) return;

  const magias = lerMagiasNivel(estadoModalMagia.nivel);
  const magia = lerFormularioMagia();

  magias[estadoModalMagia.indice] = magia;
  salvarMagiasNivel(estadoModalMagia.nivel, magias);
  renderizarListaMagiasNivel(estadoModalMagia.nivel);
  atualizarSubAbaMagiasCombate();
  atualizarCabecalhoModalMagia(magia);
  renderizarVisualizacaoModalMagia(magia);
  alternarModoModalMagia("visualizar");
}

function excluirMagiaAtual() {
  const magias = lerMagiasNivel(estadoModalMagia.nivel);
  if (estadoModalMagia.indice === null || !magias[estadoModalMagia.indice])
    return;

  const magia = magias[estadoModalMagia.indice];
  if (!confirm(`Excluir a magia "${magia?.nome || "sem nome"}"?`)) return;

  magias.splice(estadoModalMagia.indice, 1);
  salvarMagiasNivel(estadoModalMagia.nivel, magias);
  renderizarListaMagiasNivel(estadoModalMagia.nivel);
  atualizarSubAbaMagiasCombate();
  fecharModalMagia();
}

function adicionarNovaMagia(nivel) {
  adicionarMagiaManual(nivel);
}

function adicionarMagiaManual(nivel) {
  const magias = lerMagiasNivel(nivel);
  magias.push(criarMagiaPadrao(nivel));
  salvarMagiasNivel(nivel, magias);
  renderizarListaMagiasNivel(nivel);
  atualizarSubAbaMagiasCombate();
  abrirModalMagia(nivel, magias.length - 1, "editar");
}

function adicionarMagiaDoCatalogo(magiaCatalogo) {
  const nivel = estadoModalSelecaoMagia.nivel;
  const magias = lerMagiasNivel(nivel);
  magias.push(normalizarMagiaRegistro(magiaCatalogo, nivel));
  salvarMagiasNivel(nivel, magias);
  renderizarListaMagiasNivel(nivel);
  atualizarSubAbaMagiasCombate();
  fecharModalSelecaoMagia();
}

function atualizarMagias() {
  sincronizarCamposMagia();

  const campoAtributo = document.getElementById("magiaAtributoConjuracao");
  const campoCD = document.getElementById("magiaCD");
  const campoAtaque = document.getElementById("magiaAtaqueMagico");

  if (!campoAtributo || !campoCD || !campoAtaque) return;

  const chave = normalizarChaveAtributo(campoAtributo.value);
  if (!chave) {
    campoCD.value = "";
    campoAtaque.value = "";
    return;
  }

  const modificadorBase = getModificadorBaseAtributo(chave);

  const bonusProf = getBonusProf();
  const cd = 8 + bonusProf + modificadorBase;
  const ataque = bonusProf + modificadorBase;

  campoCD.value = cd;
  campoAtaque.value = (ataque >= 0 ? "+" : "") + ataque;
  atualizarContadorMagiasPreparadas();
  renderizarTodasMagias();
}

function sincronizarClasseNivel(usarValorLegado = false) {
  const campoCompleto = document.getElementById("classeID");
  const campoNome = document.getElementById("classeNomeID");
  const campoNivel = document.getElementById("classeNivelID");

  if (!campoCompleto || !campoNome || !campoNivel) return;

  const nivelPadrao = campoNivel.defaultValue || "1";
  const podeMigrarLegado =
    !campoNome.value.trim() &&
    (!campoNivel.value.trim() || campoNivel.value.trim() === nivelPadrao);

  if (usarValorLegado && campoCompleto.value && podeMigrarLegado) {
    const match = campoCompleto.value.match(/^(.*?)(?:\s+NV\s+(\d+))?$/i);

    if (match) {
      campoNome.value = match[1].trim();
      campoNivel.value = match[2] || nivelPadrao;
    }
  }

  const nome = campoNome.value.trim();
  const nivel = campoNivel.value.trim();
  campoCompleto.value = [nome, nivel ? `NV ${nivel}` : ""]
    .filter(Boolean)
    .join(" ");
  atualizarSubclasse();
}

function sincronizarResumoCaracteristicas(forcar = false) {
  const mapeamentos = [
    { origem: "classeNomeID", destino: "talentoClasseResumo" },
    { origem: "racaID", destino: "talentoRacaResumo" },
    { origem: "antecedenteID", destino: "talentoAntecedenteResumo" },
  ];

  mapeamentos.forEach(({ origem, destino }) => {
    const campoOrigem = document.getElementById(origem);
    const campoDestino = document.getElementById(destino);

    if (!campoOrigem || !campoDestino) return;

    const valorBase = campoOrigem.value.trim();
    if (destino === "talentoClasseResumo") {
      const nivel = String(
        document.getElementById("classeNivelID")?.value || "",
      ).trim();
      campoDestino.textContent =
        valorBase && nivel ? `${valorBase} Nv${nivel}` : valorBase;
      return;
    }

    if (destino === "talentoRacaResumo") {
      campoDestino.textContent = obterResumoRacaCompleto();
      return;
    }

    if (destino === "talentoAntecedenteResumo" && campoOrigem.tagName === "SELECT") {
      campoDestino.textContent = campoOrigem.selectedOptions[0]?.textContent || "";
      return;
    }

    campoDestino.textContent = valorBase;
  });

  const campoSubclasse = document.getElementById("subclasse");
  const campoSubclasseResumo = document.getElementById(
    "talentoArquetipoResumo",
  );
  const secaoSubclasse = document.getElementById("talentoSubclasseSecao");
  const containerSubclasse = document.getElementById("containerSubclasse");

  if (campoSubclasse && campoSubclasseResumo && secaoSubclasse) {
    const subclasseDisponivel =
      !!containerSubclasse && !containerSubclasse.classList.contains("hidden");
    secaoSubclasse.classList.toggle("hidden", !subclasseDisponivel);

    if (subclasseDisponivel) {
      const valorResumo = campoSubclasse.value.trim();
      if ("value" in campoSubclasseResumo) {
        campoSubclasseResumo.value = valorResumo;
      } else {
        campoSubclasseResumo.textContent = valorResumo;
      }
    } else {
      if ("value" in campoSubclasseResumo) {
        campoSubclasseResumo.value = "";
      } else {
        campoSubclasseResumo.textContent = "";
      }
    }
  }
}

function sincronizarAtributosComSalvaguardas() {
  ["for", "des", "con", "int", "sab", "car"].forEach((atributo) => {
    const campoAtrib = document.getElementById("atrib_" + atributo);
    const atributoBase = document.getElementById(atributo);

    if (!campoAtrib || !atributoBase) return;

    let valor = parseInt(campoAtrib.value) || 0;

    if (valor > 20) valor = 20;
    if (valor < 0) valor = 0;

    campoAtrib.value = valor;
    atributoBase.value = valor;
  });
}

function sincronizarSalvaguardasComAtributosBase() {
  ["for", "des", "con", "int", "sab", "car"].forEach((atributo) => {
    const campoAtrib = document.getElementById("atrib_" + atributo);
    const atributoBase = document.getElementById(atributo);

    if (!campoAtrib || !atributoBase) return;

    let valor = parseInt(atributoBase.value, 10) || 0;

    if (valor > 20) valor = 20;
    if (valor < 0) valor = 0;

    atributoBase.value = valor;
    campoAtrib.value = valor;
  });
}

function getMultiplicadorProficiencia(estado) {
  switch (Number(estado)) {
    case 1:
      return 1;
    case 2:
      return 0.5;
    case 3:
      return 2;
    default:
      return 0;
  }
}

function calcularBonusPorEstado(bonusProf, estado) {
  return Math.floor(Number(bonusProf) * getMultiplicadorProficiencia(estado));
}

function sincronizarControlesPericia(periciaLinha, estado) {
  const checkboxProf = periciaLinha.querySelector(
    '.pericia-prof input[type="checkbox"]',
  );
  const checkboxExpertise = periciaLinha.querySelector(".pericia-expertise");
  const campoEstado = periciaLinha.querySelector(".pericia-estado");
  if (checkboxProf) checkboxProf.checked = estado === 1 || estado === 3;
  if (checkboxExpertise) checkboxExpertise.checked = estado === 3;
  periciaLinha.dataset.proficiencia = String(estado);
  if (campoEstado) campoEstado.value = String(estado);
}

function atualizarIndicadorEstadoProficiencia(periciaLinha) {
  const estado = Number(periciaLinha.dataset.proficiencia) || 0;
  const indicador = periciaLinha.querySelector(".pericia-prof-indicador");
  const labels = [
    "Sem proficiência",
    "Proficiente",
    "Meia proficiência",
    "Excelência",
  ];
  const icones = [
    "proficiency-none.svg",
    "proficiency-proficient.svg",
    "proficiency-half.svg",
    "proficiency-expertise.svg",
  ];
  if (indicador) {
    let imagem = indicador.querySelector("img");
    if (!imagem) {
      imagem = document.createElement("img");
      imagem.alt = "";
      imagem.setAttribute("aria-hidden", "true");
      imagem.draggable = false;
      indicador.replaceChildren(imagem);
    }
    imagem.src = `../assets/icons/interface/proficiencia/${icones[estado] || icones[0]}`;
  }
  const label = periciaLinha.querySelector(".pericia-prof");
  if (label) {
    const periciaNome = periciaLinha
      .querySelector(".pericia-nome")
      ?.textContent?.trim();
    label.setAttribute(
      "aria-label",
      `${labels[estado] || labels[0]} em ${periciaNome}`,
    );
  }
}

function alternarEstadoProficiencia(periciaLinha) {
  const atual = Number(periciaLinha.dataset.proficiencia) || 0;
  const proximo = (atual + 1) % 4;
  sincronizarControlesPericia(periciaLinha, proximo);
  atualizarIndicadorEstadoProficiencia(periciaLinha);
}

function inicializarEstadosPericias() {
  document.querySelectorAll(".pericia-linha").forEach((periciaLinha) => {
    const label = periciaLinha.querySelector(".pericia-prof");
    if (!label) return;
    const checkboxProf = label.querySelector('input[type="checkbox"]');
    if (!periciaLinha.querySelector(".pericia-expertise")) {
      const checkboxExpertise = document.createElement("input");
      checkboxExpertise.type = "checkbox";
      checkboxExpertise.id = checkboxProf?.id.replace(/Prof$/, "Expertise");
      checkboxExpertise.className = "pericia-expertise";
      checkboxExpertise.hidden = true;
      checkboxExpertise.setAttribute("aria-label", "Expertise");
      label.appendChild(checkboxExpertise);
    }
    let campoEstado = periciaLinha.querySelector(".pericia-estado");
    if (!campoEstado) {
      campoEstado = document.createElement("input");
      campoEstado.type = "hidden";
      campoEstado.id = checkboxProf?.id.replace(/Prof$/, "Estado");
      campoEstado.className = "pericia-estado";
      periciaLinha.appendChild(campoEstado);
    }
    const estadoSalvo = Number(campoEstado.value);
    const estadoDOM = Number(periciaLinha.dataset.proficiencia);
    const inicial =
      campoEstado.value !== "" &&
      Number.isInteger(estadoSalvo) &&
      estadoSalvo >= 0 &&
      estadoSalvo <= 3
        ? estadoSalvo
        : Number.isInteger(estadoDOM) && estadoDOM >= 0 && estadoDOM <= 3
          ? estadoDOM
        : periciaLinha.querySelector(".pericia-expertise")?.checked
          ? 3
          : checkboxProf?.checked
            ? 1
            : 0;
    sincronizarControlesPericia(periciaLinha, inicial);
    if (!label.querySelector(".pericia-prof-indicador")) {
      const span = document.createElement("span");
      span.className = "pericia-prof-indicador";
      label.appendChild(span);
    }
    atualizarIndicadorEstadoProficiencia(periciaLinha);
  });
}

//atualiza as pericias com base nos atributos e proficiencia
function atualizarPericias() {
  const bonusProf = getBonusProf();

  document.querySelectorAll(".pericia-linha").forEach((pericia) => {
    const atributo = pericia.dataset.atributo;
    const campoValor = pericia.querySelector(".pericia-valor");
    const valorBase =
      parseInt(document.getElementById("atrib_" + atributo)?.value) || 0;
    const modificadorBase = Math.floor((valorBase - 10) / 2);
    const idPericia = campoValor?.id
      ?.replace(/^pericia/i, "")
      .replace(/Valor$/, "")
      .toLowerCase();
    const idPericiaCatalogo = {
      arcanismo: "arcana",
      religiao: "religion",
    }[idPericia] || idPericia;
    const modificadorAutomatico = window.personagem?.propriedadesClasse
      ?.modificadoresPericiasAutomaticos?.[idPericiaCatalogo];
    const valorAtributoAutomatico = modificadorAutomatico?.atributoId
      ? parseInt(document.getElementById(`atrib_${modificadorAutomatico.atributoId}`)?.value, 10) || 0
      : 0;
    const bonusAtributoAutomatico = modificadorAutomatico
      ? Math.max(
        Number(modificadorAutomatico.minimo) || 0,
        Math.floor((valorAtributoAutomatico - 10) / 2),
      )
      : 0;
    const campoEstado = pericia.querySelector(".pericia-estado");
    const estadoSalvo = Number(campoEstado?.value);
    const estadoDOM = Number(pericia.dataset.proficiencia);
    const estado =
      campoEstado?.value !== "" &&
      Number.isInteger(estadoSalvo) &&
      estadoSalvo >= 0 &&
      estadoSalvo <= 3
        ? estadoSalvo
        : Number.isInteger(estadoDOM) && estadoDOM >= 0 && estadoDOM <= 3
          ? estadoDOM
          : pericia.querySelector(".pericia-expertise")?.checked
            ? 3
            : pericia.querySelector('.pericia-prof input[type="checkbox"]')
                  ?.checked
              ? 1
              : 0;
    sincronizarControlesPericia(pericia, estado);
    atualizarIndicadorEstadoProficiencia(pericia);
    const bonus = calcularBonusPorEstado(bonusProf, estado);
    const total = modificadorBase + bonus + bonusAtributoAutomatico;

    if (campoValor) {
      campoValor.value = (total >= 0 ? "+" : "") + total;
    }
  });
}

function atualizarPassivas() {
  const bonusProf = getBonusProf();
  const sabValor = parseInt(document.getElementById("atrib_sab")?.value) || 0;
  const sabMod = Math.floor((sabValor - 10) / 2);
  const sabProf = document.getElementById("prof_salv_sab")?.checked
    ? bonusProf
    : 0;
  const percepcao =
    parseInt(document.getElementById("periciaPercepcaoValor")?.value) || 0;
  const intuicao =
    parseInt(document.getElementById("periciaIntuicaoValor")?.value) || 0;

  document.getElementById("sabPass").value = 10 + sabMod + sabProf;
  document.getElementById("perPass").value = 10 + percepcao;
  document.getElementById("intPass").value = 10 + intuicao;
}
