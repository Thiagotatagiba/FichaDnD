(function () {
  const regras = window.RegrasAcoesCombate2014;
  if (!regras) return;
  const texto = (tag, value, className) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = value;
    return el;
  };
  let overlay = null;
  let contexto = null;
  let envioEmAndamento = false;
  let focoAnteriorAcao = null;

  function obterRecursos() {
    return window.FichaDnDCombateAPI?.obterEstado?.() || null;
  }
  function obterSaldo(tipo) {
    const estado = obterRecursos();
    if (!estado?.ativo) return { ativo: false, restante: null, limite: null };
    const r = estado.recursosTurno || {};
    const chave = regras.TIPOS_ACAO[tipo]?.chave;
    const limite = (r.limites?.[chave] || estado.configuracaoRecursosTurno?.[chave] || 1) + (r.ajustesTemporarios?.[chave] || 0);
    const gasto = r.gastos?.[chave] || 0;
    return { ativo: true, restante: Math.max(0, limite - gasto), limite };
  }
  function garantirOverlay() {
    if (overlay?.isConnected) return overlay;
    overlay = document.createElement("div");
    overlay.className = "modal-overlay-base combate-acao-overlay oculto";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<section class="modal-base combate-acao-modal" role="dialog" aria-modal="true" aria-labelledby="combateAcaoTitulo"><header class="modal-header-base combate-acao-header"><div><span class="combate-acao-custo"></span><h2 id="combateAcaoTitulo"></h2></div><button type="button" class="modal-fechar-xp" aria-label="Fechar janela">×</button></header><form class="combate-acao-form"><div class="combate-acao-corpo"></div><p class="combate-acao-saldo" role="status" aria-live="polite"></p><div class="combate-acao-acoes"><button type="button" class="ataque-botao combate-acao-cancelar">Cancelar</button><button type="submit" class="ataque-botao combate-acao-confirmar">Confirmar</button></div></form></section>';
    document.body.append(overlay);
    overlay.querySelector(".modal-fechar-xp").addEventListener("click", fechar);
    overlay.querySelector(".combate-acao-cancelar").addEventListener("click", fechar);
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); fechar(); }
      if (event.key !== "Tab") return;
      const itens = [...overlay.querySelectorAll("button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)")];
      if (!itens.length) return;
      if (event.shiftKey && document.activeElement === itens[0]) { event.preventDefault(); itens.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === itens.at(-1)) { event.preventDefault(); itens[0].focus(); }
    });
    overlay.addEventListener("click", (event) => { if (event.target === overlay) event.preventDefault(); });
    overlay.querySelector("form").addEventListener("submit", confirmar);
    return overlay;
  }
  function abrir({ titulo, tipo, detalhes, campos, confirmar: aoConfirmar, botao = "Confirmar" }) {
    if (envioEmAndamento) return false;
    focoAnteriorAcao = document.activeElement;
    const modal = garantirOverlay();
    contexto = { titulo, tipo, aoConfirmar };
    const corpo = modal.querySelector(".combate-acao-corpo");
    corpo.replaceChildren(...detalhes.map((item) => texto("p", item, "combate-acao-descricao")));
    (campos || []).forEach((campo) => corpo.append(campo));
    modal.querySelector(".combate-acao-custo").textContent = tipo || "Registro sem custo";
    modal.querySelector("#combateAcaoTitulo").textContent = titulo;
    modal.querySelector(".combate-acao-confirmar").textContent = botao;
    const saldo = tipo ? obterSaldo(tipo) : { ativo: false };
    const status = modal.querySelector(".combate-acao-saldo");
    if (!tipo) status.textContent = "Sem custo de ação.";
    else if (!saldo.ativo) status.textContent = `Custo: ${tipo}. Fora de combate, não há contador a descontar.`;
    else status.textContent = `${tipo}: ${saldo.restante}/${saldo.limite} disponível${saldo.restante === 1 ? "" : "is"}.`;
    const submit = modal.querySelector(".combate-acao-confirmar");
    submit.disabled = !!tipo && saldo.ativo && saldo.restante < 1;
    if (submit.disabled) status.textContent += ` ${tipo} esgotada; os detalhes permanecem disponíveis.`;
    modal.classList.remove("oculto"); modal.classList.add("ativo"); modal.setAttribute("aria-hidden", "false");
    (modal.querySelector("input,select,textarea") || submit).focus();
    return true;
  }
  function fechar() {
    if (!overlay || envioEmAndamento) return;
    overlay.classList.remove("ativo"); overlay.classList.add("oculto"); overlay.setAttribute("aria-hidden", "true"); contexto = null;
    focoAnteriorAcao?.focus?.();
  }
  function confirmar(event) {
    event.preventDefault();
    if (!contexto || envioEmAndamento) return;
    if (!overlay.querySelector("form").reportValidity()) return;
    const saldo = contexto.tipo ? obterSaldo(contexto.tipo) : null;
    if (saldo?.ativo && saldo.restante < 1) return;
    envioEmAndamento = true;
    let sucesso = false;
    try { sucesso = contexto.aoConfirmar() !== false; }
    finally { envioEmAndamento = false; }
    if (sucesso) fechar();
  }
  function campo(label, id, required = false, multiline = false) {
    const wrapper = document.createElement("label"); wrapper.className = "combate-acao-campo"; wrapper.append(texto("span", label));
    const input = document.createElement(multiline ? "textarea" : "input"); input.id = id; input.name = id; input.required = required; input.maxLength = 500;
    wrapper.append(input); return wrapper;
  }
  function abrirAcaoCombate(nome) {
    const dados = regras.ACOES[nome];
    if (!dados || window.__fichaImportacaoTransacaoAtiva) return false;
    if (nome === "Esconder") {
      return abrir({ titulo: nome, tipo: dados.custo, detalhes: [dados.efeito, dados.duracao, dados.requisitos], confirmar: () => {
        const linha = [...document.querySelectorAll(".pericia-linha")].find((item) => /Furtividade/i.test(item.querySelector(".pericia-nome")?.textContent || ""));
        if (!linha || typeof abrirTestePericia !== "function") return false;
        window.setTimeout(() => abrirTestePericia(linha, { acaoOrigem: "Esconder", tipoAcao: "Ação" }), 0);
        return true;
      }, botao: "Fazer teste de Furtividade" });
    }
    const detalhes = [dados.efeito, `Duração: ${dados.duracao}`, `Requisitos: ${dados.requisitos}`];
    const campos = [];
    let refs = {};
    if (nome === "Ajudar") {
      const escolha = document.createElement("label"); escolha.className = "combate-acao-campo"; escolha.append(texto("span", "Como você está ajudando?"));
      const select = document.createElement("select"); select.name = "tipoAjuda"; select.innerHTML = '<option value="tarefa">Ajudar em uma tarefa</option><option value="ataque">Ajudar em um ataque</option>'; escolha.append(select); campos.push(escolha); refs.ajuda = select;
      refs.aliado = campo("Aliado (opcional)", "combateAcaoAliado"); refs.detalhe = campo("Tarefa ou alvo (opcional)", "combateAcaoAlvo"); campos.push(refs.aliado, refs.detalhe);
      select.addEventListener("change", () => { refs.detalhe.querySelector("span").textContent = select.value === "ataque" ? "Alvo (opcional)" : "Tarefa (opcional)"; });
    }
    if (nome === "Preparar") {
      if (obterRecursos()?.preparacaoPendente) {
        detalhes.push("Já existe uma preparação pendente; execute-a ou aguarde o próximo turno antes de preparar outra.");
        return abrir({ titulo: nome, tipo: dados.custo, detalhes, confirmar: () => false });
      }
      refs.gatilho = campo("Gatilho perceptível", "combateAcaoGatilho", true);
      refs.resposta = campo("Ação ou movimento pretendido", "combateAcaoResposta", true, true);
      campos.push(refs.gatilho, refs.resposta);
      campos.push(texto("p", "Preparação de magia: a magia precisa ter tempo de conjuração de 1 ação; o espaço aplicável é gasto ao prepará-la e você mantém concentração enquanto a retém. A ficha não automatiza esse gasto nem a execução; anote a magia e controle-a com a mesa.", "combate-acao-aviso"));
    }
    if (nome === "Disparada") {
      const estado = obterRecursos();
      const disp = document.getElementById("deslocamento")?.value || "30 m";
      const adicional = regras.deslocamentoEmPes(disp);
      const restante = estado?.ativo && estado.recursosTurno ? Math.max(0, estado.recursosTurno.movimentoTotal - estado.recursosTurno.movimentoGasto) : null;
      detalhes.push(adicional === null ? "Deslocamento não identificado; o valor adicional precisa ser anotado manualmente." : `Deslocamento adicional: ${adicional} pés (${disp})${restante === null ? "." : `; movimento restante antes de confirmar: ${restante} pés.`}`);
    }
    return abrir({ titulo: nome, tipo: dados.custo, detalhes, campos, confirmar: () => {
      const extra = nome === "Ajudar" ? `; ${refs.ajuda.value === "ataque" ? "ataque" : "tarefa"}${refs.aliado.querySelector("input").value.trim() ? `; aliado: ${refs.aliado.querySelector("input").value.trim()}` : ""}${refs.detalhe.querySelector("input").value.trim() ? `; ${refs.ajuda.value === "ataque" ? "alvo" : "tarefa"}: ${refs.detalhe.querySelector("input").value.trim()}` : ""}`
        : nome === "Preparar" ? `; gatilho: ${refs.gatilho.querySelector("input").value.trim()}; resposta: ${refs.resposta.querySelector("textarea").value.trim()}; preparado (execução pendente, requer Reação)` : "";
      const state = obterRecursos();
      const movimentoDash = nome === "Disparada" && state?.ativo && state.recursosTurno
        ? regras.calcularDisparada(state.recursosTurno, document.getElementById("deslocamento")?.value || "30m")
        : null;
      const consumiu = window.FichaDnDCombateAPI?.consumir?.(dados.custo);
      if (consumiu === false) return false;
      if (nome === "Disparada" && state?.ativo && state.recursosTurno) {
        state.recursosTurno.movimentoTotal = movimentoDash.movimentoTotal;
        state.recursosTurno.movimentoDashAdicional = movimentoDash.movimentoDashAdicional;
      }
      if (nome === "Preparar" && state) state.preparacaoPendente = { gatilho: refs.gatilho.querySelector("input").value.trim(), resposta: refs.resposta.querySelector("textarea").value.trim(), rodada: state.rodada || null };
      const ativo = !!obterRecursos()?.ativo;
      window.adicionarRegistroHistoricoCombate?.(nome, `${dados.efeito}${extra}`, dados.icone, dados.custo, { origem: { tipo: nome }, consumo: ativo ? { tipo: dados.custo, quantidade: 1 } : null });
      window.FichaDnDCombateAPI?.atualizar?.();
      window.FichaDnDCombateLayoutV2?.atualizar?.();
      return true;
    }});
  }
  function abrirRegistroManual(tipo) {
    const descricao = campo("Descrição da atividade", "combateAcaoDescricao", true, true);
    const orientacao = tipo === "Reação" ? "Quando pertinente, descreva também o gatilho que provocou a Reação." : "";
    return abrir({ titulo: `Registrar ${tipo}`, tipo, detalhes: ["O registro manual representa uma atividade resolvida na mesa e não executa efeitos automaticamente.", orientacao].filter(Boolean), campos: [descricao], botao: "Registrar", confirmar: () => {
      const valor = descricao.querySelector("textarea").value.trim(); if (!valor) return false;
      if (window.FichaDnDCombateAPI?.consumir?.(tipo) === false) return false;
      window.adicionarRegistroHistoricoCombate?.(tipo, valor, "✎", tipo, { origem: { tipo: "registro-manual" }, consumo: obterSaldo(tipo).ativo ? { tipo, quantidade: 1 } : null });
      return true;
    }});
  }
  function executarPreparacaoPendente() {
    const estado = obterRecursos(); const preparada = estado?.preparacaoPendente;
    if (!preparada) return false;
    const saldo = obterSaldo("Reação");
    return abrir({ titulo: "Executar preparação", tipo: "Reação", detalhes: [`Gatilho: ${preparada.gatilho}`, `Resposta preparada: ${preparada.resposta}`, "A execução ocorre separadamente e só é registrada após confirmação."], confirmar: () => {
      if (window.FichaDnDCombateAPI?.consumir?.("Reação") === false) return false;
      window.adicionarRegistroHistoricoCombate?.("Preparação executada", `${preparada.resposta} (gatilho: ${preparada.gatilho})`, "⏱", "Reação", { origem: { tipo: "preparacao" }, consumo: saldo.ativo ? { tipo: "Reação", quantidade: 1 } : null });
      estado.preparacaoPendente = null; window.FichaDnDCombateLayoutV2?.atualizar?.(); return true;
    }, botao: "Executar com Reação" });
  }
  function registrarTestePericia(contextoTeste) {
    if (contextoTeste.acaoOrigem && window.FichaDnDCombateAPI?.consumir?.(contextoTeste.tipoAcao || "Ação") === false) return false;
    const sufixo = contextoTeste.cd == null ? "" : `; CD ${contextoTeste.cd} (${contextoTeste.total >= contextoTeste.cd ? "atingida" : "não atingida"})`;
    const ativo = !!obterRecursos()?.ativo;
    window.adicionarRegistroHistoricoCombate?.("Teste de Perícia", `${contextoTeste.pericia} (${contextoTeste.atributo}): ${contextoTeste.dado} ${contextoTeste.modificador >= 0 ? "+" : "−"} ${Math.abs(contextoTeste.modificador)} = ${contextoTeste.total}${sufixo}; rolagem ${contextoTeste.modoRolagem || "manual"}${contextoTeste.acaoOrigem ? `; ação: ${contextoTeste.acaoOrigem}` : ""}`, "🎲", contextoTeste.tipoAcao || "Sem custo", { origem: { tipo: contextoTeste.acaoOrigem || "atalho-pericia" }, rolagem: { dado: contextoTeste.dado, modificador: contextoTeste.modificador, total: contextoTeste.total, cd: contextoTeste.cd, modo: contextoTeste.modoRolagem || "manual" }, modificadores: [contextoTeste.modificador], consumo: contextoTeste.acaoOrigem && ativo ? { tipo: contextoTeste.tipoAcao || "Ação", quantidade: 1 } : null });
    return true;
  }
  function registrarSalvaguardaSemCusto() {
    const nota = document.getElementById("modalTesteResistenciaSemCusto");
    if (nota) { nota.hidden = false; nota.textContent = "Sem custo de ação. O teste não desconta Ação, Ação bônus ou Reação."; }
  }
  function avisarAtaqueOportunidadePendente() {
    const status = document.getElementById("combateRecursosTurnoStatus");
    if (status) status.textContent = "Ataque de Oportunidade: fluxo pendente. Nenhuma Reação foi consumida e nenhum ataque foi registrado.";
  }
  window.abrirAcaoCombate = abrirAcaoCombate;
  window.abrirRegistroManualAcaoCombate = abrirRegistroManual;
  window.executarPreparacaoPendente = executarPreparacaoPendente;
  window.registrarTestePericiaCombate = registrarTestePericia;
  window.avisarAtaqueOportunidadePendente = avisarAtaqueOportunidadePendente;

  const atributos = ["for", "des", "con", "int", "sab", "car"];
  const nomesAtributos = { for: "Força", des: "Destreza", con: "Constituição", int: "Inteligência", sab: "Sabedoria", car: "Carisma" };
  let skillOverlay = null;
  let skillSubmit = false;
  let modoRolagemPericia = "manual";
  let focoAnteriorPericia = null;
  function garantirModalPericia() {
    if (skillOverlay?.isConnected) return skillOverlay;
    skillOverlay = document.createElement("div");
    skillOverlay.className = "modal-overlay-base combate-pericia-overlay oculto";
    skillOverlay.setAttribute("aria-hidden", "true");
    skillOverlay.innerHTML = '<section class="modal-base combate-pericia-modal" role="dialog" aria-modal="true" aria-labelledby="combatePericiaTitulo"><header class="modal-header-base combate-pericia-header"><h2 id="combatePericiaTitulo">Teste de Perícia</h2><button type="button" class="modal-fechar-xp" aria-label="Fechar janela">×</button></header><form><div class="combate-pericia-form-grid"><label>Pesquisar perícia<input name="pericia" list="combatePericiasLista" autocomplete="off" required><datalist id="combatePericiasLista"></datalist></label><label>Atributo<select name="atributo"></select></label><label>Modificador<input name="modificador" type="number" step="1" readonly></label><label>CD (opcional)<input name="cd" type="number" step="1"></label><label class="combate-pericia-dado">Dado d20<input name="dado" type="number" min="1" max="20" step="1" inputmode="numeric" required></label><div class="combate-pericia-roll"><button type="button" class="ataque-botao">Rolar automaticamente</button><span aria-live="polite"></span></div></div><p class="combate-pericia-proficiencia" aria-live="polite"></p><p class="combate-pericia-total" aria-live="polite">Total: —</p><div class="combate-pericia-acoes"><button type="button" class="ataque-botao" data-cancelar>Cancelar</button><button type="submit" class="ataque-botao">Registrar teste</button></div></form></section>';
    document.body.append(skillOverlay);
    const fechar = () => { if (skillSubmit) return; skillOverlay.classList.remove("ativo"); skillOverlay.classList.add("oculto"); skillOverlay.setAttribute("aria-hidden", "true"); focoAnteriorPericia?.focus?.(); };
    skillOverlay.querySelector("[aria-label='Fechar janela']").addEventListener("click", fechar);
    skillOverlay.querySelector("[data-cancelar]").addEventListener("click", fechar);
    skillOverlay.addEventListener("click", (event) => { if (event.target === skillOverlay) event.preventDefault(); });
    skillOverlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); fechar(); return; }
      if (event.key !== "Tab") return;
      const itens = [...skillOverlay.querySelectorAll("button:not(:disabled),input:not(:disabled),select:not(:disabled)")];
      if (!itens.length) return;
      if (event.shiftKey && document.activeElement === itens[0]) { event.preventDefault(); itens.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === itens.at(-1)) { event.preventDefault(); itens[0].focus(); }
    });
    return skillOverlay;
  }
  function parseBonus(input) { return Number.parseInt(String(input?.value || "0").replace(/\+/g, ""), 10) || 0; }
  function atualizarPericia(modal) {
    const select = modal.querySelector('[name="pericia"]'); const atributo = modal.querySelector('[name="atributo"]');
    const linha = [...document.querySelectorAll(".pericia-linha")].find((item) => item.querySelector(".pericia-nome")?.textContent.trim() === select.value.trim());
    const campo = linha?.querySelector(".pericia-valor");
    if (!campo || !linha) return;
    const textoNome = linha.querySelector(".pericia-nome")?.textContent || "";
    const idAtributoPadrao = (textoNome.match(/\((FOR|DES|CON|INT|SAB|CAR)\)/i)?.[1] || "DES").toLowerCase();
    const modifierRaw = parseBonus(campo);
    const modificadorBaseOriginal = typeof getModificadorBaseAtributo === "function" ? getModificadorBaseAtributo(idAtributoPadrao) || 0 : 0;
    const modificadorBaseAtual = typeof getModificadorBaseAtributo === "function" ? getModificadorBaseAtributo(atributo.value) || 0 : 0;
    const modificador = modifierRaw - modificadorBaseOriginal + modificadorBaseAtual;
    modal.querySelector('[name="modificador"]').value = String(modificador);
    const prof = Number(linha.dataset.proficiencia || 0);
    modal.querySelector(".combate-pericia-proficiencia").textContent = prof >= 3 ? "Especialização aplicada ao valor da perícia." : prof === 2 ? "Meia proficiência aplicada ao valor da perícia." : prof === 1 ? "Proficiência aplicada ao valor da perícia." : "Sem proficiência nesta perícia.";
    atualizarTotalPericia(modal);
  }
  function atualizarTotalPericia(modal) {
    const dado = Number.parseInt(modal.querySelector('[name="dado"]').value, 10);
    const mod = Number.parseInt(modal.querySelector('[name="modificador"]').value, 10) || 0;
    const total = Number.isInteger(dado) && dado >= 1 && dado <= 20 ? dado + mod : null;
    const cdValor = modal.querySelector('[name="cd"]').value;
    const cd = cdValor.trim() === "" ? null : Number.parseInt(cdValor, 10);
    modal.querySelector(".combate-pericia-total").textContent = total === null ? "Total: —" : `Dado ${dado} ${mod >= 0 ? "+" : "−"} ${Math.abs(mod)} = ${total}${cd === null ? "" : ` · CD ${cd}: ${total >= cd ? "atingida" : "não atingida"}`}`;
  }
  function abrirModalTestePericiaCombate(opcoes = {}) {
    if (window.__fichaImportacaoTransacaoAtiva) return false;
    const linhas = [...document.querySelectorAll(".pericia-linha")].filter((linha) => linha.querySelector(".pericia-valor") && linha.querySelector(".pericia-nome"));
    const modal = garantirModalPericia(); const select = modal.querySelector('[name="pericia"]'); const attr = modal.querySelector('[name="atributo"]'); const list = modal.querySelector("#combatePericiasLista");
    const anterior = document.activeElement;
    focoAnteriorPericia = anterior;
    list.replaceChildren(...linhas.map((linha) => { const option = document.createElement("option"); option.value = linha.querySelector(".pericia-nome").textContent.trim(); return option; }));
    attr.replaceChildren(...atributos.map((id) => { const option = document.createElement("option"); option.value = id; option.textContent = nomesAtributos[id]; return option; }));
    const linhaOrigem = opcoes.linha || (opcoes.pericia ? linhas.find((linha) => linha.querySelector(".pericia-nome")?.textContent.toLowerCase().includes(opcoes.pericia.toLowerCase())) : null) || linhas[0];
    if (!linhaOrigem) return false;
    select.value = linhaOrigem.querySelector(".pericia-nome").textContent.trim();
    const atributoOriginal = (linhaOrigem.querySelector(".pericia-nome")?.textContent.match(/\((FOR|DES|CON|INT|SAB|CAR)\)/i)?.[1] || "DES").toLowerCase();
    attr.value = opcoes.atributo || atributoOriginal;
    modal.querySelector("#combatePericiaTitulo").textContent = opcoes.acaoOrigem ? `Esconder · Teste de Furtividade` : "Teste de Perícia";
    modal.querySelector('[name="dado"]').value = ""; modal.querySelector('[name="cd"]').value = "";
    modoRolagemPericia = "manual";
    modal.querySelector(".combate-pericia-roll span").textContent = "";
    atualizarPericia(modal);
    select.oninput = () => { const selected = linhas.find((linha) => linha.querySelector(".pericia-nome")?.textContent.trim() === select.value.trim()); if (!selected) return; const defaultAttr = (selected.querySelector(".pericia-nome")?.textContent.match(/\((FOR|DES|CON|INT|SAB|CAR)\)/i)?.[1] || "DES").toLowerCase(); attr.value = defaultAttr; atualizarPericia(modal); };
    attr.onchange = () => atualizarPericia(modal);
    modal.querySelector('[name="dado"]').oninput = () => { modoRolagemPericia = "manual"; atualizarTotalPericia(modal); };
    modal.querySelector('[name="cd"]').oninput = () => atualizarTotalPericia(modal);
    modal.querySelector(".combate-pericia-roll button").onclick = () => { const result = Math.floor(Math.random() * 20) + 1; modoRolagemPericia = "automática"; modal.querySelector('[name="dado"]').value = String(result); modal.querySelector(".combate-pericia-roll span").textContent = `Resultado automático: ${result}. 1 e 20 são valores do dado; não determinam sucesso/falha em perícias.`; atualizarTotalPericia(modal); };
    modal.querySelector("form").onsubmit = (event) => {
      event.preventDefault(); if (skillSubmit || !event.currentTarget.reportValidity()) return;
      const dado = Number.parseInt(modal.querySelector('[name="dado"]').value, 10); const modificador = Number.parseInt(modal.querySelector('[name="modificador"]').value, 10) || 0;
      if (!Number.isInteger(dado) || dado < 1 || dado > 20) return;
      const cdRaw = modal.querySelector('[name="cd"]').value.trim(); const cd = cdRaw === "" ? null : Number.parseInt(cdRaw, 10);
      const selectedLinha = linhas.find((linha) => linha.querySelector(".pericia-nome")?.textContent.trim() === select.value.trim());
      if (!selectedLinha) { select.setCustomValidity("Escolha uma perícia da ficha."); select.reportValidity(); return; }
      select.setCustomValidity("");
      const pericia = selectedLinha.querySelector(".pericia-nome").textContent.replace(/\s*\([^)]*\)\s*$/, "").trim();
      skillSubmit = true;
      const sucesso = registrarTestePericia({ pericia, atributo: nomesAtributos[attr.value], dado, modificador, total: dado + modificador, cd, modoRolagem: modoRolagemPericia, acaoOrigem: opcoes.acaoOrigem || null, tipoAcao: opcoes.tipoAcao || null });
      skillSubmit = false;
      if (sucesso) { modal.classList.remove("ativo"); modal.classList.add("oculto"); modal.setAttribute("aria-hidden", "true"); anterior?.focus?.(); }
    };
    modal.classList.remove("oculto"); modal.classList.add("ativo"); modal.setAttribute("aria-hidden", "false"); select.focus();
    return true;
  }
  window.abrirModalTestePericiaCombate = abrirModalTestePericiaCombate;
  document.addEventListener("DOMContentLoaded", registrarSalvaguardaSemCusto);
})();
