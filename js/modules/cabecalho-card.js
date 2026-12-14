(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const get = (id) => document.getElementById(id);
    const card = get("cabecalhoCard");
    const overlay = get("configModalOverlay");
    if (!card || !overlay) return;

    const actions = document.querySelector(".ficha > .acoes");
    if (actions) card.querySelector(".cabecalho-card-top").append(actions);
    const xpPanel = document.querySelector(".topo .xp-panel");
    if (xpPanel) get("cabecalhoXpHost").append(xpPanel);
    if (!actions || !xpPanel) return;
    document.body.classList.add("cabecalho-card-pronto");

    const source = {
      name: get("nomePersonagem"), player: get("jogador"), photo: get("personagemFotoUrl"),
      className: get("classeNomeID"), subclass: get("subclasse"), species: get("racaID"),
      lineage: get("subraca"), background: get("antecedenteID"), alignment: get("alinhamentoID"),
    };
    const especieCard = get("cabecalhoEspecie")?.closest(".cabecalho-detail");
    if (especieCard) {
      especieCard.classList.add("cabecalho-especie-interativa");
      especieCard.setAttribute("role", "button");
      especieCard.setAttribute("tabindex", "0");
      const abrirEspecie = () => window.FichaDnDEspecies?.abrirModal?.(especieCard);
      especieCard.addEventListener("click", abrirEspecie);
      especieCard.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        abrirEspecie();
      });
    }
    Object.defineProperty(source, "subclass", { get: () => get("subclasse"), enumerable: true });
    const draft = {
      name: get("cabecalhoEditNome"), player: get("cabecalhoEditJogador"), photo: get("cabecalhoEditFoto"),
      className: get("cabecalhoEditClasse"), subclass: get("cabecalhoEditSubclasse"),
      species: get("cabecalhoEditEspecie"), lineage: get("cabecalhoEditLinhagem"),
      background: get("cabecalhoEditAntecedente"), alignment: get("cabecalhoEditAlinhamento"),
    };
    const label = (select) => select?.value ? (select.selectedOptions?.[0]?.textContent?.trim() || select.value) : "";
    const normalized = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const copyOptions = (from, to, selected) => {
      to.replaceChildren(...Array.from(from?.options || []).map((option) => option.cloneNode(true)));
      // A subclasse legada é um input de texto, não um select.
      if (selected && !Array.from(to.options).some((option) => option.value === selected)) to.add(new Option(selected, selected));
      to.value = selected || "";
    };
    const derivedOptions = (kind, selected) => {
      const target = draft[kind];
      const currentBase = kind === "subclass" ? source.className : source.species;
      const chosenBase = kind === "subclass" ? draft.className : draft.species;
      if (chosenBase.value === currentBase.value && source[kind].tagName === "SELECT")
        return copyOptions(source[kind], target, selected);
      const catalog = window.DND_PERSONAGEM_OPTIONS || {};
      const key = normalized(chosenBase.value);
      const legacy = kind === "subclass" && get("classeRegrasEdicao")?.value === "2014";
      const species2024 = kind === "lineage" ? window.FichaDnDEspecies?.obter(chosenBase.value) : null;
      if (species2024) {
        target.replaceChildren(new Option("Selecione a linhagem", ""));
        for (const item of species2024.linhagens || []) target.add(new Option(item.nome, item.id));
        target.value = selected || "";
        return;
      }
      const list = kind === "subclass"
        ? (legacy ? catalog.subclassesLegado2014?.[key] : catalog.subclasses?.[key])
        : catalog.subracas?.[key];
      target.replaceChildren(new Option(kind === "subclass" ? "Selecione a subclasse" : "Selecione a linhagem", ""));
      for (const value of Array.isArray(list) ? list : []) target.add(new Option(value, value));
      if (selected && !Array.from(target.options).some((option) => option.value === selected)) target.add(new Option(selected, selected));
      target.value = selected || "";
    };
    const fillDraft = () => {
      draft.name.value = source.name.value;
      draft.player.value = source.player.value;
      draft.photo.value = source.photo.value;
      for (const key of ["className", "species", "background", "alignment"]) copyOptions(source[key], draft[key], source[key].value);
      derivedOptions("subclass", source.subclass.value);
      derivedOptions("lineage", source.lineage.value);
      get("cabecalhoEditErro").hidden = true;
    };
    draft.className.addEventListener("change", () => derivedOptions("subclass", ""));
    draft.species.addEventListener("change", () => derivedOptions("lineage", ""));

    let lastSignature = "";
    const render = () => {
      const signature = Object.values(source).map((field) => `${field?.value || ""}:${field?.selectedOptions?.[0]?.textContent || ""}`).join("\u001f") + "\u001f" + get("classeNivelID")?.value;
      if (signature === lastSignature) return;
      lastSignature = signature;
      get("cabecalhoNome").textContent = source.name.value.trim() || "Nome do Personagem";
      get("cabecalhoJogador").textContent = source.player.value.trim() || "Não informado";
      get("cabecalhoClasse").textContent = `${label(source.className) || "Não definida"} · Nível ${get("classeNivelID")?.value || "1"}`;
      get("cabecalhoSubclasse").textContent = source.subclass.value ? `Subclasse · ${label(source.subclass)}` : "";
      get("cabecalhoEspecie").textContent = label(source.species) || "Não definida";
      get("cabecalhoLinhagem").textContent = source.lineage.value ? `Linhagem · ${label(source.lineage)}` : "";
      get("cabecalhoAntecedente").textContent = source.background.value || "Não definido";
      get("cabecalhoAlinhamento").textContent = label(source.alignment) || "Não definido";
      const photo = source.photo.value.trim();
      const img = get("cabecalhoRetratoImg");
      const empty = get("cabecalhoRetratoVazio");
      img.hidden = !photo;
      empty.hidden = !!photo;
      if (photo) img.src = photo;
      else img.removeAttribute("src");
      img.parentElement.setAttribute("aria-label", photo ? `Retrato de ${source.name.value.trim() || "personagem"}` : "Retrato não definido");
    };
    get("cabecalhoRetratoImg").addEventListener("error", () => {
      get("cabecalhoRetratoImg").hidden = true;
      get("cabecalhoRetratoVazio").hidden = false;
    });
    render();
    document.addEventListener("input", render);
    document.addEventListener("change", render);
    setInterval(render, 700);

    get("cabecalhoEditarAcesso").addEventListener("click", () => {
      if (typeof window.abrirConfigModal === "function") window.abrirConfigModal();
      if (typeof window.ativarAbaConfig === "function") window.ativarAbaConfig("geral");
      fillDraft();
      draft.name.focus();
    });
    get("configBtn")?.addEventListener("click", () => setTimeout(fillDraft, 0));
    const observer = new MutationObserver(() => { if (overlay.classList.contains("ativo")) fillDraft(); });
    observer.observe(overlay, { attributes: true, attributeFilter: ["class"] });
    get("cabecalhoEditCancelar").addEventListener("click", () => {
      fillDraft();
      if (typeof window.fecharConfigModal === "function") window.fecharConfigModal();
    });
    get("cabecalhoClasseCard").addEventListener("click", () => {
      const personalizada = get("adicionarCaracteristicaPersonalizadaClasse");
      if (personalizada) personalizada.dataset.categoria = "classe";
      get("abrirConsultaCaracteristicaClasse")?.click();
    });
    get("cabecalhoAntecedenteCard").addEventListener("click", () => get("btnInfoAntecedente")?.click());
    const abrirSecaoCaracteristicas = (secao) => {
      const categoria = secao.dataset.talentoCategoria;
      if (categoria === "classe" || categoria === "arquetipo") {
        const personalizada = get("adicionarCaracteristicaPersonalizadaClasse");
        if (personalizada) personalizada.dataset.categoria = categoria;
        if (categoria === "classe") get("cabecalhoClasseCard")?.click();
        else get("abrirConsultaCaracteristicaClasse")?.click();
      } else if (categoria === "raca") {
        window.FichaDnDEspecies?.abrirModal?.(secao);
      } else if (categoria === "antecedente") {
        get("cabecalhoAntecedenteCard")?.click();
      } else if (categoria === "outros") {
        window.adicionarNovaCaracteristica?.("outros");
      }
    };
    document.querySelectorAll(".talento-subtitulo-interativo").forEach((secao) => {
      secao.addEventListener("click", () => abrirSecaoCaracteristicas(secao));
      secao.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        abrirSecaoCaracteristicas(secao);
      });
    });
    const alignmentDescriptions = {
      "LB": "Busca fazer o bem respeitando deveres e expectativas da comunidade. Costuma enfrentar injustiças e proteger quem precisa.",
      "NB": "Procura ajudar os outros e aliviar o sofrimento sem se prender rigidamente a regras ou tradições.",
      "CB": "Segue a consciência e a liberdade pessoal para fazer o bem, mesmo quando precisa desafiar autoridades.",
      "LN": "Valoriza a ordem, os compromissos e as instituições acima das preferências pessoais.",
      "N": "Age conforme a situação, sem compromisso constante com a ordem ou o caos, o bem ou o mal.",
      "CN": "Preza a liberdade e a espontaneidade, resistindo a regras e expectativas que limitem suas escolhas.",
      "LM": "Usa regras, hierarquias e acordos para alcançar objetivos egoístas, mesmo que prejudique outras pessoas.",
      "NM": "Busca os próprios interesses sem sentir obrigação de seguir regras ou de causar desordem.",
      "CM": "Age com crueldade e impulsividade, desprezando tanto o bem-estar alheio quanto limites impostos por outros.",
    };
    const alignmentDialog = get("cabecalhoAlinhamentoDialog");
    get("cabecalhoAlinhamentoCard").addEventListener("click", () => {
      const value = source.alignment.value;
      const code = value.match(/\(([A-Z]{1,2})\)$/)?.[1] || "";
      get("cabecalhoAlinhamentoTitulo").textContent = value || "Alinhamento não definido";
      get("cabecalhoAlinhamentoDescricao").textContent = alignmentDescriptions[code] || "Escolha um alinhamento para consultar uma orientação sobre ele.";
      get("cabecalhoAlinhamentoOrdem").textContent = code ? (code[0] === "L" ? "Leal" : code[0] === "C" ? "Caótico" : "Neutro") : "Não definida";
      get("cabecalhoAlinhamentoMoralidade").textContent = code ? (code.endsWith("B") ? "Bom" : code.endsWith("M") ? "Mau" : "Neutro") : "Não definida";
      get("cabecalhoAlinhamentoAvisoMau").hidden = !code.endsWith("M");
      alignmentDialog.showModal();
      get("cabecalhoAlinhamentoFechar").focus();
    });
    const closeAlignment = () => { alignmentDialog.close(); get("cabecalhoAlinhamentoCard").focus(); };
    get("cabecalhoAlinhamentoFechar").addEventListener("click", closeAlignment);
    get("cabecalhoAlinhamentoFecharX").addEventListener("click", closeAlignment);
    alignmentDialog.addEventListener("cancel", (event) => { event.preventDefault(); closeAlignment(); });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !alignmentDialog.open) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      closeAlignment();
    }, true);

    get("cabecalhoEditSalvar").addEventListener("click", async () => {
      const values = Object.fromEntries(Object.entries(draft).map(([key, field]) => [key, field.value.trim()]));
      const error = get("cabecalhoEditErro");
      if (values.species !== source.species.value && Array.isArray(personagem?.propriedadesEspecie) && personagem.propriedadesEspecie.length) {
        error.textContent = "Remova as propriedades importadas da espécie antes de trocá-la.";
        error.hidden = false;
        draft.species.focus();
        return;
      }
      if (values.lineage !== source.lineage.value && personagem?.propriedadesEspecie?.some((item) => item.linhagemId)) {
        error.textContent = "Remova as propriedades importadas da linhagem antes de trocá-la.";
        error.hidden = false;
        draft.lineage.focus();
        return;
      }
      if (values.photo) {
        let url;
        try { url = new URL(values.photo); } catch { url = null; }
        if (!url || !["http:", "https:"].includes(url.protocol)) {
          error.textContent = "Informe um link HTTP ou HTTPS para a foto."; error.hidden = false; draft.photo.focus(); return;
        }
        const loaded = await new Promise((resolve) => {
          const image = new Image();
          const timer = setTimeout(() => resolve(false), 7000);
          image.onload = () => { clearTimeout(timer); resolve(true); };
          image.onerror = () => { clearTimeout(timer); resolve(false); };
          image.src = values.photo;
        });
        if (!overlay.classList.contains("ativo")) return;
        if (!loaded) { error.textContent = "A foto não carregou. Confira se o link é direto e público."; error.hidden = false; draft.photo.focus(); return; }
      }
      for (const key of ["name", "player", "photo"]) {
        source[key].value = values[key];
        source[key].dispatchEvent(new Event("input", { bubbles: true }));
      }
      for (const key of ["className", "species", "background", "alignment"]) {
        if (source[key].value === values[key]) continue;
        source[key].value = values[key];
        source[key].dispatchEvent(new Event("change", { bubbles: true }));
      }
      for (const key of ["subclass", "lineage"]) {
        if (source[key].tagName === "SELECT" && values[key] && !Array.from(source[key].options).some((option) => option.value === values[key])) source[key].add(new Option(values[key], values[key]));
        source[key].value = values[key];
        source[key].dispatchEvent(new Event("change", { bubbles: true }));
      }
      render();
      if (typeof window.fecharConfigModal === "function") window.fecharConfigModal();
      get("cabecalhoEditarAcesso").focus();
    });
  });
})();
