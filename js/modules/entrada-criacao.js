const PREFIXO_TRANSPORTE_CRIACAO = "DND_CREATE:";
const CHAVE_CRIACAO_LEGADA = "fichaCriacaoPendente";

function avisarEntradaCriacao(mensagem) {
  let aviso = document.getElementById("avisoEntradaCriacao");
  if (!aviso) {
    aviso = document.createElement("div");
    aviso.id = "avisoEntradaCriacao";
    aviso.setAttribute("role", "alert");
    aviso.setAttribute("aria-live", "assertive");
    aviso.style.cssText = "position:fixed;z-index:10000;top:12px;left:50%;transform:translateX(-50%);max-width:min(680px,calc(100% - 24px));padding:12px 16px;border:2px solid #8b4513;border-radius:8px;background:#fff8e8;color:#5f2d0c;box-shadow:0 4px 16px #0003;font:16px sans-serif";
    document.body.prepend(aviso);
  }
  aviso.textContent = mensagem;
}

function restaurarNomeAnteriorCriacao(transporte) {
  if (typeof transporte?.previousName === "string") window.name = transporte.previousName;
}

function consumirModoEntradaCriacao(parametros) {
  parametros.delete("modo");
  const busca = parametros.toString();
  const url = `${window.location.pathname}${busca ? `?${busca}` : ""}${window.location.hash}`;
  window.history.replaceState(window.history.state, "", url);
}

function validarPayloadCriacao(personagem) {
  if (!personagem || typeof personagem !== "object" || Array.isArray(personagem)) return "O conteúdo temporário não tem o formato de personagem esperado.";
  const dados = window.DND_PERSONAGEM_OPTIONS;
  const textos = ["nomePersonagem", "jogador", "antecedenteID"];
  const chaves = [...textos, "racaID", "especieId", "especieRegrasEdicao", "especieLinhagemId", "subraca", "classeNomeID", "classeRegrasEdicao", "subclasse", "alinhamentoID", "for", "des", "con", "int", "sab", "car"];
  if (Object.keys(personagem).some((chave) => !chaves.includes(chave))) return "O conteúdo temporário contém campos não reconhecidos.";
  for (const chave of textos) {
    if (Object.prototype.hasOwnProperty.call(personagem, chave) && (typeof personagem[chave] !== "string" || !personagem[chave].trim())) return "O campo " + chave + " está inválido.";
  }
  const especie2024 = dados.especies2024?.some(([valor]) => valor === personagem.racaID);
  const racaLegada = dados.races.some(([valor]) => valor === personagem.racaID);
  if (Object.prototype.hasOwnProperty.call(personagem, "racaID") && !especie2024 && !racaLegada) return "A espécie ou raça escolhida não está mais disponível.";
  if (personagem.especieId && (!especie2024 || personagem.especieId !== personagem.racaID || personagem.especieRegrasEdicao !== "2024")) return "A identidade da espécie 2024 está inválida.";
  if (Object.prototype.hasOwnProperty.call(personagem, "subraca")) {
    if (especie2024) {
      if (!(dados.linhagens2024[personagem.racaID] || []).some(([valor]) => valor === personagem.subraca)) return "A linhagem não corresponde à espécie escolhida.";
    } else {
      const raca = dados.races.find(([valor]) => valor === personagem.racaID);
      if (!raca || !(dados.subracas[raca[2]] || []).includes(personagem.subraca)) return "A sub-raça não corresponde à raça escolhida.";
    }
  }
  if (Object.prototype.hasOwnProperty.call(personagem, "classeNomeID") && !dados.classes.some(([valor]) => valor === personagem.classeNomeID)) return "A classe escolhida não está mais disponível.";
  if (Object.prototype.hasOwnProperty.call(personagem, "classeRegrasEdicao") &&
      ((personagem.classeRegrasEdicao === "2024" && !dados.classes.some(([slug]) => slug === personagem.classeNomeID)) || !["2014", "2024"].includes(personagem.classeRegrasEdicao))) {
    return "A edição de regras da classe está inválida.";
  }
  if (Object.prototype.hasOwnProperty.call(personagem, "subclasse")) {
    const classe = personagem.classeNomeID;
    const regra = dados.regrasSubclasse[classe];
    const listaSubclasses = personagem.classeRegrasEdicao === "2014" && dados.subclassesLegado2014[classe]
      ? dados.subclassesLegado2014[classe]
      : dados.subclasses[classe];
    if (!classe || !regra || regra.nivel > 1 || !Array.isArray(listaSubclasses) || !listaSubclasses.includes(personagem.subclasse)) return "A subclasse não está disponível para a classe no nível inicial.";
  }
  if (Object.prototype.hasOwnProperty.call(personagem, "alinhamentoID") && !dados.alignments.includes(personagem.alinhamentoID)) return "O alinhamento escolhido não está disponível.";
  for (const chave of ["for", "des", "con", "int", "sab", "car"]) {
    if (!Object.prototype.hasOwnProperty.call(personagem, chave) || typeof personagem[chave] !== "number" || !Number.isInteger(personagem[chave]) || personagem[chave] < 3 || personagem[chave] > 20) return "O atributo " + chave + " precisa ser um número inteiro de 3 a 20.";
  }
  return "";
}

function prepararPayloadCriacaoComEquipamento(personagem) {
  if (personagem.classeNomeID !== "clerigo" || personagem.classeRegrasEdicao !== "2024") {
    return personagem;
  }
  return {
    ...personagem,
    outros: [{
      id: gerarId(),
      outro_catalogo_id: "holy-symbol",
      outro_catalogo_tipo: "focos-conjuracao",
      outro_nome: "Símbolo Sagrado (genérico)",
      outro_tipo: "Outros",
      outro_categoria: "Símbolo sagrado",
      outro_raridade: "comum",
      outro_quantidade: "1",
      outro_quantidade_maxima: "",
      outro_preco: "",
      outro_moeda: "po",
      outro_preco_definido: "false",
      outro_peso: "",
      outro_peso_definido: "false",
      outro_descricao: "Foco divino genérico. Escolha ou personalize a forma do símbolo sagrado.",
      outro_consumivel: "false",
      outro_proficiencia_id: "",
      outro_pode_ser_foco_arcano: "",
      outro_item_magico: false,
      outro_sintonizado: false,
    }],
  };
}

async function processarModoEntradaCriacao() {
  const parametros = new URLSearchParams(window.location.search);
  const modo = parametros.get("modo");
  if (modo !== "branco" && modo !== "criacao") return false;
  consumirModoEntradaCriacao(parametros);
  try { sessionStorage.removeItem(CHAVE_CRIACAO_LEGADA); } catch (erro) {}

  if (modo === "branco") {
    let importacaoPendente = null;
    try { importacaoPendente = localStorage.getItem("fichaImportarPendente"); }
    catch (erro) { avisarEntradaCriacao("A ficha abrirá em branco. Não foi possível verificar se há uma importação JSON pendente."); }
    if (importacaoPendente) {
      if (window.confirm("Existe um personagem JSON aguardando importação. Iniciar uma ficha em branco vai descartar essa cópia temporária. Deseja continuar?")) {
        try { localStorage.removeItem("fichaImportarPendente"); }
        catch (erro) { avisarEntradaCriacao("A importação pendente não pôde ser removida e foi preservada. Ela não foi aplicada nesta abertura em branco."); }
      } else {
        avisarEntradaCriacao("A ficha abriu em branco e a importação JSON foi preservada. Ela poderá ser aplicada na próxima abertura normal da ficha.");
      }
    }
    if (window.name.startsWith(PREFIXO_TRANSPORTE_CRIACAO)) {
      try { restaurarNomeAnteriorCriacao(JSON.parse(window.name.slice(PREFIXO_TRANSPORTE_CRIACAO.length))); }
      catch (erro) { console.error("Não foi possível restaurar o nome anterior desta aba.", erro); }
    }
    window.__salvarRascunhoAtivoFichaAgora?.();
    return true;
  }

  if (!window.DND_PERSONAGEM_OPTIONS) {
    avisarEntradaCriacao("As opções compartilhadas de personagem não foram carregadas. Nenhum dado de criação foi aplicado; recarregue a ficha para tentar novamente.");
    console.error("Fonte obrigatória DND_PERSONAGEM_OPTIONS indisponível.");
    return true;
  }

  if (!window.name.startsWith(PREFIXO_TRANSPORTE_CRIACAO)) {
    avisarEntradaCriacao("Os dados desta criação não estão disponíveis nesta aba. Nenhum personagem foi aplicado.");
    return true;
  }
  let transporte;
  try { transporte = JSON.parse(window.name.slice(PREFIXO_TRANSPORTE_CRIACAO.length)); }
  catch (erro) {
    avisarEntradaCriacao("Os dados temporários da criação estão inválidos e não foram aplicados.");
    console.error("Payload temporário da criação inválido.", erro);
    return true;
  }
  const tokenAtual = parametros.get("token");
  if (!tokenAtual || transporte.token !== tokenAtual) {
    avisarEntradaCriacao("Os dados temporários não correspondem a esta tentativa de criação. Nenhum personagem foi aplicado.");
    return true;
  }
  const erroValidacao = validarPayloadCriacao(transporte.payload);
  if (erroValidacao) {
    avisarEntradaCriacao(erroValidacao + " Os dados continuam preservados nesta aba.");
    return true;
  }
  try {
    if ((await aplicarDadosFicha(prepararPayloadCriacaoComEquipamento(transporte.payload))) !== true) {
      throw new Error("A aplicação do personagem não foi concluída.");
    }
    window.__salvarRascunhoAtivoFichaAgora?.();
    restaurarNomeAnteriorCriacao(transporte);
    return true;
  } catch (erro) {
    avisarEntradaCriacao("A aplicação falhou e a ficha pode ter ficado parcialmente preenchida. Os dados continuam preservados nesta aba; recarregue para tentar novamente.");
    console.error("Falha ao aplicar payload de criação.", erro);
    return true;
  }
}
