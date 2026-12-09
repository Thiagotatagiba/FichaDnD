// Resumo visual: gemas antigas (sem avaliação) continuam no campo legado.
(function () {
  const valoresMoedasPO = { pc: 0.01, pp: 0.1, pe: 0.5, po: 1, pl: 10 };

  function calcularResumoGemas(semAvaliacao, itens) {
    const quantidadeLegada = Math.max(0, Math.floor(Number(semAvaliacao) || 0));
    let quantidadeCadastrada = 0;
    let valorEstimadoPO = 0;
    itens.forEach((item) => {
      const tipo = String(item.tipo || "");
      if (tipo !== "gemas-tesouro-2024" && String(item.categoria || "").toLowerCase() !== "gema") return;
      const quantidade = Math.max(0, Math.floor(Number(item.quantidade) || 0));
      quantidadeCadastrada += quantidade;
      if (item.precoDefinido === false) return;
      const preco = Number(item.preco);
      if (Number.isFinite(preco) && preco >= 0)
        valorEstimadoPO += quantidade * preco * (valoresMoedasPO[String(item.moeda || "po").toLowerCase()] || 1);
    });
    return { quantidadeTotal: quantidadeLegada + quantidadeCadastrada, quantidadeCadastrada, valorEstimadoPO };
  }

  function atualizarResumoGemasInventario() {
    const lista = document.getElementById("listaOutros");
    const quantidade = document.getElementById("gemasQuantidadeTotal");
    const valor = document.getElementById("gemasValorEstimado");
    if (!lista || !quantidade || !valor) return;
    const itens = [...lista.querySelectorAll('.item-card[data-tipo="outro"]')].map((card) => {
      const campo = (nome) => card.querySelector(`[data-campo="outro_${nome}"]`)?.value || "";
      return {
        tipo: campo("catalogo_tipo"), categoria: campo("categoria"),
        quantidade: campo("quantidade"), preco: campo("preco"),
        moeda: campo("moeda"), precoDefinido: campo("preco_definido") !== "false",
      };
    });
    const resumo = calcularResumoGemas(document.getElementById("moedaGemas")?.value, itens);
    quantidade.textContent = String(resumo.quantidadeTotal);
    valor.textContent = `${resumo.valorEstimadoPO.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} PO`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const lista = document.getElementById("listaOutros");
    if (!lista) return;
    document.addEventListener("input", (event) => {
      if (event.target.id === "moedaGemas" || lista.contains(event.target)) atualizarResumoGemasInventario();
    });
    document.addEventListener("change", (event) => {
      if (event.target.id === "moedaGemas" || lista.contains(event.target)) atualizarResumoGemasInventario();
    });
    new MutationObserver(atualizarResumoGemasInventario).observe(lista, { childList: true });
    window.addEventListener("load", atualizarResumoGemasInventario, { once: true });
    atualizarResumoGemasInventario();
  });
  window.atualizarResumoGemasInventario = atualizarResumoGemasInventario;
  window.calcularResumoGemas = calcularResumoGemas;
})();
