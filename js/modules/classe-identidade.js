/* Persistência compacta das escolhas de classe. O catálogo continua sendo a
 * fonte das regras; o personagem guarda referências e apenas deltas pessoais. */
(() => {
  let equipamentoInicialEmImportacao = false;
  const OPCOES_EQUIPAMENTO = { "option-a": "opcaoA", "option-b": "opcaoB", "option-c": "opcaoC" };
  const pessoaAtual = () => (typeof personagem === "object" && personagem && !Array.isArray(personagem)
    ? personagem
    : window.personagem && typeof window.personagem === "object" ? window.personagem : null);
  const catalogos = () => Object.entries(window.CLASSES_EMBUTIDAS || {});
  const normalizarSlug = (texto) => String(texto || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const TODAS_PERICIAS_IDS = [
    "acrobatics", "animal-handling", "arcana", "athletics", "deception", "history", "insight",
    "intimidation", "investigation", "medicine", "nature", "perception", "performance", "persuasion",
    "religion", "sleight-of-hand", "stealth", "survival",
  ];

  function periciasDisponiveis(classe) {
    const ids = classe?.referencias?.periciasIds || [];
    return ids.includes("any") ? TODAS_PERICIAS_IDS : ids;
  }

  function porSlug(slug) {
    const chave = normalizarSlug(slug);
    return catalogos().find(([nome, dados]) => normalizarSlug(nome) === chave || dados?.id === chave)?.[1] || null;
  }

  function porId(id) {
    return catalogos().map(([, dados]) => dados).find((dados) => dados?.id === id) || null;
  }

  function slugPorId(id) {
    return catalogos().find(([, dados]) => dados?.id === id)?.[0] || "";
  }

  function idDaSubclasse(classe, valor) {
    if (!classe?.subclasses) return "";
    for (const [nome, dados] of Object.entries(classe.subclasses)) {
      if (dados?.id === valor || normalizarSlug(nome) === normalizarSlug(valor)) return dados.id || "";
    }
    return "";
  }

  function nomeDaSubclasse(classe, id) {
    return Object.entries(classe?.subclasses || {}).find(([, dados]) => dados?.id === id)?.[0] || "";
  }

  function listaIds(classe, nivel, subclasseId = "") {
    const limite = Math.max(1, Number.parseInt(nivel, 10) || 1);
    const base = (classe?.niveis || [])
      .filter((linha) => (Number.parseInt(String(linha.nivel).replace(/\D/g, ""), 10) || 1) <= limite)
      .flatMap((linha) => Array.isArray(linha.caracteristicasIds) ? linha.caracteristicasIds : []);
    if (classe?.referencias) base.push("class-basics");
    if (Object.values(classe?.referencias?.equipamentoInicial || {}).some(Array.isArray)) {
      base.push("starting-equipment");
    }
    const sub = nomeDaSubclasse(classe, subclasseId);
    const subIds = (classe?.subclasses?.[sub]?.caracteristicas || [])
      .filter((item) => Number(item.nivel) <= limite && typeof item.id === "string")
      .map((item) => item.id);
    return { caracteristicasIds: [...new Set(base)], caracteristicasSubclasseIds: [...new Set(subIds)] };
  }

  function construir(classe, nivel, subclasseId, anterior = {}) {
    const ids = listaIds(classe, nivel, subclasseId);
    const idsDisponiveis = new Set([...ids.caracteristicasIds, ...ids.caracteristicasSubclasseIds]);
    const importadas = anterior?.classeId === classe.id
      ? [...new Set([
        ...(Array.isArray(anterior?.caracteristicasImportadasIds) ? anterior.caracteristicasImportadasIds : []),
        ...(anterior?.tracosBasicosImportados === true ? ["class-basics"] : []),
        ...(anterior?.equipamentoInicialImportado === true ? ["starting-equipment"] : []),
      ].filter((id) => idsDisponiveis.has(id)))]
      : [];
    const quantidadePericias = Math.max(0, Number(classe.referencias?.periciasEscolha) || 0);
    const periciasIdsDisponiveis = periciasDisponiveis(classe);
    const periciasEscolhidas = anterior?.classeId === classe.id && Array.isArray(anterior?.periciasEscolhidasIds)
      ? [...new Set(anterior.periciasEscolhidasIds.filter((id) => periciasIdsDisponiveis.includes(id)))].slice(0, quantidadePericias)
      : [];
    const chaveEquipamento = OPCOES_EQUIPAMENTO[anterior?.equipamentoInicialOpcaoId];
    const opcaoEquipamentoValida = anterior?.classeId === classe.id &&
      !!chaveEquipamento && Array.isArray(classe.referencias?.equipamentoInicial?.[chaveEquipamento]);
    const equipamentoInventarioOpcaoValida = opcaoEquipamentoValida &&
      anterior.equipamentoInicialInventarioOpcaoId === anterior.equipamentoInicialOpcaoId;
    return {
      classeId: classe.id,
      edicao: Number(classe.edicao) || 2024,
      ...(subclasseId ? { subclasseId } : {}),
      ...ids,
      caracteristicasImportadasIds: importadas,
      ...(opcaoEquipamentoValida ? { equipamentoInicialOpcaoId: anterior.equipamentoInicialOpcaoId } : {}),
      ...(equipamentoInventarioOpcaoValida ? { equipamentoInicialInventarioOpcaoId: anterior.equipamentoInicialInventarioOpcaoId } : {}),
      ...(opcaoEquipamentoValida && Number.isFinite(Number(anterior.equipamentoInicialOuroConcedido)) && Number(anterior.equipamentoInicialOuroConcedido) > 0
        ? { equipamentoInicialOuroConcedido: Number(anterior.equipamentoInicialOuroConcedido) }
        : {}),
      ...(periciasEscolhidas.length ? { periciasEscolhidasIds: periciasEscolhidas } : {}),
      ...(anterior?.classeId === classe.id && anterior?.tracosBasicosImportados === true && periciasEscolhidas.length === quantidadePericias
        ? { tracosBasicosImportados: true }
        : {}),
      ...(opcaoEquipamentoValida && anterior?.equipamentoInicialImportado === true ? { equipamentoInicialImportado: true } : {}),
      escolhas: anterior?.classeId === classe.id && anterior?.escolhas && typeof anterior.escolhas === "object" ? anterior.escolhas : {},
      efeitosAutomaticos: anterior?.classeId === classe.id && anterior?.efeitosAutomaticos && typeof anterior.efeitosAutomaticos === "object" ? anterior.efeitosAutomaticos : {},
      textosPersonalizados: anterior?.classeId === classe.id && anterior?.textosPersonalizados && typeof anterior.textosPersonalizados === "object" ? anterior.textosPersonalizados : {},
      caracteristicasPersonalizadas: anterior?.classeId === classe.id && Array.isArray(anterior?.caracteristicasPersonalizadas) ? anterior.caracteristicasPersonalizadas : [],
    };
  }

  const IDS_CHECKBOXES_AUTOMATICOS = {
    "martial-weapons": "profArmaMarciais",
    "heavy-armor": "profArmaduraPesadas",
  };

  const IDS_PERICIAS_AUTOMATICOS = {
    arcana: "periciaArcanismoProf",
    religion: "periciaReligiaoProf",
  };

  function atualizarCheckboxAutomatico(id, ativo, origem) {
    if (typeof id !== "string" || !id) return;
    const checkbox = window.document?.getElementById?.(id);
    if (!checkbox) return;
    if (ativo) {
      checkbox.checked = true;
      checkbox.dataset.fichaProficienciaAutomatica = origem;
    } else if (checkbox.dataset.fichaProficienciaAutomatica === origem) {
      checkbox.checked = false;
      delete checkbox.dataset.fichaProficienciaAutomatica;
    }
    checkbox.dispatchEvent?.(new Event("change", { bubbles: true }));
  }

  function aplicarEfeitosEscolhasClasse(pessoa = pessoaAtual()) {
    const props = pessoa?.propriedadesClasse;
    const classe = porId(props?.classeId);
    if (!props || !classe || classe.id !== "cleric") return false;
    const propriedadeImportada = Array.isArray(props.caracteristicasImportadasIds)
      && props.caracteristicasImportadasIds.includes("divine-order");

    const escolhaId = Array.isArray(props.escolhas?.["divine-order"])
      ? props.escolhas["divine-order"][0]
      : "";
    const escolha = propriedadeImportada && classe.caracteristicasClasse?.find((item) => item.id === "divine-order")
      ?.escolhas?.find((item) => item.id === escolhaId);
    const origem = "divine-order";
    const anterior = props.efeitosAutomaticos?.[origem] || {};
    const novo = escolha ? {
      escolhaId,
      proficienciaArmasIds: [...(escolha.proficienciaArmasIds || [])],
      treinamentoArmaduraIds: [...(escolha.treinamentoArmaduraIds || [])],
      periciasIds: [...(escolha.periciasIds || [])],
      modificadoresPericias: Object.fromEntries((escolha.periciasIds || []).map((id) => [id, {
        atributoId: escolha.atributoId || null,
        minimo: 1,
        origem,
      }])),
      truquesAdicionais: escolhaId === "thaumaturge" ? 1 : 0,
    } : {};

    [...(anterior.proficienciaArmasIds || [])].forEach((id) => {
      if (!novo.proficienciaArmasIds?.includes(id)) atualizarCheckboxAutomatico(IDS_CHECKBOXES_AUTOMATICOS[id], false, origem);
    });
    [...(anterior.treinamentoArmaduraIds || [])].forEach((id) => {
      if (!novo.treinamentoArmaduraIds?.includes(id)) atualizarCheckboxAutomatico(IDS_CHECKBOXES_AUTOMATICOS[id], false, origem);
    });
    [...(anterior.periciasIds || [])].forEach((id) => {
      if (!novo.periciasIds?.includes(id)) atualizarCheckboxAutomatico(IDS_PERICIAS_AUTOMATICOS[id], false, origem);
    });
    [...(novo.proficienciaArmasIds || [])].forEach((id) => atualizarCheckboxAutomatico(IDS_CHECKBOXES_AUTOMATICOS[id], true, origem));
    [...(novo.treinamentoArmaduraIds || [])].forEach((id) => atualizarCheckboxAutomatico(IDS_CHECKBOXES_AUTOMATICOS[id], true, origem));
    [...(novo.periciasIds || [])].forEach((id) => atualizarCheckboxAutomatico(IDS_PERICIAS_AUTOMATICOS[id], true, origem));
    window.__atualizarTagsArmasEspecificas?.();
    window.__atualizarTagsArmaduras?.();

    props.efeitosAutomaticos ||= {};
    props.efeitosAutomaticos[origem] = novo;
    props.modificadoresPericiasAutomaticos ||= {};
    Object.keys(props.modificadoresPericiasAutomaticos).forEach((id) => {
      if (props.modificadoresPericiasAutomaticos[id]?.origem === origem) delete props.modificadoresPericiasAutomaticos[id];
    });
    Object.assign(props.modificadoresPericiasAutomaticos, novo.modificadoresPericias || {});
    if (!Object.keys(props.modificadoresPericiasAutomaticos).length) delete props.modificadoresPericiasAutomaticos;
    window.atualizarPericias?.();
    window.atualizarNivelClasseCard?.();
    window.montarTabela?.();
    const modalClasse = window.document?.getElementById?.("consultaCaracteristicaClasseOverlay");
    if (modalClasse?.open) window.atualizarConteudoConsultaRapidaClasse?.();
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  const ROTULOS_REFERENCIAS = {
    strength: "Força", dexterity: "Destreza", constitution: "Constituição", intelligence: "Inteligência", wisdom: "Sabedoria", charisma: "Carisma",
    acrobatics: "Acrobacia", "animal-handling": "Lidar com Animais", arcana: "Arcanismo", athletics: "Atletismo", deception: "Enganação",
    history: "História", insight: "Intuição", intimidation: "Intimidação", investigation: "Investigação", medicine: "Medicina", nature: "Natureza",
    perception: "Percepção", performance: "Atuação", persuasion: "Persuasão", religion: "Religião", "sleight-of-hand": "Prestidigitação",
    stealth: "Furtividade", survival: "Sobrevivência", "simple-weapons": "Armas simples", "martial-weapons": "Armas marciais",
    "light-armor": "Armaduras leves", "medium-armor": "Armaduras médias", "heavy-armor": "Armaduras pesadas", shield: "Escudos",
    "chain-shirt": "Cota de malha", "chain-mail": "Cota de talas", "holy-symbol": "Símbolo Sagrado", "priests-pack": "Kit de Sacerdote",
    "dungeoneers-pack": "Kit de Explorador de Masmorras", "explorers-pack": "Kit de Explorador", "scholars-pack": "Kit de Estudioso",
    "burglars-pack": "Kit de Assaltante", "entertainers-pack": "Kit de Artista", "diplomats-pack": "Kit de Diplomata",
    "component-pouch": "Bolsa de Componentes", "arcane-focus": "Foco Arcano", crystal: "Cristal", quarterstaff: "Bordão",
    greatsword: "Montante", javelin: "Azagaia", dagger: "Adaga", spear: "Lança", mace: "Maça", flail: "Mangual",
    "leather-armor": "Armadura de couro", "scale-mail": "Cota de escamas", "studded-leather": "Couro batido", longbow: "Arco longo",
    shortbow: "Arco curto", "two-handed-weapon": "Arma de duas mãos", gp: "PO",
  };
  const rotuloReferencia = (id) => ROTULOS_REFERENCIAS[id] || String(id || "").replace(/-/g, " ");

  function caracteristicasDerivadas(classe, props = {}) {
    const refs = classe?.referencias;
    if (!refs) return [];
    const atributos = refs.atributosPrincipaisIds || (refs.atributoPrincipalId ? [refs.atributoPrincipalId] : []);
    const periciasSelecionadas = (props.periciasEscolhidasIds || []).map(rotuloReferencia);
    const periciasTexto = `Escolha ${Number(refs.periciasEscolha) || 0}: ${periciasSelecionadas.length
      ? periciasSelecionadas.join(", ")
      : periciasDisponiveis(classe).map(rotuloReferencia).join(", ")}`;
    const itens = [{
      id: "class-basics", nome: "Traços Básicos",
      descricao: [
        `Atributo primário: ${atributos.map(rotuloReferencia).join(" ou ") || "—"}`,
        `Dado de Vida: ${refs.dadoVida || "—"} por nível`,
        `Salvaguardas: ${(refs.salvaguardasIds || []).map(rotuloReferencia).join(" · ") || "—"}`,
        `Perícias: ${periciasTexto}`,
        `Armas: ${(refs.proficienciaArmasIds || []).map(rotuloReferencia).join(", ") || "Nenhuma"}`,
        `Armaduras: ${(refs.treinamentoArmaduraIds || []).map(rotuloReferencia).join(", ") || "Nenhuma"}`,
      ].join("\n"), tipo: "Característica", origem: slugPorId(classe.id),
    }];
    const equipamento = refs.equipamentoInicial;
    const opcaoId = props.equipamentoInicialOpcaoId;
    const chave = OPCOES_EQUIPAMENTO[opcaoId] || "";
    if (Object.values(equipamento || {}).some(Array.isArray)) {
      const descricao = chave && Array.isArray(equipamento[chave])
        ? equipamento[chave].map((item) => item.id === "gp"
          ? `${item.quantidade} PO`
          : `${Number(item.quantidade) > 1 ? `${item.quantidade}× ` : ""}${rotuloReferencia(item.id)}`).join(", ")
        : "Selecione uma opção de equipamento inicial no catálogo da classe.";
      itens.push({
        id: "starting-equipment", nome: "Equipamento Inicial da Classe",
        descricao: chave ? `Opção ${chave.slice(-1).toUpperCase()} — ${descricao}` : descricao,
        tipo: "Característica", origem: slugPorId(classe.id),
      });
    }
    return itens;
  }

  function featuresCatalogo(classe, props = {}) {
    return (classe?.caracteristicasClasse || []).concat(
      ...Object.values(classe?.subclasses || {}).map((sub) => sub.caracteristicas || []),
      caracteristicasDerivadas(classe, props),
    );
  }

  function sincronizarTalentosClasse(pessoa, props) {
    const talentosClasse = reidratarTalentosClasse(props);
    pessoa.talentosEstruturados = {
      ...(pessoa.talentosEstruturados && typeof pessoa.talentosEstruturados === "object" ? pessoa.talentosEstruturados : {}),
      classe: talentosClasse,
    };
    pessoa.talentoClasse = talentosClasse.map((item) => item.nome).filter(Boolean).join(", ");
    window.inicializarTalentos?.(pessoa);
  }

  function compactarTalentosClasse(itens, props) {
    const classe = porId(props?.classeId);
    if (!classe || !Array.isArray(itens)) return { ...props, caracteristicasPersonalizadas: props?.caracteristicasPersonalizadas || [] };
    const features = featuresCatalogo(classe, props);
    const textos = { ...(props.textosPersonalizados || {}) };
    const customizadas = [];
    itens.forEach((item, indice) => {
      if (!item || typeof item !== "object") return;
      const nome = String(item.nome || "").trim();
      if (!nome) return;
      const feature = features.find((candidata) => candidata.id === item.id) ||
        features.find((candidata) => normalizarSlug(candidata.nome) === normalizarSlug(nome));
      if (!feature?.id) {
        const id = typeof item.id === "string" && item.id ? item.id :
          `custom-${normalizarSlug(props.classeId)}-${window.crypto?.randomUUID?.() || `${Date.now()}-${indice}`}`;
        item.id = id;
        const registro = { id, nome, descricao: String(item.descricao || "") };
        const pos = customizadas.findIndex((candidata) => candidata?.id === id);
        if (pos >= 0) customizadas[pos] = registro;
        else customizadas.push(registro);
        return;
      }
      const idsEscolha = Array.isArray(props.escolhas?.[feature.id]) ? props.escolhas[feature.id] : [];
      const escolhaSelecionada = (feature.escolhas || []).find((opcao) => idsEscolha.includes(opcao.id));
      const nomeBase = escolhaSelecionada ? `${feature.nome}: ${escolhaSelecionada.nome}` : feature.nome;
      const descricaoBase = escolhaSelecionada?.descricao || feature.descricao || "";
      const personalizado = {};
      if (nome !== nomeBase) personalizado.nome = nome;
      const descricao = String(item.descricao ?? "");
      if (descricao !== String(descricaoBase)) personalizado.descricao = descricao;
      if (Object.keys(personalizado).length) textos[feature.id] = personalizado;
      else delete textos[feature.id];
    });
    return { ...props, textosPersonalizados: textos, caracteristicasPersonalizadas: customizadas };
  }

  function reidratarTalentosClasse(props) {
    const classe = porId(props?.classeId);
    if (!classe) return [];
    const features = featuresCatalogo(classe, props);
    const idsDerivados = [
      ...(props.tracosBasicosImportados === true ? ["class-basics"] : []),
      ...(props.equipamentoInicialImportado === true ? ["starting-equipment"] : []),
    ];
    const disponiveis = new Set([...(props.caracteristicasIds || []), ...(props.caracteristicasSubclasseIds || []), ...idsDerivados]);
    const ids = [...new Set([...(Array.isArray(props.caracteristicasImportadasIds)
      ? props.caracteristicasImportadasIds.filter((id) => disponiveis.has(id))
      : []), ...idsDerivados])];
    const talentos = ids.map((id) => {
      const feature = features.find((item) => item.id === id);
      if (!feature) return null;
      const custom = props.textosPersonalizados?.[id] || {};
      const idsEscolha = Array.isArray(props.escolhas?.[id]) ? props.escolhas[id] : [];
      const escolhaSelecionada = (feature.escolhas || []).find((opcao) => idsEscolha.includes(opcao.id));
      return {
        id,
        nome: typeof custom.nome === "string" ? custom.nome : escolhaSelecionada ? `${feature.nome}: ${escolhaSelecionada.nome}` : feature.nome,
        descricao: Object.prototype.hasOwnProperty.call(custom, "descricao") ? String(custom.descricao) : String(escolhaSelecionada?.descricao || feature.descricao || ""),
        ...(escolhaSelecionada ? { escolhaClasse: { id: escolhaSelecionada.id, nome: escolhaSelecionada.nome, descricao: escolhaSelecionada.descricao || "" } } : {}),
        tipo: "Característica",
        origem: slugPorId(props.classeId),
      };
    }).filter(Boolean);
    (props.caracteristicasPersonalizadas || []).forEach((item) => {
      if (item && typeof item.id === "string" && typeof item.nome === "string" && !idsDerivados.includes(item.id)) {
        talentos.push({ ...item, tipo: item.tipo || "Característica", origem: slugPorId(props.classeId) });
      }
    });
    return talentos;
  }

  function registrarEscolha(caracteristicaId, escolhaId, valor = true) {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    if (!props || typeof caracteristicaId !== "string" || typeof escolhaId !== "string") return false;
    if (!props.caracteristicasIds?.includes(caracteristicaId) && !props.caracteristicasSubclasseIds?.includes(caracteristicaId)) return false;
    props.escolhas ||= {};
    const escolhas = Array.isArray(props.escolhas[caracteristicaId]) ? props.escolhas[caracteristicaId] : [];
    props.escolhas[caracteristicaId] = valor === false
      ? escolhas.filter((id) => id !== escolhaId)
      : [...new Set([...escolhas, escolhaId])];
    if (!props.escolhas[caracteristicaId].length) delete props.escolhas[caracteristicaId];
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  function selecionarEscolha(caracteristicaId, escolhaId) {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    const classe = porId(props?.classeId);
    const feature = featuresCatalogo(classe).find((item) => item.id === caracteristicaId);
    if (!props || !feature || !Array.isArray(feature.escolhas) ||
        (escolhaId && !feature.escolhas.some((item) => item?.id === escolhaId)) ||
        (!props.caracteristicasIds?.includes(caracteristicaId) && !props.caracteristicasSubclasseIds?.includes(caracteristicaId))) return false;
    if (!escolhaId) {
      if (props.escolhas) delete props.escolhas[caracteristicaId];
      if (!Object.keys(props.escolhas || {}).length) delete props.escolhas;
    } else {
      props.escolhas ||= {};
      props.escolhas[caracteristicaId] = [escolhaId];
    }
    aplicarEfeitosEscolhasClasse(pessoa);
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  function definirEquipamentoInicial(opcaoId) {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    if (!props || !OPCOES_EQUIPAMENTO[opcaoId]) return false;
    const classe = porId(props.classeId);
    const chave = OPCOES_EQUIPAMENTO[opcaoId];
    if (!Array.isArray(classe?.referencias?.equipamentoInicial?.[chave])) return false;
    if ((props.equipamentoInicialImportado === true || props.equipamentoInicialInventarioOpcaoId) && props.equipamentoInicialOpcaoId !== opcaoId) return false;
    const alterouOpcao = props.equipamentoInicialOpcaoId !== opcaoId;
    if (alterouOpcao) {
      props.equipamentoInicialImportado = false;
      props.caracteristicasImportadasIds = (props.caracteristicasImportadasIds || []).filter((id) => id !== "starting-equipment");
    }
    props.equipamentoInicialOpcaoId = opcaoId;
    if (alterouOpcao) sincronizarTalentosClasse(pessoa, props);
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  function importarTracosBasicos(periciasIds) {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    const classe = porId(props?.classeId);
    const quantidade = Math.max(0, Number(classe?.referencias?.periciasEscolha) || 0);
    const ids = [...new Set(Array.isArray(periciasIds) ? periciasIds : [])];
    if (!props || !classe || ids.length !== quantidade || ids.some((id) => !periciasDisponiveis(classe).includes(id))) return false;
    props.periciasEscolhidasIds = ids;
    props.tracosBasicosImportados = true;
    props.caracteristicasImportadasIds = [...new Set([...(props.caracteristicasImportadasIds || []), "class-basics"])];
    sincronizarTalentosClasse(pessoa, props);
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  async function prepararEquipamentoInicial(itens) {
    const temFlechas = itens.some((item) => ["arrow", "arrows", "flechas"].includes(item.id));
    const precisaDeCatalogo = itens.some((item) => item.id !== "gp" && !(temFlechas && item.id === "quiver"));
    if (precisaDeCatalogo) await Promise.all([
      carregarCatalogoArmas(), carregarCatalogoArmaduras(), carregarCatalogoEscudos(),
      carregarCatalogoMunicoes(), carregarCatalogoOutros(),
    ]);
    const catalogos = [
      ["arma", estadoCatalogoArmas?.dados?.itens || []],
      ["armadura", estadoCatalogoArmaduras?.dados?.itens || []],
      ["escudo", estadoCatalogoEscudos?.dados?.itens || []],
      ["municao", estadoCatalogoMunicoes?.itens || []],
      ["outro", estadoCatalogoOutros?.itens || []],
    ];
    const preparados = [];
    let ouro = 0;
    for (const ref of itens) {
      const quantidade = Math.max(1, Math.floor(Number(ref.quantidade) || 1));
      if (ref.id === "gp") { ouro += quantidade; continue; }
      // A entrada do catálogo de munição já representa a Aljava de Flechas.
      if (temFlechas && ref.id === "quiver") continue;
      const catalogoId = ["arrow", "arrows", "flechas"].includes(ref.id) ? "arrows"
        : ["bolt", "bolts", "crossbow-bolts", "virotes"].includes(ref.id) ? "crossbow-bolts" : ref.id;
      let encontrado = null;
      for (const [tipo, lista] of catalogos) {
        encontrado = lista.find((item) => item.id === catalogoId || item.idLegado === ref.id || item.id === ref.id);
        if (encontrado) { preparados.push({ tipo, item: encontrado, quantidade }); break; }
      }
      if (!encontrado) throw new Error(`O item “${ref.id}” não foi encontrado nos catálogos do inventário.`);
    }
    return { preparados, ouro };
  }

  function marcarCardsOrigemClasse(cards, origem) {
    if (!cards.length) return cards;
    const marcar = window.FichaDnDInventarioOrigem?.marcar;
    if (typeof marcar !== "function") throw new Error("O controle de origem dos itens do inventário não está disponível.");
    cards.forEach((card) => {
      if (!marcar(card, origem)) {
        card.remove?.();
        throw new Error("Não foi possível vincular um item ao equipamento inicial da classe.");
      }
    });
    return cards;
  }

  function adicionarReferenciaAoInventario(preparado, origem) {
    const { tipo, item, quantidade } = preparado;
    const adicionarUnidades = (adicionar) => {
      const cards = [];
      try {
        for (let i = 0; i < quantidade; i += 1) {
          const card = adicionar(item);
          if (!card) throw new Error(`Não foi possível adicionar ${item.nome} ao inventário.`);
          marcarCardsOrigemClasse([card], origem);
          cards.push(card);
        }
      } catch (erro) {
        cards.forEach((card) => card.remove?.());
        throw erro;
      }
      return cards;
    };
    if (tipo === "arma") return adicionarUnidades(adicionarArmaDoCatalogo);
    if (tipo === "armadura") return adicionarUnidades(adicionarArmaduraDoCatalogo);
    if (tipo === "escudo") return adicionarUnidades(adicionarEscudoDoCatalogo);
    if (tipo === "municao") {
      const capacidade = Math.max(1, Number(item.quantidadePacote) || 1);
      const cards = [];
      let restante = quantidade;
      try {
        while (restante > 0) {
          const lote = Math.min(capacidade, restante);
          const card = adicionarMunicao({ municao_nome: item.nome, municao_quantidade: lote,
            municao_descricao: item.descricao, municao_catalogo_id: item.id,
            municao_quantidade_pacote: capacidade, municao_peso_pacote: item.pesoPacoteKg,
            municao_preco_pacote: item.custo?.valor, municao_moeda: item.custo?.moeda });
          if (!card) throw new Error(`Não foi possível adicionar ${item.nome} ao inventário.`);
          marcarCardsOrigemClasse([card], origem);
          cards.push(card); restante -= lote;
        }
      } catch (erro) {
        cards.forEach((card) => card.remove?.());
        throw erro;
      }
      return cards;
    }
    if (tipo === "outro") {
      const existentes = new Set(document.querySelectorAll("#listaOutros .item-card"));
      aplicarItemCatalogoOutro(item);
      const card = [...document.querySelectorAll("#listaOutros .item-card")].find((candidato) => !existentes.has(candidato));
      if (!card) throw new Error(`Não foi possível adicionar ${item.nome} ao inventário.`);
      const campoQuantidade = card.querySelector('[data-campo="outro_quantidade"]');
      if (campoQuantidade) campoQuantidade.value = String(quantidade);
      marcarCardsOrigemClasse([card], origem);
      return [card];
    }
    throw new Error(`Tipo de catálogo desconhecido para “${item.id}”.`);
  }

  async function importarEquipamentoInicial() {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    const classe = porId(props?.classeId);
    const chave = OPCOES_EQUIPAMENTO[props?.equipamentoInicialOpcaoId] || "";
    if (!props || !chave || !Array.isArray(classe?.referencias?.equipamentoInicial?.[chave])) return false;
    if (props.equipamentoInicialImportado === true || equipamentoInicialEmImportacao) return false;
    if (props.equipamentoInicialInventarioOpcaoId && props.equipamentoInicialInventarioOpcaoId !== props.equipamentoInicialOpcaoId) return false;
    const jaConcedidoAoInventario = props.equipamentoInicialInventarioOpcaoId === props.equipamentoInicialOpcaoId;
    equipamentoInicialEmImportacao = true;
    const criados = [];
    const moedaPO = document.getElementById("moedaPO");
    const ouroAntes = moedaPO ? Number(moedaPO.value) || 0 : 0;
    try {
      if (!jaConcedidoAoInventario) {
        const { preparados, ouro } = await prepararEquipamentoInicial(classe.referencias.equipamentoInicial[chave]);
        if (ouro && !moedaPO) throw new Error("O campo de moedas da ficha não está disponível para registrar o ouro inicial.");
        const tagOrigem = {
          tipo: "class",
          entidadeId: props.classeId,
          caracteristicaId: "starting-equipment",
        };
        for (const preparado of preparados) criados.push(...adicionarReferenciaAoInventario(preparado, tagOrigem));
        if (ouro && moedaPO) {
          moedaPO.value = String(ouroAntes + ouro);
          moedaPO.dispatchEvent(new Event("input", { bubbles: true }));
          moedaPO.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (ouro > 0) props.equipamentoInicialOuroConcedido = ouro;
        props.equipamentoInicialInventarioOpcaoId = props.equipamentoInicialOpcaoId;
      }
      props.equipamentoInicialImportado = true;
      props.caracteristicasImportadasIds = [...new Set([...(props.caracteristicasImportadasIds || []), "starting-equipment"])];
      sincronizarTalentosClasse(pessoa, props);
      window.__salvarRascunhoAtivoFichaAgora?.();
      return true;
    } catch (erro) {
      criados.forEach((card) => card.remove());
      if (moedaPO) moedaPO.value = String(ouroAntes);
      window.atualizarResumosArmas?.();
      window.atualizarTodasMunicoesArmas?.();
      window.atualizarResumosOutros?.();
      window.atualizarResumoMunicoes?.();
      window.atualizarPesoAtualInventario?.();
      console.error("Falha ao importar equipamento inicial da classe:", erro);
      throw erro;
    } finally {
      equipamentoInicialEmImportacao = false;
    }
  }

  function estaCaracteristicaImportada(caracteristicaId) {
    const props = pessoaAtual()?.propriedadesClasse;
    return Array.isArray(props?.caracteristicasImportadasIds) && props.caracteristicasImportadasIds.includes(caracteristicaId);
  }

  function definirCaracteristicaImportada(caracteristicaId, importada) {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    if (!props || typeof caracteristicaId !== "string" || !caracteristicaId ||
        (!props.caracteristicasIds?.includes(caracteristicaId) && !props.caracteristicasSubclasseIds?.includes(caracteristicaId))) return false;
    const atuais = Array.isArray(props.caracteristicasImportadasIds) ? props.caracteristicasImportadasIds : [];
    props.caracteristicasImportadasIds = importada
      ? [...new Set([...atuais, caracteristicaId])]
      : atuais.filter((id) => id !== caracteristicaId);
    if (caracteristicaId === "class-basics") props.tracosBasicosImportados = importada;
    if (caracteristicaId === "starting-equipment") {
      props.equipamentoInicialImportado = importada;
      if (!importada) {
        window.FichaDnDInventarioOrigem?.remover({
          tipo: "class",
          entidadeId: props.classeId,
          caracteristicaId,
        });
        const ouroConcedido = Number(props.equipamentoInicialOuroConcedido);
        const moedaPO = typeof document !== "undefined" ? document.getElementById("moedaPO") : null;
        if (moedaPO && Number.isFinite(ouroConcedido) && ouroConcedido > 0) {
          moedaPO.value = String(Math.max(0, (Number(moedaPO.value) || 0) - ouroConcedido));
          moedaPO.dispatchEvent(new Event("input", { bubbles: true }));
          moedaPO.dispatchEvent(new Event("change", { bubbles: true }));
        }
        delete props.equipamentoInicialOuroConcedido;
        delete props.equipamentoInicialInventarioOpcaoId;
      }
    }
    aplicarEfeitosEscolhasClasse(pessoa);
    const talentosClasse = reidratarTalentosClasse(props);
    pessoa.talentosEstruturados = {
      ...(pessoa.talentosEstruturados && typeof pessoa.talentosEstruturados === "object" ? pessoa.talentosEstruturados : {}),
      classe: talentosClasse,
    };
    pessoa.talentoClasse = talentosClasse.map((item) => item.nome).filter(Boolean).join(", ");
    window.inicializarTalentos?.(pessoa);
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  function personalizarTexto(caracteristicaId, campo, texto) {
    const pessoa = pessoaAtual();
    const props = pessoa?.propriedadesClasse;
    const permitidos = ["nome", "descricao"];
    if (!props || !permitidos.includes(campo) || typeof caracteristicaId !== "string") return false;
    if (!props.caracteristicasIds?.includes(caracteristicaId) && !props.caracteristicasSubclasseIds?.includes(caracteristicaId)) return false;
    props.textosPersonalizados ||= {};
    const classe = porId(props.classeId);
    const original = featuresCatalogo(classe, props)
      .find((item) => item.id === caracteristicaId);
    const originalCampo = campo === "nome" ? original?.nome : original?.descricao;
    if (String(texto ?? "") === String(originalCampo ?? "")) {
      if (props.textosPersonalizados[caracteristicaId]) delete props.textosPersonalizados[caracteristicaId][campo];
      if (!Object.keys(props.textosPersonalizados[caracteristicaId] || {}).length) delete props.textosPersonalizados[caracteristicaId];
    } else {
      props.textosPersonalizados[caracteristicaId] ||= {};
      props.textosPersonalizados[caracteristicaId][campo] = String(texto ?? "");
    }
    window.__salvarRascunhoAtivoFichaAgora?.();
    if (classe) window.aplicarDadosClasseNoCard?.(classe, slugPorId(props.classeId));
    return true;
  }

  window.FichaDnDClasseIdentidade = Object.freeze({
    porSlug, porId, slugPorId, idDaSubclasse, nomeDaSubclasse, listaIds, periciasDisponiveis, construir,
    compactarTalentosClasse, reidratarTalentosClasse,
    registrarEscolha, selecionarEscolha, definirEquipamentoInicial, importarTracosBasicos, importarEquipamentoInicial,
    aplicarEfeitosEscolhasClasse, estaCaracteristicaImportada, definirCaracteristicaImportada, personalizarTexto,
  });

  window.addEventListener?.("ficha:dados-aplicados", () => aplicarEfeitosEscolhasClasse());
  window.addEventListener?.("DOMContentLoaded", () => aplicarEfeitosEscolhasClasse());
})();
