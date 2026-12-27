const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const CharacterCatalog = require("../character-catalog");
const characterData = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "Imagens", "personagens-jogo", "dados.json"), "utf8"));

const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
function section(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert(first >= 0 && last > first, `Trecho não encontrado: ${start}`);
  return source.slice(first, last);
}
const message = "Saldo insuficiente. Acerte mais perguntas para ganhar mais talentos!";
const messageCode = section("function showInsufficientBalance(", "function unlockMode(");
const pricingCode = section("function formatTalents(", "function modeOptionsMarkup()");
const customizationCostCode = section("const characterCustomizationCost =", "const questionLevelCounts");
const librarySource = fs.readFileSync(path.join(__dirname, "..", "library.js"), "utf8");
const bookAccessCode = librarySource.slice(librarySource.indexOf("function bookSectionUnlocked("), librarySource.indexOf("const paintings"));
const modes = [
  "PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR","GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"
].map(value => ({ value, books:[] }));

test("compra de livro respeita preço por capítulo e saldo disponível", () => {
  for (const balance of [49.99, 50]) {
    const alert = { hidden:true };
    const productButton = {
      dataset:{ product:"book" },
      addEventListener(_event, handler) { this.click = handler; },
      closest() { return { querySelector:() => alert }; }
    };
    const data = { books:[], paintings:[] };
    const state = { wallet:balance, inventory:{}, profile:{}, unlockedModes:["PENTATEUCH"] };
    const app = { innerHTML:"" };
    let saved = false;
    const context = vm.createContext({
      state, app, modes:[{ value:"PENTATEUCH", name:"Pentateuco", books:["Livro"] }],
      characterCatalogState:{ data:null, error:"" },
      bibleBooks:[{ id:"book", name:"Livro", section:"Pentateuco", chapters:50, price:50 }], paintings:[],
      getLibraryData:() => data,
      saveLibraryData() { saved = true; },
      escapeHtml:value => value,
      gameStorage:{ setItem() {} },
      topNavMarkup:() => "", bindTopNav() {},
      document:{
        querySelector(selector) {
          if (selector === ".shop-modal") return { parentElement:{ classList:{ add() {} } } };
          return { addEventListener() {} };
        },
        querySelectorAll(selector) { return selector === ".shop-buy" ? [productButton] : []; }
      }
    });
    vm.runInContext(bookAccessCode + pricingCode + messageCode + section("function openShop(", "function getPlayerAttemptKey()"), context);
    context.openShop("books");
    assert.match(app.innerHTML, /50,00/);
    if (balance < 50) assert.match(app.innerHTML, /data-product="book"\s*>/);
    productButton.click();
    assert.equal(state.wallet, balance < 50 ? 49.99 : 0);
    assert.equal(saved, balance >= 50);
    assert.equal(data.books.length, balance >= 50 ? 1 : 0);
    if (balance < 50) {
      assert.equal(alert.hidden, false);
      assert.equal(alert.textContent, message);
    }
  }
});

test("livro bloqueado não pode ser comprado até desbloquear sua seção", () => {
  const alert = { hidden:true };
  const productButton = {
    dataset:{ product:"book" },
    addEventListener(_event, handler) { this.click = handler; },
    closest() { return { querySelector:() => alert }; }
  };
  const data = { books:[], paintings:[] };
  const state = { wallet:25, inventory:{}, profile:{}, unlockedModes:["PENTATEUCH"] };
  const app = { innerHTML:"" };
  const context = vm.createContext({
    state, app, modes:[{ value:"HISTORY", name:"Livros Históricos", books:["Josué"] }],
    characterCatalogState:{ data:null, error:"" },
    bibleBooks:[{ id:"book", name:"Josué", section:"Livros Históricos", chapters:24, price:24 }], paintings:[],
    getLibraryData:() => data, saveLibraryData() {}, escapeHtml:value => value,
    gameStorage:{ setItem() {} }, topNavMarkup:() => "", bindTopNav() {},
    document:{
      querySelector(selector) {
        if (selector === ".shop-modal") return { parentElement:{ classList:{ add() {} } } };
        return { addEventListener() {} };
      },
      querySelectorAll:selector => selector === ".shop-buy" ? [productButton] : []
    }
  });
  vm.runInContext(bookAccessCode + pricingCode + messageCode + section("function openShop(", "function getPlayerAttemptKey()"), context);
  context.openShop("books");
  assert.match(app.innerHTML, /data-product="book" disabled>♛ 24,00 · Seção bloqueada/);
  productButton.click();
  assert.equal(state.wallet, 25);
  assert.equal(data.books.length, 0);
  assert.equal(alert.hidden, false);
  assert.match(alert.textContent, /Desbloqueie Livros Históricos/);
  state.unlockedModes.push("HISTORY");
  productButton.click();
  assert.equal(state.wallet, 1);
  assert.deepEqual(data.books, ["book"]);
});

test("livro comprado permanece guardado, mas só pode ser lido após desbloquear a seção", async () => {
  const book = { id:"book", name:"Josué", section:"Livros Históricos", chapters:24 };
  const state = { unlockedModes:["PENTATEUCH"] };
  const data = { books:["book"] };
  const handlers = {};
  const nodes = {};
  const content = {
    isConnected:true,
    style:{ setProperty(name, value) { this[name] = value; } },
    setAttribute(name, value) { this[name] = value; }
  };
  const reader = {
    isDark:false,
    classList:{ toggle() { reader.isDark = !reader.isDark; return reader.isDark; } }
  };
  const app = { innerHTML:"" };
  let modalMarkup;
  let bindCount = 0;
  let libraryReturns = 0;
  let requestedPath;
  let requests = 0;
  const markdown = `---
titulo: "Josué"
livro: "Josué"
ordem: 1
capitulos: 24
idioma: "pt-BR"
versao_biblica: "Nova Almeida Atualizada"
---
# Josué
## Introdução

Parágrafo **em destaque**.

## Informações importantes

### Capítulo 1

Texto <script>não executável</script>.`;
  const context = vm.createContext({
    state, modes:[{ value:"HISTORY", name:"Livros Históricos", books:["Josué"] }],
    bibleBooks:[book], getLibraryData:() => data,
    escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, character => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
      })[character]);
    },
    app, topNavMarkup:() => '<nav class="top-nav"></nav>',
    bindTopNav() { bindCount++; },
    showModal(value) { modalMarkup = value; }, closeModal() {},
    renderLibrary() { libraryReturns++; },
    document:{
      querySelector(selector) {
        if (selector === "#ebookContent") return content;
        if (selector === "#ebookReader") return reader;
        return nodes[selector] ||= {
          addEventListener(_event, handler) { handlers[selector] = handler; },
          setAttribute(name, value) { this[name] = value; },
          textContent:""
        };
      }
    },
    async fetch(path) {
      requestedPath = path;
      requests++;
      return { ok:true, async text() { return markdown; } };
    }
  });
  vm.runInContext(bookAccessCode + librarySource.slice(librarySource.indexOf("async function openStudyBook(")), context);
  await context.openStudyBook("book");
  assert.match(modalMarkup, /Seção bloqueada/);
  assert.equal(requests, 0);
  assert.deepEqual(data.books, ["book"]);
  state.unlockedModes.push("HISTORY");
  await context.openStudyBook("book");
  assert.equal(state.screen, "ebook");
  assert.match(app.innerHTML, /<nav class="top-nav"><\/nav>/);
  assert.match(app.innerHTML, /ebookFontIncrease/);
  assert.doesNotMatch(app.innerHTML, /modal-backdrop/);
  assert.equal(requestedPath, "ebooks/01-josue.md");
  assert.match(content.innerHTML, /<h2>Introdução<\/h2>/);
  assert.match(content.innerHTML, /<strong>em destaque<\/strong>/);
  assert.match(content.innerHTML, /&lt;script&gt;não executável&lt;\/script&gt;/);
  assert.equal(nodes["#ebookTitle"].textContent, "Josué");
  assert.equal(content["aria-busy"], "false");
  assert.equal(requests, 1);
  assert.equal(bindCount, 1);
  handlers["#ebookFontIncrease"]();
  assert.equal(nodes["#ebookFontSize"].textContent, "20 px");
  assert.equal(content.style["--ebook-font-size"], "20px");
  handlers["#ebookThemeToggle"]();
  assert.equal(reader.isDark, true);
  assert.equal(nodes["#ebookThemeToggle"].textContent, "Modo claro");
  assert.equal(nodes["#ebookThemeToggle"]["aria-pressed"], "true");
  handlers["#ebookThemeToggle"]();
  assert.equal(reader.isDark, false);
  assert.equal(nodes["#ebookThemeToggle"].textContent, "Modo escuro");
  handlers["#ebookBack"]();
  assert.equal(libraryReturns, 1);
});

test("desbloqueio informa saldo insuficiente e aceita o saldo exato", () => {
  for (const balance of [49.99, 50]) {
    const alert = { hidden:true };
    const buttons = {};
    const state = { wallet:balance, unlockedModes:["PENTATEUCH"] };
    let closed = false;
    const context = vm.createContext({
      state, modes, showModal() {}, closeModal() { closed = true; },
      updateAggregateModes() {}, renderLobby() {}, gameStorage:{ setItem() {} },
      document:{
        querySelector(selector) {
          if (selector === "#unlockBalanceMessage") return alert;
          return buttons[selector] ||= { addEventListener(_event, handler) { this.click = handler; } };
        }
      }
    });
    vm.runInContext(pricingCode + section("function showInsufficientBalance(", "function ensurePlayerThenStart()"), context);
    context.unlockMode("HISTORY");
    buttons["#confirmUnlock"].click();
    assert.equal(closed, balance >= 50);
    assert.equal(state.wallet, balance >= 50 ? 0 : 49.99);
    assert.equal(state.unlockedModes.length, balance >= 50 ? 2 : 1);
    if (balance < 50) {
      assert.equal(alert.textContent, message);
      assert.equal(alert.hidden, false);
    }
  }
});

test("preços de seção progridem por compra e preservam centavos", () => {
  const state = { wallet:86.5, unlockedModes:["PENTATEUCH","HISTORY","POETRY","MAJOR","AT"] };
  const buttons = {};
  const context = vm.createContext({
    state, modes, showModal() {}, closeModal() {}, updateAggregateModes() {}, renderLobby() {},
    gameStorage:{ setItem() {} },
    document:{ querySelector:selector => buttons[selector] ||= { addEventListener(_event, handler) { this.click = handler; } } }
  });
  vm.runInContext(pricingCode + section("function showInsufficientBalance(", "function ensurePlayerThenStart()"), context);
  assert.equal(context.nextSectionPrice(), 86.4);
  assert.equal(context.formatTalents(context.nextSectionPrice()), "86,40");
  context.unlockMode("MINOR");
  buttons["#confirmUnlock"].click();
  assert.equal(state.wallet, 0.1);
  assert.equal(context.nextSectionPrice(), 103.68);
});

test("desbloqueio na nuvem aguarda o servidor e repete a mesma operação após falha", async () => {
  const alert = { hidden:true };
  const buttons = {};
  const state = { wallet:50, unlockedModes:["PENTATEUCH"], screen:"modeSelection" };
  const calls = [];
  const context = vm.createContext({
    state, modes, crypto:{ randomUUID:() => "operação" }, console:{ error() {} },
    cloud:{ enabled:true, async purchaseSection(...args) {
      calls.push(args);
      if (calls.length === 1) throw new Error("rede indisponível");
    } },
    async refreshCloudEconomy() { state.wallet = 0; state.unlockedModes.push("HISTORY"); },
    showModal() {}, closeModal() {}, renderModeSelection() {}, renderLobby() {},
    document:{ querySelector:selector => selector === "#unlockBalanceMessage" ? alert :
      (buttons[selector] ||= { disabled:false, addEventListener(_event, handler) { this.click = handler; } }) }
  });
  vm.runInContext(pricingCode + section("function showInsufficientBalance(", "function ensurePlayerThenStart()"), context);
  context.unlockMode("HISTORY");
  await buttons["#confirmUnlock"].click({ currentTarget:buttons["#confirmUnlock"] });
  assert.equal(state.wallet, 50);
  assert.match(alert.textContent, /rede indisponível/);
  await buttons["#confirmUnlock"].click({ currentTarget:buttons["#confirmUnlock"] });
  assert.deepEqual(calls, [["HISTORY", "operação", 5000], ["HISTORY", "operação", 5000]]);
  assert.equal(state.wallet, 0);
  assert.deepEqual(state.unlockedModes, ["PENTATEUCH", "HISTORY"]);
});

test("preços dos 66 livros correspondem ao número de capítulos", () => {
  const context = vm.createContext({ cryptoId:name => name });
  const books = vm.runInContext(librarySource.slice(0, librarySource.indexOf("const paintings")) + "bibleBooks", context);
  assert.equal(books.length, 66);
  assert.equal(new Set(books.map(book => book.id)).size, 66);
  assert.deepEqual(Array.from(books.slice(0, 5), book => book.price), [50,40,27,36,34]);
  assert.equal(books[0].name, "Gênesis");
  assert.equal(books[5].name, "Josué");
  assert.equal(books.find(book => book.name === "Salmos").price, 150);
  assert.equal(books.find(book => book.name === "Judas").price, 1);
  assert.ok(books.every(book => book.price === book.chapters));
});

test("customizar pele, cabelo e olhos custa 20 por opção, mas trocar conjunto comprado não cobra de novo", () => {
  for (const { balance, changes } of [
    { balance:0, changes:0 }, { balance:19, changes:1 }, { balance:20, changes:1 },
    { balance:39, changes:2 }, { balance:40, changes:2 },
    { balance:59, changes:3 }, { balance:60, changes:3 }
  ]) {
    const alert = { hidden:true };
    const buttons = {};
    const original = {
      sex:"male",
      character:CharacterCatalog.defaultOptions(characterData, "male")
    };
    const pending = structuredClone(original);
    if (changes >= 1) pending.character.skin = "negra";
    if (changes === 2) pending.character.hairStyleId = characterData.cabelos.find(item =>
      item.genero === "masculino" && item.estilo_id !== pending.character.hairStyleId).estilo_id;
    if (changes === 3) {
      pending.character.hairStyleId = characterData.cabelos.find(item =>
        item.genero === "masculino" && item.estilo_id !== pending.character.hairStyleId).estilo_id;
      pending.character.eyeColor = CharacterCatalog.eyeColorId(characterData.paleta_olhos.find(item => item.slug === "verde"));
    }
    if (changes === 0) pending.character.outfitId = "masc-conjunto-02";
    const state = {
      wallet:balance, characterEditMode:"edit",
      profile:structuredClone(original),
      characterOriginalProfile:original,
      characterPendingProfile:pending,
      inventory:{ characterOutfits:["masc-conjunto-02"] }
    };
    let saved = false;
    const context = vm.createContext({
      state, structuredClone, CharacterCatalog,
      characterCatalogState:{ data:characterData, error:"" },
      gameStorage:{ setItem() { saved = true; } }, renderLobby() {},
      document:{
        querySelectorAll:() => [],
        querySelector(selector) {
          if (selector === "#characterBalanceMessage") return alert;
          if (selector === ".character-panel") return { classList:{ add() {} } };
          return buttons[selector] ||= { addEventListener(_event, handler) { this.click = handler; } };
        }
      }
    });

    vm.runInContext(customizationCostCode + messageCode + section("function bindCharacterCustomizer()", "function refreshCharacterPreview()"), context);
    context.bindCharacterCustomizer();
    buttons["#characterReady"].click();
    if (balance < changes * 20) {
      assert.equal(alert.textContent, message);
      assert.equal(alert.hidden, false);
    }
    assert.equal(state.wallet, balance < changes * 20 ? balance : 0);
    assert.equal(saved, balance >= changes * 20);
  }
});

test("a loja cobra o preço da categoria e registra a posse do conjunto", async () => {
  const outfit = characterData.conjuntos.find(item => item.categoria === "tempos-biblicos" && item.genero === "masculino");
  const state = {
    screen:"lobby", wallet:150, profile:{ sex:"male" }, inventory:{ characterOutfits:[] }
  };
  const app = { innerHTML:"" };
  const productButton = {
    dataset:{ product:outfit.id },
    addEventListener(_event, handler) { this.click = handler; },
    closest() { return { querySelector:() => ({ hidden:true }) }; }
  };
  const stored = {};
  const context = vm.createContext({
    state, app, CharacterCatalog, characterCatalogState:{ data:characterData, error:"" },
    bibleBooks:[], getLibraryData:() => ({ books:[] }),
    saveLibraryData() {}, escapeHtml:value => String(value),
    formatTalents:value => Number(value).toFixed(2).replace(".", ","),
    bookSectionUnlocked:() => true, avatarMarkup:() => '<div class="svg-avatar"></div>',
    topNavMarkup:() => "", bindTopNav() {},
    gameStorage:{ setItem(key, value) { stored[key] = String(value); } },
    document:{
      querySelector:() => null,
      querySelectorAll(selector) {
        if (selector === ".shop-buy") return [productButton];
        return [];
      }
    }
  });
  vm.runInContext(pricingCode + messageCode + section("function openShop(", "function getPlayerStorageKey("), context);
  context.openShop("character", "tempos-biblicos");
  assert.match(app.innerHTML, new RegExp(`data-product="${outfit.id}"`));
  assert.match(app.innerHTML, /150,00/);
  assert(app.innerHTML.includes(`<strong>${outfit.nome}</strong>`));
  assert.match(app.innerHTML, /Tempos Bíblicos · Masculino/);
  assert.match(app.innerHTML, /data-shop-tab="character">Roupas/);
  assert.match(app.innerHTML, /data-shop-tab="books">Livros/);
  assert.match(app.innerHTML, /data-shop-tab="purchases">Minhas Compras/);
  assert.equal([...app.innerHTML.matchAll(/data-shop-tab=/g)].length, 3);
  assert.doesNotMatch(app.innerHTML, /undefined|Quadros|Loja de talentos/);
  await productButton.click();
  assert.equal(state.wallet, 0);
  assert.deepEqual(state.inventory.characterOutfits, [outfit.id]);
  assert.equal(JSON.parse(stored.biblia_inventory).characterOutfits[0], outfit.id);
});

test("roupas gerais custam 20 talentos e aparecem em Minhas Compras após adquiridas", async () => {
  const outfit = characterData.conjuntos.find(item =>
    item.categoria === "estilo-geral" && item.genero === "masculino" && item.id !== "masc-conjunto-01");
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  const state = { screen:"lobby", wallet:20, profile, inventory:{ characterOutfits:[] } };
  const app = { innerHTML:"" };
  const productButton = {
    dataset:{ product:outfit.id },
    addEventListener(_event, handler) { this.click = handler; },
    closest() { return { querySelector:() => ({ hidden:true }) }; }
  };
  const stored = {};
  let displayedProfile;
  const context = vm.createContext({
    state, app, CharacterCatalog, structuredClone, characterCatalogState:{ data:characterData, error:"" },
    bibleBooks:[], getLibraryData:() => ({ books:[] }), saveLibraryData() {},
    escapeHtml:value => String(value),
    formatTalents:value => Number(value).toFixed(2).replace(".", ","),
    avatarMarkup(_emotion, compact, avatarProfile) {
      if (!compact) displayedProfile = avatarProfile;
      return '<div class="svg-avatar"></div>';
    },
    topNavMarkup:() => "", bindTopNav() {},
    gameStorage:{ setItem(key, value) { stored[key] = String(value); } },
    document:{
      querySelector:() => null,
      querySelectorAll(selector) {
        return selector === ".shop-buy" ? [productButton] : [];
      }
    }
  });
  vm.runInContext(pricingCode + messageCode + section("function openShop(", "function getPlayerStorageKey("), context);

  context.openShop("character", "estilo-geral");
  assert.match(app.innerHTML, new RegExp(`data-product="${outfit.id}"`));
  assert.match(app.innerHTML, /Comprar · ♛ 20,00/);
  await productButton.click();
  assert.equal(state.wallet, 0);
  assert.deepEqual(state.inventory.characterOutfits, [outfit.id]);
  assert.equal(JSON.parse(stored.biblia_inventory).characterOutfits[0], outfit.id);
  assert.match(app.innerHTML, />Usar<\/button>/);
  assert.match(app.innerHTML, /class="shop-purchased-label">COMPRADO<\/strong>/);
  await productButton.click();
  assert.equal(state.profile.character.outfitId, outfit.id);
  assert.equal(state.shopTab, "purchases");
  assert.equal(displayedProfile.character.outfitId, outfit.id);
  assert.match(app.innerHTML, /class="shop-purchases-layout"/);

  context.openShop("character", "estilo-geral", "feminino");
  const femaleOutfit = characterData.conjuntos.find(item =>
    item.categoria === "estilo-geral" && item.genero === "feminino");
  assert.match(app.innerHTML, new RegExp(`data-product="${femaleOutfit.id}"`));
  assert.match(app.innerHTML, /data-shop-gender="feminino"/);

  context.openShop("purchases");
  assert.match(app.innerHTML, /class="shop-purchases-layout"/);
  assert.match(app.innerHTML, /class="character-preview"/);
  assert.match(app.innerHTML, new RegExp(`<strong>${outfit.nome}</strong>`));
  assert.doesNotMatch(app.innerHTML, /COMPRADO/);
  assert.match(app.innerHTML, new RegExp(`class="shop-buy owned in-use" data-product="${outfit.id}" disabled>Usar</button>`));
  assert.match(app.innerHTML, /Masculino/);
});

test("livros adquiridos mostram COMPRADO e o botão LER abre o leitor", async () => {
  const book = { id:"book", name:"Êxodo", section:"Pentateuco", chapters:40, price:40 };
  const state = {
    screen:"lobby", wallet:0, profile:{ sex:"male" }, inventory:{ characterOutfits:[] },
    unlockedModes:["PENTATEUCH"]
  };
  const app = { innerHTML:"" };
  let openedBook;
  const productButton = {
    dataset:{ product:book.id },
    addEventListener(_event, handler) { this.click = handler; }
  };
  const context = vm.createContext({
    state, app, bibleBooks:[book], modes:[{ value:"PENTATEUCH", name:"Pentateuco", books:["Êxodo"] }],
    characterCatalogState:{ data:null, error:"" }, getLibraryData:() => ({ books:[book.id] }),
    bookSectionUnlocked:() => true, openStudyBook:async id => { openedBook = id; },
    escapeHtml:value => String(value), formatTalents:value => Number(value).toFixed(2).replace(".", ","),
    topNavMarkup:() => "", bindTopNav() {},
    document:{
      querySelector:() => null,
      querySelectorAll(selector) { return selector === ".shop-buy" ? [productButton] : []; }
    }
  });
  vm.runInContext(bookAccessCode + pricingCode + messageCode +
    section("function openShop(", "function getPlayerStorageKey("), context);
  context.openShop("books");
  assert.match(app.innerHTML, /class="shop-purchased-label">COMPRADO<\/strong>/);
  assert.doesNotMatch(app.innerHTML, /40 capítulos/);
  assert.match(app.innerHTML, />LER<\/button>/);
  await productButton.click();
  assert.equal(openedBook, book.id);
});

test("usar roupa adquirida salva o perfil pela nuvem sem cobrar e abre Minhas Compras", async () => {
  const outfit = characterData.conjuntos.find(item =>
    item.categoria === "estilo-geral" && item.genero === "masculino" && item.id !== "masc-conjunto-01");
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  const state = {
    screen:"shop", wallet:50, profile, characterRevision:4,
    inventory:{ characterOutfits:[outfit.id] }
  };
  const app = { innerHTML:"" };
  const productButton = {
    dataset:{ product:outfit.id },
    addEventListener(_event, handler) { this.click = handler; }
  };
  const calls = [];
  const shop = { inert:false, isConnected:true };
  const nav = { inert:false };
  const context = vm.createContext({
    state, app, CharacterCatalog, structuredClone, characterCatalogState:{ data:characterData, error:"" },
    bibleBooks:[], getLibraryData:() => ({ books:[] }), avatarMarkup:() => '<div class="svg-avatar"></div>',
    escapeHtml:value => String(value), formatTalents:value => Number(value).toFixed(2).replace(".", ","),
    cloud:{ enabled:true, async saveCharacter(...args) { calls.push(args); } },
    async refreshCloudEconomy() { state.profile = calls[0][2]; state.characterRevision++; },
    crypto:{ randomUUID:() => "use-operation" },
    topNavMarkup:() => "", bindTopNav() {},
    document:{
      querySelector(selector) {
        if (selector === ".shop-modal") return shop;
        if (selector === ".top-nav") return nav;
        return null;
      },
      querySelectorAll(selector) { return selector === ".shop-buy" ? [productButton] : []; }
    }
  });
  vm.runInContext(pricingCode + messageCode + section("function openShop(", "function getPlayerStorageKey("), context);
  context.openShop("character", "estilo-geral");
  await productButton.click();

  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "use-operation");
  assert.equal(calls[0][1], 4);
  assert.equal(calls[0][3], 0);
  assert.equal(state.profile.character.outfitId, outfit.id);
  assert.equal(state.shopTab, "purchases");
  assert.equal(shop.inert, false);
  assert.equal(nav.inert, false);
});

test("a primeira personalização gratuita registra a roupa geral escolhida como adquirida", async () => {
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  const state = {
    screen:"lobby", characterEditing:true, characterEditMode:"initial",
    profileFirstCustomizationUsed:false, characterPendingProfile:profile,
    characterOriginalProfile:{ sex:"male" }, inventory:{ characterOutfits:[] }
  };
  const buttons = {};
  const stored = {};
  const context = vm.createContext({
    state, CharacterCatalog, structuredClone, characterCatalogState:{ data:characterData },
    gameStorage:{ setItem(key, value) { stored[key] = String(value); } },
    renderLobby() {},
    document:{
      querySelector(selector) {
        return buttons[selector] ||= { addEventListener(_event, handler) { this.click = handler; } };
      }
    }
  });
  vm.runInContext(
    section("function bindCharacterCustomizer()", "function refreshCharacterPreview()"),
    context
  );
  context.bindCharacterCustomizer();
  await buttons["#characterReady"].click();

  assert.deepEqual(state.inventory.characterOutfits, [profile.character.outfitId]);
  assert.equal(JSON.parse(stored.biblia_inventory).characterOutfits[0], profile.character.outfitId);
  assert.equal(state.profileFirstCustomizationUsed, true);
});
