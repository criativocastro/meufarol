const slotDefinitions = [
  { id:"base", label:"Modelo base", help:"Silhueta e corpo principal.", required:true, order:0 },
  { id:"skin", label:"Pele e rosto", help:"Tom de pele, olhos ou traços faciais.", order:10 },
  { id:"clothes", label:"Roupas anteriores", help:"Mova as peças salvas para camisa, calça ou sapato.", order:30, legacy:true },
  { id:"shirt", label:"Camisa", help:"Variações de camisas e peças superiores.", order:32 },
  { id:"pants", label:"Calça", help:"Variações de calças e peças inferiores.", order:31 },
  { id:"shoes", label:"Sapato", help:"Variações de sapatos e outros calçados.", order:33 },
  { id:"face", label:"Olhos e expressão", help:"Olhos ou expressão alternativa.", order:40 },
  { id:"nose", label:"Nariz", help:"Variações de nariz para o personagem.", order:45 },
  { id:"mouth", label:"Boca", help:"Variações de boca para o personagem.", order:47 },
  { id:"hair-front", label:"Cabelo à frente", help:"Franja e mechas sobre o rosto.", order:50 },
  { id:"hair-back", label:"Cabelo atrás", help:"Partes do cabelo que ficam atrás de todas as camadas.", order:-1 },
  { id:"accessories", label:"Acessórios", help:"Óculos, chapéus e outros itens.", order:60 }
];

const slots = slotDefinitions.map(definition => ({
  ...definition,
  variants:[],
  selectedIndex:-1,
  input:null,
  select:null,
  status:null,
  pickerLabel:null
}));

const studioSex = new URLSearchParams(location.search).get("sexo") === "female" ? "female" : "male";
const builtinBasePath = studioSex === "female" ? "Imagens/Feminino/Base-Feminina.svg" : "Imagens/Masculino/Base-Masculina.svg";
const namedCombinationsKey = "plano_b_combinacoes_v1";
const combinationsMigratedKey = "plano_b_combinacoes_migradas_v1";
const combinationsApi = "/api/personagens/combinacoes";
let builtinBase = null;
let combinationIndex = 0;
let studioDatabase = null;
let storageBusy = true;
let unreadableRecords = [];
let namedCombinations = [];
let combinationStoreAvailable = true;
let combinationWritable = false;
let combinationActionBusy = false;
let combinationSyncInProgress = false;
let activeCombinationId = "";
let folderSyncPromise = null;
let folderRemovalNotice = "";
const expandedCategories = new Map();

const layerList = document.querySelector("#layerList");
const studioItems = document.querySelector("#studioItems");
const storageStatus = document.querySelector("#storageStatus");
const folderStatus = document.querySelector("#folderStatus");
const previewLayers = document.querySelector("#characterLayers");
const previewEmpty = document.querySelector("#previewEmpty");
const previewStatus = document.querySelector("#previewStatus");
const previewFooter = document.querySelector(".preview-footer");
const combinationLabel = document.querySelector("#combinationLabel");
const combinationSelect = document.querySelector("#combinationSelect");
const combinationName = document.querySelector("#combinationName");
const combinationMessage = document.querySelector("#combinationMessage");
const combinationStorageStatus = document.querySelector("#combinationStorageStatus");
const previousButton = document.querySelector("#previousCombination");
const nextButton = document.querySelector("#nextCombination");

function renderLayerCards() {
  let visibleOrder = 0;
  layerList.innerHTML = slotDefinitions.map(slot => `
    <article class="layer-card ${slot.required ? "required" : ""}" data-layer="${slot.id}" ${slot.legacy ? "hidden" : ""}>
      <div class="layer-card-heading">
        <div><strong>${slot.label}${slot.required ? " · obrigatório" : ""}</strong><small>${slot.help}</small></div>
        <span class="layer-order">${slot.legacy ? "–" : String(++visibleOrder).padStart(2, "0")}</span>
      </div>
      ${slot.id === "base" ? `
      <div class="studio-base-options" role="group" aria-label="Escolher base padrão">
        <button class="studio-base-option" type="button" data-base-sex="male" aria-pressed="false">
          <img src="Imagens/Masculino/Base-Masculina.svg" alt="" />
          <span>Masculino</span>
        </button>
        <button class="studio-base-option" type="button" data-base-sex="female" aria-pressed="false">
          <img src="Imagens/Feminino/Base-Feminina.svg" alt="" />
          <span>Feminino</span>
        </button>
      </div>` : ""}
      ${slot.id === "hair-front" ? `
      <div class="hair-pair">
        <strong>Adicionar cabelo com duas partes</strong>
        <label>Frente <input id="hair-pair-front" type="file" accept=".svg,image/svg+xml" /></label>
        <label>Atrás <input id="hair-pair-back" type="file" accept=".svg,image/svg+xml" /></label>
        <button id="save-hair-pair" type="button">Adicionar frente e atrás</button>
        <small id="hair-pair-status" role="status"></small>
      </div>` : ""}
      <div class="layer-controls ${slot.legacy ? "legacy-controls" : ""}">
        ${slot.legacy ? "" : `
        <label class="file-picker" for="upload-${slot.id}">
          <span>＋ Adicionar SVGs</span>
          <input id="upload-${slot.id}" type="file" accept=".svg,image/svg+xml" multiple aria-label="Adicionar SVGs: ${slot.label}" />
        </label>`}
        <select class="layer-select" id="select-${slot.id}" aria-label="Selecionar variação: ${slot.label}"></select>
      </div>
      <div class="layer-card-footer">
        <small class="layer-status" id="status-${slot.id}">0 variações</small>
        <button class="layer-clear" id="clear-${slot.id}" type="button">Excluir anexados</button>
      </div>
    </article>
  `).join("");

  for (const slot of slots) {
    slot.input = document.querySelector(`#upload-${slot.id}`);
    slot.select = document.querySelector(`#select-${slot.id}`);
    slot.status = document.querySelector(`#status-${slot.id}`);
    if (slot.input) {
      slot.pickerLabel = slot.input.closest(".file-picker").querySelector("span");
      slot.input.addEventListener("change", () => loadSlotFiles(slot));
    }
    slot.select.addEventListener("change", () => {
      const previous = getSelectedVariant(slot);
      slot.selectedIndex = Number(slot.select.value);
      const errors = slot.id === "hair-front" ? selectPairedHair(getSelectedVariant(slot), previous) : [];
      updateCombinationFromSelections(errors);
    });
    document.querySelector(`#clear-${slot.id}`).addEventListener("click", () => clearSlot(slot));
  }
}

function updateStorageControls() {
  const busy = storageBusy || combinationActionBusy;
  for (const button of layerList.querySelectorAll(".studio-base-option")) {
    button.disabled = busy || combinationSyncInProgress;
  }
  document.querySelector("#save-hair-pair").disabled = busy || combinationSyncInProgress;
  for (const input of layerList.querySelectorAll('input[type="file"], .layer-clear')) {
    input.disabled = busy || !studioDatabase;
  }
  for (const select of layerList.querySelectorAll(".layer-select")) select.disabled = busy;
  for (const select of studioItems.querySelectorAll(".studio-item-move")) {
    select.disabled = busy || !studioDatabase;
  }
  for (const button of studioItems.querySelectorAll(".studio-item-remove")) {
    button.disabled = busy || !studioDatabase;
  }
  for (const button of studioItems.querySelectorAll(".studio-item-visibility")) button.disabled = busy;
  document.querySelector("#resetStudio").disabled = busy;
  combinationSelect.disabled = busy || !combinationStoreAvailable;
  document.querySelector("#saveCombination").disabled = busy || combinationSyncInProgress || !combinationWritable;
  document.querySelector("#deleteCombination").disabled = busy || combinationSyncInProgress || !combinationWritable || !combinationSelect.value;
  previousButton.disabled = busy || getCombinationCount() <= 1;
  nextButton.disabled = busy || getCombinationCount() <= 1;
}

function openStudioDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("plano-b-personagens", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("pecas", { keyPath:"id", autoIncrement:true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Feche outras abas do estúdio e tente novamente."));
  });
}

function readSavedVariants() {
  return new Promise((resolve, reject) => {
    const transaction = studioDatabase.transaction("pecas", "readonly");
    const request = transaction.objectStore("pecas").getAll();
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error || new Error("Falha ao ler as peças salvas."));
    transaction.onerror = event => reject(event.target.error || transaction.error || new Error("Falha ao ler as peças salvas."));
  });
}

function saveVariants(slot, added) {
  return new Promise((resolve, reject) => {
    const transaction = studioDatabase.transaction("pecas", "readwrite");
    const store = transaction.objectStore("pecas");
    try {
      for (const entry of added) {
        const request = store.add({ slot:slot.id, sex:studioSex, name:entry.variant.name, viewBox:entry.variant.viewBox, file:entry.file });
        request.onsuccess = () => { entry.variant.id = request.result; };
      }
    } catch (error) {
      transaction.abort();
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error("Falha ao salvar as peças."));
    transaction.onerror = event => reject(event.target.error || transaction.error || new Error("Falha ao salvar as peças."));
  });
}

function deleteSavedVariants(variants) {
  return new Promise((resolve, reject) => {
    const transaction = studioDatabase.transaction("pecas", "readwrite");
    const store = transaction.objectStore("pecas");
    try {
      for (const variant of variants) store.delete(variant.id);
    } catch (error) {
      transaction.abort();
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error || new Error("Falha ao excluir as peças."));
    transaction.onerror = event => reject(event.target.error || transaction.error || new Error("Falha ao excluir as peças."));
  });
}

function moveSavedVariant(variant, target) {
  return new Promise((resolve, reject) => {
    const transaction = studioDatabase.transaction("pecas", "readwrite");
    const store = transaction.objectStore("pecas");
    const request = store.get(variant.id);
    let updateError = null;
    request.onsuccess = () => {
      if (!request.result) {
        updateError = new Error("Peça não encontrada no armazenamento.");
        transaction.abort();
        return;
      }
      try {
        store.put({ ...request.result, slot:target.id });
      } catch (error) {
        updateError = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(updateError || transaction.error || new Error("Falha ao mover a peça."));
    transaction.onerror = event => reject(event.target.error || transaction.error || new Error("Falha ao mover a peça."));
  });
}

function reportStorageError(message, error) {
  storageStatus.textContent = `${message} ${error.message || error}`;
  storageStatus.classList.add("storage-error");
}

function reportStorageReady() {
  if (unreadableRecords.length) {
    reportStorageError("Algumas peças salvas não puderam ser carregadas:", new Error(unreadableRecords.join("; ")));
    return;
  }
  storageStatus.classList.remove("storage-error");
  storageStatus.textContent = "Peças salvas neste navegador. Não apague os dados do site; mantenha cópias dos SVGs.";
}

async function loadSavedVariants() {
  try {
    studioDatabase = await openStudioDatabase();
    const records = await readSavedVariants();
    unreadableRecords = [];
    for (const record of records) {
      if ((record.sex || "male") !== studioSex) continue;
      const slot = slots.find(item => item.id === record.slot);
      if (!slot || !(record.file instanceof Blob) || typeof record.name !== "string") {
        unreadableRecords.push(record.name || `peça ${record.id}`);
        continue;
      }
      try {
        const variant = parseSvg(await record.file.text(), record.name, null);
        variant.url = URL.createObjectURL(record.file);
        variant.id = record.id;
        slot.variants.push(variant);
      } catch (error) {
        unreadableRecords.push(`${record.name}: ${error.message}`);
      }
    }
    reportStorageReady();
  } catch (error) {
    if (studioDatabase) studioDatabase.close();
    studioDatabase = null;
    reportStorageError("Não foi possível acessar as peças salvas; inclusão e exclusão estão desativadas.", error);
  }
  storageBusy = false;
  updateCombinationFromSelections();
}

function syncFolderVariants() {
  if (storageBusy) return Promise.resolve();
  if (folderSyncPromise) return folderSyncPromise;
  folderSyncPromise = readFolderVariants().finally(() => { folderSyncPromise = null; });
  return folderSyncPromise;
}

async function readFolderVariants() {
  try {
    const response = await fetch(`/api/personagens/arquivos?sexo=${studioSex}`, { cache:"no-store" });
    if (!response.ok) {
      throw new Error(response.status === 404
        ? "Reinicie o servidor do BibliaPlay para ativar a leitura das pastas."
        : `Não foi possível ler as pastas (HTTP ${response.status}).`);
    }
    const files = await response.json();
    if (!Array.isArray(files)) throw new Error("O servidor retornou uma lista de arquivos inválida.");
    const existing = new Map(slots.flatMap(slot => slot.variants
      .filter(variant => variant.isFolder)
      .map(variant => [variant.id, variant])));
    const groups = new Map(slots.map(slot => [slot.id, []]));
    const errors = [];
    for (const file of files) {
      if (!file || !groups.has(file.slot) ||
          typeof file.name !== "string" || typeof file.url !== "string" ||
          !file.url.startsWith("/Imagens/") || typeof file.revision !== "string") {
        throw new Error("O servidor retornou dados inválidos para uma peça.");
      }
      const id = `pasta:${file.slot}:${file.name}`;
      const previous = existing.get(id);
      if (file.hairBack !== undefined && (file.slot !== "hair-front" || typeof file.hairBack !== "string")) {
        throw new Error("O servidor retornou um vínculo de cabelo inválido.");
      }
      if (previous && previous.revision === file.revision && previous.hairBack === file.hairBack) {
        groups.get(file.slot).push(previous);
        continue;
      }
      try {
        const svgResponse = await fetch(file.url, { cache:"no-store" });
        if (!svgResponse.ok) throw new Error(`HTTP ${svgResponse.status}`);
        const variant = parseSvg(await svgResponse.text(), file.name, file.url);
        variant.id = id;
        variant.isFolder = true;
        variant.revision = file.revision;
        variant.hairBack = file.hairBack;
        variant.hidden = previous ? previous.hidden : false;
        groups.get(file.slot).push(variant);
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    }
    if (storageBusy) return;

    const removed = [];
    let changed = false;
    for (const slot of slots) {
      const selected = getSelectedVariant(slot);
      const oldFolderVariants = slot.variants.filter(variant => variant.isFolder);
      const folderVariants = groups.get(slot.id);
      for (const variant of folderVariants) {
        const previous = oldFolderVariants.find(item => item.id === variant.id);
        if (previous && previous !== variant) variant.hidden = previous.hidden;
      }
      if (oldFolderVariants.length === folderVariants.length &&
          oldFolderVariants.every((variant, index) => variant === folderVariants[index])) continue;
      changed = true;
      if (selected && selected.isFolder && !folderVariants.some(variant => variant.id === selected.id)) {
        removed.push(selected.name);
      }
      slot.variants = [...slot.variants.filter(variant => !variant.isFolder), ...folderVariants];
      slot.selectedIndex = selected
        ? slot.variants.findIndex(variant => variant === selected || variant.isFolder && variant.id === selected.id)
        : -1;
      if (slot.selectedIndex < 0 && slot.required && slot.variants.length) slot.selectedIndex = 0;
    }
    if (changed) {
      folderRemovalNotice = removed.length ? ` Peças retiradas da prévia: ${removed.join(", ")}.` : "";
      updateCombinationFromSelections();
    }
    folderStatus.classList.toggle("storage-error", errors.length > 0);
    const count = Array.from(groups.values()).reduce((total, variants) => total + variants.length, 0);
    folderStatus.textContent = errors.length
      ? `Não foi possível carregar: ${errors.join("; ")}`
      : `Pastas monitoradas: ${count} ${count === 1 ? "peça" : "peças"}.`;
    folderStatus.textContent += folderRemovalNotice;
  } catch (error) {
    folderStatus.classList.add("storage-error");
    folderStatus.textContent = `Erro nas pastas de personagens: ${error.message}`;
  }
}

function selectPairedHair(front, previous) {
  const backSlot = slots.find(slot => slot.id === "hair-back");
  const currentBack = getSelectedVariant(backSlot);
  if (front?.hairBack) {
    const index = backSlot.variants.findIndex(variant => variant.isFolder && variant.name === front.hairBack);
    if (index < 0) {
      backSlot.selectedIndex = -1;
      return [`Cabelo atrás ausente: ${front.hairBack}.`];
    }
    backSlot.selectedIndex = index;
    backSlot.variants[index].hidden = false;
  } else if (previous?.hairBack && currentBack?.isFolder && currentBack.name === previous.hairBack) {
    backSlot.selectedIndex = -1;
  }
  return [];
}

async function saveHairPair() {
  const frontInput = document.querySelector("#hair-pair-front");
  const backInput = document.querySelector("#hair-pair-back");
  const status = document.querySelector("#hair-pair-status");
  const front = frontInput.files[0];
  const back = backInput.files[0];
  if (!front || !back) {
    status.textContent = "Selecione os arquivos da frente e de trás.";
    return;
  }
  storageBusy = true;
  updateStorageControls();
  try {
    if (![front, back].every(file => file.name.toLowerCase().endsWith(".svg"))) throw new Error("Selecione dois arquivos SVG.");
    const frontSvg = await front.text();
    const backSvg = await back.text();
    const parsedFront = parseSvg(frontSvg, front.name, null);
    const parsedBack = parseSvg(backSvg, back.name, null);
    if (!sameViewBox(parsedFront.viewBox, parsedBack.viewBox)) throw new Error("Os dois arquivos precisam ter o mesmo viewBox.");
    const response = await fetch(`/api/personagens/cabelos?sexo=${studioSex}`, {
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body:JSON.stringify({ front:{ name:front.name, svg:frontSvg }, back:{ name:back.name, svg:backSvg } })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
    storageBusy = false;
    await syncFolderVariants();
    const frontSlot = slots.find(slot => slot.id === "hair-front");
    const index = frontSlot.variants.findIndex(variant => variant.isFolder && variant.name === result.front);
    if (index < 0) throw new Error("Os arquivos foram salvos, mas a frente não apareceu no catálogo. Verifique as pastas.");
    const previous = getSelectedVariant(frontSlot);
    frontSlot.selectedIndex = index;
    const errors = selectPairedHair(frontSlot.variants[index], previous);
    updateCombinationFromSelections(errors);
    frontInput.value = "";
    backInput.value = "";
    status.textContent = errors.length ? errors.join(" ") : "Cabelo salvo e selecionado com frente e atrás.";
  } catch (error) {
    status.textContent = `Não foi possível adicionar o cabelo: ${error.message}`;
  } finally {
    storageBusy = false;
    updateStorageControls();
  }
}

function parseSvg(markup, fileName, url, isBuiltin = false) {
  const documentXml = new DOMParser().parseFromString(markup, "image/svg+xml");
  if (documentXml.querySelector("parsererror") || documentXml.documentElement.localName !== "svg") {
    throw new Error("O arquivo não contém um SVG válido.");
  }
  const viewBoxText = documentXml.documentElement.getAttribute("viewBox");
  const viewBox = viewBoxText ? viewBoxText.trim().split(/[ ,]+/).map(Number) : [];
  if (viewBox.length !== 4 || viewBox.some(value => !Number.isFinite(value)) || viewBox[2] <= 0 || viewBox[3] <= 0) {
    throw new Error("Inclua um viewBox válido para alinhar esta camada.");
  }
  return {
    name:fileName,
    url,
    viewBox:viewBox.join(" "),
    isBuiltin,
    hidden:false
  };
}

async function loadBuiltinBase() {
  try {
    const response = await fetch(builtinBasePath);
    if (!response.ok) throw new Error(`O modelo base respondeu com HTTP ${response.status}.`);
    builtinBase = parseSvg(await response.text(), studioSex === "female" ? "Base-Feminina.svg" : "Base-Masculina.svg", builtinBasePath, true);
    const baseSlot = slots.find(slot => slot.id === "base");
    baseSlot.variants.unshift(builtinBase);
    baseSlot.selectedIndex = baseSlot.selectedIndex < 0 ? 0 : baseSlot.selectedIndex + 1;
  } catch (error) {
    updateCombinationFromSelections([`Não foi possível carregar o modelo Base.svg: ${error.message}`]);
    return;
  }
  updateCombinationFromSelections();
}

async function loadSlotFiles(slot) {
  const selectedFiles = Array.from(slot.input.files || []);
  if (!selectedFiles.length) return;

  storageBusy = true;
  updateStorageControls();
  const added = [];
  const errors = [];
  for (const file of selectedFiles) {
    if (!file.name.toLowerCase().endsWith(".svg")) {
      errors.push(`${file.name}: selecione um arquivo .svg.`);
      continue;
    }
    try {
      const svg = parseSvg(await file.text(), file.name, null);
      svg.url = URL.createObjectURL(file);
      added.push({ variant:svg, file });
    } catch (error) {
      errors.push(`${file.name}: ${error.message}`);
    }
  }

  if (added.length) {
    try {
      await saveVariants(slot, added);
      for (const entry of added) {
        slot.variants.push(entry.variant);
      }
      slot.selectedIndex = slot.variants.length - added.length;
      reportStorageReady();
    } catch (error) {
      for (const entry of added) URL.revokeObjectURL(entry.variant.url);
      reportStorageError("Não foi possível salvar as peças; elas não foram adicionadas.", error);
    }
  }
  if (slot.input) slot.input.value = "";
  storageBusy = false;
  updateCombinationFromSelections(errors);
}

async function clearSlot(slot) {
  const removable = slot.variants.filter(variant => !variant.isBuiltin && !variant.isFolder);
  if (!removable.length) return;
  if (!window.confirm(`Excluir todas as peças anexadas de ${slot.label}? As peças das pastas e os arquivos originais não serão apagados.`)) return;
  const selected = getSelectedVariant(slot);
  storageBusy = true;
  updateStorageControls();
  try {
    await deleteSavedVariants(removable);
  } catch (error) {
    reportStorageError("Não foi possível excluir as peças salvas.", error);
    storageBusy = false;
    updateStorageControls();
    return;
  }
  for (const variant of removable) URL.revokeObjectURL(variant.url);
  if (slot.input) slot.input.value = "";
  slot.variants = slot.variants.filter(variant => variant.isBuiltin || variant.isFolder);
  slot.selectedIndex = selected ? slot.variants.indexOf(selected) : -1;
  if (slot.selectedIndex < 0 && slot.required && slot.variants.length) slot.selectedIndex = 0;
  storageBusy = false;
  reportStorageReady();
  updateCombinationFromSelections();
}

async function removeVariant(slot, index) {
  const variant = slot.variants[index];
  if (!variant || variant.isBuiltin || variant.isFolder) return;
  storageBusy = true;
  updateStorageControls();
  try {
    await deleteSavedVariants([variant]);
  } catch (error) {
    reportStorageError("Não foi possível excluir a peça salva.", error);
    storageBusy = false;
    updateStorageControls();
    return;
  }
  index = slot.variants.indexOf(variant);
  URL.revokeObjectURL(variant.url);
  slot.variants.splice(index, 1);
  if (slot.selectedIndex === index) {
    slot.selectedIndex = slot.required && slot.variants.length ? 0 : -1;
  } else if (slot.selectedIndex > index) {
    slot.selectedIndex--;
  }
  storageBusy = false;
  reportStorageReady();
  updateCombinationFromSelections();
}

async function moveVariant(slot, variant, targetId) {
  const target = slots.find(item => item.id === targetId && ["shirt", "pants", "shoes"].includes(item.id));
  if (!target) return;
  storageBusy = true;
  updateStorageControls();
  try {
    await moveSavedVariant(variant, target);
  } catch (error) {
    reportStorageError("Não foi possível mover a peça salva.", error);
    storageBusy = false;
    refreshStudio();
    return;
  }
  const index = slot.variants.indexOf(variant);
  const wasSelected = slot.selectedIndex === index;
  slot.variants.splice(index, 1);
  if (wasSelected) slot.selectedIndex = -1;
  else if (slot.selectedIndex > index) slot.selectedIndex--;
  target.variants.push(variant);
  if (wasSelected) target.selectedIndex = target.variants.length - 1;
  storageBusy = false;
  reportStorageReady();
  updateCombinationFromSelections();
}

function renderStudioItems() {
  for (const section of studioItems.querySelectorAll("details[data-slot]")) {
    expandedCategories.set(section.dataset.slot, section.open);
  }
  studioItems.replaceChildren();
  for (const slot of slots) {
    if (!slot.variants.length) continue;
    const section = document.createElement("details");
    section.className = "studio-category";
    section.dataset.slot = slot.id;
    section.open = expandedCategories.get(slot.id) ?? true;
    const heading = document.createElement("summary");
    const title = document.createElement("strong");
    title.textContent = slot.label;
    const count = document.createElement("span");
    count.textContent = `${slot.variants.length} ${slot.variants.length === 1 ? "peça" : "peças"}`;
    heading.append(title, count);
    section.append(heading);
    const items = document.createElement("div");
    items.className = "studio-category-items";

    slot.variants.forEach((variant, index) => {
      const item = document.createElement("article");
      item.className = "studio-item";

      const image = document.createElement("img");
      image.src = variant.url;
      image.alt = "";

      const details = document.createElement("div");
      details.className = "studio-item-details";
      const name = document.createElement("strong");
      name.textContent = variant.name;
      const category = document.createElement("small");
      category.textContent = `${index === slot.selectedIndex ? "Selecionada" : "Não selecionada"}${variant.hidden ? " · oculta" : ""}${variant.isFolder ? " · arquivo na pasta" : ""}`;
      details.append(name, category);

      item.append(image, details);
      if (slot.legacy && !variant.isFolder) {
        const move = document.createElement("select");
        move.className = "studio-item-move";
        move.setAttribute("aria-label", `Mover ${variant.name} para categoria`);
        move.add(new Option("Mover para…", ""));
        for (const id of ["shirt", "pants", "shoes"]) {
          const target = slots.find(item => item.id === id);
          move.add(new Option(target.label, target.id));
        }
        move.addEventListener("change", () => moveVariant(slot, variant, move.value));
        item.append(move);
      }
      if (slot.id !== "face") {
        const visibility = document.createElement("button");
        visibility.type = "button";
        visibility.className = "studio-item-visibility";
        visibility.dataset.slot = slot.id;
        visibility.dataset.index = String(index);
        visibility.setAttribute("aria-label", `Visibilidade de ${variant.name} de ${slot.label} na prévia`);
        visibility.setAttribute("aria-pressed", String(!variant.hidden));
        visibility.title = variant.hidden ? "Mostrar na prévia" : "Ocultar na prévia";
        visibility.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${variant.hidden ? '<path d="M3 3l18 18"/>' : ""}</svg>`;
        visibility.addEventListener("click", () => {
          variant.hidden = !variant.hidden;
          refreshStudio();
          studioItems.querySelector(`.studio-item-visibility[data-slot="${slot.id}"][data-index="${index}"]`).focus();
        });
        item.append(visibility);
      }
      if (variant.isBuiltin || variant.isFolder) {
        const label = document.createElement("span");
        label.className = "studio-item-builtin";
        label.textContent = variant.isFolder ? "Na pasta" : "Modelo padrão";
        if (variant.isFolder) label.title = "Para excluir, retire o arquivo da pasta correspondente.";
        item.append(label);
      } else {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "studio-item-remove";
        remove.textContent = "Excluir";
        remove.setAttribute("aria-label", `Excluir ${variant.name} de ${slot.label}`);
        remove.addEventListener("click", () => removeVariant(slot, index));
        item.append(remove);
      }
      items.append(item);
    });
    section.append(items);
    studioItems.append(section);
  }
  if (!studioItems.childElementCount) {
    const empty = document.createElement("p");
    empty.className = "studio-items-empty";
    empty.textContent = "Nenhuma peça adicionada.";
    studioItems.append(empty);
  }
}

function getCombinationCount() {
  const base = slots.find(slot => slot.required);
  if (!base.variants.length) return 0;
  return slots.reduce((total, slot) => total * (slot.required ? slot.variants.length : slot.variants.length + 1), 1);
}

function getCurrentBase() {
  const base = slots.find(slot => slot.required);
  return base.variants[base.selectedIndex] || null;
}

function sameViewBox(leftText, rightText) {
  if (!leftText || !rightText) return false;
  const left = leftText.split(" ").map(Number);
  const right = rightText.split(" ").map(Number);
  return left.length === right.length && left.every((value, index) => Math.abs(value - right[index]) < 0.001);
}

function updateSlotControls() {
  for (const slot of slots) {
    if (slot.legacy) layerList.querySelector(`[data-layer="${slot.id}"]`).hidden = !slot.variants.length;
    const previousValue = slot.selectedIndex;
    slot.select.replaceChildren();
    if (!slot.required) slot.select.add(new Option("Sem camada", "-1"));
    if (slot.required && !slot.variants.length) slot.select.add(new Option("Envie um modelo base", "-1"));
    slot.variants.forEach((variant, index) => {
      const option = new Option(variant.isFolder ? `${variant.name} (na pasta)` : variant.name, String(index));
      slot.select.add(option);
    });
    slot.selectedIndex = slot.variants.length
      ? Math.min(Math.max(previousValue, slot.required ? 0 : -1), slot.variants.length - 1)
      : -1;
    if (!slot.required && slot.selectedIndex === -1) slot.select.value = "-1";
    else if (slot.selectedIndex >= 0) slot.select.value = String(slot.selectedIndex);

    if (slot.pickerLabel) slot.pickerLabel.textContent = slot.variants.length ? "＋ Adicionar mais SVGs" : "＋ Adicionar SVGs";
    const countText = slot.required
      ? `${slot.variants.length} ${slot.variants.length === 1 ? "modelo base" : "modelos base"}`
      : `${slot.variants.length} ${slot.variants.length === 1 ? "opção" : "opções"}`;
    slot.status.textContent = countText;
    slot.status.classList.remove("warning");
  }
}

function updateCombinationFromSelections(errors = []) {
  const total = getCombinationCount();
  if (!total) {
    combinationIndex = 0;
    refreshStudio(errors);
    return;
  }
  combinationIndex = slots.reduce((index, slot) => {
    const radix = slot.required ? slot.variants.length : slot.variants.length + 1;
    const digit = slot.required ? slot.selectedIndex : slot.selectedIndex + 1;
    return index * radix + Math.max(0, digit);
  }, 0);
  refreshStudio(errors);
}

function applyCombination(index) {
  const total = getCombinationCount();
  if (!total) return;
  combinationIndex = ((index % total) + total) % total;
  let remainder = combinationIndex;
  for (let slotIndex = slots.length - 1; slotIndex >= 0; slotIndex--) {
    const slot = slots[slotIndex];
    const radix = slot.required ? slot.variants.length : slot.variants.length + 1;
    const digit = remainder % radix;
    remainder = Math.floor(remainder / radix);
    slot.selectedIndex = slot.required ? digit : digit - 1;
  }
  refreshStudio();
}

function getSelectedVariant(slot) {
  return slot.selectedIndex >= 0 ? slot.variants[slot.selectedIndex] || null : null;
}

function getCombinationSnapshot() {
  return Object.fromEntries(slots.map(slot => {
    const variant = getSelectedVariant(slot);
    return [slot.id, variant ? {
      builtin:Boolean(variant.isBuiltin),
      id:variant.isBuiltin ? null : variant.id,
      name:variant.name,
      hidden:Boolean(variant.hidden)
    } : null];
  }));
}

function validateNamedCombinations(values) {
  if (!Array.isArray(values) || values.some(value =>
    !value || typeof value.id !== "string" || typeof value.name !== "string" ||
    !value.selections || typeof value.selections !== "object" || Array.isArray(value.selections) ||
    Object.values(value.selections).some(item => item !== null &&
      (!item || typeof item.builtin !== "boolean" || typeof item.name !== "string" ||
       typeof item.hidden !== "boolean" || (!item.builtin && !Number.isInteger(item.id) &&
       !(typeof item.id === "string" && item.id.startsWith("pasta:")))))
  )) throw new Error("Os dados das combinações salvas são inválidos.");
  return values;
}

function readNamedCombinations() {
  const raw = localStorage.getItem(namedCombinationsKey);
  return raw ? validateNamedCombinations(JSON.parse(raw)) : [];
}

function loadLocalCombinations() {
  try {
    namedCombinations = studioSex === "male" ? readNamedCombinations() : [];
    combinationStoreAvailable = true;
  } catch (error) {
    combinationStoreAvailable = false;
    combinationStorageStatus.textContent = `Não foi possível ler as combinações salvas: ${error.message}`;
  }
}

async function requestCombinations(url = combinationsApi, options = {}) {
  const requestUrl = new URL(url, location.origin);
  requestUrl.searchParams.set("sexo", studioSex);
  const response = await fetch(requestUrl, { cache:"no-store", ...options });
  if (!response.ok) {
    const text = await response.text();
    let message = `HTTP ${response.status}`;
    if (response.status === 404 && url === combinationsApi) {
      message = "Reinicie o servidor do BibliaPlay para ativar a pasta de combinações.";
    } else if (response.headers.get("content-type")?.includes("application/json")) {
      const body = JSON.parse(text);
      if (body.error) message = body.error;
    }
    throw new Error(message);
  }
  return response.json();
}

async function combinationPayload(combination, migration) {
  const references = Object.entries(combination.selections).filter(([, reference]) =>
    reference && !reference.builtin && Number.isInteger(reference.id));
  const attachments = {};
  if (references.length) {
    if (!studioDatabase) throw new Error("Não foi possível acessar as peças anexadas neste navegador.");
    const records = await readSavedVariants();
    for (const [slot, reference] of references) {
      const record = records.find(item => item.id === reference.id && item.slot === slot && (item.sex || "male") === studioSex);
      if (!record || !(record.file instanceof Blob)) {
        throw new Error(`A peça ${reference.name} está ausente ou foi movida.`);
      }
      const svg = await record.file.text();
      parseSvg(svg, record.name, null);
      attachments[slot] = { id:reference.id, svg };
    }
  }
  return { combination, attachments, migration };
}

async function postCombination(combination, migration = false) {
  const payload = await combinationPayload(combination, migration);
  return requestCombinations(combinationsApi, {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body:JSON.stringify(payload)
  });
}

async function syncNamedCombinations() {
  if (storageBusy || combinationActionBusy || combinationSyncInProgress) return;
  combinationSyncInProgress = true;
  updateStorageControls();
  try {
    const existing = validateNamedCombinations(await requestCombinations());
    if (studioSex === "male" && !localStorage.getItem(combinationsMigratedKey)) {
      const local = readNamedCombinations();
      namedCombinations = [...existing, ...local.filter(item => !existing.some(saved => saved.id === item.id))];
      updateNamedCombinationControls();
      for (const combination of local) await postCombination(combination, true);
      await syncFolderVariants();
      await syncFolderVariants();
      localStorage.setItem(combinationsMigratedKey, "1");
    }
    const saved = validateNamedCombinations(await requestCombinations());
    if (combinationActionBusy || storageBusy) return;
    if (JSON.stringify(saved) !== JSON.stringify(namedCombinations)) {
      namedCombinations = saved;
      combinationStoreAvailable = true;
      updateNamedCombinationControls();
    }
    combinationWritable = true;
    combinationStorageStatus.textContent = "";
  } catch (error) {
    combinationWritable = false;
    combinationStorageStatus.textContent = `Não foi possível acessar ou migrar as combinações para a pasta: ${error.message}`;
  } finally {
    combinationSyncInProgress = false;
    updateStorageControls();
  }
}

function combinationMatches(combination) {
  const current = getCombinationSnapshot();
  return slots.every(slot => {
    const saved = combination.selections[slot.id] || null;
    const selected = current[slot.id];
    return !saved && !selected || Boolean(saved && selected &&
      saved.builtin === selected.builtin && saved.id === selected.id && saved.hidden === selected.hidden);
  });
}

function updateNamedCombinationControls() {
  const active = namedCombinations.find(item => item.id === activeCombinationId);
  if (!active || !combinationMatches(active)) activeCombinationId = "";
  combinationSelect.replaceChildren(new Option("Combinação personalizada", ""));
  for (const combination of namedCombinations) {
    combinationSelect.add(new Option(combination.name, combination.id));
  }
  combinationSelect.value = activeCombinationId;
}

async function saveNamedCombination(event) {
  event.preventDefault();
  const name = combinationName.value.trim();
  if (!name || !getCurrentBase()) {
    combinationMessage.textContent = "Informe um nome e selecione um modelo base.";
    return;
  }
  combinationActionBusy = true;
  updateStorageControls();
  let savedToDisk = false;
  try {
    if (namedCombinations.some(item => item.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"))) {
      combinationMessage.textContent = "Já existe uma combinação com esse nome.";
      return;
    }
    const combination = { id:crypto.randomUUID(), name, selections:getCombinationSnapshot() };
    const saved = await postCombination(combination);
    savedToDisk = true;
    combinationName.value = "";
    await syncFolderVariants();
    await syncFolderVariants();
    namedCombinations = validateNamedCombinations(await requestCombinations());
    updateNamedCombinationControls();
    combinationSelect.value = saved.id;
    selectNamedCombination();
    if (activeCombinationId === saved.id) combinationMessage.textContent = `Combinação "${name}" salva na pasta.`;
    else combinationMessage.textContent = `Combinação "${name}" salva na pasta. ${combinationMessage.textContent}`;
    refreshStudio();
  } catch (error) {
    combinationMessage.textContent = savedToDisk
      ? `A combinação foi salva, mas não foi possível atualizar a lista: ${error.message}`
      : `Não foi possível salvar a combinação: ${error.message}`;
  } finally {
    combinationActionBusy = false;
    updateStorageControls();
  }
}

function selectNamedCombination() {
  const id = combinationSelect.value;
  if (!id) {
    activeCombinationId = "";
    combinationMessage.textContent = "";
    updateNamedCombinationControls();
    updateStorageControls();
    return;
  }
  const combination = namedCombinations.find(item => item.id === id);
  if (!combination) return;
  const missing = [];
  const selections = new Map();
  for (const [slotId, reference] of Object.entries(combination.selections)) {
    const slot = slots.find(item => item.id === slotId);
    if (!slot) {
      if (reference) missing.push(reference.name);
      continue;
    }
    if (!reference) continue;
    const index = slot.variants.findIndex(variant =>
      reference.builtin ? variant.isBuiltin : !variant.isBuiltin && variant.id === reference.id);
    if (index < 0) missing.push(reference.name);
    else selections.set(slot.id, { index, hidden:reference.hidden });
  }
  if (!selections.has("base")) missing.push("modelo base");
  if (missing.length) {
    combinationMessage.textContent = `Não foi possível carregar "${combination.name}". Peças ausentes ou movidas: ${missing.join(", ")}.`;
    updateNamedCombinationControls();
    combinationSelect.value = id;
    updateStorageControls();
    return;
  }
  for (const slot of slots) {
    const selected = selections.get(slot.id);
    slot.selectedIndex = selected ? selected.index : -1;
    if (selected) slot.variants[selected.index].hidden = selected.hidden;
  }
  activeCombinationId = id;
  combinationMessage.textContent = "";
  updateCombinationFromSelections();
}

async function deleteNamedCombination() {
  const combination = namedCombinations.find(item => item.id === combinationSelect.value);
  if (!combination || !window.confirm(`Excluir a combinação "${combination.name}"? As peças não serão apagadas.`)) return;
  combinationActionBusy = true;
  updateStorageControls();
  try {
    await requestCombinations(`${combinationsApi}/${encodeURIComponent(combination.id)}`, { method:"DELETE" });
    namedCombinations = namedCombinations.filter(item => item.id !== combination.id);
    activeCombinationId = "";
    combinationMessage.textContent = `Combinação "${combination.name}" excluída da pasta.`;
    refreshStudio();
  } catch (error) {
    combinationMessage.textContent = `Não foi possível excluir a combinação: ${error.message}`;
  } finally {
    combinationActionBusy = false;
    updateStorageControls();
  }
}

function refreshStudio(errors = []) {
  updateSlotControls();
  renderStudioItems();
  updateNamedCombinationControls();
  updateStorageControls();
  const base = getCurrentBase();
  for (const button of layerList.querySelectorAll(".studio-base-option")) {
    button.setAttribute("aria-pressed", String(button.dataset.baseSex === studioSex && Boolean(base?.isBuiltin) && !base.hidden));
  }
  previewLayers.replaceChildren();
  let activeLayerCount = 0;
  const mismatches = [];

  for (const slot of slots) {
    const variant = getSelectedVariant(slot);
    if (!variant || variant.hidden) continue;
    const image = document.createElement("img");
    image.src = variant.url;
    image.alt = `${slot.label}: ${variant.name}`;
    image.style.zIndex = String(slot.order + 1);
    previewLayers.append(image);
    activeLayerCount++;
    if (base && slot.id !== "base" && !sameViewBox(variant.viewBox, base.viewBox)) {
      mismatches.push(`${slot.label} (${variant.name})`);
    }
  }

  previewEmpty.classList.toggle("visible", !base);
  const total = getCombinationCount();
  combinationLabel.textContent = total
    ? `Combinação ${combinationIndex + 1} de ${total.toLocaleString("pt-BR")}`
    : "Envie um modelo base para iniciar";
  previousButton.disabled = storageBusy || combinationActionBusy || total <= 1;
  nextButton.disabled = storageBusy || combinationActionBusy || total <= 1;

  for (const slot of slots) {
    const active = getSelectedVariant(slot);
    if (active && !active.hidden && base && slot.id !== "base" && !sameViewBox(active.viewBox, base.viewBox)) {
      slot.status.textContent = `viewBox diferente: ${active.viewBox}`;
      slot.status.classList.add("warning");
    }
  }

  previewFooter.classList.remove("warning", "error");
  if (errors.length) {
    previewFooter.classList.add("warning");
    previewStatus.textContent = errors.join(" ");
  } else if (mismatches.length) {
    previewFooter.classList.add("warning");
    previewStatus.textContent = `Camadas desalinhadas: ${mismatches.join(", ")}. Use o mesmo viewBox do modelo base.`;
  } else if (base) {
    previewStatus.textContent = `${activeLayerCount} ${activeLayerCount === 1 ? "camada visível" : "camadas visíveis"} · viewBox ${base.viewBox}`;
  } else {
    previewStatus.textContent = "Adicione um modelo base em SVG para ver a prévia.";
  }
}

function resetStudio() {
  if (builtinBase) builtinBase.hidden = false;
  for (const slot of slots) {
    for (const variant of slot.variants) {
      variant.hidden = false;
    }
    if (slot.input) slot.input.value = "";
    slot.selectedIndex = slot.required && slot.variants.length ? 0 : -1;
  }
  combinationIndex = 0;
  refreshStudio();
}

function exportManifest() {
  const base = getCurrentBase();
  const manifest = {
    version:1,
    sex:studioSex,
    character:base?.name || null,
    viewBox:base?.viewBox || null,
    note:"Este catálogo lista as opções escolhidas no Estúdio. Os arquivos SVG permanecem nos locais originais.",
    layers:slots.map(slot => ({
      id:slot.id,
      label:slot.label,
      order:slot.order,
      required:Boolean(slot.required),
      variants:slot.variants.map(variant => ({ file:variant.name, viewBox:variant.viewBox }))
    }))
  };
  const blob = new Blob([JSON.stringify(manifest, null, 2)], { type:"application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "catalogo-personagens.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  previewStatus.textContent = "Catálogo JSON baixado; os SVGs continuam nos locais originais.";
  previewFooter.classList.remove("warning", "error");
}

function restoreStudioDraft() {
  try {
    const raw = sessionStorage.getItem(`plano_b_estudio_rascunho_${studioSex}`);
    if (!raw) return;
    const draft = JSON.parse(raw);
    const selections = draft.selections;
    if (!selections || typeof selections !== "object") throw new Error("O rascunho é inválido.");
    combinationName.value = typeof draft.name === "string" ? draft.name : "";
    const missing = [];
    for (const slot of slots) {
      if (slot.id === "base") continue;
      const reference = selections[slot.id];
      if (!reference) {
        if (!slot.required) slot.selectedIndex = -1;
        continue;
      }
      const index = slot.variants.findIndex(variant =>
        reference.builtin ? variant.isBuiltin : !variant.isBuiltin && variant.id === reference.id);
      if (index < 0) missing.push(reference.name);
      else {
        slot.selectedIndex = index;
        slot.variants[index].hidden = Boolean(reference.hidden);
      }
    }
    updateCombinationFromSelections(missing.length ? [`Peças do rascunho não encontradas: ${missing.join(", ")}.`] : []);
    sessionStorage.removeItem(`plano_b_estudio_rascunho_${studioSex}`);
  } catch (error) {
    combinationStorageStatus.textContent = `Não foi possível restaurar o rascunho: ${error.message}`;
  }
}

renderLayerCards();
document.querySelector("#save-hair-pair").addEventListener("click", saveHairPair);
loadLocalCombinations();
updateStorageControls();
document.querySelector("#combinationForm").addEventListener("submit", saveNamedCombination);
combinationSelect.addEventListener("change", selectNamedCombination);
document.querySelector("#deleteCombination").addEventListener("click", deleteNamedCombination);
document.querySelector("#resetStudio").addEventListener("click", resetStudio);
document.querySelector("#exportManifest").addEventListener("click", exportManifest);
previousButton.addEventListener("click", () => applyCombination(combinationIndex - 1));
nextButton.addEventListener("click", () => applyCombination(combinationIndex + 1));
layerList.querySelectorAll(".studio-base-option").forEach(button => button.addEventListener("click", () => {
  const sex = button.dataset.baseSex;
  if (sex === studioSex) {
    const baseSlot = slots.find(slot => slot.id === "base");
    const index = baseSlot.variants.findIndex(variant => variant.isBuiltin);
    if (index >= 0) {
      baseSlot.selectedIndex = index;
      baseSlot.variants[index].hidden = false;
      updateCombinationFromSelections();
    } else {
      previewStatus.textContent = "Não foi possível carregar o modelo base padrão.";
      previewFooter.classList.add("error");
    }
    return;
  }
  try {
    sessionStorage.setItem(`plano_b_estudio_rascunho_${studioSex}`, JSON.stringify({
      selections:getCombinationSnapshot(), name:combinationName.value
    }));
    location.search = `?sexo=${sex}`;
  } catch (error) {
    combinationStorageStatus.textContent = `Não foi possível guardar o rascunho: ${error.message}`;
  }
}));
loadBuiltinBase().then(loadSavedVariants).then(syncFolderVariants).then(syncNamedCombinations).then(restoreStudioDraft);
setInterval(syncFolderVariants, 5000);
setInterval(syncNamedCombinations, 5000);

window.addEventListener("beforeunload", () => {
  for (const slot of slots) {
    for (const variant of slot.variants) {
      if (!variant.isBuiltin && variant.url.startsWith("blob:")) URL.revokeObjectURL(variant.url);
    }
  }
});
