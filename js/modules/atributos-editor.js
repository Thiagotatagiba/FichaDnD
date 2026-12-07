(() => {
  const atributos = [
    { id: "for", nome: "Força" },
    { id: "des", nome: "Destreza" },
    { id: "con", nome: "Constituição" },
    { id: "int", nome: "Inteligência" },
    { id: "sab", nome: "Sabedoria" },
    { id: "car", nome: "Carisma" },
  ];
  const abrirBotao = document.getElementById("abrirEditorAtributos");
  if (!abrirBotao) return;

  const overlay = document.createElement("div");
  overlay.id = "atributosEditorOverlay";
  overlay.className = "modal-overlay-base atributos-editor-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <section class="modal-base atributos-editor-modal" role="dialog" aria-modal="true" aria-labelledby="atributosEditorTitulo" aria-describedby="atributosEditorDescricao" tabindex="-1">
      <header class="atributos-editor-cabecalho">
        <span class="atributos-editor-selo" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3.2 19.2 6v5.2c0 4.6-3 7.7-7.2 9.6-4.2-1.9-7.2-5-7.2-9.6V6L12 3.2Z" />
            <path d="m8.8 12 2.1 2.1 4.5-4.5" />
          </svg>
        </span>
        <div class="atributos-editor-cabecalho-texto">
          <span class="atributos-editor-sobretitulo">PERSONAGEM</span>
          <h2 id="atributosEditorTitulo" class="atributos-editor-titulo">Atributos</h2>
          <p id="atributosEditorDescricao" class="atributos-editor-intro">Ajuste seus valores-base e marque as salvaguardas em que tem proficiência.</p>
        </div>
        <button type="button" class="modal-close-base modal-fechar-xp" data-acao="fechar" aria-label="Fechar edição de atributos"></button>
      </header>
      <form class="atributos-editor-form">
        <div class="atributos-editor-secao-titulo">
          <span>Valores-base</span>
          <small>De 0 a 20</small>
        </div>
        <div class="atributos-editor-grid">
          ${atributos.map(({ id, nome }) => `
            <article class="atributos-editor-item">
              <div class="atributos-editor-item-cabecalho">
                <span class="atributos-editor-codigo">${id.toUpperCase()}</span>
                <label class="atributos-editor-nome" for="editorAtributo_${id}">${nome}</label>
              </div>
              <label class="atributos-editor-valor-wrap" for="editorAtributo_${id}">
                <span>Valor-base</span>
                <input class="atributos-editor-valor" id="editorAtributo_${id}" name="${id}" type="number" min="0" max="20" step="1" inputmode="numeric" required aria-label="Valor-base de ${nome}" />
              </label>
              <label class="atributos-editor-proficiencia" for="editorProficiencia_${id}">
                <input id="editorProficiencia_${id}" name="proficiencia_${id}" type="checkbox" />
                <span>Proficiência em salvaguarda</span>
              </label>
            </article>
          `).join("")}
        </div>
        <footer class="atributos-editor-rodape">
          <span class="atributos-editor-nota">Os modificadores e valores derivados serão recalculados ao salvar.</span>
          <div class="atributos-editor-acoes">
            <button type="button" data-acao="cancelar">Cancelar</button>
            <button type="submit" class="atributos-editor-salvar">Salvar atributos</button>
          </div>
        </footer>
      </form>
    </section>
  `;
  document.body.append(overlay);

  const dialogo = overlay.querySelector('[role="dialog"]');
  const formulario = overlay.querySelector("form");
  let focoAnterior = null;

  function fechar() {
    overlay.classList.remove("ativo");
    overlay.setAttribute("aria-hidden", "true");
    focoAnterior?.focus();
  }

  function abrir() {
    focoAnterior = document.activeElement;
    atributos.forEach(({ id }) => {
      const base = document.getElementById(id);
      const proficiencia = document.getElementById(`prof_salv_${id}`);
      const valorInput = formulario.elements.namedItem(id);
      const proficienciaInput = formulario.elements.namedItem(`proficiencia_${id}`);
      if (valorInput) valorInput.value = base?.value ?? "10";
      if (proficienciaInput) proficienciaInput.checked = Boolean(proficiencia?.checked);
    });
    overlay.classList.add("ativo");
    overlay.setAttribute("aria-hidden", "false");
    formulario.elements.namedItem("for")?.focus();
  }

  abrirBotao.addEventListener("click", abrir);
  overlay.querySelector('[data-acao="fechar"]').addEventListener("click", fechar);
  overlay.querySelector('[data-acao="cancelar"]').addEventListener("click", fechar);

  overlay.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      evento.preventDefault();
      fechar();
      return;
    }
    if (evento.key !== "Tab") return;

    const focaveis = [...dialogo.querySelectorAll('button:not([disabled]), input:not([disabled])')];
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];
    if (evento.shiftKey && document.activeElement === primeiro) {
      evento.preventDefault();
      ultimo?.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primeiro?.focus();
    }
  });

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (!formulario.reportValidity()) return;

    atributos.forEach(({ id }) => {
      const valor = Number(formulario.elements.namedItem(id).value);
      const base = document.getElementById(id);
      const valorSalvaguarda = document.getElementById(`atrib_${id}`);
      const proficiencia = document.getElementById(`prof_salv_${id}`);
      const proficienciaInput = formulario.elements.namedItem(`proficiencia_${id}`);
      if (base) base.value = String(valor);
      if (valorSalvaguarda) valorSalvaguarda.value = String(valor);
      if (proficiencia && proficienciaInput) proficiencia.checked = proficienciaInput.checked;
    });

    document.getElementById("atrib_for")?.dispatchEvent(new Event("input", { bubbles: true }));
    atributos.forEach(({ id }) => {
      document.getElementById(`prof_salv_${id}`)?.dispatchEvent(new Event("change", { bubbles: true }));
    });
    window.__salvarRascunhoAtivoFichaAgora?.();
    fechar();
  });
})();
