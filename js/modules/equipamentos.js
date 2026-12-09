// ===== Lógica de Munição Dinâmica =====
function renderizarMetaCardInventario(container, valor, peso) {
  if (!container) return;
  const criar = (rotulo, icone, conteudo) => {
    const bloco = document.createElement("span");
    bloco.className = "inventario-meta-item";
    const titulo = document.createElement("span");
    titulo.className = "inventario-meta-rotulo";
    titulo.textContent = `${icone} ${rotulo}`;
    const texto = document.createElement("strong");
    texto.className = "inventario-meta-valor";
    texto.textContent = conteudo;
    bloco.append(titulo, texto);
    return bloco;
  };
  container.replaceChildren(criar("Peso", "⚖️", peso), criar("Valor", "🪙", valor));
}

function atualizarTodasMunicoesArmas() {
  const armasItens = document.querySelectorAll(
    '#listaArmas .item-card[data-tipo="arma"]',
  );

  armasItens.forEach((card) => {
    atualizarOpcoesMunicao(card);
  });
}

// atualizar munição
function atualizarOpcoesMunicao(card) {
  if (!card) return;

  const selectMunicao = card.querySelector('[data-campo="arma_municao_id"]');
  if (!selectMunicao) return;

  // 🔹 PASSO 1: guardar valor atual
  const valorAtual = selectMunicao.value;
  const armaCatalogoId = card.dataset.catalogoArmaId || "";

  selectMunicao.innerHTML = '<option value="">Sem Munição</option>';

  const itensMunicao = document.querySelectorAll(
    '#listaMunicoes .item-card[data-tipo="municao"]',
  );

  itensMunicao.forEach((item) => {
    const nome = item.querySelector('[data-campo="municao_nome"]')?.value;
    const quantidade = item.querySelector(
      '[data-campo="municao_quantidade"]',
    )?.value;
    if (!nome) return;
    const municaoDados =
      typeof obterCamposMunicao === "function"
        ? obterCamposMunicao(item)
        : null;
    const definicaoMunicao = estadoCatalogoMunicoes.itens?.find(
      (def) =>
        def.id === municaoDados?.municao_catalogo_id ||
        def.idLegado === municaoDados?.municao_catalogo_id,
    );
    const definicaoArma = estadoCatalogoArmas.dados?.itens?.find(
      (def) => def.id === armaCatalogoId || def.idLegado === armaCatalogoId,
    );
    const armaCompativel =
      definicaoMunicao &&
      (definicaoMunicao.compatibilidade.includes(
        definicaoArma?.id || armaCatalogoId,
      ) ||
        definicaoMunicao.compatibilidadeLegada?.includes(armaCatalogoId));
    if (armaCatalogoId && definicaoMunicao && !armaCompativel) return;
    const option = document.createElement("option");
    option.value = item.dataset.id;
    option.textContent = `${quantidade || "0"} ${nome}`;
    selectMunicao.appendChild(option);
  });

  // Mantém os vínculos válidos de fichas antigas durante a migração.
  document
    .querySelectorAll('#listaOutros .item-card[data-tipo="outro"]')
    .forEach((item) => {
      if (
        String(
          item.querySelector('[data-campo="outro_tipo"]')?.value || "",
        ).toLowerCase() !== "municao" ||
        !item.querySelector('[data-campo="outro_nome"]')?.value ||
        localizarMunicao(item.dataset.id)
      )
        return;
      const option = document.createElement("option");
      option.value = item.dataset.id;
      option.textContent = `${item.querySelector('[data-campo="outro_quantidade"]')?.value || "0"} ${item.querySelector('[data-campo="outro_nome"]')?.value}`;
      selectMunicao.appendChild(option);
    });

  // 🔹 PASSO 2: restaurar valor
  // 🔹 restaurar seleção corretamente
  let encontrou = false;

  for (let option of selectMunicao.options) {
    if (option.value === valorAtual) {
      option.selected = true;
      encontrou = true;
    } else {
      option.selected = false;
    }
  }

  // 🔹 fallback
  if (!encontrou) {
    selectMunicao.selectedIndex = 0;
  }

  const selectResumo = card.querySelector(".arma-cartao-municao-select");
  if (selectResumo) {
    const opcoes = Array.from(selectMunicao.options, (option) =>
      option.cloneNode(true),
    );
    selectResumo.replaceChildren(...opcoes);
    selectResumo.value = selectMunicao.value;
    selectResumo.title = selectMunicao.value
      ? "Munição vinculada à arma"
      : "Escolha a pilha de munição usada por esta arma";
  }
}

//CONSUMIR MUNISSÃO AO ATACAR
function consumirMunicao(quantidadeGasta = 1, arma = estadoAtaqueArma.arma) {
  if (!arma?.usaMunicao) {
    return;
  }

  const idMunicao = arma.arma_municao_id;

  const item =
    localizarMunicao(idMunicao) ||
    [
      ...document.querySelectorAll(
        '#listaOutros .item-card[data-tipo="outro"]',
      ),
    ].find((itemInventario) => itemInventario.dataset.id === idMunicao);

  if (!item) {
    return;
  }

  const inputQtd = item.querySelector(
    '[data-campo="municao_quantidade"], [data-campo="outro_quantidade"]',
  );

  let atual = parseInt(inputQtd.value) || 0;

  if (atual <= 0) {
    alert("Sem munição!");
    return;
  }

  atual -= quantidadeGasta;
  if (atual < 0) atual = 0;

  inputQtd.value = atual;

  if (
    item.dataset.tipo === "municao" &&
    typeof atualizarCardMunicao === "function"
  )
    atualizarCardMunicao(item);

  // 🔥 IMPORTANTE: dispara atualização
  inputQtd.dispatchEvent(new Event("change", { bubbles: true }));

  // Atualiza as opções e os resumos visíveis das armas vinculadas.
  // O select compacto do card é uma cópia do campo do formulário; atualizar
  // só as opções do formulário deixa a quantidade exibida no card desatualizada.
  atualizarListaArmasEquipamento();
  atualizarSeletoresAtaqueEquipados();
}

document.querySelectorAll('.item-card[data-tipo="arma"]').forEach((card) => {
  atualizarOpcoesMunicao(card);
});
//Atualizar automaticamente quando mudar
document.addEventListener("change", (e) => {
  if (
    e.target.matches(
      '[data-campo="municao_quantidade"], [data-campo="municao_nome"]',
    )
  ) {
    const card = e.target.closest(
      '#listaMunicoes .item-card[data-tipo="municao"]',
    );
    if (card && typeof atualizarCardMunicao === "function")
      atualizarCardMunicao(card);
    if (typeof atualizarPesoAtualInventario === "function")
      atualizarPesoAtualInventario();
  }
  if (
    e.target.matches(
      '[data-campo="outro_tipo"], [data-campo="outro_nome"], [data-campo="outro_quantidade"], [data-campo="municao_quantidade"], [data-campo="municao_nome"]',
    )
  ) {
    document
      .querySelectorAll('.item-card[data-tipo="arma"]')
      .forEach((card) => {
        atualizarOpcoesMunicao(card);
      });
    if (typeof atualizarSeletoresAtaqueEquipados === "function")
      atualizarSeletoresAtaqueEquipados();
  }
});

// ===== Arsenal cadastrado e inventario de armas =====
function getTemProficienciaArma(tipo, armaId = "", nomeArma = "") {
  const proficientePorCategoria =
    (tipo === "Simples" &&
      !!document.getElementById("profArmaSimples")?.checked) ||
    (tipo === "Marcial" &&
      !!document.getElementById("profArmaMarciais")?.checked);
  return (
    proficientePorCategoria ||
    (typeof window.__temProficienciaArmaIndividual === "function" &&
      window.__temProficienciaArmaIndividual(armaId, nomeArma))
  );
}

function personagemEhProficienteComArma(arma = {}) {
  if (arma.origemDesarmada) return true;
  const tipo = arma.arma_tipo || arma.tipo || "";
  const catalogoId = arma.catalogoId || arma.catalogo_arma_id || "";
  const nome = arma.nome || arma.arma_nome || "";
  return !!getTemProficienciaArma(tipo, catalogoId, nome);
}
window.personagemEhProficienteComArma = personagemEhProficienteComArma;

let sequenciaAlertasProficienciaArmas = 0;
function criarIndicadorProficienciaArma(arma) {
  const proficiente = personagemEhProficienteComArma(arma);
  const bonus = typeof getBonusProf === "function"
    ? getBonusProf()
    : Number.parseInt(document.getElementById("bonusProf")?.value, 10) || 2;
  const tituloTexto = proficiente ? "Proficiente com esta arma" : "Sem proficiência!";
  const explicacao = proficiente
    ? "Bônus de proficiência aplicado à jogada de ataque."
    : `Você não recebe o bônus de proficiência de +${bonus} na jogada de ataque com esta arma.`;
  const mensagem = `${tituloTexto} — ${explicacao}`;
  const id = `combateAlertaProficienciaArma${++sequenciaAlertasProficienciaArmas}`;
  const wrapper = document.createElement("span");
  wrapper.className = "combate-proficiencia-indicador-wrapper";

  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = `descanso-curto-info combate-proficiencia-indicador ${proficiente ? "is-proficiente" : "is-nao-proficiente"}`;
  if (proficiente) {
    const selo = document.createElement("img");
    selo.src = "../assets/icons/interface/proficiencia/seal-proficiency-color.svg";
    selo.alt = "";
    selo.setAttribute("aria-hidden", "true");
    botao.appendChild(selo);
  } else {
    botao.textContent = "⚠️";
  }
  botao.setAttribute("aria-label", mensagem);
  botao.setAttribute("aria-controls", id);
  botao.setAttribute("aria-describedby", id);
  botao.setAttribute("aria-expanded", "false");

  const tooltip = document.createElement("span");
  tooltip.id = id;
  tooltip.className = "descanso-curto-info-texto combate-proficiencia-indicador-tooltip";
  tooltip.setAttribute("role", "tooltip");
  const titulo = document.createElement("strong");
  titulo.textContent = tituloTexto;
  const detalhe = document.createElement("span");
  detalhe.textContent = explicacao;
  tooltip.append(titulo, detalhe);

  botao.addEventListener("click", () => {
    botao.setAttribute(
      "aria-expanded",
      botao.getAttribute("aria-expanded") !== "true" ? "true" : "false",
    );
  });
  botao.addEventListener("keydown", (evento) => {
    if (evento.key !== "Escape") return;
    botao.setAttribute("aria-expanded", "false");
    botao.focus();
  });
  botao.addEventListener("blur", () => {
    botao.setAttribute("aria-expanded", "false");
  });

  wrapper.append(botao, tooltip);
  return wrapper;
}
window.criarIndicadorProficienciaArma = criarIndicadorProficienciaArma;

let sequenciaSelosInventario = 0;
function criarSeloProficienciaInventario() {
  const id = `inventarioSeloProficiencia${++sequenciaSelosInventario}`;
  const wrapper = document.createElement("span");
  wrapper.className = "inventario-proficiencia-selo";
  wrapper.hidden = true;

  const trigger = document.createElement("span");
  trigger.className = "descanso-curto-info inventario-proficiencia-selo-trigger";
  trigger.tabIndex = 0;
  trigger.setAttribute("role", "button");
  trigger.setAttribute("aria-label", "Proficiente com este item.");
  trigger.setAttribute("title", "");
  trigger.setAttribute("aria-controls", id);
  trigger.setAttribute("aria-describedby", id);
  trigger.setAttribute("aria-expanded", "false");

  const imagem = document.createElement("img");
  imagem.src = "../assets/icons/interface/proficiencia/seal-proficiency-color.svg";
  imagem.alt = "";
  imagem.setAttribute("aria-hidden", "true");
  trigger.appendChild(imagem);

  const tooltip = document.createElement("span");
  tooltip.id = id;
  tooltip.className = "descanso-curto-info-texto inventario-proficiencia-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.textContent = "Proficiente com este item.";

  const alternar = () => {
    trigger.setAttribute(
      "aria-expanded",
      trigger.getAttribute("aria-expanded") !== "true" ? "true" : "false",
    );
  };
  trigger.addEventListener("click", (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    alternar();
  });
  trigger.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      evento.preventDefault();
      evento.stopPropagation();
      trigger.setAttribute("aria-expanded", "false");
      trigger.focus();
    } else if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      evento.stopPropagation();
      alternar();
    }
  });
  trigger.addEventListener("blur", () => {
    trigger.setAttribute("aria-expanded", "false");
  });

  wrapper.append(trigger, tooltip);
  return wrapper;
}
window.criarSeloProficienciaInventario = criarSeloProficienciaInventario;

function getTemProficienciaArmadura(tipo) {
  if (tipo === "Leve")
    return !!document.getElementById("profArmaduraLeves")?.checked;
  if (tipo === "Media")
    return !!document.getElementById("profArmaduraMedias")?.checked;
  if (tipo === "Pesada")
    return !!document.getElementById("profArmaduraPesadas")?.checked;
  return false;
}

function getTemProficienciaEscudo(tipo) {
  if (tipo === "Escudo")
    return !!document.getElementById("profEscudos")?.checked;
  return true;
}

function getValorPesoItem(valor) {
  const texto = String(valor || "")
    .trim()
    .replace(",", ".");
  const numero = parseFloat(texto);
  return Number.isFinite(numero) ? numero : 0;
}

function atualizarPesoAtualInventario() {
  const campoPesoAtual = document.getElementById("pesoAtual");
  if (!campoPesoAtual) return;

  const armas = coletarArmas();
  const armaduras = coletarArmaduras();
  const escudos = coletarEscudos();
  const outros = coletarOutros().filter(
    (outro) => String(outro.outro_tipo || "").toLowerCase() !== "municao",
  );
  const totalArmas = armas.reduce(
    (soma, arma) => soma + getValorPesoItem(arma.arma_peso),
    0,
  );
  const totalArmaduras = armaduras.reduce(
    (soma, armadura) => soma + getValorPesoItem(armadura.armadura_peso),
    0,
  );
  const totalEscudos = escudos.reduce(
    (soma, escudo) => soma + getValorPesoItem(escudo.escudo_peso),
    0,
  );
  const totalOutros = outros.reduce((soma, outro) => {
      const quantidadeInformada = parseInt(outro.outro_quantidade, 10);
      const quantidade = Number.isNaN(quantidadeInformada) ? 1 : Math.max(0, quantidadeInformada);
      return soma + getValorPesoItem(outro.outro_peso) * quantidade;
    }, 0);
  const totalMunicoes =
    typeof coletarMunicoes === "function"
      ? coletarMunicoes().reduce((soma, municao) => {
          const unidades = Math.max(0, Number(municao.municao_quantidade) || 0);
          const porPacote = Math.max(
            1,
            Number(municao.municao_quantidade_pacote) || 1,
          );
          return (
            soma +
            (unidades / porPacote) * (Number(municao.municao_peso_pacote) || 0)
          );
        }, 0)
      : 0;
  const totalMoedas = document.getElementById("incluirPesoMoedasNoPesoAtual")?.checked
    ? calcularPesoMoedasKg(["moedaPC", "moedaPP", "moedaPE", "moedaPO", "moedaPL"].map((id) => document.getElementById(id)?.value))
    : 0;
  const total =
    totalArmas + totalArmaduras + totalEscudos + totalOutros + totalMunicoes + totalMoedas;

  campoPesoAtual.value = Number.isInteger(total)
    ? total
    : total.toFixed(2).replace(/\.?0+$/, "");
  const formatarKg = (valor) => valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const capacidade = document.getElementById("pesoCapacidadeResumo");
  const pesoMax = Number(document.getElementById("pesoMax")?.value);
  if (capacidade) {
    capacidade.textContent = Number.isFinite(pesoMax) && pesoMax > 0
      ? total <= pesoMax
        ? `Restam ${formatarKg(pesoMax - total)} kg de capacidade`
        : `Excede em ${formatarKg(total - pesoMax)} kg a capacidade`
      : "Defina o peso máximo para ver a capacidade restante.";
    capacidade.classList.toggle("itens-peso-excedido", pesoMax > 0 && total > pesoMax);
  }
  const semPeso = [
    ...armas.map((item) => item.arma_peso),
    ...armaduras.map((item) => item.armadura_peso),
    ...escudos.map((item) => item.escudo_peso),
    ...outros.filter((item) => item.outro_quantidade === "" || item.outro_quantidade == null || Number(item.outro_quantidade) > 0)
      .map((item) => item.outro_peso_definido === "false" ? "" : item.outro_peso),
  ].filter((valor) => valor === "" || valor == null).length;
  const aviso = document.getElementById("pesoSemInformacaoAviso");
  if (aviso) {
    aviso.hidden = semPeso === 0;
    aviso.textContent = semPeso ? `${semPeso} item(ns) sem peso informado` : "";
  }
}

// Regra 2024: 50 moedas por libra. Convenção de peso do catálogo: 1 libra = 0,5 kg.
function calcularPesoMoedasKg(quantidades) {
  return quantidades.reduce((peso, valor) => {
    const quantidade = Number(valor);
    return peso + (Number.isFinite(quantidade) ? Math.max(0, Math.floor(quantidade)) : 0) * 0.01;
  }, 0);
}

document.addEventListener("input", (evento) => {
  if (["moedaPC", "moedaPP", "moedaPE", "moedaPO", "moedaPL", "pesoMax"].includes(evento.target.id))
    atualizarPesoAtualInventario();
});
document.addEventListener("change", (evento) => {
  if (evento.target.id === "incluirPesoMoedasNoPesoAtual" ||
      ["moedaPC", "moedaPP", "moedaPE", "moedaPO", "moedaPL"].includes(evento.target.id))
    atualizarPesoAtualInventario();
});

function atualizarListaArmasEquipamento() {
  const armasAtuais = coletarArmas();
  const escudosAtuais = coletarEscudos();
  const existemArmasMarcadas = document.querySelector(
    "#lista-armas-equipamento input:checked",
  );

  // Em fichas sem armas marcadas, renderizarArmasEquipamento não chama a
  // sincronização de combate. Atualiza as opções sem equipar nada e preserva
  // qualquer valor atual que ainda exista no inventário.
  if (!existemArmasMarcadas) {
    atualizarSelectNomeArmaEquipada(
      1,
      armasAtuais,
      document.getElementById("arma1Nome")?.value || "",
      [],
    );
    atualizarSelectNomeArmaEquipada(
      2,
      armasAtuais,
      document.getElementById("arma2Nome")?.value || "",
      escudosAtuais,
    );
  }

  renderizarArmasEquipamento(armasAtuais);
  atualizarEstadoVisualArmasArremessadas();
  if (typeof atualizarResumosArmas === "function")
    atualizarResumosArmas(armasAtuais);
  renderizarArmadurasEquipamento(coletarArmaduras());
  renderizarEscudosEquipamento(escudosAtuais);
  if (typeof atualizarResumosEscudos === "function")
    atualizarResumosEscudos();
  if (typeof atualizarResumosVestimentas === "function")
    atualizarResumosVestimentas();
  renderizarOutrosEquipamento(coletarOutros());
  if (typeof atualizarResumoMunicoes === "function") atualizarResumoMunicoes();
  atualizarTodasMunicoesArmas();
  atualizarSelectNomeArmaduraEquipada(
    coletarArmaduras(),
    armaduraEquipadaIndice,
  );
  atualizarTitulosInventario();
}

function obterTextoDanoArma(arma) {
  if (!arma) return "";

  const danoUmaMao = arma.dano_1?.trim() || "";
  const danoDuasMaos = arma.dano_2?.trim() || "";
  const propriedades = arma.propriedades || {};

  if (danoUmaMao && danoDuasMaos) {
    return `${danoUmaMao}/${danoDuasMaos}`;
  }

  if (propriedades.versatil && (danoUmaMao || danoDuasMaos)) {
    return [danoUmaMao, danoDuasMaos].filter(Boolean).join("/");
  }

  if (danoUmaMao || danoDuasMaos) {
    return [danoUmaMao, danoDuasMaos].filter(Boolean).join("/");
  }

  if (propriedades.versatil && (arma.dano_1 || arma.dano_2)) {
    return [arma.dano_1, arma.dano_2].filter(Boolean).join("/");
  }

  return (
    arma.arma_dano?.trim() ||
    [arma.dano_1, arma.dano_2].filter(Boolean).join("/")
  );
}

function obterTextoDanoArmaPorEmpunhadura(arma, slot = 1) {
  if (!arma) return "";

  const danoUmaMao = arma.dano_1?.trim() || "";
  const danoDuasMaos = arma.dano_2?.trim() || "";
  const propriedades = arma.propriedades || {};

  if (!propriedades.versatil) {
    return obterTextoDanoArma(arma);
  }

  const usandoDuasMaos =
    slot === 1 && estadoCombate?.maoPrincipal?.modo === "duas_maos";
  if (usandoDuasMaos) {
    return danoDuasMaos || danoUmaMao || obterTextoDanoArma(arma);
  }

  return danoUmaMao || danoDuasMaos || obterTextoDanoArma(arma);
}

function obterResumoPropriedadesArma(arma, incluirDescricao = false) {
  const propriedades = arma.propriedades || {};
  const listaPropriedades = [];
  const tipoArma = arma.arma_tipo?.trim() || "";

  if (tipoArma) listaPropriedades.push(tipoArma);

  if (propriedades.acuidade) listaPropriedades.push("Acuidade");
  if (propriedades.arremesso) listaPropriedades.push("Arremesso");
  if (propriedades.carregamento) listaPropriedades.push("Carregamento");
  if (propriedades.duas_maos) listaPropriedades.push("Duas Mãos");
  if (propriedades.leve) listaPropriedades.push("Leve");
  if (propriedades.pesada) listaPropriedades.push("Pesada");
  if (propriedades.versatil) listaPropriedades.push("Versátil");
  if (propriedades.especial) listaPropriedades.push("Especial");

  const distCurta = arma.arma_dist_curto?.trim();
  const distLonga = arma.arma_dist_longo?.trim();
  const alcanceArma = arma.arma_alcance_m?.trim();
  if (propriedades.alcance && alcanceArma)
    listaPropriedades.push(`Alcance (${alcanceArma} m)`);
  else if (propriedades.alcance) listaPropriedades.push("Alcance");
  if (
    (propriedades.arremesso || propriedades.municao) &&
    (distCurta || distLonga)
  ) {
    listaPropriedades.push(
      `Distância (${distCurta || "-"}/${distLonga || "-"})`,
    );
  }

  if (propriedades.municao) {
    let textoMunicao = "Munição";
    const idMunicao = arma.arma_municao_id;
    const muni =
      typeof buscarDadosMunicao === "function"
        ? buscarDadosMunicao(idMunicao)
        : null;
    if (muni?.municao_nome)
      textoMunicao += ` (${muni.municao_quantidade || "-"} ${muni.municao_nome})`;

    listaPropriedades.push(textoMunicao);
  }

  return listaPropriedades.join(", ");
}

function formatarArma(arma) {
  const nome = arma.nome?.trim() || "Arma sem nome";
  const tipo = arma.arma_tipo_dano?.trim() || "-";
  const tipoArma = arma.arma_tipo?.trim() || "";
  const danoUmaMao = arma.dano_1?.trim() || "";
  const danoDuasMaos = arma.dano_2?.trim() || "";
  const propriedades = arma.propriedades || {};

  const proficiente =
    typeof arma.proficiente === "boolean"
      ? arma.proficiente
      : getTemProficienciaArma(tipoArma);

  const dano = propriedades.versatil
    ? [danoUmaMao, danoDuasMaos].filter(Boolean).join("/") ||
      obterTextoDanoArma(arma) ||
      "-"
    : obterTextoDanoArma(arma) || "-";

  const emojiProf = proficiente
    ? `<span title="Proficiente">🅿️<br>💥</span>`
    : `<span title="Não proficiente">⛔<br>💥</span>`;

  const linha1 = `${nome} ${emojiProf} ${dano} ${tipo}`;

  return {
    linha1,
    linha2: obterResumoPropriedadesArma(arma, true),
    proficiente,
  };
}

function renderizarArmasEquipamento(listaArmas) {
  const container = document.getElementById("lista-armas-equipamento");
  if (!container) return;

  // mantém seleção atual
  const selecionados = new Set(
    Array.from(container.querySelectorAll("input:checked")).map(
      (input) => input.dataset.index,
    ),
  );

  container.innerHTML = "";

  listaArmas.forEach((arma, index) => {
    if (!arma) return;

    const nome = String(arma?.nome ?? arma?.arma_nome ?? "").trim();
    if (!nome) return;

    const { linha1, linha2, proficiente } = formatarArma({
      ...arma,
      nome,
      arma_nome: nome,
    });

    const div = document.createElement("div");
    div.classList.add("arma-equipamento");

    const label = document.createElement("label");
    if (!proficiente) {
      label.classList.add("arma-equipamento-nao-proficiente");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.index = String(index);
    checkbox.setAttribute("aria-label", "Selecionar arma para equipamento");
    const arremessada = typeof armaEstaArremessada === "function" && armaEstaArremessada(arma);
    checkbox.checked = !arremessada && selecionados.has(String(index));
    checkbox.disabled = arremessada;
    if (arremessada) checkbox.title = "Arma arremessada. Recupere-a antes de equipar novamente.";

    checkbox.addEventListener("change", () => {
      const marcados = Array.from(container.querySelectorAll("input:checked"));

      if (marcados.length > 2) {
        checkbox.checked = false;
        sincronizarEquipamentosCombate();
        return;
      }

      sincronizarEquipamentosCombate();
    });

    const textoPrincipal = document.createElement("span");
    textoPrincipal.innerHTML = linha1;

    const quebra = document.createElement("br");

    const textoSecundario = document.createElement("small");
    textoSecundario.textContent = linha2;

    const separador = document.createElement("hr");

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" "));
    label.appendChild(textoPrincipal);
    label.appendChild(quebra);
    label.appendChild(textoSecundario);

    div.appendChild(label);
    div.appendChild(separador);

    container.appendChild(div);
  });

  // re-sincroniza seleção
  if (selecionados.size) {
    sincronizarEquipamentosCombate();
  }
}
/**
 * Calcula o CA total aplicando o tipo de bônus sobre o CA base.
 *
 * @param {number|string} caBase - CA base da armadura (ex: 14 ou "14").
 * @param {string} bonusTipo - "0", "DES" ou "DES Max 2".
 * @param {number} modDestreza - modificador de Destreza do personagem (ex: 0, 1, -1).
 * @returns {number} CA total (inteiro).
 */
function calcularCATotal(caBase, bonusTipo, modDestreza) {
  // Normaliza e valida CA base
  const ca = Number(caBase);
  const baseValida = Number.isFinite(ca) ? Math.floor(ca) : 0;

  // Normaliza modificador de Destreza
  const modDex = Number.isFinite(Number(modDestreza))
    ? Math.trunc(Number(modDestreza))
    : 0;

  // Determina bônus conforme tipo
  let bonus = 0;
  const tipo = String(bonusTipo ?? "0").trim();

  if (tipo === "DES") {
    bonus = modDex;
  } else if (tipo === "DES Max 2" || tipo.toUpperCase() === "DES MAX 2") {
    // limita o bônus de Destreza a no máximo 2 (mas permite valores negativos)
    bonus = Math.min(modDex, 2);
  } else {
    // qualquer outro valor (incluindo "0") => sem bônus
    bonus = 0;
  }

  return baseValida + bonus;
}

function formatarArmaduraEquipamento(armadura, modDestreza = 0) {
  const nome = armadura?.armadura_nome?.trim() || "Armadura sem nome";
  const caRawStr = (armadura?.armadura_ca ?? "0").toString().trim();
  const bonusRaw = (armadura?.armadura_bonus ?? "0").toString().trim();
  const furtividade = armadura?.armadura_furtividade?.trim() || "Normal";
  const tipo = armadura?.armadura_tipo?.trim() || "-";

  const caBase = Number(caRawStr.replace(/[^\d\-+.]/g, ""));
  const caBaseValida = Number.isFinite(caBase) ? Math.trunc(caBase) : 0;
  const modDex = Number.isFinite(Number(modDestreza))
    ? Math.trunc(Number(modDestreza))
    : 0;

  const bonusTipo = String(bonusRaw).trim().toUpperCase();
  let bonusAplicado = 0;
  if (bonusTipo === "DES") bonusAplicado = modDex;
  else if (
    bonusTipo === "DES MAX 2" ||
    bonusTipo === "DESMAX2" ||
    bonusTipo === "DES MAX2"
  )
    bonusAplicado = Math.min(modDex, 2);
  else bonusAplicado = 0;

  const caTotal = caBaseValida + bonusAplicado;

  const proficiente =
    typeof armadura?.proficiente === "boolean"
      ? armadura.proficiente
      : typeof getTemProficienciaArmadura === "function"
        ? getTemProficienciaArmadura(tipo)
        : false;

  const emojiProf = proficiente
    ? `<span title="Proficiente">🅿️<br></span>`
    : `<span title="Não proficiente">⛔<br></span>`;

  return {
    nome,
    linha1: `${nome} ${emojiProf} 👕 ${caTotal} (${caBaseValida} + ${bonusAplicado})`,
    linha2: `Tipo: ${tipo} | CA base: ${caBaseValida} | Bônus: ${bonusRaw} | Furtividade: ${furtividade}`,
    proficiente,
    caBase: caBaseValida,
    caBonusTipo: bonusRaw,
    caBonusAplicado: bonusAplicado,
    caTotal,
    tipo,
  };
}

// utilitário para calcular modificador a partir do valor do atributo
function calcularModificadorAtributo(valorAtributo) {
  const v = Number(valorAtributo);
  if (!Number.isFinite(v)) return 0;
  return Math.floor((v - 10) / 2);
}

// função que atualiza os campos da armadura selecionada
function atualizarCamposArmaduraSelecionada(armaduraSelecionada) {
  try {
    armaduraSelecionadaAtual = armaduraSelecionada || null;

    const desValorRaw =
      document.getElementById("atrib_des")?.value ??
      document.getElementById("des")?.value ??
      null;
    const modDestreza =
      desValorRaw !== null && desValorRaw !== ""
        ? Math.floor((Number(desValorRaw) - 10) / 2)
        : 0;

    const info = armaduraSelecionada
      ? formatarArmaduraEquipamento(armaduraSelecionada, modDestreza)
      : null;
    const caSemArmadura = 10 + modDestreza;

    if (typeof aplicarEstiloProficienciaCampos === "function") {
      aplicarEstiloProficienciaCampos(
        ["armaduraCA", "armaduraFurtividade"],
        info ? info.proficiente : null,
      );
    }

    const elCA = document.getElementById("armaduraCA");
    const elFurt = document.getElementById("armaduraFurtividade");
    const elLinha2 = document.getElementById("armaduraLinha2");

    if (elCA) {
      if ("value" in elCA)
        elCA.value = info ? String(info.caTotal) : String(caSemArmadura);
      else
        elCA.textContent = info ? String(info.caTotal) : String(caSemArmadura);
    }
    if (elFurt) {
      if ("value" in elFurt)
        elFurt.value = info
          ? armaduraSelecionada.armadura_furtividade || "Normal"
          : "Normal";
      else
        elFurt.textContent = info
          ? armaduraSelecionada.armadura_furtividade || "Normal"
          : "Normal";
    }
    if (elLinha2)
      elLinha2.textContent = info
        ? `Tipo: ${info.tipo || "-"} | CA base: ${info.caBase} | Bônus: ${info.caBonusTipo}`
        : `Sem armadura | CA: 10 + ${modDestreza} (DES)`;

    if (typeof atualizarClasseArmaduraEquipada === "function")
      atualizarClasseArmaduraEquipada();
  } catch (err) {
    console.error("Erro em atualizarCamposArmaduraSelecionada", err);
  }
}

// quando mudar a armadura equipada pelo select
document
  .getElementById("armaduraNome")
  ?.addEventListener("change", function () {
    const indice = this.value !== "" ? parseInt(this.value, 10) : null;
    equiparArmadura(indice);
  });

function obterResumoCombateArma(arma) {
  if (!arma) return "";

  const propriedades = arma.propriedades || {};
  const listaPropriedades = [];
  const tipoArma = arma.arma_tipo?.trim();
  const distCurta = arma.arma_dist_curto?.trim();
  const distLonga = arma.arma_dist_longo?.trim();
  const alcanceArma = arma.arma_alcance_m?.trim();
  if (propriedades.alcance && alcanceArma)
    listaPropriedades.push(`Alcance (${alcanceArma} m)`);
  else if (propriedades.alcance) listaPropriedades.push("Alcance");

  if (tipoArma) listaPropriedades.push(tipoArma);
  if (propriedades.acuidade) listaPropriedades.push("Acuidade");
  if (propriedades.arremesso) listaPropriedades.push("Arremesso");
  if (propriedades.carregamento) listaPropriedades.push("Carregamento");
  if (propriedades.duas_maos) listaPropriedades.push("Duas Mãos");
  if (propriedades.leve) listaPropriedades.push("Leve");
  if (propriedades.pesada) listaPropriedades.push("Pesada");
  if (propriedades.versatil) listaPropriedades.push("Versátil");
  if (propriedades.especial) listaPropriedades.push("Especial");

  // Distância
  if (
    (propriedades.arremesso || propriedades.municao) &&
    (distCurta || distLonga)
  ) {
    listaPropriedades.push(
      `Distância (${distCurta || "-"}/${distLonga || "-"})`,
    );
  }

  // 🔥 MUNIÇÃO DINÂMICA (CORRETA)
  if (propriedades.municao) {
    let textoFinal = "Munição";

    const muni =
      typeof buscarDadosMunicao === "function"
        ? buscarDadosMunicao(arma.arma_municao_id)
        : null;
    if (muni?.municao_nome)
      textoFinal = `Munição (${muni.municao_quantidade || "-"} ${muni.municao_nome})`;

    listaPropriedades.push(textoFinal);
  }
  return listaPropriedades.join(", ");
}

function limparTextoCombate(texto) {
  return String(texto || "")
    .split(",")
    .map((parte) => parte.trim())
    .filter(
      (parte) =>
        parte && !parte.startsWith("Preço:") && !parte.startsWith("Peso:"),
    )
    .join(", ");
}

function formatarEscudoEquipamento(escudo) {
  const nome = escudo.escudo_nome?.trim() || "Escudo sem nome";
  const ca = escudo.escudo_ca?.trim() || "+0";
  const tipo = escudo.escudo_tipo?.trim() || "-";
  const proficiente =
    typeof escudo.proficiente === "boolean"
      ? escudo.proficiente
      : getTemProficienciaEscudo(tipo);

  return {
    linha1: `${nome} ${proficiente ? "🅿️" : "⛔"} ${ca}`,
    linha2: `Tipo: ${tipo}`,
    proficiente,
  };
}

function formatarOutroEquipamento(outro) {
  const nome = outro.outro_nome?.trim() || "Item sem nome";
  const tipo = outro.outro_tipo?.trim() || "Outros";
  const quantidade = Math.max(1, parseInt(outro.outro_quantidade, 10) || 1);

  return {
    linha1: `${nome} x${quantidade}`,
    linha2: `Tipo: ${tipo}`,
  };
}

function renderizarListaEquipamento({
  containerId,
  itens,
  formatarItem,
  inputType,
  inputName,
  ariaLabel,
  multiplo = false,
  filtroItem = null,
  maxSelecoes = null,
  selecionadoPorPadrao = null,
  aoAlterarSelecao = null,
  preservarSelecaoAtual = true,
  indicePersistido = null,
}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const selecionados = Array.from(
    container.querySelectorAll("input:checked"),
  ).map((input) => input.dataset.index);
  container.innerHTML = "";

  itens.forEach((item, index) => {
    if (filtroItem && !filtroItem(item)) return;
    const indiceItem =
      typeof indicePersistido === "function"
        ? indicePersistido(item, index)
        : index;

    const { linha1, linha2, proficiente } = formatarItem(item);

    const div = document.createElement("div");

    div.classList.add("arma-equipamento");

    const label = document.createElement("label");
    if (proficiente === false)
      label.classList.add("arma-equipamento-nao-proficiente");

    const input = document.createElement("input");
    input.type = inputType;
    if (inputName) input.name = inputName;
    input.dataset.index = String(indiceItem);
    input.setAttribute("aria-label", ariaLabel);
    const jaEstavaSelecionado =
      preservarSelecaoAtual &&
      (multiplo
        ? selecionados.includes(String(indiceItem))
        : selecionados[0] === String(indiceItem));
    const marcarPorPadrao =
      !jaEstavaSelecionado && typeof selecionadoPorPadrao === "function"
        ? !!selecionadoPorPadrao(item, indiceItem)
        : false;
    input.checked = jaEstavaSelecionado || marcarPorPadrao;
    input.addEventListener("change", () => {
      if (input.checked && maxSelecoes) {
        const marcados = Array.from(
          container.querySelectorAll("input:checked"),
        );
        if (marcados.length > maxSelecoes) {
          input.checked = false;
          sincronizarEquipamentosCombate();
          return;
        }
      }

      if (!multiplo && input.checked) {
        container.querySelectorAll("input").forEach((outroInput) => {
          if (outroInput !== input) outroInput.checked = false;
        });
      }

      if (containerId === "lista-escudos-equipamento") {
        const selectSecundario = document.getElementById("arma2Nome");
        if (selectSecundario) {
          if (input.checked) {
            selectSecundario.value = criarValorSlotEscudo(indiceItem);
          } else if (
            extrairIndiceSlotEscudo(selectSecundario.value) === indiceItem
          ) {
            selectSecundario.value = "";
          }
        }
      }

      if (typeof aoAlterarSelecao === "function") {
        aoAlterarSelecao({ input, item, index: indiceItem, containerId });
      }

      sincronizarEquipamentosCombate();
    });

    const textoPrincipal = document.createElement("span");
    textoPrincipal.innerHTML = linha1;
    const quebra = document.createElement("br");
    const textoSecundario = document.createElement("small");
    textoSecundario.textContent = linha2;
    const separador = document.createElement("hr");

    label.appendChild(input);
    label.appendChild(document.createTextNode(" "));
    label.appendChild(textoPrincipal);
    label.appendChild(quebra);
    label.appendChild(textoSecundario);
    div.appendChild(label);
    div.appendChild(separador);

    container.appendChild(div);
  });

  if (container.querySelector("input:checked"))
    sincronizarEquipamentosCombate();
}

function renderizarArmadurasEquipamento(listaArmaduras) {
  atualizarResumosArmaduras(listaArmaduras);
  const desValor =
    Number(
      document.getElementById("atrib_des")?.value ??
        document.getElementById("des")?.value,
    ) || 0;
  const modDexAtual = Math.floor((desValor - 10) / 2);
  renderizarListaEquipamento({
    containerId: "lista-armaduras-equipamento",
    itens: listaArmaduras,
    formatarItem: (armadura) =>
      formatarArmaduraEquipamento(armadura, modDexAtual),
    inputType: "checkbox",
    inputName: "equipamento-armadura",
    ariaLabel: "Selecionar armadura para equipamento",
    filtroItem: (armadura) => !!armadura?.armadura_nome?.trim(),
    maxSelecoes: 1,
    preservarSelecaoAtual: false,
    selecionadoPorPadrao: (_armadura, index) =>
      normalizarIndiceEquipamento(armaduraEquipadaIndice) === index,
    aoAlterarSelecao: ({ input, index }) => {
      equiparArmadura(input.checked ? index : null, {
        armaduras: listaArmaduras,
      });
    },
  });
}

function renderizarEscudosEquipamento(listaEscudos) {
  renderizarListaEquipamento({
    containerId: "lista-escudos-equipamento",
    itens: listaEscudos,
    formatarItem: formatarEscudoEquipamento,
    inputType: "checkbox",
    inputName: "equipamento-escudo",
    ariaLabel: "Selecionar escudo para equipamento",
    filtroItem: (escudo) =>
      escudo?.escudo_tipo === "Escudo" && !!escudo?.escudo_nome?.trim(),
    maxSelecoes: 1,
    indicePersistido: (_escudo, index) => index,
  });
}

function renderizarOutrosEquipamento(listaOutros) {
  const idsPocoesAtuais = new Set(
    (listaOutros || [])
      .filter(
        (outro) =>
          String(outro?.outro_tipo || "")
            .trim()
            .toLowerCase() === "pocao",
      )
      .map((outro) => outro.id),
  );
  idsPocoesDesequipadasManualmente.forEach((id) => {
    if (!idsPocoesAtuais.has(id)) idsPocoesDesequipadasManualmente.delete(id);
  });

  renderizarListaEquipamento({
    containerId: "lista-outros-equipamento",
    itens: listaOutros,
    formatarItem: formatarOutroEquipamento,
    inputType: "checkbox",
    inputName: "equipamento-outro",
    ariaLabel: "Selecionar outro item para equipamento",
    multiplo: true,
    filtroItem: (outro) => !!outro?.outro_nome?.trim(),
    selecionadoPorPadrao: (outro) => {
      const ehPocao =
        String(outro?.outro_tipo || "")
          .trim()
          .toLowerCase() === "pocao";
      return ehPocao && !idsPocoesDesequipadasManualmente.has(outro.id);
    },
    aoAlterarSelecao: ({ input, item }) => {
      const ehPocao =
        String(item?.outro_tipo || "")
          .trim()
          .toLowerCase() === "pocao";
      if (!ehPocao || !item?.id) return;

      if (input.checked) idsPocoesDesequipadasManualmente.delete(item.id);
      else idsPocoesDesequipadasManualmente.add(item.id);
    },
  });
}

function preencherCampo(id, valor) {
  const campo = document.getElementById(id);
  if (!campo) return;
  if ("value" in campo) campo.value = valor;
  else campo.textContent = valor;
}

function obterTextoCampoOuBloco(id) {
  const campo = document.getElementById(id);
  if (!campo) return "";
  if ("value" in campo) return campo.value?.trim() || "";
  return campo.textContent?.trim() || "";
}

function limparPrefixoPropriedade(texto) {
  return String(texto || "")
    .replace(/^Propriedade:\s*/i, "")
    .trim();
}

function resumirMunicaoNoTexto(texto) {
  return String(texto || "").replace(/Muni[^(,]*\([^)]*\)/i, "Munição");
}

function obterStatusMunicaoArma(arma) {
  if (!arma?.usaMunicao) return "";

  const itemMunicao =
    typeof buscarDadosMunicao === "function"
      ? buscarDadosMunicao(arma.arma_municao_id)
      : null;
  const nomeMunicao = itemMunicao?.municao_nome?.trim();
  const quantidadeMunicao = String(
    itemMunicao?.municao_quantidade ?? "",
  ).trim();

  if (!arma.arma_municao_id || !nomeMunicao) {
    return "SEM MUNIÇÃO";
  }

  return `Munição: ${quantidadeMunicao || "0"} ${nomeMunicao}`;
}

function montarTextoPropriedadeArma(arma, textoBase) {
  const textoSemPrefixo = limparPrefixoPropriedade(textoBase);
  const partes = limparTextoCombate(textoSemPrefixo)
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean)
    .filter((parte) => normalizarTextoComparacao(parte) !== "municao");

  return partes.join(", ");
}

function preencherMunicaoEquipada(slot, arma) {
  const linha = document.getElementById(`arma${slot}MunicaoLinha`);
  const select = document.getElementById(`arma${slot}MunicaoSelect`);
  if (!linha || !select) return;

  const usaMunicao = !!(arma?.usaMunicao || arma?.propriedades?.municao);
  if (!usaMunicao) {
    linha.classList.add("oculto");
    select.innerHTML = "";
    return;
  }

  linha.classList.remove("oculto");
  const valorAtual = arma?.arma_municao_id ? String(arma.arma_municao_id) : "";
  select.innerHTML = '<option value="">Sem Munição</option>';

  coletarMunicoes().forEach((municao) => {
    if (!municao.municao_nome || !municao.id) return;
    const option = document.createElement("option");
    option.value = municao.id;
    option.textContent = `${municao.municao_quantidade || "0"} ${municao.municao_nome}`;
    select.appendChild(option);
  });

  select.value = Array.from(select.options).some(
    (option) => option.value === valorAtual,
  )
    ? valorAtual
    : "";
}

function capitalizarTexto(texto) {
  const valor = String(texto || "").trim();
  return valor ? valor.charAt(0).toUpperCase() + valor.slice(1) : "";
}

function preencherPropriedadeEquipada(id, valor) {
  const campo = document.getElementById(id);
  if (!campo) return;

  const texto = limparTextoCombate(limparPrefixoPropriedade(valor));
  campo.classList.toggle("vazia", !texto);
  campo.innerHTML = texto
    ? `<span class="equipados-propriedade-rotulo">Propriedade:</span> ${texto}`
    : "";
}

function formatarBonusCalculado(valor) {
  return valor >= 0 ? `+${valor}` : String(valor);
}

function getModificadorAtributoBase(chave) {
  const valor = parseInt(document.getElementById(chave)?.value, 10) || 0;
  return Math.floor((valor - 10) / 2);
}

function atualizarSeletoresAtaqueEquipados() {
  const armas = coletarArmas();
  const armasSelecionadas = [1, 2].map((slot) => {
    const valorSlot = document.getElementById(`arma${slot}Nome`)?.value || "";
    if (!valorSlot || extrairIndiceSlotEscudo(valorSlot) !== null) return null;

    const indiceArma = parseInt(valorSlot, 10);
    return Number.isInteger(indiceArma) ? armas[indiceArma] || null : null;
  });

  atualizarSelectAtaqueArma(1, armasSelecionadas[0] || null);
  atualizarSelectAtaqueArma(2, armasSelecionadas[1] || null);

  [1, 2].forEach((indice) => {
    const selectAtaque = document.getElementById(`arma${indice}Ataque`);
    const valorSlot = document.getElementById(`arma${indice}Nome`)?.value || "";
    if (!selectAtaque) return;
    if (extrairIndiceSlotEscudo(valorSlot) !== null || !valorSlot) {
      selectAtaque.disabled = true;
      return;
    }

    const indiceArma = parseInt(valorSlot, 10);
    const arma = Number.isInteger(indiceArma) ? armas[indiceArma] : null;
    if (!arma) {
      selectAtaque.disabled = true;
      return;
    }

    selectAtaque.disabled =
      !obterConfiguracaoAtributoAtaqueArma(arma).podeEscolher;
  });
}

function obterContextoMaoPrincipalSelecionada(armas = coletarArmas()) {
  const chave = document.getElementById("arma1Nome")?.value || "";
  const arma = /^\d+$/.test(chave) ? armas[Number(chave)] : null;
  const item = arma ? criarItemCombatePrincipal(arma, chave) : null;
  const estadoPrincipal = typeof estadoCombate !== "undefined" ? estadoCombate.maoPrincipal : null;
  const modo = estadoPrincipal?.item?.chaveItem === chave
    ? estadoPrincipal.modo
    : item?.tipo === "duas_maos" ? "duas_maos" : "uma_mao";
  return { item, modo };
}

function obterIndicesArmasMarcadas() {
  return Array.from(
    document.querySelectorAll("#lista-armas-equipamento input:checked"),
  )
    .slice(0, 2)
    .map((input) => parseInt(input.dataset.index, 10))
    .filter((indice) => Number.isInteger(indice))
    .filter((indice) => !armaEstaArremessada(coletarArmas()[indice]));
}

function armaEstaArremessada(arma) {
  const instanciaId = String(arma?.instanciaId || "");
  if (!instanciaId || typeof estadoCombateIniciativa === "undefined") return false;
  return (estadoCombateIniciativa.armasArremessadas || []).some(
    (item) => String(item?.instanciaId || "") === instanciaId,
  );
}

function atualizarEstadoVisualArmasArremessadas() {
  document
    .querySelectorAll('#listaArmas .item-card[data-tipo="arma"]:not(#armaModelo)')
    .forEach((card) => {
      const arremessada = armaEstaArremessada({ instanciaId: card.dataset.instanciaId });
      const controles = card.querySelectorAll("input, select, textarea, button");
      card.classList.toggle("arma-arremessada", arremessada);
      card.setAttribute("aria-disabled", String(arremessada));

      if (arremessada) {
        controles.forEach((controle) => {
          if (controle.dataset.disabledAntesArremessada === undefined) {
            controle.dataset.disabledAntesArremessada = String(controle.disabled);
          }
          controle.disabled = true;
        });
        if (!card.querySelector(".arma-arremessada-status")) {
          const linhaTitulo = card.querySelector(".item-linha-1");
          if (!linhaTitulo) return;
          const estado = document.createElement("span");
          estado.className = "arma-arremessada-status";
          estado.textContent = "Arremessada";
          const toggle = linhaTitulo.querySelector(".item-toggle");
          linhaTitulo.insertBefore(estado, toggle || null);
        }
        return;
      }

      card.querySelector(".arma-arremessada-status")?.remove();
      controles.forEach((controle) => {
        const disabledOriginal = controle.dataset.disabledAntesArremessada;
        if (disabledOriginal === undefined) return;
        controle.disabled = disabledOriginal === "true";
        delete controle.dataset.disabledAntesArremessada;
      });
    });
}

function atualizarSelectNomeArmaEquipada(
  indiceSlot,
  armas = [],
  indiceSelecionado,
  escudos = [],
) {
  const select = document.getElementById(`arma${indiceSlot}Nome`);
  if (!select) return;

  // 🔥 limpa UMA vez só
  select.innerHTML = "";

  const placeholder =
    indiceSlot === 1 ? "Mão Principal" : "Mão Secundária / Escudo";

  // 🔹 opção vazia
  const opcaoVazia = document.createElement("option");
  opcaoVazia.value = "";
  opcaoVazia.textContent = placeholder;
  select.appendChild(opcaoVazia);

  // 🛡️ ESCUDOS (somente slot 2)
  if (indiceSlot === 2) {
    escudos.forEach((escudo, indiceEscudo) => {
      if (!ehEscudoEmpunhavel(escudo)) return;
      const nomeEscudo = (escudo?.nome || escudo?.escudo_nome || "").trim();
      if (!nomeEscudo) return;

      const option = document.createElement("option");
      option.value = criarValorSlotEscudo(indiceEscudo);
      option.dataset.nomeItem = nomeEscudo;
      const principalAtual = obterContextoMaoPrincipalSelecionada(armas);
      const resultado = podeEquiparNaSecundaria(principalAtual.item, principalAtual.modo, { tipo: "escudo", item: escudo, chaveItem: option.value });
      if (!resultado.valido && String(indiceSelecionado) !== option.value) return;
      if (!resultado.valido) {
        option.dataset.incompativel = "true";
        option.dataset.motivo = resultado.motivo;
      }

      const ca = (escudo?.ca || escudo?.escudo_ca || "+0").trim();

      option.textContent = resultado.valido ? `🛡️ ${nomeEscudo} ${ca}` : `⚠️ ${nomeEscudo} — incompatível`;
      select.appendChild(option);
    });
  }

  // ⚔️ ARMAS
  armas.forEach((arma, indice) => {
    const nome = String(arma?.nome ?? arma?.arma_nome ?? "").trim();
    if (!nome || armaEstaArremessada(arma)) return;

    const option = document.createElement("option");
    option.value = String(indice);
    option.dataset.nomeItem = nome;

    if (indiceSlot === 2) {
      const principalAtual = obterContextoMaoPrincipalSelecionada(armas);
      const resultado = podeEquiparNaSecundaria(principalAtual.item, principalAtual.modo, { tipo: "arma", item: arma, chaveItem: option.value });
      if (!resultado.valido && String(indiceSelecionado) !== option.value) return;
      if (!resultado.valido) {
        option.dataset.incompativel = "true";
        option.dataset.motivo = resultado.motivo;
      }
    }

    const icone = arma?.propriedades?.municao ? "🏹" : "⚔️";
    const naoProficiente = !personagemEhProficienteComArma(arma);
    const nomeComProf = naoProficiente ? `⚠️ ${nome}` : `${icone} ${nome}`;
    option.textContent = option.dataset.incompativel
      ? `⚠️ ${nome} — incompatível`
      : nomeComProf;

    select.appendChild(option);
  });

  // 🎯 seleção atual
  const valorSelecionado =
    indiceSelecionado !== null && indiceSelecionado !== undefined
      ? String(indiceSelecionado)
      : "";
  const existe = Array.from(select.options).some(
    (option) => option.value === valorSelecionado,
  );

  select.value = existe ? valorSelecionado : "";
}

function getNomeArmaSeguro(arma) {
  if (!arma) return "";

  // prioridade absoluta: padrão novo
  let nome = "";

  if (typeof arma.nome === "string") {
    nome = arma.nome.trim();
  }

  // fallback legado (UMA ÚNICA VEZ)
  if (!nome && typeof arma.arma_nome === "string") {
    nome = arma.arma_nome.trim();
  }

  // 🔥 padroniza permanentemente o objeto
  if (nome) {
    arma.nome = nome;
  }

  return nome;
}

function atualizarSelectNomeArmaduraEquipada(armaduras, indiceSelecionado) {
  const select = document.getElementById("armaduraNome");
  if (!select) return;

  const valorAtual = select.value;
  select.innerHTML = "";

  const opcaoVazia = document.createElement("option");
  opcaoVazia.value = "";
  opcaoVazia.textContent = "Sem Armadura";
  select.appendChild(opcaoVazia);

  (armaduras || []).forEach((armadura, indice) => {
    if (!armadura?.armadura_nome?.trim()) return;
    const option = document.createElement("option");
    option.value = String(indice);
    option.textContent = `👕 ${armadura.armadura_nome.trim()}`;
    select.appendChild(option);
  });

  const valorParaSetar =
    indiceSelecionado !== null && indiceSelecionado !== undefined
      ? String(indiceSelecionado)
      : Array.from(select.options).some((o) => o.value === valorAtual)
        ? valorAtual
        : "";
  select.value = Array.from(select.options).some(
    (o) => o.value === valorParaSetar,
  )
    ? valorParaSetar
    : "";
}

function sincronizarMarcacaoArmasPorSlots() {
  const slot1 = document.getElementById("arma1Nome")?.value || "";
  const slot2 = document.getElementById("arma2Nome")?.value || "";
  const indiceEscudoSelecionado = extrairIndiceSlotEscudo(slot2);
  const desejados = new Set(
    [slot1, slot2].filter(
      (valor) => valor && extrairIndiceSlotEscudo(valor) === null,
    ),
  );

  document
    .querySelectorAll("#lista-armas-equipamento input")
    .forEach((input) => {
      input.checked = desejados.has(input.dataset.index);
    });

  document
    .querySelectorAll("#lista-escudos-equipamento input")
    .forEach((input) => {
      input.checked =
        indiceEscudoSelecionado !== null &&
        Number(input.dataset.index) === indiceEscudoSelecionado;
    });
}

function liberarMaoSecundariaParaArmaDuasMaos(itemPrincipal, modoPrincipal) {
  const ocupaDuasMaos = itemPrincipal?.tipo === "duas_maos" || modoPrincipal === "duas_maos";
  if (!ocupaDuasMaos) return false;

  const selectPrincipal = document.getElementById("arma1Nome");
  const selectSecundario = document.getElementById("arma2Nome");
  if (selectSecundario) selectSecundario.value = "";
  const valorPrincipal = selectPrincipal?.value || "";

  document.querySelectorAll("#lista-armas-equipamento input").forEach((input) => {
    input.checked = !!valorPrincipal && input.dataset.index === valorPrincipal;
  });
  document.querySelectorAll("#lista-escudos-equipamento input").forEach((input) => {
    input.checked = false;
  });
  return true;
}

function atualizarBloqueioMaosEquipamento() {
  const armas = coletarArmas();
  const checkboxesArma = Array.from(
    document.querySelectorAll("#lista-armas-equipamento input"),
  );
  const checkboxesEscudo = Array.from(
    document.querySelectorAll("#lista-escudos-equipamento input"),
  );
  const principalValor = document.getElementById("arma1Nome")?.value || "";
  const principalIndice = parseInt(principalValor, 10);
  const itemPrincipal = estadoCombate.maoPrincipal.item;
  const modoPrincipal = estadoCombate.maoPrincipal.modo;
  const maosOcupadas =
    estadoCombate.maoPrincipal.modo === "duas_maos"
      ? 2
      : (estadoCombate.maoPrincipal.item ? 1 : 0) +
        (estadoCombate.maoSecundaria.item ? 1 : 0);
  const bloquearNovasSelecoes = maosOcupadas >= 2;

  checkboxesArma.forEach((input) => {
    const indice = parseInt(input.dataset.index, 10);
    const itemArma = Number.isInteger(indice) ? armas[indice] : null;
    const ePrincipal =
      Number.isInteger(principalIndice) && indice === principalIndice;
    const permitidoNaSecundaria = podeEquiparNaSecundaria(itemPrincipal, modoPrincipal, { tipo: "arma", item: itemArma, chaveItem: String(indice) }).valido;
    const desabilitarPorRegra =
      !!itemPrincipal && !ePrincipal && !permitidoNaSecundaria;
    input.disabled =
      desabilitarPorRegra || (bloquearNovasSelecoes && !input.checked);
  });

  checkboxesEscudo.forEach((input) => {
    const indice = Number.parseInt(input.dataset.index, 10);
    const escudo = coletarEscudos()[indice];
    const permitidoNaSecundaria = podeEquiparNaSecundaria(itemPrincipal, modoPrincipal, { tipo: "escudo", item: escudo, chaveItem: criarValorSlotEscudo(indice) }).valido;
    const desabilitarPorRegra = !!itemPrincipal && !permitidoNaSecundaria;
    input.disabled =
      desabilitarPorRegra || (bloquearNovasSelecoes && !input.checked);
  });
}

function obterTipoItemSecundarioArma(arma) {
  if (!arma) return null;

  const propriedades = arma.propriedades || {};
  if (propriedades.leve) return "leve";
  if (propriedades.duas_maos) return "duas_maos";
  if (propriedades.versatil) return "versatil";
  return "uma_mao";
}

function ehEscudoEmpunhavel(escudo) {
  return (
    String(escudo?.escudo_tipo ?? "").trim() === "Escudo" &&
    !!String(escudo?.escudo_nome || escudo?.nome || "").trim()
  );
}

function obterEscudoEquipadoPorValor(valor, escudos = []) {
  const indice = extrairIndiceSlotEscudo(valor);
  if (indice === null) return null;
  const escudo = escudos[indice];
  return ehEscudoEmpunhavel(escudo) ? escudo : null;
}

function possuiTalentoAmbidestro() {
  const nomes = [];
  const categorias =
    typeof talentosEstruturados === "object" && talentosEstruturados
      ? Object.values(talentosEstruturados)
      : [];
  categorias.forEach((itens) => {
    if (!Array.isArray(itens)) return;
    itens.forEach((item) => {
      if (item && typeof item === "object" && item.dualWielderFeat === true) nomes.push("dualwielderfeat");
      if (typeof item === "string") nomes.push(item);
      else if (typeof item?.nome === "string") nomes.push(item.nome);
    });
  });
  ["talentoClasse", "talentoOutro"].forEach((id) => {
    nomes.push(...(document.getElementById(id)?.value || "").split(","));
  });
  return nomes.some((nome) => {
    const normalizado = String(nome)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();
    return normalizado === "ambidestro" || normalizado === "dual wielder" || normalizado === "dualwielderfeat";
  });
}

function podeEquiparNaSecundaria(itemPrincipal, modo) {
  const equipamentoSecundario = arguments[2] || null;
  if (typeof RegrasCombate === "undefined" || typeof RegrasCombate.avaliarEquipamentoMaoSecundaria !== "function") return { valido: true, motivo: "" };
  return RegrasCombate.avaliarEquipamentoMaoSecundaria({
    armaPrincipal: itemPrincipal,
    modoMaoPrincipal: modo,
    equipamentoSecundario,
  });
}

function avaliarSelecaoSecundaria(valor, itemPrincipal, modo, armas = coletarArmas(), escudos = coletarEscudos()) {
  if (!valor) return { valido: true, motivo: "" };
  const indiceEscudo = extrairIndiceSlotEscudo(valor);
  if (indiceEscudo !== null) {
    const escudo = obterEscudoEquipadoPorValor(valor, escudos);
    return escudo
      ? podeEquiparNaSecundaria(itemPrincipal, modo, { tipo: "escudo", item: escudo, chaveItem: valor })
      : { valido: false, motivo: "O escudo selecionado não existe mais no inventário." };
  }
  const indice = Number.parseInt(valor, 10);
  const arma = Number.isInteger(indice) ? armas[indice] : null;
  return arma
    ? podeEquiparNaSecundaria(itemPrincipal, modo, { tipo: "arma", item: arma, chaveItem: String(indice) })
    : { valido: false, motivo: "A arma selecionada não existe mais no inventário." };
}

function atualizarAvisoIncompatibilidadeSecundaria(resultado = { valido: true }) {
  const aviso = document.getElementById("arma2Incompatibilidade");
  if (!aviso) return;
  const mostrar = !resultado?.valido;
  aviso.hidden = !mostrar;
  aviso.textContent = mostrar
    ? `Equipamento secundário incompatível: ${resultado.motivo} Escolha outra opção ou “Mão vazia” para corrigir.`
    : "";
}

function obterTipoItemSecundarioPorValor(valor, armas, escudos = []) {
  if (!valor) return null;
  const indiceEscudo = extrairIndiceSlotEscudo(valor);
  if (indiceEscudo !== null) {
    return obterEscudoEquipadoPorValor(valor, escudos) ? "escudo" : null;
  }

  const indiceArma = parseInt(valor, 10);
  const arma = Number.isInteger(indiceArma) ? armas[indiceArma] : null;
  return obterTipoItemSecundarioArma(arma);
}

function valorSecundarioEhValido(
  valor,
  itemPrincipal,
  modo,
  armas,
  escudos = [],
) {
  if (!valor) return true;
  return avaliarSelecaoSecundaria(valor, itemPrincipal, modo, armas, escudos).valido;
}

function limparSelecaoSecundariaEquipamento(indicePrincipal = null) {
  document
    .querySelectorAll("#lista-escudos-equipamento input")
    .forEach((input) => {
      input.checked = false;
    });

  document
    .querySelectorAll("#lista-armas-equipamento input")
    .forEach((input) => {
      const indice = parseInt(input.dataset.index, 10);
      input.checked =
        Number.isInteger(indicePrincipal) && indice === indicePrincipal;
    });

  const selectSecundario = document.getElementById("arma2Nome");
  if (selectSecundario) selectSecundario.value = "";
}

function criarItemCombatePrincipal(arma, chaveItem) {
  if (!arma || !chaveItem) return null;

  const propriedades = arma.propriedades || {};
  let tipo = "uma_mao";
  if (propriedades.duas_maos) tipo = "duas_maos";
  else if (propriedades.versatil) tipo = "versatil";
  else if (propriedades.leve) tipo = "leve";

  let modo = "uma_mao";
  if (tipo === "duas_maos") {
    modo = "duas_maos";
  } else if (tipo === "versatil") {
    const manterModoAtual =
      estadoCombate.maoPrincipal?.item?.chaveItem === chaveItem;
    modo =
      manterModoAtual && estadoCombate.maoPrincipal?.modo === "duas_maos"
        ? "duas_maos"
        : "uma_mao";
  }

  return {
    chaveItem,
    nome: getNomeArmaSeguro(arma),
    tipo,
    versatil: tipo === "versatil",
    propriedades,
    descricaoEspecial: arma.descricaoEspecial || arma.descricao_especial || "",
  };
}

function atualizarEstadoCombate(armas, escudos) {
  const valorPrincipal = document.getElementById("arma1Nome")?.value || "";
  const valorSecundario = document.getElementById("arma2Nome")?.value || "";
  const indicePrincipal = parseInt(valorPrincipal, 10);
  const indiceEscudoSecundario = extrairIndiceSlotEscudo(valorSecundario);
  const indiceArmaSecundaria = parseInt(valorSecundario, 10);
  const itemPrincipal = Number.isInteger(indicePrincipal)
    ? criarItemCombatePrincipal(armas[indicePrincipal] || null, valorPrincipal)
    : null;

  let itemSecundario = null;
  if (
    !itemPrincipal ||
    (itemPrincipal.tipo !== "duas_maos" &&
      estadoCombate.maoPrincipal.modo !== "duas_maos")
  ) {
    if (indiceEscudoSecundario !== null) {
      const escudoSecundario = obterEscudoEquipadoPorValor(
        valorSecundario,
        escudos,
      );
      if (escudoSecundario) {
        itemSecundario = {
          tipo: "escudo",
          item: escudoSecundario,
        };
      }
    } else if (Number.isInteger(indiceArmaSecundaria)) {
      itemSecundario = {
        tipo: obterTipoItemSecundarioArma(armas[indiceArmaSecundaria] || null),
        item: armas[indiceArmaSecundaria] || null,
      };
    }
  }

  estadoCombate = {
    maoPrincipal: {
      item: itemPrincipal,
      modo: itemPrincipal
        ? itemPrincipal.tipo === "duas_maos"
          ? "duas_maos"
          : itemPrincipal.versatil
            ? estadoCombate.maoPrincipal?.item?.chaveItem === valorPrincipal
              ? estadoCombate.maoPrincipal.modo
              : "uma_mao"
            : "uma_mao"
        : "vazio",
    },
    maoSecundaria: {
      item: itemSecundario,
      ativa:
        !!itemPrincipal &&
        !(
          itemPrincipal.tipo === "duas_maos" ||
          (itemPrincipal.versatil &&
            estadoCombate.maoPrincipal?.item?.chaveItem === valorPrincipal &&
            estadoCombate.maoPrincipal.modo === "duas_maos")
        ),
    },
  };

  if (itemPrincipal?.tipo === "duas_maos") {
    estadoCombate.maoPrincipal.modo = "duas_maos";
    estadoCombate.maoSecundaria.item = null;
    estadoCombate.maoSecundaria.ativa = false;
  }

  if (
    itemPrincipal?.tipo === "versatil" &&
    estadoCombate.maoPrincipal.modo === "duas_maos"
  ) {
    estadoCombate.maoSecundaria.item = null;
    estadoCombate.maoSecundaria.ativa = false;
  }

  if (!itemPrincipal) {
    estadoCombate.maoSecundaria.ativa = true;
  }
}

function atualizarUIEmpunhadura(armas, escudos) {
  const botaoPrincipal = document.getElementById("arma1Empunhadura");
  const botaoSecundario = document.getElementById("arma2Empunhadura");
  const linhaSecundaria = document
    .getElementById("arma2Nome")
    ?.closest(".equipados-armas-item");
  const selectSecundario = document.getElementById("arma2Nome");
  const ataqueSecundario = document.getElementById("arma2Ataque");
  const principal = estadoCombate.maoPrincipal.item;
  const secundariaAtiva = !principal || estadoCombate.maoSecundaria.ativa;
  let secundariaItem = estadoCombate.maoSecundaria.item;
  if (!principal && !secundariaItem && selectSecundario?.value) {
    const indiceEscudo = extrairIndiceSlotEscudo(selectSecundario.value);
    if (indiceEscudo !== null) {
      const escudo = obterEscudoEquipadoPorValor(selectSecundario.value, escudos);
      if (escudo) secundariaItem = { tipo: "escudo", item: escudo };
    } else {
      const indice = Number.parseInt(selectSecundario.value, 10);
      const arma = Number.isInteger(indice) ? armas[indice] : null;
      if (arma) {
        secundariaItem = {
          tipo: obterTipoItemSecundarioArma(arma),
          item: arma,
        };
      }
    }
    estadoCombate.maoSecundaria.item = secundariaItem;
    estadoCombate.maoSecundaria.ativa = true;
  }
  const indiceArmaPrincipal = Number.parseInt(principal?.chaveItem, 10);
  const armaPrincipal = Number.isInteger(indiceArmaPrincipal)
    ? armas[indiceArmaPrincipal]
    : null;
  const obterIdCatalogoArma = (indice) => {
    if (!Number.isInteger(indice)) return "";
    const cards = document.querySelectorAll(
      '.item-card[data-tipo="arma"]:not(#armaModelo)',
    );
    return cards[indice]?.dataset.catalogoArmaId || "";
  };
  const iconesCombate = window.FichaDnDCombateIcons;

  if (botaoPrincipal) {
    const indicadorVersatil = principal?.versatil
      ? estadoCombate.maoPrincipal.modo === "duas_maos"
        ? "✊"
        : "👏"
      : "";
    if (iconesCombate) {
      iconesCombate.atualizarIconeMao(
        botaoPrincipal,
        principal ? "arma" : "livre",
        obterIdCatalogoArma(indiceArmaPrincipal) ||
          iconesCombate.obterIdCatalogo(armaPrincipal),
        armaPrincipal,
      );
    } else {
      botaoPrincipal.textContent = principal ? "✊" : "🤚";
    }
    botaoPrincipal.dataset.indicador = indicadorVersatil;
    botaoPrincipal.classList.toggle("clicavel", !!principal);
    botaoPrincipal.disabled = false;
    botaoPrincipal.title = !principal
      ? "Mão principal livre"
      : principal?.versatil
        ? "Ações da empunhadura da arma versátil"
        : "Ações da mão principal";
  }

  if (botaoSecundario) {
    const tipoIconeSecundario =
      secundariaItem?.tipo === "escudo"
        ? "escudo"
        : secundariaItem
          ? "arma"
          : secundariaAtiva
            ? "livre"
            : "ocupada";
    if (iconesCombate) {
      iconesCombate.atualizarIconeMao(
        botaoSecundario,
        tipoIconeSecundario,
        tipoIconeSecundario === "arma"
          ? obterIdCatalogoArma(Number.parseInt(selectSecundario?.value, 10)) ||
              iconesCombate.obterIdCatalogo(secundariaItem?.item)
          : iconesCombate.obterIdCatalogo(secundariaItem?.item),
        secundariaItem?.item || null,
      );
    } else {
      botaoSecundario.textContent = secundariaItem
        ? secundariaItem.tipo === "escudo"
          ? "🛡️"
          : "✊"
        : "🤚";
    }
    botaoSecundario.classList.toggle("clicavel", !!secundariaItem);
    botaoSecundario.disabled = false;
    botaoSecundario.title = !secundariaItem
      ? !secundariaAtiva
        ? "Mão secundária livre por causa de empunhadura com duas mãos"
        : "Mão secundária livre"
      : "Ações da mão secundária";
  }

  if (linhaSecundaria) {
    linhaSecundaria.classList.toggle("secundaria-bloqueada", !secundariaAtiva);
  }

  if (selectSecundario) {
    Array.from(selectSecundario.options).forEach((option) => {
      if (!option.value) {
        option.disabled = false;
        return;
      }
      const permitido = valorSecundarioEhValido(option.value, principal, estadoCombate.maoPrincipal.modo, armas, escudos);
      option.disabled = !permitido;
    });
  }

  if (ataqueSecundario) {
    ataqueSecundario.disabled = ataqueSecundario.disabled || !secundariaAtiva;
  }

  reposicionarMenuEmpunhadura();
  // Atualiza também os rótulos visuais da Combat 2.0 quando muda a empunhadura.
  window.FichaDnDCombateLayoutV2?.atualizar();
}

function obterMenuEmpunhadura() {
  return document.getElementById("empunhaduraMenu");
}

function fecharMenuEmpunhadura() {
  const menu = obterMenuEmpunhadura();
  if (!menu) return;
  if (menu.classList.contains("oculto")) return;

  menu.classList.add("oculto");
  menu.innerHTML = "";
  menu.setAttribute("aria-hidden", "true");
  menu.style.top = "";
  menu.style.left = "";
  estadoMenuEmpunhadura.slot = null;
  estadoMenuEmpunhadura.ancoraId = null;
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function reposicionarMenuEmpunhadura() {
  const menu = obterMenuEmpunhadura();
  if (
    !menu ||
    menu.classList.contains("oculto") ||
    !estadoMenuEmpunhadura.ancoraId
  )
    return;

  const ancora = document.getElementById(estadoMenuEmpunhadura.ancoraId);
  if (!ancora) {
    fecharMenuEmpunhadura();
    return;
  }

  const rect = ancora.getBoundingClientRect();
  menu.style.top = `${Math.max(8, rect.top - 38)}px`;
  menu.style.left = `${rect.left - 2}px`;
}

function criarBotaoAcaoEmpunhadura(rotulo, titulo, onClick) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "empunhadura-menu-botao";
  botao.textContent = rotulo;
  botao.title = titulo;
  botao.setAttribute("aria-label", titulo);
  botao.addEventListener("click", (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    botao.blur();
    onClick();
    fecharMenuEmpunhadura();
  });
  return botao;
}

function obterConfiguracaoEmpunhaduraSlot(indiceSlot, armas) {
  const valorSelecionado =
    document.getElementById(`arma${indiceSlot}Nome`)?.value || "";
  if (!valorSelecionado) return null;

  if (indiceSlot === 1) {
    const principal = estadoCombate.maoPrincipal.item;
    if (!principal) return null;

    return {
      indiceSlot,
      ocupado: true,
      versatil: !!principal.versatil,
      emDuasMaos: estadoCombate.maoPrincipal.modo === "duas_maos",
    };
  }

  if (!estadoCombate.maoSecundaria.item) return null;

  const indiceEscudo = extrairIndiceSlotEscudo(valorSelecionado);
  if (indiceEscudo !== null) {
    return {
      indiceSlot,
      ocupado: true,
      versatil: false,
      emDuasMaos: false,
    };
  }

  const indiceArma = parseInt(valorSelecionado, 10);
  const arma = Number.isInteger(indiceArma) ? armas[indiceArma] : null;
  return {
    indiceSlot,
    ocupado: !!arma,
    versatil: !!arma?.propriedades?.versatil,
    emDuasMaos: false,
  };
}

function abrirMenuEmpunhadura(indiceSlot) {
  const armas = coletarArmas();
  const configuracao = obterConfiguracaoEmpunhaduraSlot(indiceSlot, armas);
  if (!configuracao?.ocupado) {
    fecharMenuEmpunhadura();
    return;
  }

  const menu = obterMenuEmpunhadura();
  const ancora = document.getElementById(`arma${indiceSlot}Empunhadura`);
  if (!menu || !ancora) return;

  if (
    !menu.classList.contains("oculto") &&
    estadoMenuEmpunhadura.slot === indiceSlot
  ) {
    fecharMenuEmpunhadura();
    return;
  }

  menu.innerHTML = "";
  menu.appendChild(
    criarBotaoAcaoEmpunhadura(
      "Desequipar",
      `Desequipar item da mão ${indiceSlot === 1 ? "principal" : "secundária"}`,
      () => {
        desequiparArmaSlot(indiceSlot);
        atualizarSubAbaArmas();
      },
    ),
  );

  menu.classList.remove("oculto");
  menu.setAttribute("aria-hidden", "false");
  estadoMenuEmpunhadura.slot = indiceSlot;
  estadoMenuEmpunhadura.ancoraId = ancora.id;
  reposicionarMenuEmpunhadura();
}

function alternarModoEmpunhaduraVersatil(modo) {
  const principal = estadoCombate.maoPrincipal.item;
  if (!principal?.versatil) return;

  estadoCombate.maoPrincipal.modo =
    modo === "duas_maos" ? "duas_maos" : "uma_mao";
  sincronizarMarcacaoArmasPorSlots();
  sincronizarEquipamentosCombate();
}

function lidarSelecaoArmaEquipada(indiceSlot) {
  const atual = document.getElementById(`arma${indiceSlot}Nome`);
  const outro = document.getElementById(`arma${indiceSlot === 1 ? 2 : 1}Nome`);
  if (!atual) return;

  const indiceEscudoAtual = extrairIndiceSlotEscudo(atual.value);

  if (
    atual.value &&
    indiceEscudoAtual === null &&
    outro &&
    atual.value === outro.value
  ) {
    outro.value = "";
  }

  const checkboxesEscudo = document.querySelectorAll(
    "#lista-escudos-equipamento input",
  );
  if (indiceSlot === 2) {
    const indiceEscudo = extrairIndiceSlotEscudo(atual.value);
    checkboxesEscudo.forEach((input) => {
      input.checked =
        indiceEscudo !== null && Number(input.dataset.index) === indiceEscudo;
    });
  }

  sincronizarMarcacaoArmasPorSlots();
  sincronizarEquipamentosCombate();
}

function desequiparArmaSlot(indiceSlot) {
  const select = document.getElementById(`arma${indiceSlot}Nome`);
  if (select) select.value = "";

  if (indiceSlot === 2) {
    document
      .querySelectorAll("#lista-escudos-equipamento input")
      .forEach((input) => {
        input.checked = false;
      });
  }

  sincronizarMarcacaoArmasPorSlots();
  sincronizarEquipamentosCombate();
}

function obterSelecaoArmaEquipada(indiceSlot) {
  const select = document.getElementById(`arma${indiceSlot}Nome`);
  if (!select) return { indice: "", nome: "" };

  const indice = select.value || "";
  const opcaoSelecionada =
    indice !== "" ? select.options[select.selectedIndex] : null;
  const nome =
    opcaoSelecionada?.dataset.nomeItem || opcaoSelecionada?.text || "";
  return { indice, nome };
}

function normalizarNomeEquipadoSalvo(valor) {
  return String(valor || "")
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .trim()
    .replace(/\s+/g, " ");
}

function nomesEquipadosCoincidem(nomeSalvo, nomeItem) {
  const nomeSalvoNormalizado = normalizarNomeEquipadoSalvo(nomeSalvo);
  const nomeItemNormalizado = normalizarNomeEquipadoSalvo(nomeItem);
  if (!nomeSalvoNormalizado || !nomeItemNormalizado) return false;
  return (
    nomeSalvoNormalizado === nomeItemNormalizado ||
    nomeSalvoNormalizado.startsWith(`${nomeItemNormalizado} `)
  );
}

function resolverIndiceArmaSalva(dados, indiceSlot, armas, escudos = []) {
  const chaveIndice = `arma${indiceSlot}EquipadaIndice`;
  const chaveNome = `arma${indiceSlot}Nome`;
  const valorIndiceBruto = dados[chaveIndice];

  if (indiceSlot === 2) {
    const indiceEscudo = extrairIndiceSlotEscudo(valorIndiceBruto);
    if (indiceEscudo !== null && ehEscudoEmpunhavel(escudos[indiceEscudo])) {
      return criarValorSlotEscudo(indiceEscudo);
    }
  }

  const valorIndice = parseInt(valorIndiceBruto, 10);

  // 🔹 valida índice diretamente
  if (
    Number.isInteger(valorIndice) &&
    armas[valorIndice] &&
    getNomeArmaSeguro(armas[valorIndice])
  ) {
    return valorIndice;
  }

  // 🔹 fallback por nome
  const nomeSalvo = String(dados[chaveNome] ?? "").trim();
  if (!nomeSalvo) return null;

  if (indiceSlot === 2) {
    const indiceEscudoPorNome = escudos.findIndex(
      (escudo) =>
        ehEscudoEmpunhavel(escudo) &&
        nomesEquipadosCoincidem(nomeSalvo, escudo.escudo_nome || escudo.nome),
    );

    if (indiceEscudoPorNome >= 0) {
      return criarValorSlotEscudo(indiceEscudoPorNome);
    }
  }

  const indicePorNome = armas.findIndex((arma) =>
    nomesEquipadosCoincidem(nomeSalvo, getNomeArmaSeguro(arma)),
  );

  return indicePorNome >= 0 ? indicePorNome : null;
}

function aplicarEstiloProficienciaCampos(ids, proficiente) {
  ids.forEach((id) => {
    const campo = document.getElementById(id);
    if (!campo) return;
    campo.classList.toggle(
      "equipados-nao-proficiente",
      proficiente === false && !!campo.value,
    );
  });
}

function normalizarBonusCA(valor) {
  const numero = parseInt(String(valor || "").replace(/[^\d-]/g, ""), 10) || 0;
  return numero;
}

function obterPocoesEquipadas(outrosSelecionados) {
  return (outrosSelecionados || [])
    .map((outro) => {
      const tipo = String(outro.outro_tipo || "")
        .trim()
        .toLowerCase();
      const nome = String(outro.outro_nome || "").trim();
      const quantidade = Math.max(0, parseInt(outro.outro_quantidade, 10) || 0);
      if (tipo !== "pocao" || !nome || quantidade <= 0) return null;
      return {
        id: outro.id,
        nome,
        quantidade,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

function consumirPocaoEquipada(idOutro) {
  const item = [
    ...document.querySelectorAll('#listaOutros .item-card[data-tipo="outro"]'),
  ].find((card) => card.dataset.id === idOutro);
  if (!item) return;

  const campoNome = item.querySelector('[data-campo="outro_nome"]');
  const campoQuantidade = item.querySelector('[data-campo="outro_quantidade"]');
  const campoDescricao = item.querySelector('[data-campo="outro_descricao"]');
  const nome = campoNome?.value?.trim() || "Poção";
  const quantidadeAtual = Math.max(
    0,
    parseInt(campoQuantidade?.value, 10) || 0,
  );
  const descricao = campoDescricao?.value?.trim() || "Sem descrição.";

  if (quantidadeAtual <= 0) return;
  const mensagem = [
    `${nome}`,
    `${quantidadeAtual}`,
    ` ${descricao}`,
    "",
    "Deseja consumir esta poção?",
  ].join("\n");
  if (!confirm(mensagem)) return;

  if (campoQuantidade) {
    campoQuantidade.value = String(Math.max(0, quantidadeAtual - 1));
  }

  adicionarRegistroHistoricoCombate("Poção", nome, "🧪");
  atualizarPesoAtualInventario();
  atualizarListaArmasEquipamento();
  sincronizarEquipamentosCombate();
}

function atualizarListaPocoesEquipadas(outrosSelecionados) {
  const container = document.getElementById("listaPocoesEquipadas");
  if (!container) return;

  const pocoes = obterPocoesEquipadas(outrosSelecionados);
  container.replaceChildren();

  if (!pocoes.length) {
    const vazio = document.createElement("div");
    vazio.className = "pocao-equipada-vazia";
    vazio.textContent = "Nenhuma poção equipada.";
    container.appendChild(vazio);
    return;
  }

  pocoes.forEach((pocao) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "pocao-equipada-item";
    botao.textContent = `${pocao.quantidade} x ${pocao.nome}`;
    botao.title = "Consumir poção";
    botao.setAttribute("aria-label", `Consumir poção ${pocao.nome}`);
    botao.addEventListener("click", () => consumirPocaoEquipada(pocao.id));
    container.appendChild(botao);
  });
}
// ========================= FIM EQUIPAMENTOS COMBATE =========================
function sincronizarEquipamentosCombate() {
  normalizarTodasArmas();
  const armas = coletarArmas();
  const armaduras = coletarArmaduras();
  const escudos = coletarEscudos();
  const outros = coletarOutros();

  const indicesMarcados = obterIndicesArmasMarcadas();
  const slot1Atual = document.getElementById("arma1Nome")?.value || "";
  const slot2Atual = document.getElementById("arma2Nome")?.value || "";
  const indiceEscudoSlot2 = extrairIndiceSlotEscudo(slot2Atual);
  const escudoSelecionadoInput = document.querySelector(
    "#lista-escudos-equipamento input:checked",
  );
  const indiceEscudoCheckbox = escudoSelecionadoInput
    ? parseInt(escudoSelecionadoInput.dataset.index, 10)
    : null;
  const indiceEscudoAtivo = Number.isInteger(indiceEscudoSlot2)
    ? indiceEscudoSlot2
    : indiceEscudoCheckbox;

  if (Number.isInteger(indiceEscudoAtivo)) {
    document
      .querySelectorAll("#lista-escudos-equipamento input")
      .forEach((input) => {
        input.checked = Number(input.dataset.index) === indiceEscudoAtivo;
      });
  } else {
    document
      .querySelectorAll("#lista-escudos-equipamento input")
      .forEach((input) => {
        input.checked = false;
      });
  }

  const slotsValidos = [slot1Atual, slot2Atual].map((valor) => {
    const indiceEscudo = extrairIndiceSlotEscudo(valor);
    if (indiceEscudo !== null) return obterEscudoEquipadoPorValor(valor, escudos) ? criarValorSlotEscudo(indiceEscudo) : null;
    const indice = parseInt(valor, 10);
    return Number.isInteger(indice) && armas[indice]
      ? indice
      : null;
  });
  const faltantes = indicesMarcados.filter(
    (indice) => !slotsValidos.includes(indice),
  );
  const indicesEquipados = slotsValidos.map(
    (indice) => indice ?? faltantes.shift() ?? null,
  );
  const valorSlot1Selecionado = Number.isInteger(indicesEquipados[0])
    ? String(indicesEquipados[0])
    : "";
  const indicePrincipal = Number.isInteger(indicesEquipados[0])
    ? indicesEquipados[0]
    : null;
  const itemPrincipal = Number.isInteger(indicePrincipal)
    ? criarItemCombatePrincipal(
        armas[indicePrincipal] || null,
        valorSlot1Selecionado,
      )
    : null;
  const modoPrincipal =
    itemPrincipal?.tipo === "duas_maos"
      ? "duas_maos"
      : itemPrincipal?.versatil &&
          estadoCombate.maoPrincipal?.item?.chaveItem === valorSlot1Selecionado
        ? estadoCombate.maoPrincipal.modo
        : itemPrincipal
          ? "uma_mao"
          : "vazio";

  let valorSlot2Selecionado = Number.isInteger(indiceEscudoAtivo)
    ? criarValorSlotEscudo(indiceEscudoAtivo)
    : Number.isInteger(indicesEquipados[1])
      ? String(indicesEquipados[1])
      : "";

  const principalOcupaDuasMaos = itemPrincipal?.tipo === "duas_maos" || modoPrincipal === "duas_maos";
  if (principalOcupaDuasMaos) valorSlot2Selecionado = "";

  const avaliacaoSecundaria = avaliarSelecaoSecundaria(valorSlot2Selecionado, itemPrincipal, modoPrincipal, armas, escudos);

  atualizarSelectNomeArmaEquipada(1, armas, indicePrincipal, []);
  atualizarSelectNomeArmaEquipada(2, armas, valorSlot2Selecionado, escudos);
  liberarMaoSecundariaParaArmaDuasMaos(itemPrincipal, modoPrincipal);
  atualizarAvisoIncompatibilidadeSecundaria(avaliacaoSecundaria);

  const armasSelecionadas = [
    Number.isInteger(indicePrincipal) ? armas[indicePrincipal] : null,
    Number.isInteger(parseInt(valorSlot2Selecionado, 10)) &&
    extrairIndiceSlotEscudo(valorSlot2Selecionado) === null
      ? armas[parseInt(valorSlot2Selecionado, 10)] || null
      : null,
  ];

  [1, 2].forEach((indice) => {
    const arma = armasSelecionadas[indice - 1];
    const valorSlot = document.getElementById(`arma${indice}Nome`)?.value || "";
    const indiceEscudoSelecionado = extrairIndiceSlotEscudo(valorSlot);
    const escudoSelecionado =
      indice === 2 && indiceEscudoSelecionado !== null
        ? obterEscudoEquipadoPorValor(valorSlot, escudos)
        : null;
    const usandoEscudo = !!escudoSelecionado;
    const textoPropriedade = arma
      ? montarTextoPropriedadeArma(
          arma,
          resumirMunicaoNoTexto(obterResumoPropriedadesArma(arma, false)),
        )
      : "";
    preencherCampo(
      `arma${indice}Dano`,
      usandoEscudo
        ? ""
        : [obterTextoDanoArma(arma), arma?.arma_tipo_dano?.trim() || ""]
            .filter(Boolean)
            .join(" "),
    );
    preencherMunicaoEquipada(indice, usandoEscudo ? null : arma);
    aplicarEstiloProficienciaCampos(
      [`arma${indice}Nome`, `arma${indice}Ataque`, `arma${indice}Dano`],
      usandoEscudo
        ? formatarEscudoEquipamento(escudoSelecionado).proficiente
        : arma
          ? formatarArma(arma).proficiente
          : null,
    );
    const selectAtaque = document.getElementById(`arma${indice}Ataque`);
    if (selectAtaque && usandoEscudo) {
      selectAtaque.value = "for";
    }
    if (selectAtaque) {
      selectAtaque.disabled = usandoEscudo || !arma;
    }
  });

  atualizarSeletoresAtaqueEquipados();

  const armaduraSelecionadaInput = document.querySelector(
    "#lista-armaduras-equipamento input:checked",
  );
  const indiceCheckbox = armaduraSelecionadaInput
    ? normalizarIndiceEquipamento(armaduraSelecionadaInput.dataset.index)
    : null;
  const indice =
    indiceCheckbox ?? normalizarIndiceEquipamento(armaduraEquipadaIndice);

  equiparArmadura(indice, { armaduras });

  const valorSlot2Atual = document.getElementById("arma2Nome")?.value || "";
  const escudoPainel = obterEscudoEquipadoPorValor(valorSlot2Atual, escudos);
  preencherCampo("escudoNome", escudoPainel?.escudo_nome?.trim() || "");
  preencherCampo("escudoCA", escudoPainel?.escudo_ca?.trim() || "");
  aplicarEstiloProficienciaCampos(
    ["escudoNome", "escudoCA"],
    escudoPainel ? formatarEscudoEquipamento(escudoPainel).proficiente : null,
  );

  const outrosSelecionados = Array.from(
    document.querySelectorAll("#lista-outros-equipamento input:checked"),
  )
    .map((input) => outros[parseInt(input.dataset.index, 10)])
    .filter(Boolean);

  const tiposOutros = outrosSelecionados.map((outro) => {
    const nome = outro.outro_nome?.trim() || "Item";
    const quantidade = Math.max(1, parseInt(outro.outro_quantidade, 10) || 1);
    return quantidade > 1 ? `${nome} x${quantidade}` : nome;
  });
  const bonusOutros = outrosSelecionados.reduce(
    (soma, outro) => soma + normalizarBonusCA(outro.outro_ca),
    0,
  );
  const bonusVestimentasEquipadas = escudos
    .filter(
      (item) =>
        item.escudo_tipo === "Vestuario" && item.escudo_equipado === "true",
    )
    .reduce((soma, item) => soma + normalizarBonusCA(item.escudo_ca), 0);

  preencherCampo("outroEquipadoTipo", tiposOutros.join(", "));
  const bonusCAAdicional = bonusOutros + bonusVestimentasEquipadas;
  preencherCampo(
    "outroEquipadoCA",
    bonusCAAdicional ? `+${bonusCAAdicional}` : "",
  );
  atualizarListaPocoesEquipadas(outrosSelecionados);

  ["armaduraCA", "outroEquipadoCA", "escudoCA"].forEach(aplicarFormatoCA);
  atualizarClasseArmaduraEquipada();
  atualizarSubAbaArmas();
  atualizarEstadoCombate(armas, escudos);
  atualizarUIEmpunhadura(armas, escudos);
  atualizarBloqueioMaosEquipamento();
  if (typeof atualizarResumosArmas === "function") atualizarResumosArmas(armas);
  if (typeof atualizarResumosEscudos === "function")
    atualizarResumosEscudos();
  if (typeof atualizarInterfaceRecursosTurno === "function") atualizarInterfaceRecursosTurno();
}

// atualiza o "P" de proficiência quando o tipo de arma muda, verificando os checkboxes de proficiência
function atualizarProficienciaCard(card) {
  const selectTipo = card.querySelector('[data-campo="arma_tipo"]');
  const divP = card.querySelector(".item-proficiencia");

  if (!selectTipo || !divP) return;

  const temProficiencia = getTemProficienciaArma(
    selectTipo.value,
    card.dataset.catalogoArmaId,
    card.querySelector('[data-campo="nome"]')?.value,
  );

  divP.classList.toggle("ativo", temProficiencia);
  divP.classList.toggle("nao", !temProficiencia);
}

function inicializarEventosArma(card) {
  if (!card.dataset.instanciaId) {
    card.dataset.instanciaId = String(card._dadosOriginais?.instanciaId || globalThis.crypto?.randomUUID?.() || gerarId());
  }
  // ==========================================
  // 1. LÓGICA DE REMOVER A ARMA
  // ==========================================
  const btnRemover = card.querySelector(".btn-remover-item");
  if (btnRemover) {
    btnRemover.addEventListener("click", function (e) {
      e.stopPropagation(); // Impede que o card abra/feche ao clicar no X
      if (confirm("Deseja remover esta arma?")) {
        card.remove();
        atualizarListaArmasEquipamento();
      }
    });
  }

  // ==========================================
  // 2. LÓGICA DO "P" DE PROFICIÊNCIA
  // ==========================================
  const divP = card.querySelector(".item-proficiencia");
  const selectTipo = card.querySelector('[data-campo="arma_tipo"]');

  function atualizarStatusP() {
    if (!divP || !selectTipo) return;

    const temProficiencia = getTemProficienciaArma(
      selectTipo.value,
      card.dataset.catalogoArmaId,
      card.querySelector('[data-campo="nome"]')?.value,
    );

    // Se tem proficiência, removemos a classe "nao" (tira o X vermelho). Senão, colocamos.
    if (temProficiencia) {
      divP.classList.remove("nao");
      divP.classList.add("ativo");
    } else {
      divP.classList.add("nao");
      divP.classList.remove("ativo");
    }
  }

  // Lógica Manual: Clicar direto no P para ativar/desativar
  if (divP) {
    divP.addEventListener("click", function (e) {
      e.stopPropagation(); // Impede que o clique abra/feche a arma sem querer
      const ficouNaoProficiente = this.classList.toggle("nao");
      this.classList.toggle("ativo", !ficouNaoProficiente);

      // Opcional: atualiza o resumo de combate
      if (typeof atualizarSubAbaArmas === "function") atualizarSubAbaArmas();
      atualizarListaArmasEquipamento();
    });
  }

  // Lógica Automática: Quando o select de tipo muda, checa a proficiência
  if (selectTipo) {
    selectTipo.addEventListener("change", atualizarStatusP);
  }

  atualizarStatusP();

  // ==========================================
  // 3. LÓGICA DAS PROPRIEDADES (Distância, Munição, Especial, Versátil)
  // ==========================================
  const checkboxes = card.querySelectorAll(
    '.arma-propriedades input[type="checkbox"]',
  );
  const distanciaContainer = card.querySelector(".container_distancia");
  const containerMunicao = card.querySelector(".container_municao");
  const containerDescricao = card.querySelector(".arma-container-descricao");
  inicializarCamposCompartilhadosItem(card, "arma");
  const registrarListenersCamposArma = () => {
    card.querySelectorAll("[data-campo]").forEach((campo) => {
      if (campo.dataset.listenerResumoArma === "true") return;
      campo.addEventListener("input", () => {
        atualizarPesoAtualInventario();
        atualizarListaArmasEquipamento();
        atualizarTodasMunicoesArmas(); // 🔥 ESSENCIAL
      });

      campo.addEventListener("change", () => {
        atualizarPesoAtualInventario();
        atualizarListaArmasEquipamento();
        atualizarTodasMunicoesArmas(); // 🔥 ESSENCIAL
      });
      campo.dataset.listenerResumoArma = "true";
    });
  };

  // Dano Versátil
  const checkboxVersatil = Array.from(checkboxes).find(
    (el) => el.dataset.propriedade === "versatil",
  );
  if (checkboxVersatil) {
    checkboxVersatil.addEventListener("change", function () {
      const containerDano = card.querySelector(".container_dano");
      if (!containerDano) return;

      const campoDanoPadrao = containerDano.querySelector(
        '[data-campo="arma_dano"]',
      );
      const campoDanoUmaMao = containerDano.querySelector(
        '[data-campo="dano_1"]',
      );
      const campoDanoDuasMaos = containerDano.querySelector(
        '[data-campo="dano_2"]',
      );
      const valorDanoPadrao = campoDanoPadrao?.value?.trim() || "";
      const valorDanoUmaMao = campoDanoUmaMao?.value?.trim() || "";
      const valorDanoDuasMaos = campoDanoDuasMaos?.value?.trim() || "";
      if (this.checked) {
        containerDano.innerHTML = `
                    <div style="display:flex; gap:5px;">
                        <input type="text" placeholder="1 mão" data-campo="dano_1">
                        /
                        <input type="text" placeholder="2 mãos" data-campo="dano_2">
                    </div>
                `;
        const novoDanoUmaMao = containerDano.querySelector(
          '[data-campo="dano_1"]',
        );
        const novoDanoDuasMaos = containerDano.querySelector(
          '[data-campo="dano_2"]',
        );
        if (novoDanoUmaMao)
          novoDanoUmaMao.value = valorDanoUmaMao || valorDanoPadrao;
        if (novoDanoDuasMaos) novoDanoDuasMaos.value = valorDanoDuasMaos;
      } else {
        containerDano.innerHTML = `
                    <input type="text" data-campo="arma_dano" placeholder="ex: 1d8">
                `;
        const novoDanoPadrao = containerDano.querySelector(
          '[data-campo="arma_dano"]',
        );
        if (novoDanoPadrao)
          novoDanoPadrao.value =
            valorDanoUmaMao || valorDanoPadrao || valorDanoDuasMaos;
      }
      registrarListenersCamposArma();
      atualizarListaArmasEquipamento();
    });
  }

  // Mostrar/Esconder Containers
  function atualizarCamposArma() {
    let temArremesso = false;
    let temMunicao = false;
    checkboxes.forEach((cb) => {
      const propriedade = cb.dataset.propriedade;
      if (cb.checked) {
        if (propriedade === "arremesso") temArremesso = true;
        if (propriedade === "municao") temMunicao = true;
      }
    });

    if (distanciaContainer)
      distanciaContainer.style.display =
        temArremesso || temMunicao ? "block" : "none";
    if (containerMunicao)
      containerMunicao.style.display = temMunicao ? "block" : "none";
    if (containerDescricao) containerDescricao.style.display = "block";
    const emojiTipo = card.querySelector(".item-tipo-emoji");
    if (emojiTipo) {
      emojiTipo.textContent = temMunicao ? "🏹" : "⚔️";
    }
  }

  checkboxes.forEach((cb) =>
    cb.addEventListener("change", atualizarCamposArma),
  );
  registrarListenersCamposArma();
  checkboxes.forEach((cb) => {
    cb.addEventListener("change", atualizarListaArmasEquipamento);
  });

  // ==========================================
  // 4. INICIALIZAÇÃO AUTOMÁTICA
  // Roda essas funções logo que a arma é criada
  // ==========================================
  atualizarStatusP();
  atualizarCamposArma();
  atualizarListaArmasEquipamento();
}

// ===== Listeners finais e sincronizacoes automaticas =====
["profArmaSimples", "profArmaMarciais"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("change", () => {
      const tipoAlvo = id === "profArmaSimples" ? "Simples" : "Marcial";

      document
        .querySelectorAll('.item-card[data-tipo="arma"]:not(#armaModelo)')
        .forEach((card) => {
          const selectTipo = card.querySelector('[data-campo="arma_tipo"]');
          if (selectTipo?.value === tipoAlvo) atualizarProficienciaCard(card);
        });
      atualizarListaArmasEquipamento();
      sincronizarEquipamentosCombate();
      atualizarSubAbaArmas();
    });
  }
});

const campoProficienciaArmas = document.getElementById("proficienciaArmas");
if (campoProficienciaArmas) {
  ["input", "change"].forEach((evento) => {
    campoProficienciaArmas.addEventListener(evento, () => {
      document
        .querySelectorAll('.item-card[data-tipo="arma"]:not(#armaModelo)')
        .forEach(atualizarProficienciaCard);
      atualizarListaArmasEquipamento();
      sincronizarEquipamentosCombate();
      atualizarSubAbaArmas();
    });
  });
}

const campoNivelProficienciaCombate = document.getElementById("classeNivelID");
if (campoNivelProficienciaCombate) {
  ["input", "change"].forEach((evento) => {
    campoNivelProficienciaCombate.addEventListener(evento, () => {
      atualizarListaArmasEquipamento();
      sincronizarEquipamentosCombate();
      atualizarSubAbaArmas();
    });
  });
}

["profArmaduraLeves", "profArmaduraMedias", "profArmaduraPesadas"].forEach(
  (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", () => {
        document
          .querySelectorAll('#listaArmaduras .item-card[data-tipo="armadura"]')
          .forEach((card) => {
            atualizarProficienciaCardArmadura(card);
          });
        atualizarListaArmasEquipamento();
      });
    }
  },
);

const campoProfEscudos = document.getElementById("profEscudos");
if (campoProfEscudos) {
  campoProfEscudos.addEventListener("change", () => {
    document
      .querySelectorAll(
        '#listaEscudos .item-card[data-tipo="escudo"]:not(#escudoModelo)',
      )
      .forEach((card) => {
        atualizarProficienciaCardEscudo(card);
      });
    atualizarListaArmasEquipamento();
  });
}

// Adiciona um novo card de arma a partir do modelo oculto
function adicionarNovaArma() {
  const modelo = document.getElementById("armaModelo");
  const container = document.getElementById("listaArmas");
  const novaArma = modelo.cloneNode(true);
  novaArma.removeAttribute("id");
  novaArma.style.display = "block";
  novaArma.classList.add("item-card");
  novaArma.classList.remove("fechado", "oculto");
  novaArma.dataset.tipo = "arma";

  container.appendChild(novaArma);

  inicializarEventosArma(novaArma);
  abrirItemCard(novaArma);
  atualizarListaArmasEquipamento();

  return novaArma; // 🔥 ANTES ESTAVA 'novoCard', POR ISSO DAVA ERRO
}

function coletarArmas() {
  const armas = [];
  const lista = document.querySelectorAll(
    '.item-card[data-tipo="arma"]:not(#armaModelo)',
  );

  lista.forEach((card) => {
    const arma = { ...(card._dadosOriginais || {}) };
    if (card.dataset.instanciaId) arma.instanciaId = card.dataset.instanciaId;
    const indicadorProficiencia = card.querySelector(".item-proficiencia");

    // 1. Campos normais
    card.querySelectorAll("[data-campo]").forEach((campo) => {
      arma[campo.dataset.campo] = campo.value;
    });

    // 2. Propriedades (checkbox)
    const propriedadesOriginais = arma.propriedades;
    arma.propriedades =
      propriedadesOriginais &&
      typeof propriedadesOriginais === "object" &&
      !Array.isArray(propriedadesOriginais)
        ? { ...propriedadesOriginais }
        : {};
    card.querySelectorAll(".propriedade-checkbox").forEach((checkbox) => {
      const nomePropriedade = checkbox.dataset.propriedade;
      arma.propriedades[nomePropriedade] = checkbox.checked;
    });

    // 🔥 NOVO: FLAG DIRETA
    arma.usaMunicao = !!arma.propriedades.municao;
    coletarFlagsCompartilhadasItem(card, arma, "arma");

    arma.catalogoId = card.dataset.catalogoArmaId || "";
    const origemCatalogo =
      arma.catalogoId &&
      typeof estadoCatalogoArmas !== "undefined" &&
      Array.isArray(estadoCatalogoArmas?.dados?.itens)
        ? estadoCatalogoArmas.dados.itens.find(
            (item) =>
              item.id === arma.catalogoId || item.idLegado === arma.catalogoId,
          )
        : null;
    arma.icone = origemCatalogo?.icone || card.dataset.catalogoArmaIcone || "";

    // Proficiencia
    arma.proficiente = indicadorProficiencia
      ? !indicadorProficiencia.classList.contains("nao")
      : getTemProficienciaArma(
          arma.arma_tipo?.trim(),
          card.dataset.catalogoArmaId,
          card.querySelector('[data-campo="nome"]')?.value,
        );

    armas.push(arma);
  });

  return armas;
}

function atualizarProficienciaCardArmadura(card) {
  const selectTipo = card.querySelector('[data-campo="armadura_tipo"]');
  const divP = card.querySelector(".item-proficiencia");

  if (!selectTipo || !divP) return;

  const temProficiencia = getTemProficienciaArmadura(selectTipo.value);
  divP.classList.toggle("ativo", temProficiencia);
  divP.classList.toggle("nao", !temProficiencia);
}

function inicializarEventosArmadura(card) {
  if (!card.dataset.instanciaId)
    card.dataset.instanciaId = globalThis.crypto?.randomUUID?.() || gerarId();
  inicializarResumoArmadura(card);
  inicializarCamposCompartilhadosItem(card, "armadura");
  const btnRemover = card.querySelector(".btn-remover-item");
  if (btnRemover) {
    btnRemover.addEventListener("click", function (e) {
      e.stopPropagation();
      if (confirm("Deseja remover esta armadura?")) {
        const cards = [
          ...document.querySelectorAll(
            '#listaArmaduras .item-card[data-tipo="armadura"]',
          ),
        ];
        const indiceRemovido = cards.indexOf(card);
        const equipada = normalizarIndiceEquipamento(armaduraEquipadaIndice);
        if (equipada !== null) {
          armaduraEquipadaIndice =
            equipada === indiceRemovido
              ? null
              : equipada > indiceRemovido
                ? equipada - 1
                : equipada;
        }
        card.remove();
        atualizarPesoAtualInventario();
        atualizarListaArmasEquipamento();
        sincronizarEquipamentosCombate();
        equiparArmadura(armaduraEquipadaIndice);
        atualizarResumosArmaduras();
      }
    });
  }

  const divP = card.querySelector(".item-proficiencia");
  const selectTipo = card.querySelector('[data-campo="armadura_tipo"]');

  if (divP) {
    divP.addEventListener("click", function (e) {
      e.stopPropagation();
      const ficouNaoProficiente = this.classList.toggle("nao");
      this.classList.toggle("ativo", !ficouNaoProficiente);
      atualizarListaArmasEquipamento();
    });
  }

  if (selectTipo) {
    selectTipo.addEventListener("change", () => {
      atualizarProficienciaCardArmadura(card);
      atualizarListaArmasEquipamento();
    });
  }

  card.querySelectorAll("[data-campo]").forEach((campo) => {
    campo.addEventListener("input", atualizarPesoAtualInventario);
    campo.addEventListener("change", atualizarPesoAtualInventario);
    campo.addEventListener("input", atualizarListaArmasEquipamento);
    campo.addEventListener("change", atualizarListaArmasEquipamento);
  });

  atualizarProficienciaCardArmadura(card);
  atualizarPesoAtualInventario();
  atualizarListaArmasEquipamento();
}

function adicionarNovaArmadura() {
  const modelo = document.getElementById("armaduraModelo");
  const container = document.getElementById("listaArmaduras");

  const novaArmadura = modelo.cloneNode(true);
  novaArmadura.removeAttribute("id");
  novaArmadura.style.display = "block";
  novaArmadura.classList.add("item-card");
  novaArmadura.classList.remove("fechado", "oculto");
  novaArmadura.dataset.tipo = "armadura";

  container.appendChild(novaArmadura);
  inicializarEventosArmadura(novaArmadura);
  abrirItemCard(novaArmadura);
  atualizarPesoAtualInventario();
  atualizarListaArmasEquipamento();

  return novaArmadura;
}

function coletarArmaduras() {
  const armaduras = [];
  const lista = document.querySelectorAll(
    '#listaArmaduras .item-card[data-tipo="armadura"]:not(#armaduraModelo)',
  );

  lista.forEach((card) => {
    const armadura = { ...(card._dadosOriginais || {}) };
    if (card.dataset.instanciaIdTransitorio === "true") {
      delete armadura.instanciaId;
    } else if (
      !Object.prototype.hasOwnProperty.call(
        card._dadosOriginais || {},
        "instanciaId",
      )
    ) {
      armadura.instanciaId = card.dataset.instanciaId;
    }
    if (card.dataset.catalogoId) {
      armadura.catalogoId = card.dataset.catalogoId;
      armadura.catalogoVersao = Number(card.dataset.catalogoVersao) || 1;
      if (
        typeof card.dataset.catalogoIcone === "string" &&
        card.dataset.catalogoIcone.trim()
      ) {
        armadura.catalogoIcone = card.dataset.catalogoIcone;
      }
    }
    ["vestirMinutos", "retirarMinutos"].forEach((campo) => {
      const minutos = Number(card.dataset[campo]);
      if (Number.isFinite(minutos) && minutos > 0) armadura[campo] = minutos;
    });
    const indicadorProficiencia = card.querySelector(".item-proficiencia");

    card.querySelectorAll("[data-campo]").forEach((campo) => {
      armadura[campo.dataset.campo] = campo.value;
    });
    coletarFlagsCompartilhadasItem(card, armadura, "armadura");

    armadura.proficiente = indicadorProficiencia
      ? !indicadorProficiencia.classList.contains("nao")
      : getTemProficienciaArmadura(armadura.armadura_tipo?.trim());

    armaduras.push(armadura);
  });

  return armaduras;
}

function atualizarProficienciaCardEscudo(card) {
  const selectTipo = card.querySelector('[data-campo="escudo_tipo"]');
  const divP = card.querySelector(".item-proficiencia");

  if (!selectTipo || !divP) return;

  const temProficiencia = getTemProficienciaEscudo(selectTipo.value);
  divP.classList.toggle("ativo", temProficiencia);
  divP.classList.toggle("nao", !temProficiencia);
}

function inicializarEventosEscudo(card) {
  inicializarCamposCompartilhadosItem(card, "escudo");
  const btnRemover = card.querySelector(".btn-remover-item");
  if (btnRemover) {
    btnRemover.addEventListener("click", function (e) {
      e.stopPropagation();
      if (confirm("Deseja remover este escudo ou vestimento?")) {
        if (
          card.querySelector('[data-campo="escudo_tipo"]')?.value === "Escudo"
        ) {
          const cardsEscudos = [
            ...document.querySelectorAll(
              '#listaEscudosItens > .item-card[data-tipo="escudo"]:not(#escudoModelo)',
            ),
          ];
          const indiceRemovido = cardsEscudos.indexOf(card);
          const selectSecundario = document.getElementById("arma2Nome");
          const indiceEquipado = selectSecundario
            ? extrairIndiceSlotEscudo(selectSecundario.value)
            : null;
          if (Number.isInteger(indiceEquipado)) {
            if (indiceEquipado === indiceRemovido) {
              selectSecundario.value = "";
            } else if (indiceEquipado > indiceRemovido) {
              selectSecundario.value = criarValorSlotEscudo(indiceEquipado - 1);
            }
          }
        }
        card.remove();
        atualizarPesoAtualInventario();
        atualizarListaArmasEquipamento();
      }
    });
  }

  const divP = card.querySelector(".item-proficiencia");
  const selectTipo = card.querySelector('[data-campo="escudo_tipo"]');

  if (divP) {
    divP.addEventListener("click", function (e) {
      e.stopPropagation();
      const ficouNaoProficiente = this.classList.toggle("nao");
      this.classList.toggle("ativo", !ficouNaoProficiente);
      atualizarListaArmasEquipamento();
    });
  }

  if (selectTipo) {
    selectTipo.addEventListener("change", () => {
      moverEscudoParaGrupo(selectTipo, card);
      atualizarVisibilidadeResumoEscudo(card);
      atualizarProficienciaCardEscudo(card);
      atualizarListaArmasEquipamento();
    });
  }

  card.querySelectorAll("[data-campo]").forEach((campo) => {
    campo.addEventListener("input", atualizarPesoAtualInventario);
    campo.addEventListener("change", atualizarPesoAtualInventario);
    campo.addEventListener("input", atualizarListaArmasEquipamento);
    campo.addEventListener("change", atualizarListaArmasEquipamento);
  });

  atualizarProficienciaCardEscudo(card);
  moverEscudoParaGrupo(selectTipo, card);
  if (typeof atualizarVisibilidadeResumoEscudo === "function")
    atualizarVisibilidadeResumoEscudo(card);
  atualizarPesoAtualInventario();
  atualizarListaArmasEquipamento();
}

function moverEscudoParaGrupo(selectTipo, card) {
  const tipo = selectTipo?.value || "Escudo";
  const idLista = tipo === "Escudo" ? "listaEscudosItens" : "listaVestimentas";
  const lista = document.getElementById(idLista);
  if (lista && card.parentElement !== lista) lista.appendChild(card);
}

function adicionarNovoEscudo(tipo = "Escudo") {
  const modelo = document.getElementById("escudoModelo");
  const container = document.getElementById(
    tipo === "Escudo" ? "listaEscudosItens" : "listaVestimentas",
  );

  const novoEscudo = modelo.cloneNode(true);
  novoEscudo.removeAttribute("id");
  novoEscudo.style.display = "block";
  novoEscudo.classList.add("item-card");
  novoEscudo.classList.remove("fechado", "oculto");
  novoEscudo.dataset.tipo = "escudo";
  const campoTipo = novoEscudo.querySelector('[data-campo="escudo_tipo"]');
  if (campoTipo) campoTipo.value = tipo;

  container.appendChild(novoEscudo);
  inicializarEventosEscudo(novoEscudo);
  abrirItemCard(novoEscudo);
  atualizarListaArmasEquipamento();

  return novoEscudo;
}

function coletarEscudos() {
  const escudos = [];
  const lista = document.querySelectorAll(
    '#listaEscudos .item-card[data-tipo="escudo"]:not(#escudoModelo), #listaVestimentas .item-card[data-tipo="escudo"]:not(#escudoModelo)',
  );
  lista.forEach((card) => {
    const escudo = { ...(card._dadosOriginais || {}) };
    const indicadorProficiencia = card.querySelector(".item-proficiencia");

    card.querySelectorAll("[data-campo]").forEach((campo) => {
      escudo[campo.dataset.campo] = campo.value;
    });
    coletarFlagsCompartilhadasItem(card, escudo, "escudo");

    escudo.catalogoId =
      card.dataset.catalogoEscudoId || card.dataset.catalogoVestimentaId || "";
    escudo.catalogoVersao =
      Number(
        card.dataset.catalogoEscudoVersao ||
          card.dataset.catalogoVestimentaVersao,
      ) || 1;
    escudo.icone =
      card.dataset.catalogoEscudoIcone || escudo.escudo_icone || "";

    escudo.proficiente = indicadorProficiencia
      ? !indicadorProficiencia.classList.contains("nao")
      : getTemProficienciaEscudo(escudo.escudo_tipo?.trim());

    escudos.push(escudo);
  });

  return escudos;
}

// O card de "outros" é mais simples, sem proficiência ou propriedades, então a lógica é mais direta
function inicializarEventosOutro(card) {
  inicializarCamposCompartilhadosItem(card, "outro");
  const btnRemover = card.querySelector(".btn-remover-item");
  if (btnRemover) {
    btnRemover.addEventListener("click", function (e) {
      e.stopPropagation();
      if (confirm("Deseja remover este item?")) {
        card.remove();
        atualizarPesoAtualInventario();
        atualizarListaArmasEquipamento();
      }
    });
  }

  card.querySelectorAll("[data-campo]").forEach((campo) => {
    campo.addEventListener("input", () => {
      atualizarPesoAtualInventario();
      atualizarListaArmasEquipamento();
    });

    campo.addEventListener("change", () => {
      atualizarPesoAtualInventario();
      atualizarListaArmasEquipamento();
    });
  });

  atualizarPesoAtualInventario();
  atualizarListaArmasEquipamento();
}

function adicionarNovoOutro() {
  const modelo = document.getElementById("outroModelo");
  const container = document.getElementById("listaOutros");

  const novoOutro = modelo.cloneNode(true);
  novoOutro.removeAttribute("id");
  novoOutro.style.display = "block";
  novoOutro.classList.add("item-card");
  novoOutro.classList.remove("fechado", "oculto");
  novoOutro.dataset.tipo = "outro";

  novoOutro.dataset.id = gerarId();

  container.appendChild(novoOutro);
  inicializarEventosOutro(novoOutro);
  atualizarListaArmasEquipamento();

  return novoOutro;
}

function coletarOutros() {
  const outros = [];
  const lista = document.querySelectorAll(
    '#listaOutros .item-card[data-tipo="outro"]',
  );

  lista.forEach((card) => {
    const dadosOriginais = card._dadosOriginais || {};
    const outro = { ...dadosOriginais };

    // Itens legados sem ID usam somente uma identidade de interface. Ela
    // não deve ser persistida ao coletar/exportar o payload.
    if (card.dataset.idTransitorio === "true") {
      if (Object.prototype.hasOwnProperty.call(dadosOriginais, "id")) {
        outro.id = dadosOriginais.id;
      } else {
        delete outro.id;
      }
    } else if (Object.prototype.hasOwnProperty.call(dadosOriginais, "id")) {
      // Preserva o tipo e o valor originais do ID recebido.
      outro.id = dadosOriginais.id;
    } else {
      let id = card.dataset.id;
      if (!id) {
        id = gerarId();
        card.dataset.id = id;
      }
      outro.id = id;
    }

    // 🔹 resto dos campos
    card.querySelectorAll("[data-campo]").forEach((campo) => {
      outro[campo.dataset.campo] = campo.value;
    });
    coletarFlagsCompartilhadasItem(card, outro, "outro");

    outros.push(outro);
  });

  return outros;
}

function toggleArma(header, event) {
  // 🔥 evita clicar no input ativar o toggle
  if (["INPUT", "SELECT", "TEXTAREA", "LABEL"].includes(event.target.tagName))
    return;

  const card = header.closest('.item-card[data-tipo="arma"]');
  if (card.classList.contains("fechado")) abrirItemCard(card);
  else fecharItemCard(card);
}

function toggleArmadura(header, event) {
  if (["INPUT", "SELECT", "TEXTAREA", "LABEL"].includes(event.target.tagName))
    return;

  const card = header.closest('.item-card[data-tipo="armadura"]');
  if (card.classList.contains("fechado")) abrirItemCard(card);
  else fecharItemCard(card);
}

function toggleEscudo(header, event) {
  if (["INPUT", "SELECT", "TEXTAREA", "LABEL"].includes(event.target.tagName))
    return;

  const card = header.closest('.item-card[data-tipo="escudo"]');
  if (card.classList.contains("fechado")) abrirItemCard(card);
  else fecharItemCard(card);
}

function toggleOutro(header, event) {
  if (["INPUT", "SELECT", "TEXTAREA", "LABEL"].includes(event.target.tagName))
    return;

  const card = header.closest('.item-card[data-tipo="outro"]');
  if (card.classList.contains("fechado")) abrirItemCard(card);
  else fecharItemCard(card);
}

document.addEventListener("click", (event) => {
  const clicouEmCard = event.target.closest(".item-card");
  const clicouEmBotaoAdicionar = event.target.closest(".inventario-botao-add");
  if (clicouEmCard || clicouEmBotaoAdicionar) return;

  document
    .querySelectorAll(
      '.item-card[data-tipo="arma"], .item-card[data-tipo="armadura"], .item-card[data-tipo="escudo"], .item-card[data-tipo="outro"]',
    )
    .forEach(fecharItemCard);
});

let talentosEstruturados = {
  classe: [],
  arquetipo: [],
  raca: [],
  antecedente: [],
  outros: [],
};
let configFicha = {
  custom: {
    classe: "",
    subclasse: "",
    raca: "",
    subraca: "",
  },
};
