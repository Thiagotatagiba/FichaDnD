(() => {
  "use strict";
  const seletor = document.getElementById("racaID");
  const subraca = document.getElementById("subraca");
  const botaoInfo = document.getElementById("btnInfoEspecie");
  const listaFicha = document.getElementById("talentoRacaLista");
  const editionField = document.getElementById("classeRegrasEdicao");
  const editionSelect = document.getElementById("edicaoRegras");
  if (!seletor || !subraca || !botaoInfo || !listaFicha) return;

  let especies = [];
  let dialogo;
  let detalhe;
  let focoAnterior;
  let detalheId;
  const pessoa = () => typeof personagem === "object" && personagem && !Array.isArray(personagem) ? personagem : null;
  const especie = (id = seletor.value) => especies.find((item) => item.id === id) || null;
  const linhagem = (item = especie(), id = subraca.value) => item?.linhagens?.find((opcao) => opcao.id === id) || null;
  const registros = () => Array.isArray(pessoa()?.propriedadesEspecie) ? pessoa().propriedadesEspecie : [];
  const salvar = () => window.__salvarRascunhoAtivoFichaAgora?.();
  const propriedade = (item, id) => item?.propriedades?.find((entrada) => entrada.id === id)
    || item?.linhagens?.flatMap((opcao) => opcao.propriedades || []).find((entrada) => entrada.id === id);
  const formatarMetros = (pes) => {
    const metros = Number(pes) * 0.3;
    return `${metros.toFixed(1).replace(".0", "").replace(".", ",")} m`;
  };
  const converterDistancias = (texto) => String(texto || "")
    .replace(/(\d+(?:[.,]\d+)?)\s+por\s+(\d+(?:[.,]\d+)?)\s+p[eé]s?/gi, (_, primeiro, segundo) => `${formatarMetros(primeiro.replace(",", "."))} por ${formatarMetros(segundo.replace(",", "."))}`)
    .replace(/(\d+(?:[.,]\d+)?)\s+p[eé]s?/gi, (_, valor) => formatarMetros(valor.replace(",", ".")));
  window.FichaDnDEspecies = Object.freeze({ obter: especie, listar: () => especies, reconciliarLista: renderLista, abrirModal });

  function definirIdentidade() {
    const atual = pessoa();
    if (!atual) return;
    const item = especie();
    if (item) {
      atual.especieId = item.id;
      atual.especieRegrasEdicao = "2024";
      if (linhagem(item)) atual.especieLinhagemId = subraca.value;
      else delete atual.especieLinhagemId;
    } else if (!registros().length) {
      delete atual.especieId;
      delete atual.especieLinhagemId;
      delete atual.especieRegrasEdicao;
    }
    salvar();
  }

  function edicaoAtual() {
    return editionField?.value === "2014" ? "2014" : "2024";
  }

  function preencherRacasLegadas(valor = "") {
    const opcoes = window.DND_PERSONAGEM_OPTIONS?.races || [];
    seletor.replaceChildren(new Option("Selecione uma raça", ""));
    for (const [id, nome] of opcoes) seletor.add(new Option(nome, id));
    if (valor && !Array.from(seletor.options).some((opcao) => opcao.value === valor)) seletor.add(new Option(valor, valor));
    seletor.value = valor || "";
  }

  function preencherRacas2024(valor = "") {
    seletor.replaceChildren(new Option("Selecione uma espécie", ""));
    for (const item of especies) {
      const opcao = new Option(item.nome, item.id);
      opcao.dataset.especieId = item.id;
      seletor.add(opcao);
    }
    seletor.value = especies.some((item) => item.id === valor) ? valor : "";
  }

  function alternarEdicao(edicao, { preservar = true } = {}) {
    const proxima = edicao === "2014" ? "2014" : "2024";
    const atual = pessoa();
    if (proxima !== edicaoAtual() && registros().length) {
      if (editionSelect) editionSelect.value = edicaoAtual();
      window.alert("Remova as propriedades importadas da espécie antes de trocar a edição.");
      return false;
    }
    const valor = preservar ? seletor.value : "";
    if (editionField) editionField.value = proxima;
    if (editionSelect) editionSelect.value = proxima;
    if (proxima === "2024") {
      preencherRacas2024(atual?.especieId || (especies.some((item) => item.id === valor) ? valor : ""));
      preencherLinhagens(true);
      if (especie()) definirIdentidade();
    } else {
      preencherRacasLegadas(valor && !especies.some((item) => item.id === valor) ? valor : "");
      document.getElementById("containerSubraca")?.classList.add("hidden");
      if (typeof window.atualizarSubracas === "function") window.atualizarSubracas(seletor.value);
      if (atual) { delete atual.especieId; delete atual.especieLinhagemId; atual.especieRegrasEdicao = "2014"; }
      salvar();
    }
    botaoInfo.hidden = proxima !== "2024" || !especie();
    renderLista();
    return true;
  }

  function preencherLinhagens(preservar = true) {
    const item = especie();
    if (!item) return;
    const valor = preservar ? subraca.value || pessoa()?.especieLinhagemId || "" : "";
    subraca.replaceChildren(new Option("Selecione uma linhagem", ""));
    for (const opcao of item.linhagens || []) subraca.add(new Option(opcao.nome, opcao.id));
    subraca.value = item.linhagens?.some((opcao) => opcao.id === valor) ? valor : "";
    document.getElementById("containerSubraca")?.classList.toggle("hidden", !item.linhagens?.length);
  }

  function renderLista() {
    listaFicha.querySelectorAll("[data-propriedade-especie]").forEach((item) => item.remove());
    const item = especie(pessoa()?.especieId);
    for (const registro of registros()) {
      if (!registro || typeof registro.id !== "string") continue;
      const dado = propriedade(item, registro.id);
      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "talento-item imported-item-button especie-propriedade-item";
      botao.dataset.propriedadeEspecie = registro.id;
      botao.textContent = dado?.nome || registro.id;
      botao.addEventListener("click", () => abrirDetalhe(registro.id));
      listaFicha.append(botao);
    }
  }

  function criarDialogos() {
    if (dialogo) return;
    dialogo = document.createElement("dialog");
    dialogo.className = "especie-modal";
    dialogo.setAttribute("role", "dialog");
    dialogo.setAttribute("aria-labelledby", "especieModalTitulo");
    dialogo.innerHTML = `<div class="especie-modal-shell">
      <header class="especie-modal-head"><div class="especie-modal-head-row"><div><p class="eyebrow">Propriedades da espécie</p><h2 id="especieModalTitulo"></h2><p class="especie-modal-subtitle" id="especieModalOriginal"></p></div><button class="especie-modal-close modal-close-base modal-fechar-xp" type="button" aria-label="Fechar"></button></div></header>
      <div class="especie-modal-body"><p class="especie-modal-description" id="especieModalDescricao"></p>
        <section aria-labelledby="especieDadosTitulo"><h3 class="especie-modal-heading" id="especieDadosTitulo"><span class="especie-modal-number">i</span>Dados da espécie</h3><div class="especie-modal-facts" id="especieModalFatos"></div></section>
        <section class="especie-modal-lineage" id="especieModalLinhagemBloco" aria-labelledby="especieLinhagemTitulo" hidden><label id="especieLinhagemTitulo" for="especieModalLinhagem">Escolha a linhagem</label><select id="especieModalLinhagem"></select><p id="especieModalLinhagemDescricao"></p></section>
        <section aria-labelledby="especiePropriedadesTitulo"><h3 class="especie-modal-heading" id="especiePropriedadesTitulo"><span class="especie-modal-number">1</span>Propriedades</h3><p class="especie-modal-help">Importar registra a propriedade na ficha; efeitos de PV, magias e combate ainda não são aplicados automaticamente.</p><div class="especie-modal-choices" id="especieModalCartoes"></div></section>
      </div><footer class="especie-modal-foot"><p id="especieModalStatus" role="status" aria-live="polite">Escolha uma propriedade para registrar na ficha.</p><button type="button" class="especie-modal-custom">Adicionar característica personalizada</button></footer></div>`;
    document.body.append(dialogo);
    dialogo.querySelector(".especie-modal-close").addEventListener("click", () => dialogo.close());
    dialogo.querySelector(".especie-modal-custom").addEventListener("click", () => {
      dialogo.close();
      window.adicionarNovaCaracteristica?.("raca");
    });
    dialogo.querySelector("#especieModalLinhagem").addEventListener("change", (evento) => {
      const escolha = evento.target;
      const anterior = subraca.value;
      const afetadas = registros().some((item) => item.linhagemId && item.linhagemId !== escolha.value);
      if (afetadas) {
        escolha.value = anterior;
        window.alert("Remova as propriedades importadas da linhagem atual antes de escolher outra.");
        return;
      }
      subraca.value = escolha.value;
      subraca.dispatchEvent(new Event("change", { bubbles: true }));
      if (subraca.value !== escolha.value) escolha.value = subraca.value;
      renderCartoes();
    });
    dialogo.addEventListener("close", () => focoAnterior?.focus?.());
    // O backdrop não fecha o diálogo; Esc e o botão Fechar mantêm o foco previsível.

    detalhe = document.createElement("dialog");
    detalhe.className = "especie-modal";
    detalhe.setAttribute("role", "dialog");
    detalhe.setAttribute("aria-labelledby", "especieDetalheTitulo");
    detalhe.innerHTML = `<div class="especie-modal-shell"><header class="especie-modal-head"><div class="especie-modal-head-row"><div><p class="eyebrow">Propriedade da espécie</p><h2 id="especieDetalheTitulo"></h2><p class="especie-modal-subtitle" id="especieDetalheOrigem"></p></div><button class="especie-modal-close modal-close-base modal-fechar-xp" type="button" aria-label="Fechar"></button></div></header><div class="especie-modal-body"><p class="especie-modal-feature-description" id="especieDetalheDescricao"></p></div><footer class="especie-modal-foot especie-modal-detail-actions"><button type="button" class="especie-modal-remove">Excluir da ficha</button></footer></div>`;
    document.body.append(detalhe);
    detalhe.querySelector(".especie-modal-close").addEventListener("click", () => detalhe.close());
    detalhe.querySelector(".especie-modal-remove").addEventListener("click", remover);
    detalhe.addEventListener("close", () => listaFicha.querySelector(`[data-propriedade-especie="${detalheId}"]`)?.focus() || botaoInfo.focus());
  }

  function criarFato(dado) {
    const caixa = document.createElement("div"); caixa.className = "especie-modal-fact";
    const nome = document.createElement("strong"); nome.textContent = dado.nome;
    const valor = document.createElement("span"); valor.textContent = converterDistancias(dado.descricao);
    caixa.append(nome, valor); return caixa;
  }

  function criarCartao(item, dado, origem) {
    const card = document.createElement("article");
    card.className = `especie-modal-card${origem ? " lineage-card" : ""}`;
    const topo = document.createElement("div"); topo.className = "especie-modal-card-top";
    const titulo = document.createElement("h4"); titulo.textContent = dado.nome;
    const fonte = document.createElement("span"); fonte.className = "especie-modal-origin";
    fonte.textContent = origem?.nome || (dado.nivel ? `Nível ${dado.nivel}` : "Espécie");
    topo.append(titulo, fonte);
    const descricao = document.createElement("p"); descricao.className = "especie-modal-feature-description"; descricao.textContent = converterDistancias(dado.descricao);
    card.append(topo, descricao);
    const opcoes = (dado.opcoes || []).filter((opcao) => opcao && typeof opcao === "object");
    if (opcoes.length) {
      const grupo = document.createElement("div"); grupo.className = "especie-modal-options";
      for (const opcao of opcoes) {
        const linha = document.createElement("div"); const nome = document.createElement("strong"); const texto = document.createElement("span");
        nome.textContent = opcao.nome; texto.textContent = converterDistancias(opcao.descricao); linha.append(nome, texto); grupo.append(linha);
      }
      card.append(grupo);
    }
    const acoes = document.createElement("div"); acoes.className = "especie-modal-actions";
    const id = document.createElement("span"); id.className = "especie-modal-id"; id.textContent = dado.id;
    const importar = document.createElement("button"); importar.type = "button"; importar.className = "especie-modal-import";
    const feito = registros().some((registro) => registro.id === dado.id);
    importar.textContent = feito ? "Importado" : "Importar";
    importar.disabled = feito || (dado.escolha === "uma linhagem" && !linhagem(item));
    importar.addEventListener("click", () => {
      const atual = pessoa(); if (!atual || especie().id !== item.id) return;
      const registro = { id: dado.id, especieId: item.id };
      if (origem || dado.escolha === "uma linhagem") registro.linhagemId = (origem || linhagem(item))?.id;
      if (registros().some((entrada) => entrada.id === registro.id)) return;
      atual.propriedadesEspecie = [...registros(), registro];
      atual.propriedadesEspecieVersao = 1;
      definirIdentidade(); renderLista(); renderCartoes();
      dialogo.querySelector("#especieModalStatus").textContent = `“${dado.nome}” registrada na ficha.`;
    });
    acoes.append(id, importar); card.append(acoes); return card;
  }

  function renderCartoes() {
    const item = especie(); if (!item || !dialogo) return;
    const escolha = linhagem(item);
    dialogo.querySelector("#especieModalLinhagemDescricao").textContent = converterDistancias(escolha?.descricao || "Escolha uma linhagem para visualizar suas propriedades.");
    dialogo.querySelector("#especieModalCartoes").replaceChildren(
      ...item.propriedades.slice(3).map((dado) => criarCartao(item, dado, null)),
      ...(escolha?.propriedades || []).map((dado) => criarCartao(item, dado, escolha))
    );
  }

  function renderModal() {
    const item = especie(); if (!item) return;
    dialogo.querySelector("#especieModalTitulo").textContent = item.nome;
    dialogo.querySelector("#especieModalOriginal").textContent = `Nome original: ${item.nomeOriginal}`;
    dialogo.querySelector("#especieModalDescricao").textContent = converterDistancias(item.descricao);
    dialogo.querySelector("#especieModalFatos").replaceChildren(...item.propriedades.slice(0, 3).map(criarFato));
    const bloco = dialogo.querySelector("#especieModalLinhagemBloco");
    bloco.hidden = !item.linhagens?.length;
    const escolha = dialogo.querySelector("#especieModalLinhagem");
    escolha.replaceChildren(new Option("Selecione uma linhagem", ""));
    for (const opcao of item.linhagens || []) escolha.add(new Option(opcao.nome, opcao.id));
    escolha.value = subraca.value;
    renderCartoes();
  }

  function abrirDetalhe(id) {
    criarDialogos();
    const item = especie(pessoa()?.especieId);
    const dado = propriedade(item, id);
    detalheId = id;
    detalhe.querySelector("#especieDetalheTitulo").textContent = dado?.nome || id;
    detalhe.querySelector("#especieDetalheOrigem").textContent = item?.nome || "Espécie 2024";
    detalhe.querySelector("#especieDetalheDescricao").textContent = converterDistancias(dado?.descricao || "Esta propriedade não está mais no catálogo carregado; seu ID foi preservado.");
    detalhe.showModal(); detalhe.querySelector(".especie-modal-close").focus();
  }

  function remover() {
    const atual = pessoa(); if (!atual || !window.confirm("Excluir esta propriedade importada da ficha?")) return;
    atual.propriedadesEspecie = registros().filter((registro) => registro.id !== detalheId);
    if (!atual.propriedadesEspecie.length) delete atual.propriedadesEspecie;
    salvar(); detalhe.close(); renderLista(); if (dialogo?.open) renderCartoes();
  }

  function sincronizarAposCarga() {
    botaoInfo.hidden = !especie();
    if (especie()) preencherLinhagens();
    renderLista();
  }

  seletor.addEventListener("change", (evento) => {
    if (edicaoAtual() !== "2024") return;
    const idSalvo = pessoa()?.especieId;
    if (registros().length && idSalvo && seletor.value !== idSalvo) {
      seletor.value = idSalvo;
      evento.stopImmediatePropagation();
      window.alert("Remova as propriedades importadas da espécie atual antes de escolher outra.");
    }
  }, true);
  seletor.addEventListener("change", () => {
    if (edicaoAtual() !== "2024") return;
    botaoInfo.hidden = !especie();
    if (especie()) preencherLinhagens(false);
    definirIdentidade(); renderLista();
  });
  subraca.addEventListener("change", (evento) => {
    if (edicaoAtual() !== "2024") return;
    const anterior = pessoa()?.especieLinhagemId;
    if (anterior && anterior !== subraca.value && registros().some((item) => item.linhagemId === anterior)) {
      subraca.value = anterior;
      evento.stopImmediatePropagation();
      window.alert("Remova as propriedades importadas da linhagem atual antes de escolher outra.");
      return;
    }
  }, true);
  subraca.addEventListener("change", () => {
    if (edicaoAtual() !== "2024") return;
    if (especie()) definirIdentidade();
  });
  editionSelect?.addEventListener("change", () => alternarEdicao(editionSelect.value, { preservar: false }));
  botaoInfo.addEventListener("click", () => {
    abrirModal(document.activeElement);
  });
  window.addEventListener("ficha:dados-aplicados", () => {
    if (especies.length) alternarEdicao(edicaoAtual(), { preservar: true });
    sincronizarAposCarga();
  });
  document.addEventListener("DOMContentLoaded", async () => {
    try {
      const resposta = await fetch("../assets/data/especies.json?v=especies-2024-1");
      if (!resposta.ok) throw new Error("Catálogo de espécies indisponível.");
      const dados = await resposta.json();
      if (dados.sistema !== "dnd5e-2024" || !Array.isArray(dados.especies)) throw new Error("Catálogo de espécies incompatível.");
      especies = dados.especies;
      alternarEdicao(edicaoAtual(), { preservar: true });
      if (editionSelect) editionSelect.value = edicaoAtual();
      sincronizarAposCarga();
    } catch (erro) { console.error("Falha ao carregar espécies 2024:", erro); }
  }, { once: true });

  function abrirModal(origem = document.activeElement) {
    if (!especie()) return false;
    criarDialogos(); focoAnterior = origem;
    renderModal(); dialogo.showModal(); dialogo.querySelector(".especie-modal-close").focus();
    return true;
  }
})();
