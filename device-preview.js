(() => {
  const root = document.createElement("div");
  root.id = "devicePreviewRoot";
  root.innerHTML = `
    <div class="device-preview-controls" role="group" aria-label="Prévia de dispositivos">
      <button type="button" data-preview="mobile" aria-label="Ver prévia de celular" title="Prévia de celular">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 19h4"/></svg>
      </button>
      <button type="button" data-preview="desktop" aria-label="Ver prévia de computador" title="Prévia de computador">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M8 21h8"/></svg>
      </button>
    </div>
    <dialog class="device-preview-dialog" aria-labelledby="devicePreviewTitle">
      <header class="device-preview-header">
        <div><h2 id="devicePreviewTitle"></h2><p>Prévia visual da tela atual. A partida continua normalmente.</p></div>
        <button type="button" class="device-preview-close" aria-label="Fechar prévia">×</button>
      </header>
      <div class="device-preview-stage">
        <div class="device-preview-frame-wrap"><iframe class="device-preview-frame" title="Prévia visual" sandbox tabindex="-1"></iframe></div>
      </div>
    </dialog>
  `;
  document.body.appendChild(root);

  function isMasterSession() {
    if (typeof state !== "undefined" && state?.account) {
      return window.isMasterAccount?.(state.account) === true;
    }
    try {
      const account = JSON.parse(localStorage.getItem("biblia_account") || "null");
      return window.isMasterAccount?.(account) === true;
    } catch {
      return false;
    }
  }

  function syncAccess() {
    root.hidden = !isMasterSession();
  }

  window.syncDevicePreviewAccess = syncAccess;
  syncAccess();

  const dialog = root.querySelector("dialog");
  const title = root.querySelector("#devicePreviewTitle");
  const stage = root.querySelector(".device-preview-stage");
  const wrapper = root.querySelector(".device-preview-frame-wrap");
  const frame = root.querySelector("iframe");
  let dimensions = null;
  let opener = null;

  function snapshot() {
    const copy = document.documentElement.cloneNode(true);
    copy.querySelector("#devicePreviewRoot").remove();
    copy.querySelectorAll("script").forEach(script => script.remove());
    const originals = document.querySelectorAll("input, textarea, select");
    const copies = copy.querySelectorAll("input, textarea, select");
    originals.forEach((element, index) => {
      const target = copies[index];
      if (element instanceof HTMLInputElement) {
        if (element.type !== "file") target.setAttribute("value", element.value);
        target.toggleAttribute("checked", element.checked);
      } else if (element instanceof HTMLTextAreaElement) {
        target.textContent = element.value;
      } else {
        Array.from(target.options).forEach((option, optionIndex) => {
          option.toggleAttribute("selected", element.options[optionIndex].selected);
        });
      }
    });
    copy.querySelectorAll("a, button, input, select, textarea, [contenteditable]").forEach(element => element.setAttribute("inert", ""));
    const base = document.createElement("base");
    base.href = document.baseURI;
    copy.querySelector("head").prepend(base);
    return `<!doctype html>\n${copy.outerHTML}`;
  }

  function fit() {
    if (!dimensions || !dialog.open) return;
    const scale = Math.min((stage.clientWidth - 16) / dimensions.width, (stage.clientHeight - 16) / dimensions.height, 1);
    wrapper.style.width = `${dimensions.width * scale}px`;
    wrapper.style.height = `${dimensions.height * scale}px`;
    frame.style.width = `${dimensions.width}px`;
    frame.style.height = `${dimensions.height}px`;
    frame.style.transform = `scale(${scale})`;
  }

  root.querySelectorAll("[data-preview]").forEach(button => button.addEventListener("click", () => {
    opener = button;
    const mobile = button.dataset.preview === "mobile";
    dimensions = mobile ? { width:390, height:844 } : { width:1280, height:800 };
    title.textContent = mobile ? "Prévia de celular · 390 × 844" : "Prévia de computador · 1280 × 800";
    frame.srcdoc = snapshot();
    dialog.showModal();
    fit();
    root.querySelector(".device-preview-close").focus();
  }));
  root.querySelector(".device-preview-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    frame.removeAttribute("srcdoc");
    opener?.focus();
  });
  window.addEventListener("resize", fit);
})();
