// Filtro de apresentação dos itens já possuídos. Não consulta catálogos nem altera dados.
(() => {
  const normalizar = valor => String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .trim();

  const correspondeNomeInventario = (nomes, termo) =>
    nomes.some(nome => normalizar(nome).includes(normalizar(termo)));

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { correspondeNomeInventario };
  }
  if (typeof document === 'undefined') return;

  const listas = [
    'listaArmas', 'listaMunicoes', 'listaArmaduras',
    'listaEscudosItens', 'listaVestimentas', 'listaOutros',
  ];
  const seletorNomes = [
    '.magia-item-nome', '.outro-cartao-nome', '.municao-card-nome',
    '[data-campo="nome"]', '[data-campo="arma_nome"]',
    '[data-campo="armadura_nome"]', '[data-campo="escudo_nome"]',
    '[data-campo="outro_nome"]', '[data-campo="municao_nome"]',
  ].join(', ');

  function iniciar() {
    const campo = document.getElementById('inventarioBusca');
    const resultado = document.getElementById('inventarioResultados');
    const colunas = document.querySelector('.inventario-card .inventario-colunas');
    if (!campo || !resultado || !colunas) return;

    function aplicarFiltro() {
      const termo = normalizar(campo.value);
      let total = 0;
      const resultadosPorColuna = new Map();
      for (const id of listas) {
        const lista = document.getElementById(id);
        if (!lista) continue;
        let encontrados = 0;
        for (const card of lista.children) {
          if (!card.matches('.item-card')) continue;
          const nomes = [...card.querySelectorAll(seletorNomes)]
            .map(elemento => elemento.value ?? elemento.textContent ?? '');
          const corresponde = !termo || correspondeNomeInventario(nomes, termo);
          card.classList.toggle('inventario-filtro-oculto', !corresponde);
          if (corresponde) encontrados++;
        }
        total += encontrados;
        const coluna = lista.closest('.inventario-coluna');
        resultadosPorColuna.set(coluna, (resultadosPorColuna.get(coluna) || 0) + encontrados);
        const secao = lista.closest('.inventario-categoria-box');
        secao?.classList.toggle('inventario-filtro-oculto', !!termo && encontrados === 0);
      }
      for (const coluna of colunas.children) {
        if (!coluna.matches('.inventario-coluna')) continue;
        coluna.classList.toggle('inventario-filtro-oculto', !!termo && !resultadosPorColuna.get(coluna));
      }
      resultado.hidden = !termo || total !== 0;
      resultado.textContent = resultado.hidden ? '' : 'Nenhum item encontrado no inventário.';
    }

    // A busca é transitória e não deve marcar a ficha como alterada.
    for (const tipo of ['input', 'change', 'click']) {
      campo.addEventListener(tipo, evento => evento.stopPropagation());
    }
    campo.addEventListener('input', aplicarFiltro);
    campo.addEventListener('change', aplicarFiltro);
    colunas.addEventListener('input', evento => {
      if (campo.value && evento.target.matches('[data-campo$="nome"]')) aplicarFiltro();
    });
    new MutationObserver(() => {
      if (campo.value) aplicarFiltro();
    }).observe(colunas, { childList: true, subtree: true });
    aplicarFiltro();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
