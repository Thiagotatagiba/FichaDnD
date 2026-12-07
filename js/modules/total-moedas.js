// Projeção visual das moedas; não altera os valores persistidos da ficha.
// Taxas: D&D Basic Rules 2024, Equipment > Coins > Coin Values.
// https://www.dndbeyond.com/sources/dnd/br-2024/equipment
(() => {
  const cobrePorMoeda = Object.freeze({ PC: 1, PP: 10, PE: 50, PO: 100, PL: 1000 });
  const formatador = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

  function calcularTotalMoedas(quantidades, unidade = 'PO') {
    if (!cobrePorMoeda[unidade]) return NaN;
    let totalEmCobre = 0;
    for (const [moeda, fator] of Object.entries(cobrePorMoeda)) {
      const valorBruto = quantidades[moeda];
      const quantidade = valorBruto === '' || valorBruto == null ? 0 : Number(valorBruto);
      if (!Number.isFinite(quantidade) || quantidade < 0) return NaN;
      totalEmCobre += quantidade * fator;
    }
    return totalEmCobre / cobrePorMoeda[unidade];
  }

  const formatarTotalMoedas = valor => Number.isFinite(valor)
    ? formatador.format(valor)
    : '—';

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { calcularTotalMoedas, formatarTotalMoedas };
  }
  if (typeof document === 'undefined') return;

  function iniciar() {
    const painel = document.querySelector('.itens-painel-dinheiro');
    const saida = document.getElementById('totalMoedasValor');
    const unidade = painel?.querySelector('.itens-total-unidade');
    if (!painel || !saida || !unidade) return;
    const idsMoedas = new Set(Object.keys(cobrePorMoeda).map(moeda => `moeda${moeda}`));

    function atualizar() {
      const quantidades = Object.fromEntries(Object.keys(cobrePorMoeda).map(moeda => [
        moeda, document.getElementById(`moeda${moeda}`)?.value ?? 0,
      ]));
      saida.textContent = formatarTotalMoedas(calcularTotalMoedas(quantidades, unidade.value));
    }

    painel.addEventListener('input', evento => {
      if (idsMoedas.has(evento.target.id)) atualizar();
    });
    painel.addEventListener('change', evento => {
      if (evento.target === unidade || idsMoedas.has(evento.target.id)) atualizar();
    });
    window.addEventListener('ficha:dados-aplicados', atualizar);
    window.addEventListener('load', atualizar, { once: true });
    atualizar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
