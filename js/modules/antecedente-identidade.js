(() => {
  const CAMPO_ID = "antecedenteID";
  const CAMPO_CANONICO = "antecedenteId";
  const campo = document.getElementById(CAMPO_ID);
  if (!campo) return;

  function objetoPersonagemAtual() {
    return typeof personagem === "object" && personagem && !Array.isArray(personagem)
      ? personagem
      : (window.personagem && typeof window.personagem === "object" ? window.personagem : null);
  }

  function obterOpcaoPorId(id) {
    return Array.from(campo.options).find((opcao) => opcao.dataset.antecedenteId === id) || null;
  }

  function obterIdAtual() {
    return campo.selectedOptions[0]?.dataset.antecedenteId || null;
  }

  function sincronizarIdCanonico() {
    const pessoa = objetoPersonagemAtual();
    const opcao = campo.selectedOptions[0];
    if (!pessoa) return;
    if (!opcao || !opcao.value) {
      if (!Array.isArray(pessoa.propriedadesAntecedente) || !pessoa.propriedadesAntecedente.length) {
        delete pessoa[CAMPO_CANONICO];
      }
      return;
    }
    const id = opcao.dataset.antecedenteId;
    if (id) pessoa[CAMPO_CANONICO] = id;
    else delete pessoa[CAMPO_CANONICO];
  }

  function aplicarIdCanonicoSalvo() {
    const pessoa = objetoPersonagemAtual();
    const id = pessoa?.[CAMPO_CANONICO];
    if (typeof id !== "string" || !id) {
      sincronizarIdCanonico();
      return;
    }
    const opcao = obterOpcaoPorId(id);
    if (opcao) campo.value = opcao.value;
    sincronizarIdCanonico();
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function limparEscolhas(escolhas = {}) {
    const limpas = {};
    const ids = (valor) => Array.isArray(valor)
      ? [...new Set(valor.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim()))]
      : [];
    const numero = (valor) => Number.isFinite(Number(valor)) ? Number(valor) : null;
    if (escolhas.atributos && typeof escolhas.atributos === "object") {
      const atributos = {};
      ["for", "des", "con", "int", "sab", "car"].forEach((id) => {
        const valor = numero(escolhas.atributos[id]);
        if (valor !== null && valor > 0) atributos[id] = valor;
      });
      if (Object.keys(atributos).length) limpas.atributos = atributos;
    }
    if (escolhas.atributosAntes && typeof escolhas.atributosAntes === "object") {
      const anteriores = {};
      ["for", "des", "con", "int", "sab", "car"].forEach((id) => {
        const valor = numero(escolhas.atributosAntes[id]);
        if (valor !== null && valor >= 0) anteriores[id] = valor;
      });
      if (Object.keys(anteriores).length) limpas.atributosAntes = anteriores;
    }
    if (typeof escolhas.talentoId === "string" && escolhas.talentoId.trim()) limpas.talentoId = escolhas.talentoId.trim();
    for (const chave of ["periciaIds", "ferramentaIds"]) {
      const valores = ids(escolhas[chave]);
      if (valores.length) limpas[chave] = valores;
    }
    if (typeof escolhas.ferramentaNome === "string" && escolhas.ferramentaNome.trim()) limpas.ferramentaNome = escolhas.ferramentaNome.trim();
    if (escolhas.periciasAntes && typeof escolhas.periciasAntes === "object") {
      const anteriores = {};
      for (const [id, valor] of Object.entries(escolhas.periciasAntes)) {
        if (typeof id === "string" && /^[0-3]$/.test(String(valor))) anteriores[id] = Number(valor);
      }
      if (Object.keys(anteriores).length) limpas.periciasAntes = anteriores;
    }
    if (typeof escolhas.ferramentasAntes === "string") limpas.ferramentasAntes = escolhas.ferramentasAntes;
    if (["pacote", "ouro"].includes(escolhas.opcaoEquipamento)) limpas.opcaoEquipamento = escolhas.opcaoEquipamento;
    if (typeof escolhas.equipamentoInstrumentoId === "string" && escolhas.equipamentoInstrumentoId.trim()) limpas.equipamentoInstrumentoId = escolhas.equipamentoInstrumentoId.trim();
    if (typeof escolhas.equipamentoInstrumentoNome === "string" && escolhas.equipamentoInstrumentoNome.trim()) limpas.equipamentoInstrumentoNome = escolhas.equipamentoInstrumentoNome.trim();
    if (typeof escolhas.equipamentoEscolhaId === "string" && escolhas.equipamentoEscolhaId.trim()) limpas.equipamentoEscolhaId = escolhas.equipamentoEscolhaId.trim();
    if (typeof escolhas.equipamentoEscolhaNome === "string" && escolhas.equipamentoEscolhaNome.trim()) limpas.equipamentoEscolhaNome = escolhas.equipamentoEscolhaNome.trim();
    const ouroAntes = numero(escolhas.ouroAntes);
    if (ouroAntes !== null && ouroAntes >= 0) limpas.ouroAntes = ouroAntes;
    if (Array.isArray(escolhas.itens)) {
      const itens = escolhas.itens.filter((item) => item && typeof item.catalogoId === "string" && typeof item.itemId === "string")
        .map((item) => ({ catalogoId: item.catalogoId, itemId: item.itemId, quantidade: Math.max(1, Math.trunc(numero(item.quantidade) || 1)) }));
      if (itens.length) limpas.itens = itens;
    }
    const ouro = numero(escolhas.ouro);
    if (ouro !== null && ouro > 0) limpas.ouro = ouro;
    if (["pc", "pp", "pe", "po", "pl"].includes(escolhas.moeda)) limpas.moeda = escolhas.moeda;
    return limpas;
  }

  function registrarCaracteristica(id, escolhas = {}) {
    const pessoa = objetoPersonagemAtual();
    const antecedenteId = obterIdAtual();
    if (!pessoa || !antecedenteId || typeof id !== "string" || !id.startsWith(`${antecedenteId}-`)) {
      throw new Error("A característica não pertence ao antecedente selecionado.");
    }
    pessoa.antecedenteId = antecedenteId;
    const propriedades = Array.isArray(pessoa.propriedadesAntecedente) ? pessoa.propriedadesAntecedente : [];
    const registro = { id, ...limparEscolhas(escolhas) };
    const indice = propriedades.findIndex((item) => item?.id === id);
    if (indice >= 0) propriedades[indice] = registro;
    else propriedades.push(registro);
    pessoa.propriedadesAntecedente = propriedades;
    pessoa.propriedadesAntecedenteVersao = 1;
    window.__salvarRascunhoAtivoFichaAgora?.();
    return registro;
  }

  function removerCaracteristica(id) {
    const pessoa = objetoPersonagemAtual();
    if (!pessoa || !Array.isArray(pessoa.propriedadesAntecedente)) return false;
    pessoa.propriedadesAntecedente = pessoa.propriedadesAntecedente.filter((item) => item?.id !== id);
    if (!pessoa.propriedadesAntecedente.length) delete pessoa.propriedadesAntecedente;
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  campo.addEventListener("change", sincronizarIdCanonico);
  window.addEventListener("ficha:dados-aplicados", aplicarIdCanonicoSalvo);
  aplicarIdCanonicoSalvo();

  window.FichaDnDAntecedenteIdentidade = Object.freeze({
    obterIdAtual() {
      return obterIdAtual();
    },
    sincronizar: sincronizarIdCanonico,
    registrarCaracteristica,
    removerCaracteristica,
  });
})();
