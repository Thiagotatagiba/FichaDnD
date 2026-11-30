// Textos e cálculos puros das ações de combate D&D 5e (2014).
(function (root) {
  const ACOES = Object.freeze({
    Esquivar: {
      custo: "Ação",
      efeito: "Até o início do seu próximo turno, ataques contra você têm desvantagem se você puder ver o atacante; você tem vantagem em salvaguardas de Destreza.",
      duracao: "Até o início do próximo turno.",
      requisitos: "O benefício termina se você ficar incapacitado ou se seu deslocamento cair a 0.",
      icone: "◇",
    },
    Desengajar: {
      custo: "Ação",
      efeito: "Seu movimento não provoca ataques de oportunidade pelo restante deste turno.",
      duracao: "Restante do turno.",
      requisitos: "Não automatiza nem mede o movimento.",
      icone: "↗",
    },
    Disparada: {
      custo: "Ação",
      efeito: "Seu deslocamento disponível aumenta em uma quantidade igual ao seu deslocamento, após os modificadores aplicáveis.",
      duracao: "Até o fim do turno atual.",
      requisitos: "O movimento já gasto é preservado.",
      icone: "➜",
    },
    Ajudar: {
      custo: "Ação",
      efeito: "Tarefa: o próximo teste pertinente do aliado tem vantagem se ocorrer antes do início do seu próximo turno. Ataque: o primeiro ataque de um aliado contra o alvo tem vantagem nesse prazo; o alvo deve estar a até 1,5 m de você quando você prestar ajuda.",
      duracao: "Até o início do seu próximo turno, se o benefício ainda não tiver sido usado.",
      requisitos: "A mesa decide pertinência, alcance e aplicação do benefício.",
      icone: "✚",
    },
    Esconder: {
      custo: "Ação",
      efeito: "Registra uma tentativa de Destreza (Furtividade). A mesa decide se é possível se esconder e se a tentativa funciona.",
      duracao: "Conforme decisão da mesa.",
      requisitos: "O resultado do teste não determina sucesso automaticamente.",
      icone: "◌",
    },
    Preparar: {
      custo: "Ação",
      efeito: "Defina um gatilho perceptível e uma ação ou movimento em resposta. Quando o gatilho ocorrer, você pode executar a resposta logo após ele usando sua Reação, ou ignorá-lo.",
      duracao: "Até o início do seu próximo turno.",
      requisitos: "A execução não é automática e consome Reação separadamente. Para magia: tempo de conjuração de 1 ação; o espaço é gasto ao preparar e é necessária concentração enquanto a magia estiver retida.",
      icone: "⏱",
    },
  });

  const TIPOS_ACAO = Object.freeze({
    Ação: { chave: "acao", custo: "Ação" },
    "Ação bônus": { chave: "acaoBonus", custo: "Ação bônus" },
    Reação: { chave: "reacao", custo: "Reação" },
  });

  function deslocamentoEmPes(valor) {
    const texto = String(valor ?? "").trim();
    const match = texto.match(/(\d+(?:[.,]\d+)?)\s*(m|metros?|ft|feet|p[eé]s?)?/i);
    if (!match) return null;
    const numero = Number(match[1].replace(",", "."));
    if (!Number.isFinite(numero) || numero < 0) return null;
    return /^(?:ft|feet|p[eé]s?)$/i.test(match[2] || "m") ? Math.round(numero) : Math.round(numero * 3.280839895);
  }

  function calcularDisparada(recursos, deslocamentoBase) {
    const adicional = deslocamentoEmPes(deslocamentoBase);
    if (!recursos || adicional === null || !Number.isInteger(recursos.movimentoTotal) || !Number.isInteger(recursos.movimentoGasto)) return null;
    return { ...recursos, movimentoTotal: recursos.movimentoTotal + adicional, movimentoGasto: recursos.movimentoGasto, movimentoDashAdicional: (recursos.movimentoDashAdicional || 0) + adicional };
  }

  root.RegrasAcoesCombate2014 = Object.freeze({ ACOES, TIPOS_ACAO, deslocamentoEmPes, calcularDisparada });
})(typeof window !== "undefined" ? window : globalThis);
