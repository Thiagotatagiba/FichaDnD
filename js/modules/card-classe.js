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
            <div id="modalTexto" class="classe-modal-textos"></div>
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
  const titulo = document.getElementById("consultaCaracteristicaClasseTitulo");
  if (titulo) {
    const subclasse = document.getElementById("nomeSubclasse")?.textContent.trim();
    titulo.textContent = [dadosClasse.nome || "Classe", subclasse].filter(Boolean).join(" · ");
  }
  if (!overlay.open) overlay.showModal();
  document.getElementById("fecharConsultaCaracteristicaClasse")?.focus();
}

function copiarEstadoControlesCloneClasse(origem, copia) {
  if (!origem || !copia) return;
  const controlesOrigem = [...origem.querySelectorAll("input, select, textarea")];
  const controlesCopia = [...copia.querySelectorAll("input, select, textarea")];
  controlesOrigem.forEach((controle, indice) => {
    const controleClonado = controlesCopia[indice];
    if (!controleClonado || controle.tagName !== controleClonado.tagName) return;
    if (controle.tagName === "SELECT" && controle.multiple) {
      [...controleClonado.options].forEach((option, indiceOpcao) => {
        option.selected = !!controle.options[indiceOpcao]?.selected;
      });
    } else if (controle.tagName === "INPUT" && ["checkbox", "radio"].includes(controle.type)) {
      controleClonado.checked = controle.checked;
    } else {
      controleClonado.value = controle.value;
    }
    controleClonado.disabled = controle.disabled;
  });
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
  // cloneNode copia os atributos iniciais, mas não os valores vivos dos controles.
  // Repassa as escolhas persistidas para o modal, inclusive selects de perícia.
  copiarEstadoControlesCloneClasse(navegacao, navegacaoConsulta);
  copiarEstadoControlesCloneClasse(card, cardConsulta);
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
  if (overlay.open) overlay.close();
  botaoConsultaRapidaAnterior?.focus?.();
  botaoConsultaRapidaAnterior = null;
}

function nomeArquivoAtual() {
  return "FichaDnD_2024.html";
}

async function carregarJSONClasse(caminho, classe = "") {
  const classeLegada = String(caminho || "").match(
    /(?:^|\/)(barbaro|bardo|bruxo|clerigo|druida|feiticeiro|guerreiro|ladino|mago|monge|paladino|patrulheiro)-2014\.backup\.json(?:$|[?#])/i,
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
    .getElementById("adicionarCaracteristicaPersonalizadaClasse")
    ?.addEventListener("click", () => {
      fecharConsultaCaracteristicaClasse();
      window.adicionarNovaCaracteristica?.(document.getElementById("adicionarCaracteristicaPersonalizadaClasse")?.dataset.categoria || "classe");
    });
  document
    .getElementById("consultaCaracteristicaClasseOverlay")
    ?.addEventListener("cancel", (event) => {
      event.preventDefault();
      fecharConsultaCaracteristicaClasse();
    });
  document
    .getElementById("consultaCaracteristicaClasseOverlay")
    ?.addEventListener("click", (event) => {
      if (event.target.id === "consultaCaracteristicaClasseOverlay") event.stopPropagation();
    });
  document
    .getElementById("consultaCaracteristicaClasseConteudo")
    ?.addEventListener("click", (event) => {
      const botaoNivel = event.target.closest(".classe-nivel-botao");
      const anterior = event.target.closest(".classe-nivel-anterior");
      const proximo = event.target.closest(".classe-nivel-proximo");
      const caracteristica = event.target.closest(".classe-caracteristica-nome");
      const botaoImportar = event.target.closest(".classe-caracteristica-importar");

      if (botaoImportar) {
        event.preventDefault();
        event.stopPropagation();
        if (botaoImportar.classList.contains("classe-tracos-importar")) {
          void importarTracosCardModalClasse(botaoImportar);
        } else {
          alternarImportacaoCaracteristicaClasse(botaoImportar.dataset.caracteristicaId);
        }
      } else if (botaoNivel) {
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
        abrirModal(caracteristica.textContent.trim(), caracteristica.dataset.caracteristicaId || "");
      }
    });
  document.getElementById("consultaCaracteristicaClasseConteudo")?.addEventListener("change", (event) => {
    const alvo = event.target;
    if (!alvo.closest?.(".consulta-caracteristica-cards")) return;
    if (alvo.matches?.(".classe-pericia-escolha")) {
      atualizarDuplicidadePericiasModalClasse(alvo);
      return;
    }
    if (!alvo.matches?.('.classe-equipamento-inicial input[type="radio"]')) return;
    const props = pessoaCardClasseAtual()?.propriedadesClasse;
    const card = alvo.closest(".classe-equipamento-inicial");
    if (!props || props.classeId !== dadosClasse?.id) return;
    if (!window.FichaDnDClasseIdentidade?.definirEquipamentoInicial?.(alvo.value)) return;
    const botao = card?.querySelector(".classe-tracos-importar");
    if (botao) {
      botao.textContent = "Importar";
      botao.disabled = false;
      botao.setAttribute("aria-pressed", "false");
      botao.title = "Registrar a opção escolhida pelo ID do catálogo.";
    }
    const aviso = card?.querySelector(".classe-tracos-aviso");
    if (aviso) aviso.textContent = "";
    window.__salvarRascunhoAtivoFichaAgora?.();
  });
  document.addEventListener("change", (event) => {
    const seletor = event.target.closest?.(".classe-caracteristica-escolha");
    if (!seletor) return;
    const identidade = window.FichaDnDClasseIdentidade;
    if (!identidade?.selecionarEscolha?.(seletor.dataset.caracteristicaId, seletor.value)) {
      seletor.value = "";
      return;
    }
    document.querySelectorAll(".classe-caracteristica-escolha").forEach((outro) => {
      if (outro.dataset.caracteristicaId === seletor.dataset.caracteristicaId) outro.value = seletor.value;
    });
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

function bonusTruquesClasse() {
  const props = window.personagem?.propriedadesClasse;
  return Number(props?.efeitosAutomaticos?.["divine-order"]?.truquesAdicionais) || 0;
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
            <td>${Number(n.truques) > 0 ? Number(n.truques) + bonusTruquesClasse() : n.truques ?? "–"}</td>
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

  const classeId = window.personagem?.propriedadesClasse?.classeId;
  const dadosCatalogo = window.FichaDnDClasseIdentidade?.porId(classeId) || dadosClasse;
  const propriedades = window.personagem?.propriedadesClasse;
  return itens.map((item) => {
    const base = (dadosCatalogo?.caracteristicasClasse || []).find((feature) => feature.nome === item.nome);
    const sub = dadosCatalogo?.subclasses?.[subclasse];
    const featureSub = (sub?.caracteristicas || []).find((feature) => feature.nome === item.nome);
    const feature = base || featureSub;
    const id = feature?.id || "";
    const custom = id ? propriedades?.textosPersonalizados?.[id] : null;
    const nome = custom?.nome || item.nome;
    return {
      ...item,
      id,
      nome,
      descricao: custom?.descricao || feature?.descricao || dadosCatalogo?.descricoes?.[nome] || dadosCatalogo?.descricoes?.[item.nome] || "",
      escolhas: feature?.escolhas || [],
    };
  });
}

function estadoBotaoImportacaoClasse(botao, id, nome, nivelAlcancado) {
  const identidade = window.FichaDnDClasseIdentidade;
  const importada = !!id && !!identidade?.estaCaracteristicaImportada(id);
  const catalogo = identidade?.porId?.(window.personagem?.propriedadesClasse?.classeId) || dadosClasse;
  const escolhas = catalogo?.caracteristicasClasse?.find((item) => item.id === id)?.escolhas || [];
  const escolhaSelecionada = window.personagem?.propriedadesClasse?.escolhas?.[id]?.[0] || "";
  const escolhaObrigatoriaPendente = escolhas.length > 0 && !escolhas.some((item) => item.id === escolhaSelecionada);
  botao.textContent = importada ? "Importado" : nivelAlcancado ? "Importar" : "Nível futuro";
  botao.disabled = !id || !identidade || (!nivelAlcancado && !importada) || (!importada && escolhaObrigatoriaPendente);
  botao.setAttribute("aria-pressed", String(importada));
  botao.setAttribute("aria-label", importada ? `Remover ${nome} da ficha` : `Importar ${nome} para a ficha`);
  botao.title = importada
    ? `“${nome}” está registrada. Clique para remover da ficha.`
    : escolhaObrigatoriaPendente
      ? `Escolha uma opção de “${nome}” antes de importar.`
    : nivelAlcancado
      ? `Registrar somente o ID de “${nome}” na ficha.`
      : "A característica só pode ser importada quando o personagem alcançar este nível.";
}

function atualizarBotoesImportacaoCaracteristicaClasse(id) {
  if (!id) return;
  const importada = !!window.FichaDnDClasseIdentidade?.estaCaracteristicaImportada(id);
  document.querySelectorAll(".classe-caracteristica-importar").forEach((botao) => {
    if (botao.dataset.caracteristicaId !== id) return;
    estadoBotaoImportacaoClasse(botao, id, botao.dataset.caracteristicaNome || id, true);
  });
  if (id === "starting-equipment") {
    const props = pessoaCardClasseAtual()?.propriedadesClasse;
    const podeEscolher = !!props && props.classeId === dadosClasse?.id && props.equipamentoInicialImportado !== true && !props.equipamentoInicialInventarioOpcaoId;
    document.querySelectorAll(".classe-equipamento-inicial input[type='radio']").forEach((radio) => {
      radio.disabled = !podeEscolher;
    });
  }
  if (id === "class-basics") {
    const props = pessoaCardClasseAtual()?.propriedadesClasse;
    const podeEscolher = !!props && props.classeId === dadosClasse?.id && props.tracosBasicosImportados !== true;
    document.querySelectorAll(".classe-tracos-card:not(.classe-equipamento-inicial) .classe-pericia-escolha").forEach((select) => {
      select.disabled = !podeEscolher;
    });
  }
  document.querySelectorAll(".classe-caracteristica-escolha").forEach((seletor) => {
    if (seletor.dataset.caracteristicaId === id) seletor.disabled = importada;
  });
}

function alternarImportacaoCaracteristicaClasse(id) {
  const identidade = window.FichaDnDClasseIdentidade;
  if (!identidade || !id) return false;
  const proximoEstado = !identidade.estaCaracteristicaImportada(id);
  if (proximoEstado) {
    const catalogo = identidade.porId?.(window.personagem?.propriedadesClasse?.classeId) || dadosClasse;
    const escolhas = catalogo?.caracteristicasClasse?.find((item) => item.id === id)?.escolhas || [];
    const escolhaSelecionada = window.personagem?.propriedadesClasse?.escolhas?.[id]?.[0] || "";
    if (escolhas.length > 0 && !escolhas.some((item) => item.id === escolhaSelecionada)) return false;
  }
  if (!identidade.definirCaracteristicaImportada(id, proximoEstado)) return false;
  atualizarBotoesImportacaoCaracteristicaClasse(id);
  return true;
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
      String(Number(nivel.truques) + bonusTruquesClasse()),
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

const ROTULOS_TRACOS_CLASSE = {
  strength: "Força", dexterity: "Destreza", constitution: "Constituição",
  intelligence: "Inteligência", wisdom: "Sabedoria", charisma: "Carisma",
  acrobatics: "Acrobacia", "animal-handling": "Lidar com Animais", arcana: "Arcanismo",
  athletics: "Atletismo", deception: "Enganação", history: "História", insight: "Intuição",
  intimidation: "Intimidação", investigation: "Investigação", medicine: "Medicina",
  nature: "Natureza", perception: "Percepção", performance: "Atuação", persuasion: "Persuasão",
  religion: "Religião", "sleight-of-hand": "Prestidigitação", stealth: "Furtividade", survival: "Sobrevivência",
  "simple-weapons": "Armas simples", "martial-weapons": "Armas marciais",
  "light-armor": "Armaduras leves", "medium-armor": "Armaduras médias",
  "heavy-armor": "Armaduras pesadas", shield: "Escudos",
  "chain-shirt": "Cota de malha", "chain-mail": "Cota de talas", "holy-symbol": "Símbolo Sagrado",
  "priests-pack": "Kit de Sacerdote", "dungeoneers-pack": "Kit de Explorador de Masmorras",
  "explorers-pack": "Kit de Explorador", "scholars-pack": "Kit de Estudioso",
  "burglars-pack": "Kit de Assaltante", "entertainers-pack": "Kit de Artista",
  "diplomats-pack": "Kit de Diplomata", "component-pouch": "Bolsa de Componentes",
  "arcane-focus": "Foco Arcano", crystal: "Cristal", quarterstaff: "Bordão",
  greatsword: "Montante", javelin: "Azagaia", dagger: "Adaga", spear: "Lança",
  mace: "Maça", flail: "Mangual", "leather-armor": "Armadura de couro",
  "scale-mail": "Cota de escamas", "studded-leather": "Couro batido", longbow: "Arco longo",
  shortbow: "Arco curto", "two-handed-weapon": "Arma de duas mãos", gp: "PO",
};

function pessoaCardClasseAtual() {
  return typeof personagem === "object" && personagem && !Array.isArray(personagem)
    ? personagem
    : window.personagem && typeof window.personagem === "object" ? window.personagem : null;
}

function rotuloReferenciaClasse(id) {
  return ROTULOS_TRACOS_CLASSE[id] || String(id || "").replace(/-/g, " ");
}

function periciasEscolhidasSalvasClasse(propriedades = {}) {
  const idsDiretos = propriedades.periciasEscolhidasIds;
  if (Array.isArray(idsDiretos) && idsDiretos.length) return idsDiretos;
  const idsDaCaracteristica = propriedades.escolhas?.["class-basics"];
  return Array.isArray(idsDaCaracteristica) ? idsDaCaracteristica : [];
}

function restaurarPericiasEscolhidasClasse(selects, ids) {
  if (!Array.isArray(selects) || !Array.isArray(ids)) return;
  selects.forEach((select, indice) => {
    const id = ids[indice] || "";
    select.value = [...select.options].some((option) => option.value === id) ? id : "";
  });
}

const IDS_CONTROLES_PERICIA_CLASSE = {
  acrobatics: "periciaAcrobaciaProf", "animal-handling": "periciaLidarAnimaisProf", arcana: "periciaArcanismoProf",
  athletics: "periciaAtletismoProf", deception: "periciaEnganacaoProf", history: "periciaHistoriaProf",
  insight: "periciaIntuicaoProf", intimidation: "periciaIntimidacaoProf", investigation: "periciaInvestigacaoProf",
  medicine: "periciaMedicinaProf", nature: "periciaNaturezaProf", perception: "periciaPercepcaoProf",
  performance: "periciaAtuacaoProf", persuasion: "periciaPersuasaoProf", religion: "periciaReligiaoProf",
  "sleight-of-hand": "periciaPrestidigitacaoProf", stealth: "periciaFurtividadeProf", survival: "periciaSobrevivenciaProf",
};
const IDS_CONTROLES_SALVAGUARDA_CLASSE = {
  strength: "prof_salv_for", dexterity: "prof_salv_des", constitution: "prof_salv_con",
  intelligence: "prof_salv_int", wisdom: "prof_salv_sab", charisma: "prof_salv_car",
};

function importarPericiasSelecionadasClasse(ids, salvaguardasIds = []) {
  (ids || []).forEach((id) => {
    const checkbox = document.getElementById(IDS_CONTROLES_PERICIA_CLASSE[id]);
    if (!checkbox || checkbox.checked) return;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
  });
  (salvaguardasIds || []).forEach((id) => {
    const checkbox = document.getElementById(IDS_CONTROLES_SALVAGUARDA_CLASSE[id]);
    if (!checkbox || checkbox.checked) return;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
  });
  window.atualizarPericias?.();
  window.atualizarPassivas?.();
}

function atualizarBotaoImportacaoTracosClasse(botao, selects, classeCompativel, importada) {
  const quantidade = Number(dadosClasse?.referencias?.periciasEscolha) || 0;
  const escolhidas = selects.map((select) => select.value).filter(Boolean);
  const escolhasValidas = escolhidas.length === quantidade && new Set(escolhidas).size === quantidade;
  botao.textContent = importada ? "Importado" : "Importar";
  botao.disabled = !classeCompativel || importada || !escolhasValidas;
  botao.setAttribute("aria-pressed", String(importada));
  botao.title = importada
    ? "Traços básicos e perícias escolhidas já foram importados."
    : !classeCompativel
      ? "Aplique esta classe na ficha antes de importar os traços."
      : !escolhasValidas
        ? `Escolha ${quantidade} perícia(s) diferente(s) antes de importar.`
        : "Registrar os traços básicos e as perícias escolhidas na ficha.";
}

function atualizarDuplicidadePericiasModalClasse(select) {
  const controles = select?.closest(".classe-tracos-pericias-seletores");
  if (!controles) return;
  const selects = [...controles.querySelectorAll(".classe-pericia-escolha")];
  const card = controles.closest(".classe-tracos-card");
  const aviso = card?.querySelector(".classe-tracos-aviso");
  if (select.value && selects.some((outro) => outro !== select && outro.value === select.value)) {
    select.value = "";
    if (aviso) aviso.textContent = "Escolha perícias diferentes; uma seleção repetida foi limpa.";
  } else if (aviso) {
    aviso.textContent = "";
  }
  selects.forEach((atual) => {
    [...atual.options].forEach((option) => {
      if (option.value) option.disabled = selects.some((outro) => outro !== atual && outro.value === option.value);
    });
  });
  const props = pessoaCardClasseAtual()?.propriedadesClasse;
  atualizarBotaoImportacaoTracosClasse(card?.querySelector(".classe-tracos-importar"), selects, props?.classeId === dadosClasse?.id, props?.tracosBasicosImportados === true);
}

async function importarTracosCardModalClasse(botao) {
  const card = botao?.closest(".classe-tracos-card");
  const refs = dadosClasse?.referencias;
  const identidade = window.FichaDnDClasseIdentidade;
  if (!card || !refs || !identidade) return;

  if (card.classList.contains("classe-equipamento-inicial")) {
    const aviso = card.querySelector(".classe-tracos-aviso");
    if (!pessoaCardClasseAtual()?.propriedadesClasse?.equipamentoInicialOpcaoId) {
      if (aviso) aviso.textContent = "Escolha a Opção A ou B antes de importar.";
      card.querySelector('input[type="radio"]')?.focus();
      return;
    }
    if (aviso) aviso.textContent = "";
    botao.disabled = true;
    botao.textContent = "Importando…";
    try {
      if (!await identidade.importarEquipamentoInicial?.()) throw new Error("Não foi possível importar esta opção. Confira a seleção e os catálogos de itens.");
      botao.textContent = "Importado";
      botao.setAttribute("aria-pressed", "true");
      botao.title = "A opção de equipamento inicial já foi importada.";
      card.querySelectorAll('input[type="radio"]').forEach((radio) => { radio.disabled = true; });
    } catch (erro) {
      if (aviso) aviso.textContent = erro?.message || "Falha ao adicionar o equipamento ao inventário.";
      botao.textContent = "Importar";
      botao.disabled = false;
    }
    return;
  }

  const selects = [...card.querySelectorAll(".classe-pericia-escolha")];
  const ids = selects.map((select) => select.value);
  const quantidade = Number(refs.periciasEscolha) || 0;
  const aviso = card.querySelector(".classe-tracos-aviso");
  if (ids.length !== quantidade || ids.some((id) => !id) || new Set(ids).size !== quantidade) {
    if (aviso) aviso.textContent = `Escolha ${quantidade} perícia(s) diferente(s) para importar os traços básicos.`;
    selects.find((select) => !select.value)?.focus();
    return;
  }
  if (aviso) aviso.textContent = "";
  if (!identidade.importarTracosBasicos?.(ids)) return;
  importarPericiasSelecionadasClasse(ids, refs.salvaguardasIds);
  selects.forEach((select) => { select.disabled = true; });
  atualizarBotaoImportacaoTracosClasse(botao, selects, true, true);
  window.__salvarRascunhoAtivoFichaAgora?.();
}

function renderizarTracosBasicosClasse(nivelSelecionado, container) {
  if (!container) return;
  container.replaceChildren();
  const refs = dadosClasse?.referencias;
  container.hidden = nivelSelecionado !== 1 || !refs;
  if (container.hidden) return;

  const wrapper = document.createElement("div");
  wrapper.className = "classe-tracos-iniciais";
  const cardTracos = document.createElement("section");
  cardTracos.className = "classe-tracos-card";
  const tituloTracos = document.createElement("h4");
  tituloTracos.className = "classe-card-secao-titulo";
  tituloTracos.textContent = "Traços Básicos";
  cardTracos.appendChild(tituloTracos);

  const atributos = refs.atributosPrincipaisIds || (refs.atributoPrincipalId ? [refs.atributoPrincipalId] : []);
  const tracos = [
    ["Atributo primário", atributos.map(rotuloReferenciaClasse).join(" ou ") || "—"],
    ["Dado de Vida", `${refs.dadoVida || "—"} por nível`],
    ["Salvaguardas", (refs.salvaguardasIds || []).map(rotuloReferenciaClasse).join(" · ") || "—"],
  ];
  const dl = document.createElement("dl");
  dl.className = "classe-tracos-dados";
  tracos.forEach(([rotulo, valor]) => {
    const linha = document.createElement("div");
    const dt = document.createElement("dt"); dt.textContent = rotulo;
    const dd = document.createElement("dd"); dd.textContent = valor;
    linha.append(dt, dd); dl.appendChild(linha);
  });
  const tituloProf = document.createElement("h5");
  tituloProf.textContent = "Proficiências";
  const listaProfs = document.createElement("dl");
  listaProfs.className = "classe-tracos-dados classe-tracos-proficiencias";
  const linhaPericias = document.createElement("div");
  linhaPericias.className = "classe-tracos-pericias-linha";
  const dtPericias = document.createElement("dt"); dtPericias.textContent = "Perícias";
  const ddPericias = document.createElement("dd");
  const quantidadePericias = Math.max(0, Number(refs.periciasEscolha) || 0);
  const pessoa = pessoaCardClasseAtual();
  const propriedadesCandidatas = [pessoa?.propriedadesClasse, window.personagem?.propriedadesClasse]
    .filter((props) => props?.classeId === dadosClasse.id);
  const escolhido = propriedadesCandidatas
    .map(periciasEscolhidasSalvasClasse)
    .find((ids) => ids.length) || [];
  const periciasImportadas = propriedadesCandidatas.some((props) => props.tracosBasicosImportados === true);
  const selectsPericias = [];
  if (refs.periciasIds?.length && quantidadePericias) {
    const controles = document.createElement("div"); controles.className = "classe-tracos-pericias-seletores";
    for (let indice = 0; indice < quantidadePericias; indice += 1) {
      const select = document.createElement("select");
      select.className = "classe-pericia-escolha";
      select.setAttribute("aria-label", `Escolha de perícia ${indice + 1} de ${quantidadePericias}`);
      const vazio = document.createElement("option"); vazio.value = ""; vazio.textContent = `Escolha ${indice + 1}`; select.appendChild(vazio);
      (window.FichaDnDClasseIdentidade?.periciasDisponiveis(dadosClasse) || refs.periciasIds || []).forEach((id) => {
        const option = document.createElement("option"); option.value = id; option.textContent = rotuloReferenciaClasse(id); select.appendChild(option);
      });
      select.value = escolhido[indice] || "";
      select.disabled = periciasImportadas || !pessoa?.propriedadesClasse || pessoa.propriedadesClasse.classeId !== dadosClasse.id;
      selectsPericias.push(select); controles.appendChild(select);
    }
    const atualizarDuplicadas = () => {
      selectsPericias.forEach((select) => {
        [...select.options].forEach((option) => {
          if (!option.value) return;
          option.disabled = selectsPericias.some((outro) => outro !== select && outro.value === option.value);
        });
      });
    };
    selectsPericias.forEach((select) => select.addEventListener("change", () => {
      if (select.value && selectsPericias.some((outro) => outro !== select && outro.value === select.value)) {
        select.value = "";
        avisoPericias.textContent = "Escolha perícias diferentes; uma seleção repetida foi limpa.";
      } else {
        avisoPericias.textContent = "";
      }
      atualizarDuplicadas();
      atualizarBotaoImportacaoTracosClasse(botaoImportarTracos, selectsPericias, classeCompativel, periciasImportadas);
    }));
    atualizarDuplicadas();
    ddPericias.appendChild(controles);
  } else {
    ddPericias.textContent = "—";
  }
  linhaPericias.append(dtPericias, ddPericias); listaProfs.appendChild(linhaPericias);
  const profs = [
    ["Armas", (refs.proficienciaArmasIds || []).map(rotuloReferenciaClasse).join(", ") || "Nenhuma"],
    ["Armaduras", (refs.treinamentoArmaduraIds || []).map(rotuloReferenciaClasse).join(", ") || "Nenhuma"],
  ];
  profs.forEach(([rotulo, valor]) => {
    const linha = document.createElement("div");
    const dt = document.createElement("dt"); dt.textContent = rotulo;
    const dd = document.createElement("dd"); dd.textContent = valor;
    linha.append(dt, dd); listaProfs.appendChild(linha);
  });
  const acoesTracos = document.createElement("div"); acoesTracos.className = "classe-tracos-acoes";
  const avisoPericias = document.createElement("p"); avisoPericias.className = "classe-tracos-aviso"; avisoPericias.setAttribute("aria-live", "polite");
  const botaoImportarTracos = document.createElement("button");
  botaoImportarTracos.type = "button"; botaoImportarTracos.className = "classe-tracos-importar classe-caracteristica-importar";
  botaoImportarTracos.dataset.caracteristicaId = "class-basics";
  botaoImportarTracos.dataset.caracteristicaNome = "Traços Básicos";
  const classeCompativel = !!pessoa?.propriedadesClasse && pessoa.propriedadesClasse.classeId === dadosClasse.id;
  atualizarBotaoImportacaoTracosClasse(botaoImportarTracos, selectsPericias, classeCompativel, periciasImportadas);
  botaoImportarTracos.addEventListener("click", (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    const ids = selectsPericias.map((select) => select.value);
    const quantidade = Number(refs.periciasEscolha) || 0;
    if (ids.length !== quantidade || ids.some((id) => !id) || new Set(ids).size !== quantidade) {
      avisoPericias.textContent = `Escolha ${quantidade} perícia(s) diferente(s) para importar os traços básicos.`;
      selectsPericias.find((select) => !select.value)?.focus();
      return;
    }
    avisoPericias.textContent = "";
    if (!window.FichaDnDClasseIdentidade?.importarTracosBasicos(ids)) return;
    importarPericiasSelecionadasClasse(ids, refs.salvaguardasIds);
    selectsPericias.forEach((select) => { select.disabled = true; });
    atualizarBotaoImportacaoTracosClasse(botaoImportarTracos, selectsPericias, true, true);
    window.__salvarRascunhoAtivoFichaAgora?.();
  });
  acoesTracos.appendChild(botaoImportarTracos);
  cardTracos.append(dl, tituloProf, listaProfs, avisoPericias, acoesTracos);

  const cardEquip = document.createElement("section");
  cardEquip.className = "classe-tracos-card classe-equipamento-inicial";
  const tituloEquip = document.createElement("h4");
  tituloEquip.className = "classe-card-secao-titulo";
  tituloEquip.textContent = "Equipamento inicial da Classe";
  cardEquip.appendChild(tituloEquip);
  const opcoes = refs.equipamentoInicial;
  if (opcoes) {
    cardEquip.setAttribute("role", "group");
    cardEquip.setAttribute("aria-label", "Escolha do equipamento inicial da classe");
    const pessoa = pessoaCardClasseAtual();
    const escolhaSalva = pessoa?.propriedadesClasse?.equipamentoInicialOpcaoId || "";
    Object.entries(opcoes).forEach(([chave, itens]) => {
      if (!Array.isArray(itens)) return;
      const letra = chave.slice(-1).toUpperCase();
      const id = `option-${letra.toLowerCase()}`;
      const rotulo = `Opção ${letra}`;
      const label = document.createElement("label");
      label.className = "classe-equipamento-opcao";
      const input = document.createElement("input");
      input.type = "radio"; input.name = "classe-equipamento-inicial"; input.value = id;
      input.checked = escolhaSalva === id;
      input.disabled = !pessoa?.propriedadesClasse || pessoa.propriedadesClasse.classeId !== dadosClasse.id || pessoa.propriedadesClasse.equipamentoInicialImportado === true || !!pessoa.propriedadesClasse.equipamentoInicialInventarioOpcaoId;
      const conteudo = document.createElement("span");
      const nomeOpcao = document.createElement("strong"); nomeOpcao.textContent = `${rotulo} — `;
      const descricao = document.createElement("span");
      descricao.textContent = itens.map((item) => item.id === "gp"
        ? `${item.quantidade} PO`
        : `${item.quantidade > 1 ? `${item.quantidade}× ` : ""}${rotuloReferenciaClasse(item.id)}`).join(", ");
      conteudo.append(nomeOpcao, descricao); label.append(input, conteudo);
      input.addEventListener("change", () => {
        const props = pessoaCardClasseAtual()?.propriedadesClasse;
        if (!props || props.classeId !== dadosClasse.id) return;
        window.FichaDnDClasseIdentidade?.definirEquipamentoInicial(id);
        const botaoImportar = cardEquip.querySelector(".classe-tracos-importar");
        if (botaoImportar) {
          botaoImportar.textContent = "Importar";
          botaoImportar.disabled = false;
          botaoImportar.setAttribute("aria-pressed", "false");
        }
      });
      cardEquip.appendChild(label);
    });
    const acoesEquip = document.createElement("div"); acoesEquip.className = "classe-tracos-acoes";
    const botaoImportarEquipamento = document.createElement("button");
    botaoImportarEquipamento.type = "button"; botaoImportarEquipamento.className = "classe-tracos-importar classe-caracteristica-importar";
    botaoImportarEquipamento.dataset.caracteristicaId = "starting-equipment";
    botaoImportarEquipamento.dataset.caracteristicaNome = "Equipamento Inicial da Classe";
    const propsEquip = pessoaCardClasseAtual()?.propriedadesClasse;
    const importado = propsEquip?.classeId === dadosClasse.id && propsEquip.equipamentoInicialImportado === true;
    const classeCompativel = propsEquip?.classeId === dadosClasse.id;
    botaoImportarEquipamento.textContent = importado ? "Importado" : "Importar";
    botaoImportarEquipamento.disabled = !classeCompativel || importado;
    botaoImportarEquipamento.setAttribute("aria-pressed", String(importado));
    botaoImportarEquipamento.title = importado ? "A opção de equipamento inicial já foi importada." : "Registrar a opção escolhida pelo ID do catálogo.";
    botaoImportarEquipamento.addEventListener("click", async (evento) => {
      evento.preventDefault();
      evento.stopPropagation();
      if (!pessoaCardClasseAtual()?.propriedadesClasse?.equipamentoInicialOpcaoId) {
        avisoEquipamento.textContent = "Escolha a Opção A ou B antes de importar.";
        cardEquip.querySelector('input[type="radio"]')?.focus();
        return;
      }
      avisoEquipamento.textContent = "";
      botaoImportarEquipamento.disabled = true;
      botaoImportarEquipamento.textContent = "Importando…";
      try {
        const importado = await window.FichaDnDClasseIdentidade?.importarEquipamentoInicial();
        if (!importado) throw new Error("Não foi possível importar esta opção. Confira a seleção e os catálogos de itens.");
        botaoImportarEquipamento.textContent = "Importado";
        botaoImportarEquipamento.setAttribute("aria-pressed", "true");
        cardEquip.querySelectorAll('input[type="radio"]').forEach((radio) => { radio.disabled = true; });
      } catch (erro) {
        avisoEquipamento.textContent = erro?.message || "Falha ao adicionar o equipamento ao inventário.";
        botaoImportarEquipamento.textContent = "Importar";
        botaoImportarEquipamento.disabled = false;
      }
    });
    const avisoEquipamento = document.createElement("p"); avisoEquipamento.className = "classe-tracos-aviso"; avisoEquipamento.setAttribute("aria-live", "polite");
    acoesEquip.appendChild(botaoImportarEquipamento); cardEquip.append(avisoEquipamento, acoesEquip);
  } else {
    const ausente = document.createElement("p");
    ausente.textContent = "Opções de equipamento ainda não cadastradas no catálogo desta classe.";
    cardEquip.appendChild(ausente);
    const acoesEquip = document.createElement("div"); acoesEquip.className = "classe-tracos-acoes";
    const botaoIndisponivel = document.createElement("button");
    botaoIndisponivel.type = "button"; botaoIndisponivel.className = "classe-tracos-importar classe-caracteristica-importar";
    botaoIndisponivel.textContent = "Importar"; botaoIndisponivel.disabled = true;
    botaoIndisponivel.title = "Cadastre as opções de equipamento inicial no catálogo desta classe para habilitar a importação.";
    acoesEquip.appendChild(botaoIndisponivel); cardEquip.appendChild(acoesEquip);
  }
  wrapper.append(cardTracos, cardEquip);
  container.appendChild(wrapper);
  // Reaplica depois de conectar os controles ao DOM para não deixar o placeholder
  // visível quando o card for reaberto/reconstruído com a característica importada.
  restaurarPericiasEscolhidasClasse(selectsPericias, escolhido);
  selectsPericias.forEach((select) => [...select.options].forEach((option) => {
    if (option.value) option.disabled = selectsPericias.some((outro) => outro !== select && outro.value === option.value);
  }));
  atualizarBotaoImportacaoTracosClasse(botaoImportarTracos, selectsPericias, classeCompativel, periciasImportadas);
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
  const corpoNivel = document.querySelector("#cardNivelClasse .classe-card-nivel-corpo");
  let tracosIniciais = document.getElementById("classeTracosIniciaisNivel1");
  if (!tracosIniciais && corpoNivel) {
    tracosIniciais = document.createElement("div");
    tracosIniciais.id = "classeTracosIniciaisNivel1";
    tracosIniciais.className = "classe-tracos-iniciais-host";
    corpoNivel.prepend(tracosIniciais);
  }
  renderizarTracosBasicosClasse(nivelSelecionado, tracosIniciais);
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
        nome.dataset.caracteristicaId = item.id || "";
        nome.textContent = item.nome;
        nome.addEventListener("click", () => abrirModal(item.nome, item.id));
        const origem = document.createElement("span");
        origem.className = "classe-caracteristica-origem";
        origem.textContent = item.origem;
        topo.append(nome, origem);
        bloco.appendChild(topo);
        const acoes = document.createElement("div");
        acoes.className = "classe-caracteristica-acoes";
        const descricao = item.descricao;
        if (descricao) {
          const texto = document.createElement("div");
          texto.className = "classe-caracteristica-descricao";
          renderizarParagrafosDescricao(texto, descricao);
          bloco.appendChild(texto);
        }
        if (Array.isArray(item.escolhas) && item.escolhas.length) {
          const listaEscolhas = document.createElement("ul");
          listaEscolhas.className = "classe-caracteristica-escolhas";
          item.escolhas.forEach((escolha) => {
            const linha = document.createElement("li");
            const nomeEscolha = document.createElement("strong");
            nomeEscolha.textContent = `${escolha.nome}:`;
            linha.append(nomeEscolha, document.createTextNode(` ${escolha.descricao || ""}`));
            listaEscolhas.appendChild(linha);
          });
          bloco.appendChild(listaEscolhas);

          const seletor = document.createElement("select");
          seletor.className = "classe-caracteristica-escolha";
          seletor.dataset.caracteristicaId = item.id;
          seletor.setAttribute("aria-label", `Escolha de ${item.nome}`);
          seletor.add(new Option("Escolha uma opção", ""));
          item.escolhas.forEach((escolha) => seletor.add(new Option(escolha.nome, escolha.id)));
          const escolhasSalvas = window.personagem?.propriedadesClasse?.escolhas?.[item.id];
          seletor.value = Array.isArray(escolhasSalvas) ? escolhasSalvas[0] || "" : "";
          seletor.disabled = !!window.FichaDnDClasseIdentidade?.estaCaracteristicaImportada(item.id);
          acoes.appendChild(seletor);
        }
        const importar = document.createElement("button");
        importar.type = "button";
        importar.className = "classe-caracteristica-importar";
        importar.dataset.caracteristicaId = item.id || "";
        importar.dataset.caracteristicaNome = item.nome;
        estadoBotaoImportacaoClasse(importar, item.id, item.nome, nivelSelecionado <= nivelAtual);
        importar.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          alternarImportacaoCaracteristicaClasse(item.id);
        });
        acoes.appendChild(importar);
        bloco.appendChild(acoes);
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

function abrirModal(nome, caracteristicaId = "") {
  const propriedades = window.personagem?.propriedadesClasse;
  const catalogo = window.FichaDnDClasseIdentidade?.porId(propriedades?.classeId) || dadosClasse;
  const features = (catalogo?.caracteristicasClasse || []).concat(
    ...Object.values(catalogo?.subclasses || {}).map((sub) => sub.caracteristicas || []),
  );
  const feature = features.find((item) => caracteristicaId ? item.id === caracteristicaId : item.nome === nome);
  const custom = feature?.id ? propriedades?.textosPersonalizados?.[feature.id] : null;
  const titulo = custom?.nome || nome;
  const desc = custom?.descricao || feature?.descricao || catalogo?.descricoes?.[nome] || "Sem descrição.";
  const consulta = document.getElementById("consultaCaracteristicaClasseOverlay");
  if (consulta?.open) {
    const dialogo = document.createElement("dialog");
    dialogo.setAttribute("aria-label", titulo);
    dialogo.innerHTML = `
      <h3></h3>
      <div class="classe-modal-textos"></div>
      <form method="dialog"><button type="submit" autofocus>Fechar</button></form>
    `;
    dialogo.querySelector("h3").textContent = titulo;
    renderizarParagrafosDescricao(dialogo.querySelector(".classe-modal-textos"), desc);
    dialogo.addEventListener("close", () => dialogo.remove(), { once: true });
    consulta.appendChild(dialogo);
    dialogo.showModal();
    return;
  }

  document.getElementById("modalTitulo").textContent = titulo;
  renderizarParagrafosDescricao(document.getElementById("modalTexto"), desc);

  document.getElementById("modal").style.display = "flex";
}

function renderizarParagrafosDescricao(destino, descricao) {
  if (!destino) return;
  const texto = String(descricao || "Sem descrição.").trim();
  const blocosExplicitos = texto.split(/\n\s*\n/).map((bloco) => bloco.trim()).filter(Boolean);
  const paragrafos = blocosExplicitos.flatMap((bloco) => {
    const frases = bloco.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÀÂÊÔÃÕÇ0-9])/u).filter(Boolean);
    if (frases.length <= 2) return [bloco];
    const grupos = [];
    for (let indice = 0; indice < frases.length; indice += 2) {
      grupos.push(frases.slice(indice, indice + 2).join(" "));
    }
    return grupos;
  });
  destino.replaceChildren(...paragrafos.map((paragrafo) => {
    const elemento = document.createElement("p");
    const trechos = /\*\*(.+?)\*\*/g;
    let posicao = 0;
    let destaque;
    while ((destaque = trechos.exec(paragrafo))) {
      if (destaque.index > posicao) {
        elemento.appendChild(document.createTextNode(paragrafo.slice(posicao, destaque.index)));
      }
      const forte = document.createElement("strong");
      forte.textContent = destaque[1];
      elemento.appendChild(forte);
      posicao = trechos.lastIndex;
    }
    if (posicao < paragrafo.length) {
      elemento.appendChild(document.createTextNode(paragrafo.slice(posicao)));
    }
    return elemento;
  }));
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
