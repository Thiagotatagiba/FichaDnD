/* Metadados internos de proveniência dos itens concedidos por características.
 * A marca fica junto da instância do inventário e não altera regras do catálogo. */
(() => {
  const CONTAINERS = [
    "#listaArmas", "#listaArmaduras", "#listaEscudos", "#listaVestimentas",
    "#listaOutros", "#listaMunicoes",
  ];

  function normalizar(origem) {
    if (!origem || !["class", "background"].includes(origem.tipo) ||
        typeof origem.entidadeId !== "string" || !origem.entidadeId ||
        typeof origem.caracteristicaId !== "string" || !origem.caracteristicaId) return null;
    return {
      tipo: origem.tipo,
      entidadeId: origem.entidadeId,
      caracteristicaId: origem.caracteristicaId,
    };
  }

  function ler(card) {
    if (!card) return null;
    let origem = card._dadosOriginais?.itemInicialOrigem;
    if (!origem && card.dataset?.itemInicialOrigem) {
      try { origem = JSON.parse(card.dataset.itemInicialOrigem); } catch { /* tag inválida/legada */ }
    }
    const atual = normalizar(origem);
    if (atual) return atual;
    const dados = card._dadosOriginais || {};
    const antecedenteId = dados.origemAntecedenteId || card.dataset?.origemAntecedenteId;
    const caracteristicaId = dados.origemCaracteristicaId || card.dataset?.origemCaracteristicaId;
    return antecedenteId && caracteristicaId
      ? { tipo: "background", entidadeId: String(antecedenteId), caracteristicaId: String(caracteristicaId) }
      : null;
  }

  function marcar(card, origem) {
    const tag = normalizar(origem);
    if (!card || !tag) return false;
    card._dadosOriginais = { ...(card._dadosOriginais || {}), itemInicialOrigem: tag };
    if (card.dataset) {
      card.dataset.itemInicialOrigem = JSON.stringify(tag);
      // Mantém os nomes legados enquanto outras partes da ficha ainda os leem.
      if (tag.tipo === "background") {
        card.dataset.origemAntecedenteId = tag.entidadeId;
        card.dataset.origemCaracteristicaId = tag.caracteristicaId;
        card._dadosOriginais.origemAntecedenteId = tag.entidadeId;
        card._dadosOriginais.origemCaracteristicaId = tag.caracteristicaId;
      }
    }
    return true;
  }

  function remover(origem) {
    const alvo = normalizar(origem);
    if (!alvo) return 0;
    const cards = CONTAINERS.flatMap((selector) => [...(document.querySelectorAll(`${selector} .item-card`) || [])]);
    let removidos = 0;
    cards.forEach((card) => {
      const tag = ler(card);
      if (tag?.tipo !== alvo.tipo || tag.entidadeId !== alvo.entidadeId || tag.caracteristicaId !== alvo.caracteristicaId) return;
      card.remove();
      removidos += 1;
    });
    if (removidos) {
      window.atualizarResumosArmas?.();
      window.atualizarListaArmasEquipamento?.();
      window.atualizarTodasMunicoesArmas?.();
      window.atualizarResumoMunicoes?.();
      window.atualizarResumosOutros?.();
      window.atualizarPesoAtualInventario?.();
      window.sincronizarEquipamentosCombate?.();
    }
    return removidos;
  }

  window.FichaDnDInventarioOrigem = Object.freeze({ marcar, ler, remover });
})();
