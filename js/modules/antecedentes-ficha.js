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
  const nomesPericiasFicha = {
    "animal-handling": "Lidar com Animais",
    performance: "Atuação",
    "sleight-of-hand": "Prestidigitação",
  };
  const nomesFerramentasFicha = {
    "forgery-kit": "Kit de Falsificação",
  };
  const idsFerramentasFicha = Object.fromEntries(Object.entries(nomesFerramentasFicha).map(([id, nome]) => [normalizarTexto(nome), id]));
  const nomesCaracteristicas = {
    "ability-score-increase": "Aumento de atributo",
    "origin-feat": "Talento de Origem",
    "skill-proficiencies": "Proficiências em perícias",
    "tool-proficiency": "Proficiência em ferramenta",
    "starting-equipment": "Equipamento do antecedente",
  };
  const catalogoUrl = "../assets/data/antecedentes-2024.json?v=antecedentes-descricao-1";
  const talentosUrl = "../assets/data/talentos-2024.json?v=talentos-origem-resumos-2";
  const instrumentosUrl = "../assets/data/itens/outros/instrumentos-musicais.json?v=instrumentos-3";
  let catalogo = null;
  let catalogoTalentos = null;
  let instrumentosCatalogo = [];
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

  function nomeTalentoOrigem(antecedente) {
    return talentoDoAntecedente(antecedente)?.nome || antecedente.talentoOrigem?.nome || "de origem";
  }

  function registrosImportados() {
    const pessoa = personagemAtual();
    return Array.isArray(pessoa?.propriedadesAntecedente) ? pessoa.propriedadesAntecedente : [];
  }

  function campoAtributo(id) {
    return document.getElementById(`atrib_${id}`);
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
        <footer class="antecedente-modal-rodape"><span>Os IDs mantêm o vínculo com o antecedente. A importação será habilitada para cada característica assim que seus efeitos e sua remoção estiverem conectados à ficha.</span><button type="button" class="antecedente-personalizada">Adicionar característica personalizada</button></footer>
      </section>`;
    document.body.appendChild(dialogo);
    dialogo.querySelector(".antecedente-modal-fechar").addEventListener("click", fecharDialogo);
    dialogo.querySelector(".antecedente-personalizada").addEventListener("click", () => {
      fecharDialogo();
      window.adicionarNovaCaracteristica?.("antecedente");
    });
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
      .antecedente-modal-lista{display:grid;gap:9px;padding:16px 20px;overflow:auto}.antecedente-modal-resumo{margin:0 0 2px;padding:0 2px 12px;border-bottom:1px solid #dfd0bb;color:#59432d;font-size:.92rem;line-height:1.5}.antecedente-feature{padding:12px;border:1px solid #bda68c;border-radius:10px;background:#fffaf2}.antecedente-feature-topo{display:flex;justify-content:space-between;gap:8px}.antecedente-feature h3{margin:0;font-size:1rem}.antecedente-feature small{color:#8b4513;font-size:.68rem;font-weight:800;text-transform:uppercase}.antecedente-feature p{margin:7px 0 10px;color:#7b664f;white-space:pre-line}.antecedente-pericias-linha{display:inline-block;margin-top:4px}.antecedente-feature-colunas{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:end}.antecedente-feature-colunas .antecedente-feature-topo{grid-column:1/-1}.antecedente-feature-colunas p{margin-bottom:0}.antecedente-feature-colunas .antecedente-feature-acoes{align-self:end}.antecedente-feature-acoes{display:flex;justify-content:flex-end;align-items:flex-end;gap:10px}.antecedente-feature-acoes span{margin-right:auto;color:#7b664f;font-size:.78rem}.antecedente-feature-acoes button,.antecedente-excluir{width:max-content;padding:7px 14px;border:1px solid #8b4513;border-radius:8px;color:white;background:#8b4513;font-weight:700;cursor:pointer}.antecedente-feature-acoes button:disabled{border-color:#b7a893;color:#746654;background:#e7dfd3;cursor:default}.antecedente-feature-acoes .antecedente-score-controles{flex:1;margin:0 auto 0 0}
      .antecedente-score-controles{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0}.antecedente-score-linha{display:flex;align-items:center;gap:5px;padding:5px 7px;border:1px solid #dfd0bb;border-radius:8px;background:#faf4ea;font-size:.82rem}.antecedente-score-linha span{min-width:78px;font-weight:650}.antecedente-score-linha button{width:25px;height:25px;padding:0;border:1px solid #cbb79d;border-radius:6px;color:#6f3610;background:#fffaf2;font-weight:800;cursor:pointer}.antecedente-score-linha button:disabled{opacity:.45;cursor:default}.antecedente-score-linha output{min-width:13px;text-align:center;font-weight:750}
      .antecedente-modal-rodape{display:flex;align-items:center;gap:12px;padding:12px 20px;border-top:1px solid #dfd0bb;color:#7b664f;font-size:.82rem}.antecedente-modal-rodape>span{flex:1}.antecedente-personalizada{padding:7px 10px;border:1px dashed #8b4513;border-radius:8px;color:#8b4513;background:transparent;font:650 .8rem/1.3 MedievalSharp,serif;cursor:pointer}.antecedente-personalizada:hover,.antecedente-personalizada:focus-visible{background:#f3e3c5;outline:2px solid #8b451344;outline-offset:1px}.antecedente-modal-descricao{padding:18px 22px;overflow:auto;color:#59432d;white-space:pre-line}.antecedente-modal-acoes{display:flex;justify-content:flex-end}.antecedente-excluir{border-color:#a74831;background:#a74831}
      @media(max-width:560px){.antecedente-modal-cabecalho,.antecedente-modal-lista{padding-right:15px;padding-left:15px}.antecedente-modal-rodape{padding-right:15px;padding-left:15px}.antecedente-feature-colunas{grid-template-columns:1fr}.antecedente-feature-colunas .antecedente-feature-topo{grid-column:auto}.antecedente-feature-colunas .antecedente-feature-acoes{justify-content:flex-end}}
    `;
    estilo.textContent += `
      .antecedente-modal{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;font-size:15px;line-height:1.45}
      .antecedente-modal-cabecalho{padding:20px 24px 16px}
      .antecedente-modal-cabecalho h2{font-size:1.55rem;line-height:1.2;letter-spacing:.01em}
      .antecedente-modal-lista{gap:12px;padding:18px 22px}
      .antecedente-modal-resumo{font-size:.94rem;line-height:1.6;padding-bottom:14px}
      .antecedente-feature{padding:14px 15px;border-color:#c8b49a}
      .antecedente-feature-topo{align-items:baseline}
      .antecedente-feature h3{font-size:1.02rem;letter-spacing:.01em}
      .antecedente-feature p{font-size:.92rem;line-height:1.6;color:#684f38}
      .antecedente-feature-acoes button{font-family:inherit;font-size:.84rem;line-height:1.2}
      .antecedente-modal-rodape{padding:14px 22px;line-height:1.45}
      .antecedente-modal-rodape>span{font-size:.78rem}
      .antecedente-personalizada{font-family:inherit;font-size:.78rem}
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
      try {
        const respostaInstrumentos = await fetch(instrumentosUrl);
        const dadosInstrumentos = await respostaInstrumentos.json();
        if (!respostaInstrumentos.ok || !Array.isArray(dadosInstrumentos.itens)) throw new Error("Catálogo de instrumentos inválido.");
        instrumentosCatalogo = dadosInstrumentos.itens.filter((item) => item?.tipo === "instrumentos-musicais" && item?.id && item?.nome);
        const personalizados = window.FichaDnDItensPersonalizados?.listar?.() || [];
        instrumentosCatalogo.push(...personalizados.filter((item) => item?.tipo === "instrumentos-musicais" && item?.id && item?.nome));
      } catch (erro) {
        console.warn("O catálogo de instrumentos musicais não está disponível; a escolha ficará desabilitada.", erro);
        instrumentosCatalogo = [];
      }
      await Promise.all([
        window.FichaDnDItensCatalogo?.carregar?.(),
        window.FichaDnDVestimentas?.carregar?.(),
        window.FichaDnDArmas?.carregar?.(),
        window.FichaDnDMunicoes?.carregar?.(),
      ]);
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
        return "Agora é sua vez de escolher!\nVocê pode aumentar um atributo em 2 e outro em 1, ou aumentar três atributos em 1.";
      case "origin-feat":
        return `Você adquire o talento: ${nomeTalentoOrigem(antecedente)}.\nConsulte esse talento na seção Talento da aba Status após importar.`;
      case "skill-proficiencies":
        return `Você recebe proficiência nas perícias:\n${(antecedente.pericias || []).map((item) => typeof item === "string" ? item : item.nome).join("\n")}.`;
      case "tool-proficiency":
        return `Você recebe proficiência em ferramenta:\n${(antecedente.ferramentas || []).map((item) => nomesFerramentasFicha[idsFerramentasFicha[normalizarTexto(item)]] || item).join(" · ")}.`;
      case "starting-equipment": {
        const itens = antecedente.equipamento?.itens || [];
        return `Pacote Inicial: ${itens.join(" · ")}\nAlternativa: 50 PO`;
      }
      default: return "Característica do antecedente.";
    }
  }

  function normalizarTexto(texto) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  function nomeItemEquipamento(item) {
    if (item.catalogoId === "armas") return window.FichaDnDArmas?.obterPorId?.(item.itemId)?.nome || item.itemId;
    if (item.catalogoId === "municoes") return window.FichaDnDMunicoes?.obterPorId?.(item.itemId)?.nomeCard || item.descricao || item.itemId;
    const catalogado = item.catalogoId === "vestimentas-acessorios"
      ? window.FichaDnDVestimentas?.obterPorId?.(item.itemId)
      : window.FichaDnDItensCatalogo?.obterOutroSincrono?.(item.catalogoId, item.itemId);
    return catalogado?.nome || String(item.descricao || item.itemId || "Item do pacote").replace(/\s*\(\d+x?\)\s*$/i, "").trim();
  }

  function formatarItemEquipamento(item) {
    const nome = nomeItemEquipamento(item);
    const quantidade = Math.max(1, Math.trunc(Number(item.quantidade) || 1));
    if (item.catalogoId === "municoes") return nome;
    return quantidade > 1 ? `${quantidade}x ${nome}` : nome;
  }

  function descricaoPacoteInicial(antecedente, registro = null) {
    const escolhas = (antecedente.equipamento?.escolhasCatalogo || []).map((item) => {
      if (item.catalogoId === "instrumentos-musicais" && (registro?.equipamentoInstrumentoNome || registro?.equipamentoEscolhaNome)) return registro.equipamentoInstrumentoNome || registro.equipamentoEscolhaNome;
      if (item.catalogoId !== "instrumentos-musicais" && registro?.equipamentoEscolhaNome) return registro.equipamentoEscolhaNome;
      return item.descricao || item.itemId;
    });
    const itens = (antecedente.equipamento?.itensCatalogo || []).map(formatarItemEquipamento);
    return [...escolhas, ...itens].join(" · ");
  }

  function localizarLinhaPericia(pericia) {
    const id = typeof pericia === "string" ? pericia : pericia?.id;
    const nomes = [typeof pericia === "string" ? pericia : pericia?.nome, nomesPericiasFicha[id]].filter(Boolean).map(normalizarTexto);
    return [...document.querySelectorAll(".pericia-linha")].find((linha) => {
      const texto = linha.querySelector(".pericia-nome")?.textContent || "";
      return nomes.includes(normalizarTexto(texto.replace(/\s*\([^)]*\)\s*$/, "")));
    }) || null;
  }

  function renderizarDescricao(elemento, tipo, antecedente) {
    if (tipo === "origin-feat") {
      elemento.replaceChildren(document.createTextNode("Você adquire o talento: "));
      const talento = document.createElement("strong");
      talento.textContent = nomeTalentoOrigem(antecedente);
      const orientacao = document.createElement("em");
      orientacao.className = "antecedente-talento-orientacao";
      orientacao.textContent = "Consulte esse talento na seção Talento da aba Status após importar.";
      elemento.append(talento, document.createElement("br"), orientacao);
      return;
    }
    if (tipo === "starting-equipment") {
      elemento.replaceChildren();
      const pacote = document.createElement("strong");
      pacote.textContent = "Pacote Inicial:";
      elemento.append(pacote, document.createTextNode(` ${descricaoPacoteInicial(antecedente)}`), document.createElement("br"));
      const alternativa = document.createElement("strong");
      alternativa.textContent = "Alternativa:";
      elemento.append(alternativa, document.createTextNode(" 50 PO"));
      return;
    }
    if (!["skill-proficiencies", "tool-proficiency"].includes(tipo)) {
      elemento.textContent = descricaoCaracteristica(tipo, antecedente);
      return;
    }
    const ferramenta = tipo === "tool-proficiency";
    elemento.replaceChildren(document.createTextNode(ferramenta ? "Você recebe proficiência em ferramenta:" : "Você recebe proficiência nas perícias:"), document.createElement("br"));
    const linhaPericias = document.createElement("span");
    linhaPericias.className = "antecedente-pericias-linha";
    const itens = ferramenta ? (antecedente.ferramentas || []) : (antecedente.pericias || []);
    itens.forEach((pericia, indice) => {
      const nomeOriginal = typeof pericia === "string" ? pericia : pericia.nome;
      const nome = ferramenta ? (nomesFerramentasFicha[idsFerramentasFicha[normalizarTexto(nomeOriginal)]] || nomeOriginal) : nomeOriginal;
      const linha = document.createElement("strong");
      linha.textContent = nome;
      if (indice) linhaPericias.append(document.createTextNode(" · "));
      linhaPericias.append(linha);
    });
    linhaPericias.append(document.createTextNode("."));
    elemento.append(linhaPericias);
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
      if (tipo !== "ability-score-increase") card.classList.add("antecedente-feature-colunas");
      if (tipo === "skill-proficiencies") card.classList.add("antecedente-feature-pericias");
      card.dataset.caracteristicaId = id;
      const topo = document.createElement("div"); topo.className = "antecedente-feature-topo";
      const h3 = document.createElement("h3"); h3.textContent = titulo;
      const tipoLabel = document.createElement("small"); tipoLabel.textContent = tipo;
      topo.append(h3, tipoLabel);
      const descricao = document.createElement("p"); renderizarDescricao(descricao, tipo, antecedente);
      let seletorInstrumento = null;
      let campoInstrumentoOutro = null;
      const escolhaFerramenta = tipo === "tool-proficiency" ? antecedente.proficienciasFerramentas?.find((item) => Array.isArray(item.opcoes) && item.opcoes.length) : null;
      const ehEscolhaInstrumento = escolhaFerramenta?.catalogoId === "instrumentos-musicais";
      const opcoesFerramenta = escolhaFerramenta?.opcoes || [];
      if (tipo === "tool-proficiency" && opcoesFerramenta.length) {
        seletorInstrumento = document.createElement("select");
        seletorInstrumento.className = "antecedente-equipamento-escolha";
        seletorInstrumento.setAttribute("aria-label", "Escolha do instrumento musical");
        Object.assign(seletorInstrumento.style, { display: "block", minWidth: "210px", marginTop: "9px", padding: "7px 30px 7px 10px", border: "1px solid #cbb79d", borderRadius: "8px", color: "#59432d", background: "#fffaf2", font: "600 .84rem system-ui, sans-serif", cursor: "pointer" });
        const catalogoOpcoes = ehEscolhaInstrumento
          ? instrumentosCatalogo.filter((item) => opcoesFerramenta.some((opcao) => opcao.itemId === item.id) || item.personalizado || item.id === "other-musical-instrument")
          : opcoesFerramenta.map((opcao) => window.FichaDnDItensCatalogo?.obterOutroSincrono?.(escolhaFerramenta.catalogoId, opcao.itemId)).filter(Boolean);
        catalogoOpcoes.forEach((item) => {
          const opcao = document.createElement("option"); opcao.value = item.id; opcao.textContent = item.personalizado ? `Item personalizado: ${item.nome}` : item.nome; seletorInstrumento.append(opcao);
        });
        if (ehEscolhaInstrumento) {
          campoInstrumentoOutro = document.createElement("input");
          campoInstrumentoOutro.type = "text";
          campoInstrumentoOutro.className = "antecedente-instrumento-outro";
          campoInstrumentoOutro.placeholder = "Nome do instrumento";
          campoInstrumentoOutro.setAttribute("aria-label", "Nome do instrumento musical personalizado");
          Object.assign(campoInstrumentoOutro.style, { display: "none", marginTop: "7px", width: "min(100%, 280px)", padding: "7px 10px", border: "1px solid #cbb79d", borderRadius: "8px", color: "#59432d", background: "#fffaf2", font: "600 .84rem system-ui, sans-serif" });
          seletorInstrumento.addEventListener("change", () => { campoInstrumentoOutro.style.display = seletorInstrumento.value === "other-musical-instrument" ? "block" : "none"; });
        }
        descricao.append(document.createElement("br"), seletorInstrumento);
        if (campoInstrumentoOutro) descricao.append(campoInstrumentoOutro);
      }
      let seletorEquipamento = null;
      let seletorEquipamentoInstrumento = null;
      let campoEquipamentoInstrumentoOutro = null;
      let seletorEquipamentoEscolha = null;
      let configuracaoEscolhaEquipamento = null;
      if (tipo === "starting-equipment") {
        seletorEquipamento = document.createElement("select");
        seletorEquipamento.className = "antecedente-equipamento-escolha";
        seletorEquipamento.setAttribute("aria-label", "Escolha do equipamento do antecedente");
        Object.assign(seletorEquipamento.style, {
          display: "block",
          minWidth: "210px",
          marginTop: "9px",
          padding: "7px 30px 7px 10px",
          border: "1px solid #cbb79d",
          borderRadius: "8px",
          color: "#59432d",
          background: "#fffaf2",
          font: "600 .84rem system-ui, sans-serif",
          cursor: "pointer",
        });
        [{ valor: "pacote", texto: "Pacote Inicial" }, { valor: "ouro", texto: "Alternativa (50 PO)" }].forEach((opcao) => {
          const item = document.createElement("option"); item.value = opcao.valor; item.textContent = opcao.texto; seletorEquipamento.append(item);
        });
        descricao.append(document.createElement("br"), seletorEquipamento);
        const escolhaInstrumento = antecedente.equipamento?.escolhasCatalogo?.find((item) => item?.catalogoId === "instrumentos-musicais");
        if (escolhaInstrumento && instrumentosCatalogo.length) {
          seletorEquipamentoInstrumento = document.createElement("select");
          seletorEquipamentoInstrumento.className = "antecedente-equipamento-escolha";
          seletorEquipamentoInstrumento.setAttribute("aria-label", "Escolha do instrumento musical do pacote inicial");
          Object.assign(seletorEquipamentoInstrumento.style, { display: "block", minWidth: "210px", marginTop: "9px", padding: "7px 30px 7px 10px", border: "1px solid #cbb79d", borderRadius: "8px", color: "#59432d", background: "#fffaf2", font: "600 .84rem system-ui, sans-serif", cursor: "pointer" });
          instrumentosCatalogo.forEach((instrumento) => {
            const opcao = document.createElement("option");
            opcao.value = instrumento.id;
            opcao.textContent = instrumento.personalizado ? `Item personalizado: ${instrumento.nome}` : instrumento.nome;
            seletorEquipamentoInstrumento.append(opcao);
          });
          campoEquipamentoInstrumentoOutro = document.createElement("input");
          campoEquipamentoInstrumentoOutro.type = "text";
          campoEquipamentoInstrumentoOutro.className = "antecedente-instrumento-outro";
          campoEquipamentoInstrumentoOutro.placeholder = "Nome do instrumento";
          campoEquipamentoInstrumentoOutro.setAttribute("aria-label", "Nome do instrumento musical personalizado do pacote inicial");
          Object.assign(campoEquipamentoInstrumentoOutro.style, { display: "none", marginTop: "7px", width: "min(100%, 280px)", padding: "7px 10px", border: "1px solid #cbb79d", borderRadius: "8px", color: "#59432d", background: "#fffaf2", font: "600 .84rem system-ui, sans-serif" });
          seletorEquipamentoInstrumento.addEventListener("change", () => {
            campoEquipamentoInstrumentoOutro.style.display = seletorEquipamentoInstrumento.value === "other-musical-instrument" ? "block" : "none";
          });
          descricao.append(document.createElement("br"), seletorEquipamentoInstrumento, campoEquipamentoInstrumentoOutro);
        }
        configuracaoEscolhaEquipamento = antecedente.equipamento?.escolhasCatalogo?.find((item) => item?.catalogoId !== "instrumentos-musicais" && Array.isArray(item?.opcoes) && item.opcoes.length);
        if (configuracaoEscolhaEquipamento) {
          seletorEquipamentoEscolha = document.createElement("select");
          seletorEquipamentoEscolha.className = "antecedente-equipamento-escolha";
          seletorEquipamentoEscolha.setAttribute("aria-label", "Escolha do item do pacote inicial");
          Object.assign(seletorEquipamentoEscolha.style, { display: "block", minWidth: "210px", marginTop: "9px", padding: "7px 30px 7px 10px", border: "1px solid #cbb79d", borderRadius: "8px", color: "#59432d", background: "#fffaf2", font: "600 .84rem system-ui, sans-serif", cursor: "pointer" });
          configuracaoEscolhaEquipamento.opcoes
            .map((opcao) => window.FichaDnDItensCatalogo?.obterOutroSincrono?.(configuracaoEscolhaEquipamento.catalogoId, opcao.itemId))
            .filter(Boolean)
            .forEach((item) => {
              const opcao = document.createElement("option");
              opcao.value = item.id;
              opcao.textContent = item.nome;
              seletorEquipamentoEscolha.append(opcao);
            });
          descricao.append(document.createElement("br"), seletorEquipamentoEscolha);
        }
      }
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
      [seletorInstrumento, campoInstrumentoOutro, seletorEquipamento, seletorEquipamentoInstrumento, campoEquipamentoInstrumentoOutro, seletorEquipamentoEscolha]
        .filter(Boolean)
        .forEach((controle) => { controle.disabled = importado; });
      if (seletorInstrumento) {
        const idSalvo = registroExistente?.ferramentaIds?.[0];
        seletorInstrumento.value = [...seletorInstrumento.options].some((opcao) => opcao.value === idSalvo)
          ? idSalvo
          : seletorInstrumento.options[0]?.value || "";
        if (campoInstrumentoOutro) {
          campoInstrumentoOutro.value = registroExistente?.ferramentaNome || "";
          seletorInstrumento.dispatchEvent(new Event("change"));
        }
      }
      if (seletorEquipamento) {
        seletorEquipamento.value = registroExistente?.opcaoEquipamento || "pacote";
        const atualizarVisibilidadeInstrumento = () => {
          const pacoteSelecionado = seletorEquipamento.value === "pacote";
          if (seletorEquipamentoInstrumento) seletorEquipamentoInstrumento.hidden = !pacoteSelecionado;
          if (seletorEquipamentoEscolha) seletorEquipamentoEscolha.hidden = !pacoteSelecionado;
          if (campoEquipamentoInstrumentoOutro) {
            campoEquipamentoInstrumentoOutro.hidden = !pacoteSelecionado || seletorEquipamentoInstrumento?.value !== "other-musical-instrument";
            if (campoEquipamentoInstrumentoOutro.hidden) campoEquipamentoInstrumentoOutro.style.display = "none";
            else campoEquipamentoInstrumentoOutro.style.display = "block";
          }
        };
        seletorEquipamento.addEventListener("change", atualizarVisibilidadeInstrumento);
        atualizarVisibilidadeInstrumento();
      }
      if (seletorEquipamentoInstrumento) {
        const idInstrumentoSalvo = registroExistente?.equipamentoInstrumentoId;
        const instrumentoInicial = instrumentosCatalogo.find((item) => item.id === idInstrumentoSalvo) || instrumentosCatalogo[0];
        seletorEquipamentoInstrumento.value = instrumentoInicial?.id || "";
        campoEquipamentoInstrumentoOutro.value = registroExistente?.equipamentoInstrumentoNome || "";
        seletorEquipamentoInstrumento.dispatchEvent(new Event("change"));
      }
      if (seletorEquipamentoEscolha) {
        const idSalvo = registroExistente?.equipamentoEscolhaId;
        seletorEquipamentoEscolha.value = [...seletorEquipamentoEscolha.options].some((opcao) => opcao.value === idSalvo)
          ? idSalvo
          : seletorEquipamentoEscolha.options[0]?.value || "";
      }
      const botao = document.createElement("button"); botao.type = "button";
      botao.textContent = importado ? "Importado" : "Importar";
      const talentoOrigem = tipo === "origin-feat" ? talentoDoAntecedente(antecedente) : null;
      botao.disabled = importado || (tipo !== "ability-score-increase" && tipo !== "skill-proficiencies" && !(tipo === "origin-feat" && talentoOrigem));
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
      } else if (tipo === "skill-proficiencies") {
        botao.addEventListener("click", () => importarPericias(id, antecedente));
      } else if (tipo === "tool-proficiency") {
        botao.disabled = importado;
        botao.addEventListener("click", () => void importarFerramenta(id, antecedente, seletorInstrumento?.value, campoInstrumentoOutro?.value));
      } else if (tipo === "starting-equipment") {
        botao.disabled = importado;
        botao.addEventListener("click", () => void importarEquipamento(id, antecedente, seletorEquipamento?.value || "pacote", seletorEquipamentoInstrumento?.value, campoEquipamentoInstrumentoOutro?.value, seletorEquipamentoEscolha?.value));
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
    if (tipo === "tool-proficiency" && registro.ferramentaNome) {
      descricao = `Você recebe proficiência em ferramenta: ${registro.ferramentaNome}`;
    }
    if (tipo === "starting-equipment") {
      descricao = registro.opcaoEquipamento === "ouro"
        ? "Alternativa: 50 PO"
        : `Pacote Inicial: ${descricaoPacoteInicial(antecedente, registro)}`;
    }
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

  function importarPericias(id, antecedente) {
    const linhas = (antecedente.pericias || []).map((pericia) => ({ pericia, linha: localizarLinhaPericia(pericia) }));
    if (linhas.some(({ linha }) => !linha)) {
      window.alert("Não foi possível localizar uma das perícias na ficha.");
      return;
    }
    const periciasAntes = {};
    linhas.forEach(({ pericia, linha }) => {
      const periciaId = typeof pericia === "string" ? pericia : pericia.id;
      periciasAntes[periciaId] = Number(linha.dataset.proficiencia || linha.querySelector(".pericia-estado")?.value || 0);
    });
    linhas.forEach(({ linha }) => {
      const estadoAtual = Number(linha.dataset.proficiencia || 0);
      const novoEstado = estadoAtual === 3 ? 3 : 1;
      if (typeof window.sincronizarControlesPericia === "function") window.sincronizarControlesPericia(linha, novoEstado);
      else linha.dataset.proficiencia = String(novoEstado);
    });
    try {
      if (typeof window.FichaDnDAntecedenteIdentidade?.registrarCaracteristica !== "function") throw new Error("Não foi possível registrar a característica.");
      window.FichaDnDAntecedenteIdentidade.registrarCaracteristica(id, {
        periciaIds: linhas.map(({ pericia }) => typeof pericia === "string" ? pericia : pericia.id),
        periciasAntes,
      });
    } catch (erro) {
      linhas.forEach(({ pericia, linha }) => {
        const periciaId = typeof pericia === "string" ? pericia : pericia.id;
        const estadoAnterior = periciasAntes[periciaId] || 0;
        if (typeof window.sincronizarControlesPericia === "function") window.sincronizarControlesPericia(linha, estadoAnterior);
        else linha.dataset.proficiencia = String(estadoAnterior);
      });
      window.alert(erro.message || "Não foi possível importar as proficiências em perícias.");
      return;
    }
    window.atualizarPericias?.();
    window.atualizarPassivas?.();
    atualizarListaImportada();
    renderizarCaracteristicas(antecedente);
  }

  function marcarItemInicialAntecedente(card, origem) {
    const marcar = window.FichaDnDInventarioOrigem?.marcar;
    if (typeof marcar !== "function" || !marcar(card, {
      tipo: "background",
      entidadeId: origem.antecedenteId,
      caracteristicaId: origem.caracteristicaId,
    })) {
      card?.remove?.();
      throw new Error("Não foi possível registrar a origem do item inicial do antecedente.");
    }
    return card;
  }

  function removerItensIniciaisAntecedente(antecedenteId, caracteristicaId) {
    const remover = window.FichaDnDInventarioOrigem?.remover;
    if (typeof remover === "function") return remover({ tipo: "background", entidadeId: antecedenteId, caracteristicaId });
    // Fallback para páginas antigas que ainda não carregaram o módulo de proveniência.
    let removidos = 0;
    document.querySelectorAll("#listaArmas .item-card, #listaArmaduras .item-card, #listaEscudos .item-card, #listaVestimentas .item-card, #listaOutros .item-card, #listaMunicoes .item-card").forEach((card) => {
      const dados = card._dadosOriginais || {};
      if ((dados.origemAntecedenteId === antecedenteId || card.dataset.origemAntecedenteId === antecedenteId) &&
          (dados.origemCaracteristicaId === caracteristicaId || card.dataset.origemCaracteristicaId === caracteristicaId)) {
        card.remove();
        removidos += 1;
      }
    });
    return removidos;
  }

  async function criarItemInventarioAntecedente(item, origem, nomeOverride = "") {
    if (item.catalogoId === "armas" && typeof window.FichaDnDArmas?.adicionarPorId === "function") {
      const cardArma = await window.FichaDnDArmas.adicionarPorId(item.itemId);
      cardArma.dataset.origemAntecedenteId = origem.antecedenteId;
      cardArma.dataset.origemCaracteristicaId = origem.caracteristicaId;
      cardArma._dadosOriginais = { ...(cardArma._dadosOriginais || {}), origemAntecedenteId: origem.antecedenteId, origemCaracteristicaId: origem.caracteristicaId };
      return marcarItemInicialAntecedente(cardArma, origem);
    }
    if (item.catalogoId === "municoes" && typeof window.FichaDnDMunicoes?.adicionarPorId === "function") {
      const cardMunicao = await window.FichaDnDMunicoes.adicionarPorId(item.itemId, item.quantidade);
      cardMunicao.dataset.origemAntecedenteId = origem.antecedenteId;
      cardMunicao.dataset.origemCaracteristicaId = origem.caracteristicaId;
      cardMunicao._dadosOriginais = { ...(cardMunicao._dadosOriginais || {}), origemAntecedenteId: origem.antecedenteId, origemCaracteristicaId: origem.caracteristicaId };
      return marcarItemInicialAntecedente(cardMunicao, origem);
    }
    if (item.catalogoId === "vestimentas-acessorios" && typeof window.FichaDnDVestimentas?.adicionarPorId === "function") {
      const cardVestimenta = await window.FichaDnDVestimentas.adicionarPorId(item.itemId);
      cardVestimenta.dataset.origemAntecedenteId = origem.antecedenteId;
      cardVestimenta.dataset.origemCaracteristicaId = origem.caracteristicaId;
      cardVestimenta._dadosOriginais = {
        ...(cardVestimenta._dadosOriginais || {}),
        origemAntecedenteId: origem.antecedenteId,
        origemCaracteristicaId: origem.caracteristicaId,
      };
      return marcarItemInicialAntecedente(cardVestimenta, origem);
    }
    const itemCatalogo = await window.FichaDnDItensCatalogo?.obterOutro?.(item.catalogoId, item.itemId);
    const card = window.adicionarNovoOutro?.();
    if (!card) throw new Error("Não foi possível adicionar o instrumento ao inventário.");
    card.dataset.origemAntecedenteId = origem.antecedenteId;
    card.dataset.origemCaracteristicaId = origem.caracteristicaId;
    const valores = {
      outro_nome: nomeOverride || itemCatalogo?.nome || nomeItemAntecedente(item),
      outro_tipo: tipoInventarioAntecedente(item.catalogoId),
      outro_catalogo_tipo: item.catalogoId,
      outro_catalogo_id: item.itemId,
      outro_categoria: itemCatalogo?.categoria || item.catalogoId,
      outro_quantidade: Math.max(1, Number(item.quantidade) || 1),
      outro_descricao: item.detalhes || itemCatalogo?.descricao || item.descricao || "",
    };
    card._dadosOriginais = { origemAntecedenteId: origem.antecedenteId, origemCaracteristicaId: origem.caracteristicaId, ...valores };
    card.querySelectorAll("[data-campo]").forEach((campo) => {
      if (Object.hasOwn(valores, campo.dataset.campo)) campo.value = String(valores[campo.dataset.campo]);
    });
    return marcarItemInicialAntecedente(card, origem);
  }

  async function importarFerramenta(id, antecedente, selecaoId = "", nomeOutro = "") {
    const campo = document.getElementById("proficienciaFerramentas");
    const ferramenta = antecedente.ferramentas?.[0];
    const escolhaFerramenta = antecedente.proficienciasFerramentas?.find((item) => Array.isArray(item.opcoes) && item.opcoes.length);
    const escolhaCatalogo = escolhaFerramenta?.catalogoId === "instrumentos-musicais"
      ? instrumentosCatalogo.find((item) => item.id === selecaoId)
      : window.FichaDnDItensCatalogo?.obterOutroSincrono?.(escolhaFerramenta?.catalogoId, selecaoId);
    let ferramentaId = escolhaCatalogo?.personalizado ? escolhaCatalogo.id : (escolhaCatalogo?.proficienciaId || escolhaCatalogo?.id || idsFerramentasFicha[normalizarTexto(ferramenta)] || ferramenta);
    let nomeEscolhido = escolhaCatalogo?.id === "other-musical-instrument" ? String(nomeOutro || "").trim() : (escolhaCatalogo?.nome || "");
    if (escolhaCatalogo?.id === "other-musical-instrument" && !nomeEscolhido) {
      window.alert("Informe o nome do instrumento musical.");
      return;
    }
    if (escolhaCatalogo?.id === "other-musical-instrument") {
      try {
        const personalizado = await window.FichaDnDItensPersonalizados?.registrarOutro?.({
          baseId: "other-musical-instrument",
          nome: nomeEscolhido,
        });
        if (!personalizado) throw new Error("Não foi possível salvar o instrumento personalizado.");
        ferramentaId = personalizado.id;
        nomeEscolhido = personalizado.nome;
        instrumentosCatalogo = instrumentosCatalogo.some((item) => item.id === personalizado.id)
          ? instrumentosCatalogo
          : [...instrumentosCatalogo, personalizado];
      } catch (erro) {
        window.alert(erro.message || "Não foi possível salvar o instrumento personalizado.");
        return;
      }
    }
    if (!campo || !ferramentaId) {
      window.alert("Não foi possível localizar a ferramenta na ficha.");
      return;
    }
    const valorAnterior = campo.value || "";
    const valores = valorAnterior.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean);
    if (!valores.some((item) => normalizarTexto(item) === normalizarTexto(ferramentaId) || normalizarTexto(item) === normalizarTexto(ferramenta))) valores.push(ferramentaId);
    campo.value = valores.join(", ");
    campo.dispatchEvent(new Event("input", { bubbles: true }));
    campo.dispatchEvent(new Event("change", { bubbles: true }));
    try {
      if (typeof window.FichaDnDAntecedenteIdentidade?.registrarCaracteristica !== "function") throw new Error("Não foi possível registrar a característica.");
      window.FichaDnDAntecedenteIdentidade.registrarCaracteristica(id, { ferramentaIds: [ferramentaId], ferramentaNome: nomeEscolhido, ferramentasAntes: valorAnterior });
    } catch (erro) {
      campo.value = valorAnterior;
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.dispatchEvent(new Event("change", { bubbles: true }));
      window.alert(erro.message || "Não foi possível importar a proficiência em ferramenta.");
      return;
    }
    atualizarInventarioAntecedente();
    window.__atualizarTagsFerramentas?.();
    atualizarListaImportada();
    renderizarCaracteristicas(antecedente);
  }

  function tipoInventarioAntecedente(catalogoId) {
    if (catalogoId === "ferramentas-kits") return "Ferramentas";
    if (catalogoId === "instrumentos-musicais") return "Outros";
    if (catalogoId === "vestimentas-acessorios") return "Outros";
    return "Outros";
  }

  function nomeItemAntecedente(item) {
    if (item.itemId === "forgery-kit") return "Kit de Falsificação";
    return String(item.descricao || item.itemId || "Item do antecedente").trim();
  }

  function atualizarInventarioAntecedente() {
    window.atualizarPesoAtualInventario?.();
    window.atualizarListaArmasEquipamento?.();
    window.sincronizarEquipamentosCombate?.();
  }

  async function importarEquipamento(id, antecedente, opcaoEquipamento = "pacote", instrumentoId = "", nomeInstrumentoOutro = "", escolhaEquipamentoId = "") {
    const itensPacote = Array.isArray(antecedente.equipamento?.itensCatalogo)
      ? antecedente.equipamento.itensCatalogo.filter((item) => item && typeof item.catalogoId === "string" && typeof item.itemId === "string")
      : [];
    let escolhaInstrumento = null;
    let escolhaCatalogoEquipamento = null;
    let configuracaoEscolhaEquipamento = null;
    let nomeInstrumento = "";
    if (opcaoEquipamento === "pacote") {
      const escolha = antecedente.equipamento?.escolhasCatalogo?.find((item) => item?.catalogoId === "instrumentos-musicais");
      if (escolha) {
        escolhaInstrumento = instrumentosCatalogo.find((item) => item.id === instrumentoId) || instrumentosCatalogo[0];
        if (!escolhaInstrumento) {
          window.alert("Não foi possível carregar o catálogo de instrumentos musicais.");
          return;
        }
        if (escolhaInstrumento.id === "other-musical-instrument") {
          nomeInstrumento = String(nomeInstrumentoOutro || "").trim();
          if (!nomeInstrumento) {
            window.alert("Informe o nome do instrumento musical.");
            return;
          }
          try {
            escolhaInstrumento = await window.FichaDnDItensPersonalizados?.registrarOutro?.({ baseId: "other-musical-instrument", nome: nomeInstrumento });
            if (!escolhaInstrumento) throw new Error("Não foi possível salvar o instrumento personalizado.");
          } catch (erro) {
            window.alert(erro.message || "Não foi possível salvar o instrumento personalizado.");
            return;
          }
        }
        nomeInstrumento = escolhaInstrumento.nome;
      }
      configuracaoEscolhaEquipamento = antecedente.equipamento?.escolhasCatalogo?.find((item) => item?.catalogoId !== "instrumentos-musicais" && Array.isArray(item?.opcoes) && item.opcoes.length);
      if (configuracaoEscolhaEquipamento) {
        escolhaCatalogoEquipamento = window.FichaDnDItensCatalogo?.obterOutroSincrono?.(configuracaoEscolhaEquipamento.catalogoId, escolhaEquipamentoId)
          || window.FichaDnDItensCatalogo?.obterOutroSincrono?.(configuracaoEscolhaEquipamento.catalogoId, configuracaoEscolhaEquipamento.opcoes[0]?.itemId);
        if (!escolhaCatalogoEquipamento) {
          window.alert("Não foi possível carregar a opção de equipamento do pacote inicial.");
          return;
        }
      }
    }
    const itens = opcaoEquipamento === "ouro"
      ? []
      : escolhaInstrumento || escolhaCatalogoEquipamento
        ? [
          ...itensPacote,
          ...(escolhaInstrumento ? [{ catalogoId: "instrumentos-musicais", itemId: escolhaInstrumento.id, quantidade: 1, descricao: escolhaInstrumento.descricao || "" }] : []),
          ...(escolhaCatalogoEquipamento ? [{ catalogoId: configuracaoEscolhaEquipamento.catalogoId, itemId: escolhaCatalogoEquipamento.id, quantidade: configuracaoEscolhaEquipamento.quantidade || 1, descricao: escolhaCatalogoEquipamento.descricao || "" }] : []),
        ]
        : itensPacote;
    if (opcaoEquipamento !== "ouro" && (!itens.length || typeof window.adicionarNovoOutro !== "function")) {
      window.alert("Não foi possível preparar os itens do equipamento do antecedente.");
      return;
    }
    const criados = [];
    const campoOuro = document.getElementById("moedaPO");
    const ouroAntes = Number(campoOuro?.value) || 0;
    const ouroAlternativa = Number(catalogo?.regras?.equipamento?.opcaoAlternativa?.ouro) || 50;
    try {
      for (const item of itens) {
        const origem = { antecedenteId: antecedente.id, caracteristicaId: id };
        const repeticoes = ["vestimentas-acessorios", "armas"].includes(item.catalogoId)
          ? Math.max(1, Math.trunc(Number(item.quantidade) || 1))
          : 1;
        for (let indice = 0; indice < repeticoes; indice += 1) {
          const itemInstancia = repeticoes > 1 ? { ...item, quantidade: 1 } : item;
          const card = await criarItemInventarioAntecedente(itemInstancia, origem, item.catalogoId === "instrumentos-musicais" ? nomeInstrumento : "");
          criados.push(card);
        }
      }
      if (opcaoEquipamento === "ouro" && !campoOuro) throw new Error("Não foi possível localizar o campo de ouro da ficha.");
      if (opcaoEquipamento === "ouro") {
        campoOuro.value = String(ouroAntes + ouroAlternativa);
        campoOuro.dispatchEvent(new Event("input", { bubbles: true }));
        campoOuro.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (typeof window.FichaDnDAntecedenteIdentidade?.registrarCaracteristica !== "function") throw new Error("Não foi possível registrar a característica.");
      window.FichaDnDAntecedenteIdentidade.registrarCaracteristica(id, {
        opcaoEquipamento,
        itens,
        equipamentoInstrumentoId: escolhaInstrumento?.id || "",
        equipamentoInstrumentoNome: nomeInstrumento,
        equipamentoEscolhaId: escolhaCatalogoEquipamento?.id || "",
        equipamentoEscolhaNome: escolhaCatalogoEquipamento?.nome || "",
        ouro: opcaoEquipamento === "ouro" ? ouroAlternativa : 0,
        ouroAntes,
        moeda: "po",
      });
    } catch (erro) {
      criados.forEach((card) => card.remove());
      if (opcaoEquipamento === "ouro" && campoOuro) {
        campoOuro.value = String(ouroAntes);
        campoOuro.dispatchEvent(new Event("input", { bubbles: true }));
        campoOuro.dispatchEvent(new Event("change", { bubbles: true }));
      }
      atualizarInventarioAntecedente();
      window.alert(erro.message || "Não foi possível importar o equipamento do antecedente.");
      return;
    }
    atualizarInventarioAntecedente();
    atualizarListaImportada();
    renderizarCaracteristicas(antecedente);
  }

  function excluirCaracteristica() {
    if (!detalheAtual || !["ability-score-increase", "origin-feat", "skill-proficiencies", "tool-proficiency", "starting-equipment"].includes(detalheAtual.tipo)) {
      window.alert("A exclusão reversível desta característica ainda não está conectada. Nenhum efeito foi alterado.");
      return;
    }
    const { registro } = detalheAtual;
    if (detalheAtual.tipo === "ability-score-increase") {
      if (!window.confirm("Excluir o aumento de atributo? Os pontos concedidos por esta característica serão removidos da ficha.")) return;
      Object.entries(registro.atributos || {}).forEach(([atributo, aumento]) => {
        const campo = campoAtributo(atributo);
        if (!campo) return;
        const valorAnterior = Number(registro.atributosAntes?.[atributo]);
        campo.value = String(Number.isFinite(valorAnterior) ? valorAnterior : Math.max(0, (Number(campo.value) || 0) - Number(aumento || 0)));
        campo.dispatchEvent(new Event("input", { bubbles: true }));
        campo.dispatchEvent(new Event("change", { bubbles: true }));
      });
    } else if (detalheAtual.tipo === "skill-proficiencies") {
      if (!window.confirm("Excluir as proficiências em perícias? Os estados anteriores serão restaurados na ficha.")) return;
      (detalheAtual.antecedente.pericias || []).forEach((pericia) => {
        const periciaId = typeof pericia === "string" ? pericia : pericia.id;
        const linha = localizarLinhaPericia(pericia);
        if (!linha) return;
        const estadoAnterior = Number(registro.periciasAntes?.[periciaId]);
        if (Number.isInteger(estadoAnterior) && estadoAnterior >= 0 && estadoAnterior <= 3) {
          if (typeof window.sincronizarControlesPericia === "function") window.sincronizarControlesPericia(linha, estadoAnterior);
          else linha.dataset.proficiencia = String(estadoAnterior);
        }
      });
      window.atualizarPericias?.();
      window.atualizarPassivas?.();
    } else if (detalheAtual.tipo === "tool-proficiency") {
      if (!window.confirm("Excluir a proficiência em ferramenta? O estado anterior será restaurado na ficha.")) return;
      const campo = document.getElementById("proficienciaFerramentas");
      if (campo && typeof registro.ferramentasAntes === "string") {
        campo.value = registro.ferramentasAntes;
        campo.dispatchEvent(new Event("input", { bubbles: true }));
        campo.dispatchEvent(new Event("change", { bubbles: true }));
        window.__atualizarTagsFerramentas?.();
      }
      removerItensIniciaisAntecedente(detalheAtual.antecedente.id, registro.id);
      atualizarInventarioAntecedente();
    } else if (detalheAtual.tipo === "starting-equipment") {
      if (!window.confirm("Excluir o equipamento do antecedente? Os itens concedidos por esta característica serão removidos do inventário.")) return;
      const registroId = registro.id;
      removerItensIniciaisAntecedente(detalheAtual.antecedente.id, registroId);
      if (registro.opcaoEquipamento === "ouro") {
        const campoOuro = document.getElementById("moedaPO");
        const ouroAntes = Number(registro.ouroAntes);
        if (campoOuro && Number.isFinite(ouroAntes) && ouroAntes >= 0) {
          campoOuro.value = String(ouroAntes);
          campoOuro.dispatchEvent(new Event("input", { bubbles: true }));
          campoOuro.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
      atualizarInventarioAntecedente();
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
      const campo = campoAtributo(atributo);
      if (!campo || Number(campo.value) + aumento > 20) {
        window.alert("A pontuação de atributo não pode ultrapassar 20.");
        return;
      }
    }
    const atributosAntes = Object.fromEntries(Object.keys(aumentos).map((atributo) => [atributo, Number(campoAtributo(atributo).value) || 0]));
    Object.entries(aumentos).forEach(([atributo, aumento]) => {
      const campo = campoAtributo(atributo);
      campo.value = String((Number(campo.value) || 0) + aumento);
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      campo.dispatchEvent(new Event("change", { bubbles: true }));
    });
    try {
      if (typeof window.FichaDnDAntecedenteIdentidade?.registrarCaracteristica !== "function") throw new Error("Não foi possível registrar a característica.");
      window.FichaDnDAntecedenteIdentidade.registrarCaracteristica(id, { atributos: aumentos, atributosAntes });
    } catch (erro) {
      Object.entries(atributosAntes).forEach(([atributo, valor]) => {
        const campo = campoAtributo(atributo);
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
