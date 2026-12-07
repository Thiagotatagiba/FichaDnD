// ===== INTEGRAÇÃO Card Classes Vazio =====
const CARD_CLASSE_HTML = `
        <div class="container">
          <div class="topo">
            <div>
              <h2 id="tituloClasse">Classe</h2>
              <div id="nivelClasseAtualCard" class="classe-nivel-atual">Nível 1</div>
            </div>
            <span id="nomeSubclasse" class="subclasse"></span>
          </div>

          <button class="ficha-btn" onclick="importarJSON()">📤 Importar JSON</button>
          <button class="ficha-btn ficha-btn-aplicar-na-ficha" onclick="aplicarNaFicha()">✅ Aplicar na Ficha</button>
          <input type="file" id="classeFileInput" hidden>

          <br>

          <div id="statusCargaClasse" style="margin: 10px 0; font-size: 12px; color: #5a3b1d;">Aguardando carregamento da classe...</div>

          <select id="selectSubclasse" onchange="aplicarSubclasse()"></select>

          <nav class="classe-navegacao-niveis" aria-label="Navegar pelos níveis da classe">
            <div class="classe-navegacao-cabecalho">
              <strong>Consultar progressão</strong>
              <span>Todos os níveis de 1 a 20</span>
            </div>
            <div class="classe-navegacao-controles">
              <button type="button" class="classe-nivel-anterior" aria-label="Nível anterior">‹</button>
              <div id="listaNiveisClasse" class="classe-lista-niveis"></div>
              <button type="button" class="classe-nivel-proximo" aria-label="Próximo nível">›</button>
            </div>
            <div class="classe-legenda-niveis" aria-label="Legenda dos níveis">
              <span><i class="classe-legenda-consultado" aria-hidden="true"></i>Nível consultado</span>
              <span><i class="classe-legenda-atual" aria-hidden="true"></i>Nível real do personagem</span>
            </div>
          </nav>

          <article id="cardNivelClasse" class="classe-card-nivel" aria-live="polite">
            <header class="classe-card-nivel-cabecalho">
              <div>
                <p class="classe-card-nivel-etiqueta">Progressão da classe</p>
                <h3 id="tituloCardNivelClasse">Nível 1</h3>
                <p id="subtituloCardNivelClasse" class="classe-card-nivel-subtitulo"></p>
              </div>
              <div class="classe-card-nivel-selo" aria-label="Nível consultado">
                <span>nível</span><strong id="seloNivelClasse">1</strong>
              </div>
            </header>
            <div id="avisoNivelFuturoClasse" class="classe-aviso-nivel-futuro" hidden>
              <span aria-hidden="true">✦</span>
              <div><strong>Um novo capítulo aguarda sua jornada.</strong>
                <span>Você ainda não alcançou este nível. Suas características e progressão estão aqui para consulta; sua ficha só muda no Level Up.</span>
              </div>
            </div>
            <div class="classe-card-nivel-corpo">
              <section aria-labelledby="tituloCaracteristicasNivelClasse">
                <h4 id="tituloCaracteristicasNivelClasse" class="classe-card-secao-titulo">Características deste nível</h4>
                <div id="listaCaracteristicasNivelClasse" class="classe-lista-caracteristicas"></div>
              </section>
              <section aria-labelledby="tituloProgressaoNivelClasse">
                <h4 id="tituloProgressaoNivelClasse" class="classe-card-secao-titulo">Progressão</h4>
                <div id="dadosProgressaoNivelClasse" class="classe-dados-progressao"></div>
              </section>
            </div>
          </article>

          <table class="classe-tabela-legada" hidden aria-hidden="true">
            <thead>
              <tr>
                <th rowspan="2">Nível</th>
                <th rowspan="2">Prof.</th>
                <th rowspan="2">Características</th>
                <th rowspan="2">Truques</th>
                <th colspan="9">Espaços de Magia por Nível</th>
              </tr>
              <tr>
                <th>1°</th>
                <th>2°</th>
                <th>3°</th>
                <th>4°</th>
                <th>5°</th>
                <th>6°</th>
                <th>7°</th>
                <th>8°</th>
                <th>9°</th>
              </tr>
            </thead>
            <tbody id="tbodyClasse"></tbody>
          </table>
        </div>

        <!-- MODAL -->
        <div id="modal" class="modal" onclick="fecharModal()">
          <div class="modal-content" onclick="event.stopPropagation()">
            <h3 id="modalTitulo"></h3>
            <p id="modalTexto"></p>
          </div>
        </div>
      `;

let dadosClasse = null;
let subclasseAtual = "";
let geracaoCardClasseLocal = 0;
let nivelConsultadoClasse = null;
let nivelRealAnteriorCardClasse = null;
let dadosClasseAnteriorCardClasse = null;
let nivelConsultaRapidaClasse = null;
let botaoConsultaRapidaAnterior = null;

function iniciarGeracaoCarregamentoCardClasse() {
  if (typeof window.__iniciarCarregamentoCardClasse === "function") {
    return window.__iniciarCarregamentoCardClasse();
  }
  geracaoCardClasseLocal += 1;
  return geracaoCardClasseLocal;
}

function carregamentoCardClasseContinuaAtual(geracao) {
  if (typeof window.__carregamentoCardClasseAtual === "function") {
    return window.__carregamentoCardClasseAtual(geracao);
  }
  return geracao != null && geracao === geracaoCardClasseLocal;
}

function inicializarCardClasse() {
  const container = document.getElementById("cardClasseContainer");
  if (!container) return;
  container.innerHTML = CARD_CLASSE_HTML;
  configurarImportacaoManualCard();
}

function configurarImportacaoManualCard() {
  const fileInput = document.getElementById("classeFileInput");
  if (!fileInput || fileInput.dataset.listenerConfigurado === "true") return;

  fileInput.dataset.listenerConfigurado = "true";
  fileInput.addEventListener("change", (e) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;

    const geracaoCard = iniciarGeracaoCarregamentoCardClasse();
    if (!geracaoCard) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      if (!carregamentoCardClasseContinuaAtual(geracaoCard)) {
        fileInput.value = "";
        return;
      }
      try {
        const selectArquivo = document.getElementById(
          "caracteristicaClasseArquivo",
        );
        if (selectArquivo && arquivo.name) {
          if (
            ![...selectArquivo.options].some(
              (option) => option.value === arquivo.name,
            )
          ) {
            const option = document.createElement("option");
            option.value = arquivo.name;
            option.textContent = arquivo.name;
            selectArquivo.appendChild(option);
          }
          selectArquivo.value = arquivo.name;
        }
        importarJSONNoCard(evt.target.result, arquivo.name);
      } catch (err) {
        atualizarStatusCargaClasse(
          "Erro ao importar o JSON manualmente.",
          "erro",
        );
        alert("Erro ao parsear JSON");
      } finally {
        fileInput.value = "";
      }
    };
    reader.readAsText(arquivo);
  });
}

function aplicarNaFicha() {
  if (!dadosClasse) {
    alert("Carregue uma classe primeiro!");
    return;
  }

  const classeAtual = document
    .getElementById("tituloClasse")
    .textContent.toLowerCase()
    .replace(" ", "");
  const subclasseAtual = document.getElementById("selectSubclasse").value || "";
  const nivelAtual = document.getElementById("classeNivelID")?.value || 1;

  if (typeof carregarCaracteristicasClasse === "function") {
    carregarCaracteristicasClasse(
      classeAtual,
      parseInt(nivelAtual) || 1,
      subclasseAtual,
    );
  }

  alert("✅ Características aplicadas na ficha!");
}

function atualizarStatusCargaClasse(mensagem, tipo = "info") {
  const status = document.getElementById("statusCargaClasse");
  if (!status) return;

  const cores = {
    info: "#5a3b1d",
    sucesso: "#1f6f3e",
    erro: "#a11d1d",
  };

  status.textContent = mensagem;
  status.style.color = cores[tipo] || cores.info;
  console.log("[CardClasse]", mensagem);
}

function atualizarAtalhoConsultaCaracteristicaClasse() {
  const botao = document.getElementById("abrirConsultaCaracteristicaClasse");
  if (!botao) return;

  const nomeClasse =
    dadosClasse?.nome ||
    document.getElementById("classeNomeID")?.selectedOptions?.[0]?.text ||
    document.getElementById("classeNomeID")?.value ||
    "";

  const temTabela =
    !!dadosClasse && !!document.querySelector("#cardClasseContainer table");

  botao.hidden = !temTabela;
  if (temTabela) {
    botao.title = `Característica da Classe ${nomeClasse}`;
    botao.setAttribute(
      "aria-label",
      `Abrir característica da classe ${nomeClasse}`,
    );
  }
}

function abrirConsultaCaracteristicaClasse() {
  if (!dadosClasse) return;
  montarTabela();
  const conteudo = document.getElementById(
    "consultaCaracteristicaClasseConteudo",
  );
  const overlay = document.getElementById(
    "consultaCaracteristicaClasseOverlay",
  );
  if (!conteudo || !overlay) return;

  botaoConsultaRapidaAnterior = document.activeElement;
  nivelConsultaRapidaClasse = obterNivelAtualClasseCard();
  atualizarConteudoConsultaRapidaClasse();
  overlay.classList.add("ativo");
  overlay.setAttribute("aria-hidden", "false");
  document.getElementById("fecharConsultaCaracteristicaClasse")?.focus();
}

function atualizarConteudoConsultaRapidaClasse() {
  const conteudo = document.getElementById(
    "consultaCaracteristicaClasseConteudo",
  );
  const navegacao = document.querySelector(
    "#cardClasseContainer .classe-navegacao-niveis",
  );
  const card = document.querySelector("#cardClasseContainer .classe-card-nivel");
  if (!conteudo || !navegacao || !card || !dadosClasse) return;

  const nivelFicha = nivelConsultadoClasse;
  nivelConsultadoClasse = nivelConsultaRapidaClasse || obterNivelAtualClasseCard();
  montarTabela();
  const navegacaoConsulta = navegacao.cloneNode(true);
  const cardConsulta = card.cloneNode(true);
  nivelConsultaRapidaClasse = nivelConsultadoClasse;
  nivelConsultadoClasse = nivelFicha;
  montarTabela();

  const conteudoConsulta = document.createElement("div");
  conteudoConsulta.className = "consulta-caracteristica-cards";
  [navegacaoConsulta, cardConsulta].forEach((elemento, indice) => {
    elemento.querySelectorAll("[id]").forEach((alvo) => {
      alvo.id = `consulta-${indice}-${alvo.id}`;
    });
    elemento.querySelectorAll("[aria-labelledby]").forEach((alvo) => {
      alvo.setAttribute(
        "aria-labelledby",
        alvo.getAttribute("aria-labelledby").split(/\s+/)
          .map((id) => `consulta-${indice}-${id}`).join(" "),
      );
    });
    conteudoConsulta.appendChild(elemento);
  });
  conteudo.replaceChildren(conteudoConsulta);
}

function fecharConsultaCaracteristicaClasse() {
  const overlay = document.getElementById(
    "consultaCaracteristicaClasseOverlay",
  );
  if (!overlay) return;
  overlay.classList.remove("ativo");
  overlay.setAttribute("aria-hidden", "true");
  botaoConsultaRapidaAnterior?.focus?.();
  botaoConsultaRapidaAnterior = null;
}

function nomeArquivoAtual() {
  return "FichaDnD_2024.html";
}

async function carregarJSONClasse(caminho, classe = "") {
  const classeLegada = String(caminho || "").match(
    /(?:^|\/)(clerigo|feiticeiro|guerreiro)-2014\.backup\.json(?:$|[?#])/i,
  )?.[1]?.toLowerCase();
  if (classeLegada && window.CLASSES_LEGADAS_2014?.[classeLegada]) {
    return window.CLASSES_LEGADAS_2014[classeLegada];
  }
  const classeNormalizada =
    normalizarTextoClasse(classe) ||
    obterSlugArquivoCaracteristica(
      String(caminho || "")
        .split("/")
        .pop(),
    );
  const dadosEmbutidos = classeNormalizada && !classeLegada
    ? window.CLASSES_EMBUTIDAS?.[classeNormalizada]
    : null;

  if (!caminho && dadosEmbutidos) {
    return dadosEmbutidos;
  }

  // Constrói uma lista de candidatos de caminho para tentar (relative/./relative)
  const candidatos = [];
  if (caminho) {
    candidatos.push(caminho);
    if (!/^(?:\.\/|\/|https?:)/i.test(caminho)) {
      candidatos.push(`./${caminho}`);
      candidatos.push(String(caminho).replace(/^\/+/, ""));
    }
  } else {
    const padrao = `caracteristica_${normalizarTextoClasse(classe)}.json`;
    candidatos.push(`../assets/data/classes/${padrao}`);
  }

  // Tenta fetch nos candidatos sequencialmente
  for (const c of candidatos) {
    try {
      const resp = await fetch(c);
      if (resp && resp.ok) {
        return await resp.json();
      }
    } catch (err) {
      // ignora e tenta próximo candidato
      console.debug(
        `[carregarJSONClasse] falha fetch ${c}:`,
        err?.message || err,
      );
    }
  }

  // Fallback via XHR para compatibilidade com ambientes file:// (tentando mesmos candidatos)
  for (const c of candidatos) {
    try {
      const texto = await new Promise((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("GET", c, true);
        request.onload = function () {
          const statusValido = request.status >= 200 && request.status < 300;
          const arquivoLocalValido =
            request.status === 0 && request.responseText;
          if (!statusValido && !arquivoLocalValido) {
            reject(new Error(`XHR status ${request.status}`));
            return;
          }
          resolve(request.responseText);
        };
        request.onerror = function () {
          reject(new Error("XHR error"));
        };
        request.send();
      });

      try {
        return JSON.parse(texto);
      } catch (e) {
        console.warn(
          `[carregarJSONClasse] parse falhou em ${c}:`,
          e.message || e,
        );
      }
    } catch (err) {
      console.debug(
        `[carregarJSONClasse] falha XHR ${c}:`,
        err?.message || err,
      );
    }
  }

  if (dadosEmbutidos) return dadosEmbutidos;
  throw new Error(
    `Não foi possível carregar JSON da lista de caminhos: ${JSON.stringify(candidatos)}`,
  );
}

function importarJSONNoCard(conteudoJSON, origem = "JSON", classe = "") {
  const data =
    typeof conteudoJSON === "string" ? JSON.parse(conteudoJSON) : conteudoJSON;
  if (!data) throw new Error("JSON vazio");

  dadosClasse = data;
  document.getElementById("tituloClasse").textContent =
    data.nome || classe || "Classe";
  document.getElementById("nomeSubclasse").textContent = "";
  montarTabela("");
  carregarSubclasses();

  const subclasseFicha = document.getElementById("subclasse")?.value || "";
  const subclasseSalva =
    document.getElementById("caracteristicaClasseSubclasse")?.value || "";
  const subclasseEncontrada =
    encontrarSubclasseCaracteristica(data, subclasseFicha) ||
    encontrarSubclasseCaracteristica(data, subclasseSalva);

  if (subclasseEncontrada) {
    definirSubclasseCaracteristica(subclasseEncontrada);
    aplicarSubclasse();
  } else {
    const valorLegado = document.getElementById("classeRegrasEdicao")?.value === "2014"
      ? subclasseSalva || subclasseFicha
      : "";
    definirSubclasseCaracteristica(valorLegado);
    if (valorLegado) aplicarSubclasse();
  }

  const totalNiveis = Array.isArray(data.niveis) ? data.niveis.length : 0;
  const detalheSubclasse = subclasseEncontrada
    ? ` Subclasse selecionada: ${subclasseEncontrada}.`
    : subclasseFicha || subclasseSalva
      ? ` Não encontrei subclasse correspondente. ${mensagemImportacaoManualCaracteristica()}`
      : "";
  atualizarStatusCargaClasse(
    `Arquivo importado no card via ${origem}: ${data.nome || classe || "Classe"} (${totalNiveis} níveis).${detalheSubclasse}`,
    subclasseFicha || subclasseSalva
      ? subclasseEncontrada
        ? "sucesso"
        : "erro"
      : "sucesso",
  );
  atualizarAtalhoConsultaCaracteristicaClasse();
}

function aplicarDadosClasseNoCard(data, classe = "") {
  if (!data) return;
  importarJSONNoCard(data, "carregamento automatico", classe);
}

function importarJSON() {
  document.getElementById("classeFileInput")?.click();
}

document.addEventListener("DOMContentLoaded", function () {
  configurarImportacaoManualCard();
  document
    .getElementById("abrirConsultaCaracteristicaClasse")
    ?.addEventListener("click", abrirConsultaCaracteristicaClasse);
  document
    .getElementById("fecharConsultaCaracteristicaClasse")
    ?.addEventListener("click", fecharConsultaCaracteristicaClasse);
  document
    .getElementById("consultaCaracteristicaClasseOverlay")
    ?.addEventListener("click", (event) => {
      if (event.target.id === "consultaCaracteristicaClasseOverlay") {
        fecharConsultaCaracteristicaClasse();
      }
    });
  document
    .getElementById("consultaCaracteristicaClasseConteudo")
    ?.addEventListener("click", (event) => {
      const botaoNivel = event.target.closest(".classe-nivel-botao");
      const anterior = event.target.closest(".classe-nivel-anterior");
      const proximo = event.target.closest(".classe-nivel-proximo");
      const caracteristica = event.target.closest(".classe-caracteristica-nome");

      if (botaoNivel) {
        nivelConsultaRapidaClasse = Number(botaoNivel.dataset.nivel);
        atualizarConteudoConsultaRapidaClasse();
        document.querySelector(
          `#consultaCaracteristicaClasseConteudo .classe-nivel-botao[data-nivel="${nivelConsultaRapidaClasse}"]`,
        )?.focus();
      } else if (anterior || proximo) {
        const incremento = anterior ? -1 : 1;
        nivelConsultaRapidaClasse = Math.min(
          20,
          Math.max(1, (nivelConsultaRapidaClasse || obterNivelAtualClasseCard()) + incremento),
        );
        atualizarConteudoConsultaRapidaClasse();
        document.querySelector(
          `#consultaCaracteristicaClasseConteudo .classe-nivel-botao[data-nivel="${nivelConsultaRapidaClasse}"]`,
        )?.focus();
      } else if (caracteristica) {
        abrirModal(caracteristica.textContent.trim());
      }
    });
});

function obterNivelAtualClasseCard() {
  const nivelDom = parseInt(
    document.getElementById("classeNivelID")?.value,
    10,
  );
  if (Number.isInteger(nivelDom) && nivelDom > 0) return nivelDom;

  const nivelPersonagem = obterNivelSalvoFicha(window.personagem || {});
  if (nivelPersonagem) return nivelPersonagem;

  const nivel = parseInt(document.getElementById("classeNivelID")?.value, 10);
  return Number.isNaN(nivel) || nivel < 1 ? 1 : nivel;
}

function atualizarNivelClasseCard() {
  const nivelCard = document.getElementById("nivelClasseAtualCard");
  if (nivelCard) {
    nivelCard.textContent = `Nível ${obterNivelAtualClasseCard()}`;
  }
}

function classeLinhaNivelCard(nivelLinha, nivelAtual) {
  const nivel = nivelCaracteristicaValor(nivelLinha);
  if (nivel < nivelAtual) return "linha-passada";
  if (nivel === nivelAtual) return "linha-atual";
  return "linha-futura";
}

function montarTabela(
  subclasse = document.getElementById("selectSubclasse")?.value,
) {
  const tbody = document.getElementById("tbodyClasse");
  if (!dadosClasse) return;

  const tituloClasse = document.getElementById("tituloClasse");
  if (tituloClasse) tituloClasse.textContent = dadosClasse.nome;
  atualizarNivelClasseCard();
  const nivelAtual = obterNivelAtualClasseCard();
  if (
    !Number.isInteger(nivelConsultadoClasse) ||
    nivelRealAnteriorCardClasse !== nivelAtual ||
    dadosClasseAnteriorCardClasse !== dadosClasse
  ) {
    nivelConsultadoClasse = nivelAtual;
  }
  nivelRealAnteriorCardClasse = nivelAtual;
  dadosClasseAnteriorCardClasse = dadosClasse;

  const regrasSubclasse = subclasse && dadosClasse.subclasses?.[subclasse];
  if (tbody) {
    tbody.innerHTML = "";
    dadosClasse.niveis.forEach((n) => {
      const tr = document.createElement("tr");
      tr.classList.add(classeLinhaNivelCard(n.nivel, nivelAtual));

      let texto = n.caracteristicas || "";
      if (regrasSubclasse) {
        texto = texto.replace(dadosClasse.TP_Subclasse, subclasse);
        const regra = regrasSubclasse[parseInt(n.nivel, 10)];
        if (regra?.replace && texto.includes(regra.replace)) {
          texto = texto.replace(regra.replace, regra.value);
        }
        if (regra?.add) {
          const adicoes = regra.add.join(", ");
          texto = texto ? `${texto}, ${adicoes}` : adicoes;
        }
      }

      tr.innerHTML = `
            <td>${n.nivel}</td>
            <td>${n.proficiencia}</td>
            <td>${renderTags(texto)}</td>
            <td>${n.truques ?? "–"}</td>
            ${renderSlots(n.magias)}
          `;

      tbody.appendChild(tr);
    });
  }

  montarCardNivelClasse(nivelAtual, subclasse, regrasSubclasse);
}

function caracteristicasDoNivelClasse(nivel, subclasse, regrasSubclasse) {
  const numeroNivel = nivelCaracteristicaValor(nivel.nivel);
  const regra = regrasSubclasse?.[numeroNivel];
  const itens = String(nivel.caracteristicas || "")
    .split(",")
    .map((nome) => nome.trim())
    .filter(Boolean)
    .map((nome) => {
      if (subclasse && dadosClasse.TP_Subclasse && nome === dadosClasse.TP_Subclasse) {
        return { nome: subclasse, origem: "Subclasse" };
      }
      if (regra?.replace && nome.includes(regra.replace) && regra.value) {
        return {
          nome: nome.replace(regra.replace, regra.value),
          origem: "Subclasse",
        };
      }
      return { nome, origem: "Classe" };
    });

  (regra?.add || []).forEach((nome) => {
    if (!itens.some((item) => item.nome === nome)) {
      itens.push({ nome, origem: "Subclasse" });
    }
  });

  return itens;
}

function adicionarLinhaProgressaoClasse(container, rotulo, valor) {
  const linha = document.createElement("div");
  linha.className = "classe-progressao-linha";
  const nome = document.createElement("span");
  nome.textContent = rotulo;
  const conteudo = document.createElement("strong");
  conteudo.textContent = valor;
  linha.append(nome, conteudo);
  container.appendChild(linha);
}

function renderizarProgressaoNivelClasse(nivel, container) {
  container.replaceChildren();
  if (nivel.proficiencia != null && nivel.proficiencia !== "") {
    adicionarLinhaProgressaoClasse(
      container,
      "Bônus de proficiência",
      String(nivel.proficiencia),
    );
  }
  if (Number(nivel.truques) > 0) {
    adicionarLinhaProgressaoClasse(
      container,
      "Truques conhecidos",
      String(nivel.truques),
    );
  }
  if (
    Array.isArray(nivel.magias) &&
    nivel.magias.some((quantidade) => Number(quantidade) > 0)
  ) {
    const linha = document.createElement("div");
    linha.className = "classe-progressao-linha classe-progressao-espacos";
    const rotulo = document.createElement("span");
    rotulo.textContent = "Espaços de magia por nível";
    const espacos = document.createElement("strong");
    espacos.className = "classe-espacos-lista";
    nivel.magias.forEach((quantidade, indice) => {
      const item = document.createElement("span");
      item.className = "classe-espaco-item";
      item.textContent = `${indice + 1}º · ${quantidade || "–"}`;
      espacos.appendChild(item);
    });
    linha.append(rotulo, espacos);
    container.appendChild(linha);
  }
}

function montarCardNivelClasse(nivelAtual, subclasse, regrasSubclasse) {
  const containerNiveis = document.getElementById("listaNiveisClasse");
  const card = document.getElementById("cardNivelClasse");
  if (!containerNiveis || !card) return;

  const nivelSelecionado = Math.min(20, Math.max(1, nivelConsultadoClasse || nivelAtual));
  nivelConsultadoClasse = nivelSelecionado;
  const registroNivel = dadosClasse.niveis.find(
    (item) => nivelCaracteristicaValor(item.nivel) === nivelSelecionado,
  );

  containerNiveis.replaceChildren();
  for (let nivel = 1; nivel <= 20; nivel += 1) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "classe-nivel-botao";
    botao.textContent = String(nivel);
    botao.dataset.nivel = String(nivel);
    botao.setAttribute("aria-pressed", String(nivel === nivelSelecionado));
    botao.setAttribute(
      "aria-label",
      `Consultar nível ${nivel}${nivel === nivelAtual ? ", nível atual do personagem" : nivel > nivelAtual ? ", nível futuro ainda não alcançado" : ", nível já alcançado"}`,
    );
    if (nivel === nivelSelecionado) botao.classList.add("selecionado");
    if (nivel === nivelAtual) botao.classList.add("atual");
    if (nivel < nivelAtual) botao.classList.add("passado");
    if (nivel > nivelAtual) botao.classList.add("futuro");
    botao.addEventListener("click", () => {
      nivelConsultadoClasse = nivel;
      montarTabela(subclasse);
      document
        .querySelector(`#listaNiveisClasse button[data-nivel="${nivel}"]`)
        ?.focus();
    });
    containerNiveis.appendChild(botao);
  }

  card.classList.toggle("nivel-futuro", nivelSelecionado > nivelAtual);
  const anterior = document.querySelector(".classe-nivel-anterior");
  const proximo = document.querySelector(".classe-nivel-proximo");
  if (anterior) anterior.disabled = nivelSelecionado <= 1;
  if (proximo) proximo.disabled = nivelSelecionado >= 20;
  const avisoFuturo = document.getElementById("avisoNivelFuturoClasse");
  if (avisoFuturo) avisoFuturo.hidden = nivelSelecionado <= nivelAtual;
  const titulo = document.getElementById("tituloCardNivelClasse");
  if (titulo) titulo.textContent = `Nível ${nivelSelecionado}`;
  const selo = document.getElementById("seloNivelClasse");
  if (selo) selo.textContent = String(nivelSelecionado);
  const subtitulo = document.getElementById("subtituloCardNivelClasse");
  if (subtitulo) {
    subtitulo.textContent = [dadosClasse.nome, subclasse].filter(Boolean).join(" · ");
  }

  const listaCaracteristicas = document.getElementById("listaCaracteristicasNivelClasse");
  const dadosProgressao = document.getElementById("dadosProgressaoNivelClasse");
  if (!registroNivel) {
    listaCaracteristicas?.replaceChildren();
    dadosProgressao?.replaceChildren();
    return;
  }

  if (listaCaracteristicas) {
    listaCaracteristicas.replaceChildren();
    const caracteristicas = caracteristicasDoNivelClasse(
      registroNivel,
      subclasse,
      regrasSubclasse,
    );
    if (!caracteristicas.length) {
      const vazio = document.createElement("p");
      vazio.className = "classe-caracteristicas-vazias";
      vazio.textContent = "Nenhuma característica nova de classe ou subclasse neste nível.";
      listaCaracteristicas.appendChild(vazio);
    } else {
      caracteristicas.forEach((item) => {
        const bloco = document.createElement("article");
        bloco.className = "classe-caracteristica-item";
        const topo = document.createElement("div");
        topo.className = "classe-caracteristica-topo";
        const nome = document.createElement("button");
        nome.type = "button";
        nome.className = "classe-caracteristica-nome";
        nome.textContent = item.nome;
        nome.addEventListener("click", () => abrirModal(item.nome));
        const origem = document.createElement("span");
        origem.className = "classe-caracteristica-origem";
        origem.textContent = item.origem;
        topo.append(nome, origem);
        bloco.appendChild(topo);
        const descricao = dadosClasse.descricoes?.[item.nome];
        if (descricao) {
          const texto = document.createElement("p");
          texto.className = "classe-caracteristica-descricao";
          texto.textContent = descricao;
          bloco.appendChild(texto);
        }
        listaCaracteristicas.appendChild(bloco);
      });
    }
  }
  if (dadosProgressao) renderizarProgressaoNivelClasse(registroNivel, dadosProgressao);
}

function renderTags(texto) {
  if (!texto) return "–";

  return texto
    .split(",")
    .map((t) => {
      t = t.trim();
      return `<span class="tag" onclick="abrirModal('${t}')">${t}</span>`;
    })
    .join("");
}

function renderSlots(magias) {
  let html = "";
  for (let i = 0; i < 9; i++) {
    let valor = magias?.[i];
    html += `<td>${valor ?? "–"}</td>`;
  }
  return html;
}

function carregarSubclasses() {
  const select = document.getElementById("selectSubclasse");
  if (!select || !dadosClasse) return;

  const subclasseSelecionada =
    select.value || document.getElementById("caracteristicaClasseSubclasse")?.value || "";
  select.innerHTML = `<option value="">Subclasse</option>`;

  for (let nome in dadosClasse.subclasses || {}) {
    select.innerHTML += `<option value="${nome}">${nome}</option>`;
  }

  if (
    subclasseSelecionada &&
    ![...select.options].some((opcao) => opcao.value === subclasseSelecionada) &&
    document.getElementById("classeRegrasEdicao")?.value === "2014"
  ) {
    const opcaoLegada = document.createElement("option");
    opcaoLegada.value = subclasseSelecionada;
    opcaoLegada.textContent = `${subclasseSelecionada} (sem regras neste catálogo)`;
    select.appendChild(opcaoLegada);
  }

  if ([...select.options].some((opcao) => opcao.value === subclasseSelecionada)) {
    select.value = subclasseSelecionada;
  }
}

function aplicarSubclasse() {
  const subclasse = document.getElementById("selectSubclasse").value;
  subclasseAtual = subclasse;
  const campoSubclasseCaracteristica = document.getElementById(
    "caracteristicaClasseSubclasse",
  );
  if (campoSubclasseCaracteristica) {
    campoSubclasseCaracteristica.value = subclasse;
  }

  document.getElementById("nomeSubclasse").textContent = subclasse;

  montarTabela(subclasse);
}

function abrirModal(nome) {
  const desc = dadosClasse.descricoes?.[nome] || "Sem descrição.";
  const consulta = document.getElementById("consultaCaracteristicaClasseOverlay");
  if (consulta?.classList.contains("ativo")) {
    const dialogo = document.createElement("dialog");
    dialogo.setAttribute("aria-label", nome);
    dialogo.innerHTML = `
      <h3></h3>
      <p style="white-space: pre-line"></p>
      <form method="dialog"><button type="submit" autofocus>Fechar</button></form>
    `;
    dialogo.querySelector("h3").textContent = nome;
    dialogo.querySelector("p").textContent = desc;
    dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
    consulta.appendChild(dialogo);
    dialogo.showModal();
    return;
  }

  document.getElementById("modalTitulo").textContent = nome;
  document.getElementById("modalTexto").textContent = desc;

  document.getElementById("modal").style.display = "flex";
}

function fecharModal() {
  document.getElementById("modal").style.display = "none";
}

document.addEventListener("DOMContentLoaded", function () {
  inicializarCardClasse();
  preencherSelectArquivosCaracteristica();

  document.querySelector(".classe-nivel-anterior")?.addEventListener("click", () => {
    nivelConsultadoClasse = Math.max(1, (nivelConsultadoClasse || obterNivelAtualClasseCard()) - 1);
    montarTabela();
    document.querySelector(`#listaNiveisClasse button[data-nivel="${nivelConsultadoClasse}"]`)?.focus();
  });
  document.querySelector(".classe-nivel-proximo")?.addEventListener("click", () => {
    nivelConsultadoClasse = Math.min(20, (nivelConsultadoClasse || obterNivelAtualClasseCard()) + 1);
    montarTabela();
    document.querySelector(`#listaNiveisClasse button[data-nivel="${nivelConsultadoClasse}"]`)?.focus();
  });

  const urlParams = new URLSearchParams(window.location.search);
  const classe = urlParams.get("classe");
  if (classe) {
    const arquivo = obterArquivoCaracteristicaPorClasse(classe);
    const caminhoJson =
      caminhoArquivoCaracteristica(arquivo) ||
      `../assets/data/classes/caracteristica_${normalizarTextoClasse(classe)}.json`;
    atualizarStatusCargaClasse(`Classe solicitada: ${classe}`, "info");
    const geracaoCard = iniciarGeracaoCarregamentoCardClasse();
    if (!geracaoCard) return;
    carregarJSONClasse(caminhoJson, classe)
      .then((data) => {
        if (!carregamentoCardClasseContinuaAtual(geracaoCard)) return;
        aplicarDadosClasseNoCard(data, classe);
      })
      .catch((error) => {
        if (!carregamentoCardClasseContinuaAtual(geracaoCard)) return;
        console.error("Erro ao carregar JSON:", error);
        atualizarStatusCargaClasse(
          `Falha ao carregar JSON: ${caminhoJson}`,
          "erro",
        );
        const titulo = document.getElementById("tituloClasse");
        if (titulo) titulo.textContent = "Classe: " + classe;
        const tbody = document.querySelector("#tbodyClasse");
        if (tbody)
          tbody.innerHTML =
            '<tr><td colspan="13" style="text-align:center; color:#666;">JSON não encontrado: assets/data/classes/caracteristica_' +
            classe +
            ".json<br>Carregue manualmente ou adicione o arquivo.</td></tr>";
      });
  } else {
    atualizarStatusCargaClasse(`Aguardando seleção de classe...`, "info");
    const classeAtual = document.getElementById("classeNomeID")?.value;
    const arquivoAtual =
      document.getElementById("caracteristicaClasseArquivo")?.value ||
      obterArquivoCaracteristicaPorClasse(classeAtual);
    if (classeAtual || arquivoAtual) {
      sincronizarArquivoCaracteristicaComClasse(false);
      carregarCaracteristicasClasse(
        classeAtual || obterSlugArquivoCaracteristica(arquivoAtual),
        parseInt(document.getElementById("classeNivelID")?.value) || 1,
        document.getElementById("subclasse")?.value || "",
      );
    }
  }
});
