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

  const nomesAtributos = { for: "Força", des: "Destreza", con: "Constituição", int: "Inteligência", sab: "Sabedoria", car: "Carisma" };
  let skillOverlay = null;
  let skillSubmit = false;
  let skillRolling = false;
  let skillProgrammaticRoll = false;
  let skillHistory = [];
  let modoRolagemPericia = "manual";
  let focoAnteriorPericia = null;
  function garantirModalPericia() {
    if (skillOverlay?.isConnected) return skillOverlay;
    skillOverlay = document.createElement("div");
    skillOverlay.className = "modal-overlay-base combate-pericia-overlay oculto";
    skillOverlay.setAttribute("aria-hidden", "true");
    skillOverlay.innerHTML = `<section class="modal-base combate-pericia-modal" role="dialog" aria-modal="true" aria-labelledby="combatePericiaTitulo">
      <header class="modal-header-base combate-pericia-header"><h2 id="combatePericiaTitulo">Teste de Perícia</h2><button type="button" class="modal-fechar-xp" aria-label="Fechar janela">×</button></header>
      <form>
        <div class="combate-pericia-form-grid">
          <label>Perícia<select name="pericia" class="combate-pericia-select" aria-label="Perícia" required></select></label>
        </div>
        <section class="dado-modal combate-pericia-dado-bloco" aria-label="Rolagem do teste">
          <div class="dado-modal-cabecalho"><span class="dado-modal-titulo">Rolagem de perícia</span></div>
          <div class="dado-modal-rolagem dado-modal-calculo">
            <div class="dado-modal-coluna"><div class="dado-modal-campo dado-modal-campo-com-dado dado-modal-grupo-dado">
              <span class="dado-modal-campo-rotulo">Dado</span>
              <div class="dado-modal-botao-coluna"><button type="button" id="combatePericiaRolar" class="botao-dado" aria-label="Rolar 1d20" title="Rolar 1d20"><span class="botao-dado-icone" aria-hidden="true">🎲</span></button><span class="dado-modal-nota">1d20</span></div>
              <input id="combatePericiaDado" name="dado" type="number" min="1" max="20" step="1" inputmode="numeric" autocomplete="off" required aria-label="Resultado manual do d20">
            </div></div>
            <div class="dado-modal-bonus-bloco"><output id="combatePericiaModificador" name="modificador" class="dado-modal-bonus">+0</output><span class="dado-modal-bonus-detalhe">Modificador</span></div>
            <div class="dado-modal-total" aria-live="polite" aria-atomic="true"><span>Total:</span><strong id="combatePericiaTotal">—</strong></div>
          </div>
          <div class="dado-modal-historico ataque-modal-historico"><span class="ataque-modal-historico-rotulo">Histórico:</span><span id="combatePericiaHistorico" class="dado-modal-historico-lista">—</span></div>
          <p class="combate-pericia-roll-status" aria-live="polite"></p>
        </section>
        <p class="combate-pericia-proficiencia" aria-live="polite"></p>
        <div class="combate-pericia-acoes"><button type="button" class="ataque-botao" data-cancelar>Cancelar</button><button type="submit" class="ataque-botao">Registrar teste</button></div>
      </form>
    </section>`;
    document.body.append(skillOverlay);
    const fechar = () => { if (skillSubmit) return; skillOverlay.classList.remove("ativo"); skillOverlay.classList.add("oculto"); skillOverlay.setAttribute("aria-hidden", "true"); focoAnteriorPericia?.focus?.(); };
    skillOverlay.querySelector("[aria-label='Fechar janela']").addEventListener("click", fechar);
    skillOverlay.querySelector("[data-cancelar]").addEventListener("click", fechar);
    skillOverlay.addEventListener("click", (event) => { if (event.target === skillOverlay) event.preventDefault(); });
    skillOverlay.addEventListener("click", (event) => {
      const historico = event.target.closest("[data-valor-rolagem]");
      if (!historico || skillRolling) return;
      const campo = skillOverlay.querySelector('[name="dado"]');
      skillProgrammaticRoll = true;
      campo.value = historico.dataset.valorRolagem;
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.dispatchEvent(new Event("change", { bubbles: true }));
      skillProgrammaticRoll = false;
      modoRolagemPericia = "histórico";
      skillOverlay.querySelector(".combate-pericia-roll-status").textContent = `Resultado ${campo.value} selecionado no histórico.`;
      campo.focus();
      campo.select?.();
    });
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
  function atualizarHistoricoPericia() {
    const lista = skillOverlay?.querySelector("#combatePericiaHistorico");
    if (!lista) return;
    if (!skillHistory.length) { lista.textContent = "—"; return; }
    const maior = Math.max(...skillHistory);
    const menor = Math.min(...skillHistory);
    lista.innerHTML = [...skillHistory].reverse().map((valor) => {
      const sufixo = valor === maior ? "⇧" : valor === menor ? "⇩" : "";
      return typeof window.criarBotaoHistoricoDado === "function"
        ? window.criarBotaoHistoricoDado(valor, sufixo, valor === maior || valor === menor)
        : `<button type="button" class="dado-modal-historico-rolagem" data-valor-rolagem="${valor}">${valor}${sufixo}</button>`;
    }).join(", ");
  }
  async function rolarPericia(modal) {
    if (skillRolling || skillSubmit) return false;
    const campo = modal.querySelector('[name="dado"]');
    const botao = modal.querySelector("#combatePericiaRolar");
    const status = modal.querySelector(".combate-pericia-roll-status");
    if (typeof window.animarRolagemNoCampo !== "function") {
      status.textContent = "A rolagem animada não está disponível. Informe o resultado do d20 manualmente.";
      return false;
    }
    const epoch = window.__fichaImportacaoEpoch || 0;
    skillRolling = true;
    skillProgrammaticRoll = true;
    campo.disabled = true;
    botao.disabled = true;
    botao.classList.add("rolando");
    status.textContent = "Rolando 1d20…";
    try {
      const resultado = await window.animarRolagemNoCampo(campo, 1, 20, 1000, 60);
      skillProgrammaticRoll = false;
      if (!resultado || !modal.classList.contains("ativo") || (window.__fichaImportacaoEpoch || 0) !== epoch || window.__fichaImportacaoTransacaoAtiva) return false;
      const face = resultado.resultados?.[0];
      if (!Number.isInteger(face) || face < 1 || face > 20) return false;
      skillHistory.push(face);
      modoRolagemPericia = "automática";
      atualizarHistoricoPericia();
      status.textContent = "";
      atualizarTotalPericia(modal);
      return true;
    } catch (erro) {
      status.textContent = "Não foi possível rolar o dado. Informe o resultado manualmente.";
      return false;
    } finally {
      skillProgrammaticRoll = false;
      skillRolling = false;
      campo.disabled = false;
      botao.disabled = false;
      botao.classList.remove("rolando");
    }
  }
  function atualizarPericia(modal) {
    const select = modal.querySelector('[name="pericia"]');
    const linha = [...document.querySelectorAll(".pericia-linha")].find((item) => item.querySelector(".pericia-nome")?.textContent.trim() === select.value.trim());
    const campo = linha?.querySelector(".pericia-valor");
    if (!campo || !linha) return;
    const modifierRaw = parseBonus(campo);
    const modificador = modifierRaw;
    modal.querySelector('[name="modificador"]').value = `${modificador >= 0 ? "+" : ""}${modificador}`;
    const prof = Number(linha.dataset.proficiencia || 0);
    modal.querySelector(".combate-pericia-proficiencia").textContent = prof >= 3 ? "Especialização aplicada ao valor da perícia." : prof === 2 ? "Meia proficiência aplicada ao valor da perícia." : prof === 1 ? "Proficiência aplicada ao valor da perícia." : "Sem proficiência nesta perícia.";
    atualizarTotalPericia(modal);
  }
  function atualizarTotalPericia(modal) {
    const dado = Number.parseInt(modal.querySelector('[name="dado"]').value, 10);
    const mod = Number.parseInt(modal.querySelector('[name="modificador"]').value, 10) || 0;
    const total = Number.isInteger(dado) && dado >= 1 && dado <= 20 ? dado + mod : null;
    modal.querySelector("#combatePericiaTotal").textContent = total === null ? "—" : String(total);
  }
  function abrirModalTestePericiaCombate(opcoes = {}) {
    if (window.__fichaImportacaoTransacaoAtiva || skillRolling) return false;
    const linhas = [...document.querySelectorAll(".pericia-linha")].filter((linha) => linha.querySelector(".pericia-valor") && linha.querySelector(".pericia-nome"))
      .sort((a, b) => a.querySelector(".pericia-nome").textContent.trim().localeCompare(b.querySelector(".pericia-nome").textContent.trim(), "pt-BR", { sensitivity: "base" }));
    const modal = garantirModalPericia(); const select = modal.querySelector('[name="pericia"]');
    const anterior = document.activeElement;
    focoAnteriorPericia = anterior;
    select.replaceChildren(...linhas.map((linha) => { const option = document.createElement("option"); const nome = linha.querySelector(".pericia-nome").textContent.trim(); option.value = nome; option.textContent = nome.replace(/\s*\([^)]*\)\s*$/, "").trim(); return option; }));
    const linhaOrigem = opcoes.linha || (opcoes.pericia ? linhas.find((linha) => linha.querySelector(".pericia-nome")?.textContent.toLowerCase().includes(opcoes.pericia.toLowerCase())) : null) || linhas[0];
    if (!linhaOrigem) return false;
    select.value = linhaOrigem.querySelector(".pericia-nome").textContent.trim();
    modal.querySelector("#combatePericiaTitulo").textContent = opcoes.acaoOrigem ? `Esconder · Teste de Furtividade` : "Teste de Perícia";
    modal.querySelector('[name="dado"]').value = "";
    modoRolagemPericia = "manual";
    skillHistory = [];
    atualizarHistoricoPericia();
    modal.querySelector(".combate-pericia-roll-status").textContent = "";
    atualizarPericia(modal);
    select.onchange = () => atualizarPericia(modal);
    modal.querySelector('[name="dado"]').oninput = () => { if (!skillProgrammaticRoll) modoRolagemPericia = "manual"; atualizarTotalPericia(modal); };
    modal.querySelector("#combatePericiaRolar").onclick = () => rolarPericia(modal);
    modal.querySelector("form").onsubmit = (event) => {
      event.preventDefault(); if (skillSubmit || skillRolling || !event.currentTarget.reportValidity()) return;
      const dado = Number.parseInt(modal.querySelector('[name="dado"]').value, 10); const modificador = Number.parseInt(modal.querySelector('[name="modificador"]').value, 10) || 0;
      if (!Number.isInteger(dado) || dado < 1 || dado > 20) return;
      const selectedLinha = linhas.find((linha) => linha.querySelector(".pericia-nome")?.textContent.trim() === select.value.trim());
      if (!selectedLinha) { select.setCustomValidity("Escolha uma perícia da ficha."); select.reportValidity(); return; }
      select.setCustomValidity("");
      const pericia = selectedLinha.querySelector(".pericia-nome").textContent.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const idAtributo = (selectedLinha.querySelector(".pericia-nome")?.textContent.match(/\((FOR|DES|CON|INT|SAB|CAR)\)/i)?.[1] || "DES").toLowerCase();
      skillSubmit = true;
      const sucesso = registrarTestePericia({ pericia, atributo: nomesAtributos[idAtributo], dado, modificador, total: dado + modificador, modoRolagem: modoRolagemPericia, acaoOrigem: opcoes.acaoOrigem || null, tipoAcao: opcoes.tipoAcao || null });
      skillSubmit = false;
      if (sucesso) { modal.classList.remove("ativo"); modal.classList.add("oculto"); modal.setAttribute("aria-hidden", "true"); anterior?.focus?.(); }
    };
    modal.classList.remove("oculto"); modal.classList.add("ativo"); modal.setAttribute("aria-hidden", "false"); select.focus();
    return true;
  }
  window.abrirModalTestePericiaCombate = abrirModalTestePericiaCombate;
  document.addEventListener("DOMContentLoaded", registrarSalvaguardaSemCusto);
})();
