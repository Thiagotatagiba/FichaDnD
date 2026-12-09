(() => {
  const seletor = document.getElementById("antecedenteID");
  const botaoInfo = document.getElementById("btnInfoAntecedente");
  const listaFicha = document.getElementById("talentoAntecedenteLista");
  if (!seletor || !botaoInfo || !listaFicha) return;

  const nomesAtributos = {
    forca: "Força", destreza: "Destreza", constituicao: "Constituição",
    inteligencia: "Inteligência", sabedoria: "Sabedoria", carisma: "Carisma",
  };
  const chavesAtributos = {
    forca: "for", destreza: "des", constituicao: "con",
    inteligencia: "int", sabedoria: "sab", carisma: "car",
  };
  const nomesCaracteristicas = {
    "ability-score-increase": "Aumento de atributo",
    "origin-feat": "Talento de Origem",
    "skill-proficiencies": "Proficiências em perícias",
    "tool-proficiency": "Proficiência em ferramenta",
    "starting-equipment": "Equipamento do antecedente",
  };
  const catalogoUrl = "../assets/data/antecedentes-2024.json?v=antecedentes-descricao-1";
  const talentosUrl = "../assets/data/talentos-2024.json?v=talentos-origem-resumos-2";
  let catalogo = null;
  let catalogoTalentos = null;
  let carregamento = null;
  let dialogo = null;
  let dialogoDetalhe = null;
  let detalheAtual = null;
  let restaurarFoco = null;

  function personagemAtual() {
    if (typeof personagem === "object" && personagem) return personagem;
    return window.personagem && typeof window.personagem === "object" ? window.personagem : null;
  }

  function idSelecionado() {
    return seletor.selectedOptions[0]?.dataset.antecedenteId || null;
  }

  function obterAntecedente(id = idSelecionado()) {
    return catalogo?.antecedentes?.find((item) => item.id === id) || null;
  }

  function talentoDoAntecedente(antecedente) {
    const referencia = antecedente?.talentoOrigem;
    if (!referencia || !Array.isArray(catalogoTalentos?.talentos)) return null;
    return catalogoTalentos.talentos.find((talento) =>
      talento.id === referencia.id || talento.aliases?.includes(referencia.id) ||
      talento.nomeOriginal === referencia.nomeOriginal
    ) || null;
  }

  function registrosImportados() {
    const pessoa = personagemAtual();
    return Array.isArray(pessoa?.propriedadesAntecedente) ? pessoa.propriedadesAntecedente : [];
  }

  function criarDialogos() {
    if (dialogo) return;
    dialogo = document.createElement("dialog");
    dialogo.className = "antecedente-modal";
    dialogo.setAttribute("aria-labelledby", "antecedenteModalTitulo");
    dialogo.innerHTML = `
      <section class="antecedente-modal-conteudo">
        <header class="antecedente-modal-cabecalho">
          <div><p>Características do antecedente</p><h2 id="antecedenteModalTitulo"></h2><span id="antecedenteModalOriginal"></span></div>
          <button type="button" class="antecedente-modal-fechar modal-close-base modal-fechar-xp" aria-label="Fechar"></button>
        </header>
        <div class="antecedente-modal-lista" id="antecedenteModalLista"></div>
        <footer class="antecedente-modal-rodape">Os IDs mantêm o vínculo com o antecedente. A importação será habilitada para cada característica assim que seus efeitos e sua remoção estiverem conectados à ficha.</footer>
      </section>`;
    document.body.appendChild(dialogo);
    dialogo.querySelector(".antecedente-modal-fechar").addEventListener("click", fecharDialogo);
    dialogo.addEventListener("cancel", (evento) => { evento.preventDefault(); fecharDialogo(); });
    // Não fecha no backdrop: o fechamento é sempre explícito pelo botão ou Esc.
    dialogo.addEventListener("click", (evento) => evento.stopPropagation());

    dialogoDetalhe = document.createElement("dialog");
    dialogoDetalhe.className = "antecedente-modal antecedente-modal-detalhe";
    dialogoDetalhe.setAttribute("aria-labelledby", "antecedenteDetalheTitulo");
    dialogoDetalhe.innerHTML = `
      <section class="antecedente-modal-conteudo">
        <header class="antecedente-modal-cabecalho">
          <div><p>Característica do antecedente</p><h2 id="antecedenteDetalheTitulo"></h2></div>
          <button type="button" class="antecedente-modal-fechar modal-close-base modal-fechar-xp" aria-label="Fechar"></button>
        </header>
        <div class="antecedente-modal-descricao" id="antecedenteDetalheDescricao"></div>
        <footer class="antecedente-modal-rodape antecedente-modal-acoes"><button type="button" class="antecedente-excluir" id="btnExcluirCaracteristicaAntecedente">Excluir</button></footer>
      </section>`;
    document.body.appendChild(dialogoDetalhe);
    dialogoDetalhe.querySelector(".antecedente-modal-fechar").addEventListener("click", fecharDetalhe);
    dialogoDetalhe.addEventListener("cancel", (evento) => { evento.preventDefault(); fecharDetalhe(); });
    dialogoDetalhe.addEventListener("click", (evento) => evento.stopPropagation());
    dialogoDetalhe.querySelector("#btnExcluirCaracteristicaAntecedente").addEventListener("click", excluirCaracteristica);

    const estilo = document.createElement("style");
    estilo.textContent = `
      .antecedente-modal{width:min(760px,calc(100% - 28px));max-width:none;max-height:min(88vh,900px);padding:0;overflow:hidden;border:1px solid #cbb79d;border-radius:16px;color:#3f2712;background:#f6f2ea;box-shadow:0 18px 60px #21130a44}
      .antecedente-modal::backdrop{background:#21170dcc;backdrop-filter:blur(3px)}.antecedente-modal-conteudo{display:flex;max-height:min(88vh,900px);flex-direction:column}
      .antecedente-modal-cabecalho{display:flex;justify-content:space-between;gap:16px;padding:18px 22px 14px;border-bottom:1px solid #dfd0bb;background:linear-gradient(180deg,#fff9ef,#f6ead2)}
      .antecedente-modal-cabecalho p{margin:0;color:#8b4513;font-size:.72rem;font-weight:800;letter-spacing:.1em;text-transform:uppercase}.antecedente-modal-cabecalho h2{margin:5px 0;font:700 1.65rem Georgia,serif}.antecedente-modal-cabecalho span{color:#7b664f}
      .antecedente-modal-lista{display:grid;gap:9px;padding:16px 20px;overflow:auto}.antecedente-modal-resumo{margin:0 0 2px;padding:0 2px 12px;border-bottom:1px solid #dfd0bb;color:#59432d;font-size:.92rem;line-height:1.5}.antecedente-feature{padding:12px;border:1px solid #bda68c;border-radius:10px;background:#fffaf2}.antecedente-feature-topo{display:flex;justify-content:space-between;gap:8px}.antecedente-feature h3{margin:0;font-size:1rem}.antecedente-feature small{color:#8b4513;font-size:.68rem;font-weight:800;text-transform:uppercase}.antecedente-feature p{margin:7px 0 10px;color:#7b664f;white-space:pre-line}.antecedente-feature-acoes{display:flex;justify-content:flex-end;align-items:flex-end;gap:10px}.antecedente-feature-acoes span{margin-right:auto;color:#7b664f;font-size:.78rem}.antecedente-feature-acoes button,.antecedente-excluir{padding:7px 14px;border:1px solid #8b4513;border-radius:8px;color:white;background:#8b4513;font-weight:700;cursor:pointer}.antecedente-feature-acoes button:disabled{border-color:#b7a893;color:#746654;background:#e7dfd3;cursor:default}.antecedente-feature-acoes .antecedente-score-controles{flex:1;margin:0 auto 0 0}
      .antecedente-score-controles{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0}.antecedente-score-linha{display:flex;align-items:center;gap:5px;padding:5px 7px;border:1px solid #dfd0bb;border-radius:8px;background:#faf4ea;font-size:.82rem}.antecedente-score-linha span{min-width:78px;font-weight:650}.antecedente-score-linha button{width:25px;height:25px;padding:0;border:1px solid #cbb79d;border-radius:6px;color:#6f3610;background:#fffaf2;font-weight:800;cursor:pointer}.antecedente-score-linha button:disabled{opacity:.45;cursor:default}.antecedente-score-linha output{min-width:13px;text-align:center;font-weight:750}
      .antecedente-modal-rodape{padding:12px 20px;border-top:1px solid #dfd0bb;color:#7b664f;font-size:.82rem}.antecedente-modal-descricao{padding:18px 22px;overflow:auto;color:#59432d;white-space:pre-line}.antecedente-modal-acoes{display:flex;justify-content:flex-end}.antecedente-excluir{border-color:#a74831;background:#a74831}
      @media(max-width:560px){.antecedente-modal-cabecalho,.antecedente-modal-lista{padding-right:15px;padding-left:15px}.antecedente-modal-rodape{padding-right:15px;padding-left:15px}}
    `;
    document.head.appendChild(estilo);
  }

  async function carregarCatalogo() {
    if (catalogo) return catalogo;
    if (!carregamento) carregamento = fetch(catalogoUrl).then((resposta) => {
      if (!resposta.ok) throw new Error("Não foi possível carregar os antecedentes.");
      return resposta.json();
    }).then(async (dados) => {
      if (dados?.sistema !== "dnd5e-2024" || !Array.isArray(dados.antecedentes)) throw new Error("Catálogo de antecedentes inválido ou incompatível.");
      catalogo = dados;
      try {
        const respostaTalentos = await fetch(talentosUrl);
        if (!respostaTalentos.ok) throw new Error("Não foi possível carregar o catálogo de talentos de 2024.");
        const dadosTalentos = await respostaTalentos.json();
        if (dadosTalentos?.sistema !== "dnd5e-2024" || !Array.isArray(dadosTalentos.talentos)) throw new Error("Catálogo de talentos inválido ou incompatível.");
        catalogoTalentos = dadosTalentos;
      } catch (erro) {
        console.warn("O catálogo de talentos não está disponível; a importação do Talento de Origem ficará desabilitada.", erro);
      }
      return dados;
    }).finally(() => { carregamento = null; });
    return carregamento;
  }

  function mudarVisibilidadeBotao() {
    botaoInfo.hidden = !idSelecionado();
  }

  function descricaoCaracteristica(tipo, antecedente) {
    switch (tipo) {
      case "ability-score-increase":
        return `Agora é sua vez de escolher!\nVocê pode aumentar um atributo em 2 e outro em 1, ou aumentar três atributos em 1.\n\nAtributos disponíveis: ${(antecedente.atributos || []).map((item) => nomesAtributos[item] || item).join(" · ")}.`;
      case "origin-feat":
        return `Você adquire o talento ${antecedente.talentoOrigem?.nome || "de origem"}. Consulte esse talento na seção Talento da aba Status após importar.`;
      case "skill-proficiencies":
        return `Você recebe proficiência nas perícias: ${(antecedente.pericias || []).map((item) => typeof item === "string" ? item : item.nome).join(" · ")}.`;
      case "tool-proficiency":
        return `Você recebe proficiência em ferramenta: ${(antecedente.ferramentas || []).join(" · ")}.`;
      case "starting-equipment": {
        const itens = antecedente.equipamento?.itens || [];
        return `Pacote Inicial: ${itens.join(" · ")}\nAlternativa: 50 PO`;
      }
      default: return "Característica do antecedente.";
    }
  }

  function atualizarListaImportada() {
    const pessoa = personagemAtual();
    if (!pessoa) return;
    const antecedente = obterAntecedente(pessoa.antecedenteId || idSelecionado());
    const registros = registrosImportados();
    const botaoAdicionar = listaFicha.querySelector(".talento-botao-add");
    listaFicha.querySelectorAll("[data-propriedade-antecedente]").forEach((item) => item.remove());
    if (antecedente && registros.length) {
      registros.forEach((registro) => {
        const tipo = Object.keys(antecedente.caracteristicasIds || {}).find((chave) => antecedente.caracteristicasIds[chave] === registro.id);
        if (!tipo) return;
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "talento-item imported-item-button antecedente-propriedade-item";
        botao.dataset.propriedadeAntecedente = registro.id;
        botao.textContent = nomesCaracteristicas[tipo] || tipo;
        botao.addEventListener("click", () => abrirDetalhe(registro, antecedente, tipo));
        listaFicha.insertBefore(botao, botaoAdicionar || null);
      });
    }

    const listaTalentos = document.getElementById("talentoOutroLista");
    if (!listaTalentos) return;
    const botaoNovoTalento = listaTalentos.querySelector(".talento-botao-add");
    listaTalentos.querySelectorAll("[data-talento-antecedente]").forEach((item) => item.remove());
    const registroTalento = registros.find((registro) => {
      const tipo = Object.keys(antecedente?.caracteristicasIds || {}).find((chave) => antecedente.caracteristicasIds[chave] === registro.id);
      return tipo === "origin-feat" && registro.talentoId;
    });
    const talento = antecedente && registroTalento ? talentoDoAntecedente(antecedente) : null;
    if (!talento || talento.id !== registroTalento.talentoId || window.FichaDnDTalentos?.contemId?.(talento.id)) return;
    const botaoTalento = document.createElement("button");
    botaoTalento.type = "button";
    botaoTalento.className = "talento-item imported-item-button antecedente-talento-item";
    botaoTalento.dataset.talentoAntecedente = registroTalento.id;
    botaoTalento.textContent = talento.nome;
    botaoTalento.title = `Talento de Origem do antecedente ${antecedente.nome}`;
    botaoTalento.addEventListener("click", () => window.FichaDnDTalentos?.abrirConsultaOrigin?.({
      ...talento,
      descricao: `Você recebeu este talento por meio do antecedente ${antecedente.nome}.`,
      tipo: "Talento de Origem",
      origemAntecedente: antecedente.nome,
      listaMagias: ({
        "magic-initiate-cleric": "Clérigo",
        "magic-initiate-druid": "Druida",
        "magic-initiate-wizard": "Mago",
      })[antecedente.talentoOrigem?.id] || null,
    }));
    listaTalentos.insertBefore(botaoTalento, botaoNovoTalento || null);
  }

  function renderizarCaracteristicas(antecedente) {
    const destino = dialogo.querySelector("#antecedenteModalLista");
    destino.replaceChildren();
    dialogo.querySelector("#antecedenteModalTitulo").textContent = antecedente.nome;
    dialogo.querySelector("#antecedenteModalOriginal").textContent = `Nome original: ${antecedente.nomeOriginal}`;
    if (antecedente.descricaoNarrativa) {
      const resumo = document.createElement("p");
      resumo.className = "antecedente-modal-resumo";
      resumo.textContent = antecedente.descricaoNarrativa;
      destino.appendChild(resumo);
    }
    Object.entries(nomesCaracteristicas).forEach(([tipo, titulo]) => {
      const id = antecedente.caracteristicasIds?.[tipo];
      if (!id) return;
      const card = document.createElement("article");
      card.className = "antecedente-feature";
      card.dataset.caracteristicaId = id;
      const topo = document.createElement("div"); topo.className = "antecedente-feature-topo";
      const h3 = document.createElement("h3"); h3.textContent = titulo;
      const tipoLabel = document.createElement("small"); tipoLabel.textContent = tipo;
      topo.append(h3, tipoLabel);
      const descricao = document.createElement("p"); descricao.textContent = descricaoCaracteristica(tipo, antecedente);
      let controles = null;
      if (tipo === "ability-score-increase") {
        controles = document.createElement("div");
        controles.className = "antecedente-score-controles";
        (antecedente.atributos || []).forEach((atributo) => {
          const linha = document.createElement("label");
          linha.className = "antecedente-score-linha";
          const nome = document.createElement("span"); nome.textContent = nomesAtributos[atributo] || atributo;
          const diminuir = document.createElement("button"); diminuir.type = "button"; diminuir.textContent = "−"; diminuir.setAttribute("aria-label", `Diminuir ${nomesAtributos[atributo] || atributo}`);
          const valor = document.createElement("output"); valor.textContent = "0";
          const aumentar = document.createElement("button"); aumentar.type = "button"; aumentar.textContent = "+"; aumentar.setAttribute("aria-label", `Aumentar ${nomesAtributos[atributo] || atributo}`);
          linha.append(nome, diminuir, valor, aumentar); controles.appendChild(linha);
        });
      }
      const acoes = document.createElement("div"); acoes.className = "antecedente-feature-acoes";
      const registroExistente = registrosImportados().find((item) => item.id === id);
      const importado = !!registroExistente;
      const botao = document.createElement("button"); botao.type = "button";
      botao.textContent = importado ? "Importado" : "Importar";
      const talentoOrigem = tipo === "origin-feat" ? talentoDoAntecedente(antecedente) : null;
      botao.disabled = importado || (tipo !== "ability-score-increase" && !(tipo === "origin-feat" && talentoOrigem));
      if (tipo === "ability-score-increase") {
        botao.disabled = importado;
        const valores = Object.fromEntries((antecedente.atributos || []).map((atributo) => [atributo, 0]));
        const linhas = [...controles.querySelectorAll(".antecedente-score-linha")];
        const atualizarEstado = () => {
          const soma = Object.values(valores).reduce((total, item) => total + item, 0);
          botao.disabled = importado || soma !== 3;
          linhas.forEach((linha, indice) => {
            const atributo = antecedente.atributos[indice];
            const botoes = linha.querySelectorAll("button");
            linha.querySelector("output").textContent = String(valores[atributo]);
            botoes[0].disabled = valores[atributo] <= 0;
            botoes[1].disabled = valores[atributo] >= 2 || soma >= 3;
          });
        };
        linhas.forEach((linha, indice) => {
          const atributo = antecedente.atributos[indice];
          const [menos, mais] = linha.querySelectorAll("button");
          menos.addEventListener("click", () => { valores[atributo] = Math.max(0, valores[atributo] - 1); atualizarEstado(); });
          mais.addEventListener("click", () => { valores[atributo] = Math.min(2, valores[atributo] + 1); atualizarEstado(); });
        });
        if (registroExistente?.atributos) Object.entries(registroExistente.atributos).forEach(([idAtributo, valor]) => {
          const atributo = Object.keys(chavesAtributos).find((chave) => chavesAtributos[chave] === idAtributo);
          if (atributo && Object.hasOwn(valores, atributo)) valores[atributo] = Number(valor) || 0;
        });
        atualizarEstado();
        botao.addEventListener("click", () => importarAtributos(id, antecedente, valores));
      } else if (tipo === "origin-feat" && talentoOrigem) {
        botao.addEventListener("click", () => importarTalentoOrigem(id, antecedente, talentoOrigem));
      } else {
        botao.textContent = "Em breve";
        botao.title = "A importação desta característica será habilitada quando sua aplicação e reversão estiverem conectadas.";
      }
      if (controles) acoes.append(controles);
      acoes.append(botao);
      card.append(topo, descricao, acoes); destino.appendChild(card);
    });
  }

  async function abrirDialogo() {
    try {
      const dados = await carregarCatalogo();
      const antecedente = obterAntecedente();
      if (!antecedente) return;
      criarDialogos();
      restaurarFoco = document.activeElement;
      renderizarCaracteristicas(antecedente);
      dialogo.showModal();
      dialogo.querySelector(".antecedente-modal-fechar").focus();
    } catch (erro) {
      console.error("Falha ao abrir características do antecedente:", erro);
      window.alert("Não foi possível carregar as características deste antecedente.");
    }
  }

  function fecharDialogo() {
    if (dialogo?.open) dialogo.close();
    restaurarFoco?.focus?.();
  }

  function abrirDetalhe(registro, antecedente, tipo) {
    criarDialogos();
    detalheAtual = { registro, antecedente, tipo };
    dialogoDetalhe.querySelector("#antecedenteDetalheTitulo").textContent = nomesCaracteristicas[tipo] || tipo;
    let descricao = descricaoCaracteristica(tipo, antecedente);
    if (tipo === "ability-score-increase") {
      const escolhas = Object.entries(registro.atributos || {}).map(([id, valor]) => {
        const atributo = Object.keys(chavesAtributos).find((chave) => chavesAtributos[chave] === id);
        return atributo ? `+${valor} ${nomesAtributos[atributo]}` : null;
      }).filter(Boolean);
      descricao += `\n\nSua escolha: ${escolhas.join(" · ") || "não registrada"}.`;
    }
    dialogoDetalhe.querySelector("#antecedenteDetalheDescricao").textContent = descricao;
    dialogoDetalhe.showModal();
    dialogoDetalhe.querySelector(".antecedente-modal-fechar").focus();
  }

  function fecharDetalhe() {
    if (dialogoDetalhe?.open) dialogoDetalhe.close();
    detalheAtual = null;
  }

  function excluirCaracteristica() {
    if (!detalheAtual || !["ability-score-increase", "origin-feat"].includes(detalheAtual.tipo)) {
      window.alert("A exclusão reversível desta característica ainda não está conectada. Nenhum efeito foi alterado.");
      return;
    }
    const { registro } = detalheAtual;
    if (detalheAtual.tipo === "ability-score-increase") {
      if (!window.confirm("Excluir o aumento de atributo? Os pontos concedidos por esta característica serão removidos da ficha.")) return;
      Object.entries(registro.atributos || {}).forEach(([atributo, aumento]) => {
        const campo = document.getElementById(atributo);
        if (!campo) return;
        const valorAnterior = Number(registro.atributosAntes?.[atributo]);
        campo.value = String(Number.isFinite(valorAnterior) ? valorAnterior : Math.max(0, (Number(campo.value) || 0) - Number(aumento || 0)));
        campo.dispatchEvent(new Event("input", { bubbles: true }));
        campo.dispatchEvent(new Event("change", { bubbles: true }));
      });
    } else if (!window.confirm("Excluir o Talento de Origem? Ele deixará de aparecer na seção Talento da aba Status.")) return;
    const antecedente = detalheAtual.antecedente;
    window.FichaDnDAntecedenteIdentidade?.removerCaracteristica(registro.id);
    fecharDetalhe();
    atualizarListaImportada();
    if (dialogo?.open) renderizarCaracteristicas(antecedente || obterAntecedente());
  }

  function importarTalentoOrigem(id, antecedente, talento) {
    try {
      if (typeof window.FichaDnDAntecedenteIdentidade?.registrarCaracteristica !== "function") throw new Error("Não foi possível registrar a característica do antecedente.");
      window.FichaDnDAntecedenteIdentidade.registrarCaracteristica(id, { talentoId: talento.id });
    } catch (erro) {
      window.alert(erro.message || "Não foi possível importar o Talento de Origem.");
      return;
    }
    atualizarListaImportada();
    renderizarCaracteristicas(antecedente);
  }

  function importarAtributos(id, antecedente, valores) {
    const pessoa = personagemAtual();
    const aumentos = Object.fromEntries(Object.entries(valores).filter(([atributo, valor]) => Object.hasOwn(chavesAtributos, atributo) && Number(valor) > 0).map(([atributo, valor]) => [chavesAtributos[atributo], Number(valor)]));
    if (!pessoa || Object.values(aumentos).reduce((total, valor) => total + valor, 0) !== 3) return;
    for (const [atributo, aumento] of Object.entries(aumentos)) {
      const campo = document.getElementById(atributo);
      if (!campo || Number(campo.value) + aumento > 20) {
        window.alert("A pontuação de atributo não pode ultrapassar 20.");
        return;
      }
    }
    const atributosAntes = Object.fromEntries(Object.keys(aumentos).map((atributo) => [atributo, Number(document.getElementById(atributo).value) || 0]));
    Object.entries(aumentos).forEach(([atributo, aumento]) => {
      const campo = document.getElementById(atributo);
      campo.value = String((Number(campo.value) || 0) + aumento);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.dispatchEvent(new Event("change", { bubbles: true }));
    });
    try {
      if (typeof window.FichaDnDAntecedenteIdentidade?.registrarCaracteristica !== "function") throw new Error("Não foi possível registrar a característica.");
      window.FichaDnDAntecedenteIdentidade.registrarCaracteristica(id, { atributos: aumentos, atributosAntes });
    } catch (erro) {
      Object.entries(atributosAntes).forEach(([atributo, valor]) => {
        const campo = document.getElementById(atributo);
        campo.value = String(valor);
        campo.dispatchEvent(new Event("input", { bubbles: true }));
        campo.dispatchEvent(new Event("change", { bubbles: true }));
      });
      window.alert(erro.message || "Não foi possível importar o aumento de atributo.");
      return;
    }
    atualizarListaImportada();
    renderizarCaracteristicas(antecedente);
  }

  window.FichaDnDAntecedentes = Object.freeze({
    reconciliarLista: atualizarListaImportada,
  });

  seletor.addEventListener("change", (evento) => {
    const propriedades = registrosImportados();
    const antecedenteRegistrado = personagemAtual()?.antecedenteId;
    if (propriedades.length && antecedenteRegistrado && idSelecionado() !== antecedenteRegistrado) {
      const opcaoAnterior = Array.from(seletor.options).find((opcao) => opcao.dataset.antecedenteId === antecedenteRegistrado);
      if (opcaoAnterior) seletor.value = opcaoAnterior.value;
      evento.stopImmediatePropagation();
      window.alert("Remova as características importadas do antecedente atual antes de escolher outro.");
    }
  }, true);

  botaoInfo.addEventListener("click", abrirDialogo);
  seletor.addEventListener("change", mudarVisibilidadeBotao);
  window.addEventListener("ficha:dados-aplicados", () => {
    mudarVisibilidadeBotao();
    atualizarListaImportada();
  });
  window.addEventListener("DOMContentLoaded", async () => {
    mudarVisibilidadeBotao();
    try { await carregarCatalogo(); atualizarListaImportada(); } catch (erro) { console.error(erro); }
  }, { once: true });
  if (document.readyState !== "loading") {
    mudarVisibilidadeBotao();
    carregarCatalogo().then(atualizarListaImportada).catch((erro) => console.error(erro));
  }
})();
