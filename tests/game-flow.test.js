const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const CharacterCatalog = require("../character-catalog");
const characterCatalogData = CharacterCatalog.validateCatalog(JSON.parse(
  fs.readFileSync(path.join(__dirname, "..", "Imagens", "personagens-jogo", "dados.json"), "utf8")
));

const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const stylesSource = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
const section = (start, end) => {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert(first >= 0 && last > first, `Trecho não encontrado: ${start}`);
  return source.slice(first, last);
};
const valuesCode = section("function currentQuestionValues()", "function renderGame()");
const eliminationWeightsCode = section("const eliminationWeights = [", "let questions = [");
const announcementCode = section("const questionLevelNames =", "// Pesos para eliminar");
const hintProfileCode = section("const femaleHintCharacters = new Set([", "function refreshSvgAvatars()");
const prizes = vm.runInNewContext(section("const prizes = ", "const questionLevelCounts") + "prizes");
const modes = vm.runInNewContext(section("const modes = [", "const defaultDistrictUnits") + "modes");
const librarySource = fs.readFileSync(path.join(__dirname, "..", "library.js"), "utf8");
const bibleBooks = vm.runInNewContext(
  section("function cryptoId(text)", "function resetPreviousEconomy()") +
  librarySource.slice(0, librarySource.indexOf("const paintings")) + "bibleBooks"
);
const bookAccessCode = librarySource.slice(librarySource.indexOf("function bookSectionUnlocked("), librarySource.indexOf("const paintings"));

test("cada livro possui ícone e variação própria dentro da paleta da seção", () => {
  const appearanceCode = librarySource.slice(
    librarySource.indexOf("const bookSections ="),
    librarySource.indexOf("function bookSectionUnlocked(")
  );
  const context = vm.createContext({ cryptoId:name => name });
  vm.runInContext(`${appearanceCode}; icons = bookIcons; appearances = bibleBooks.map(bookAppearance);`, context);
  assert.equal(Object.keys(context.icons).length, 66);
  assert.equal(new Set(context.appearances.map(item => item.style)).size, 66);
  assert(context.appearances.every(item => item.icon && item.style.includes("--book-one:hsl(")));
});

test("importa campos, resposta e dicas dos arquivos do banco", async () => {
  const modesCode = section("const modes = [", "const questionBankFiles = [");
  const questionCode = section("function normalizeQuestionRecord(", "function questionMatchesMode(");
  const context = vm.createContext({
    modes:vm.runInNewContext(`${modesCode}\nmodes`),
    questionBankFiles:[
      "secao-1-pentateuco.json","secao-2-livros-historicos.json","secao-3-livros-poeticos.json",
      "secao-4-profetas-maiores.json","secao-5-profetas-menores.json","secao-6-evangelhos-e-atos.json",
      "secao-7-cartas-paulinas.json","secao-8-cartas-gerais.json","secao-9-apocalipse.json"
    ],
    questionSectionModes:["PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR","GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"],
    questionBookAliases:{},
    loadedQuestionSections:new Map(),
    questionSectionLoads:new Map(),
    questions:[],
    fetch:async url => ({
      ok:true,
      async json() {
        assert.equal(url, "banco-perguntas/secao-1-pentateuco.json");
        return [{
          id:"gen-c0001", testamento:1, secao:1, secao_nome:"Pentateuco", livro:"Gênesis",
          dificuldade:4, dificuldade_nome:"Salomão", rodada:2,
          tipo_correlacao:"versiculos", tema:null,
          pergunta:"Qual alternativa está certa?",
          opcoes:{ A:"Errada", B:"Certa", C:"Outra errada", D:"Mais uma errada" },
          resposta:"B", referencia:"Gênesis 1.1", explicacao:"A explicação bíblica.",
          dicas:{
            certa:{ personagem:"Abraão", letra:"B" },
            errada:{ personagem:"Ester", letra:"D" }
          }
        }];
      }
    })
  });
  vm.runInContext(questionCode, context);
  assert.deepEqual(JSON.parse(JSON.stringify(context.questionSectionsForMode({ value:"PENTATEUCH" }))), [1]);
  assert.deepEqual(JSON.parse(JSON.stringify(context.questionSectionsForMode({ value:"AT" }))), [1,2,3,4,5]);
  assert.deepEqual(JSON.parse(JSON.stringify(context.questionSectionsForMode({ value:"NT" }))), [6,7,8,9]);
  assert.deepEqual(JSON.parse(JSON.stringify(context.questionSectionsForMode({ value:"ALL" }))), [1,2,3,4,5,6,7,8,9]);
  await context.loadQuestionBank({ value:"PENTATEUCH" });
  const imported = JSON.parse(JSON.stringify(context.questions[0]));
  assert.equal(imported.id, "gen-c0001");
  assert.equal(imported.text, "Qual alternativa está certa?");
  assert.deepEqual(imported.options, ["Errada","Certa","Outra errada","Mais uma errada"]);
  assert.equal(imported.correct, "B");
  assert.equal(imported.testament, "AT");
  assert.equal(imported.section, 1);
  assert.equal(imported.sectionName, "Pentateuco");
  assert.equal(imported.difficultyName, "Salomão");
  assert.equal(imported.book, "Gênesis");
  assert.equal(imported.reference, "Gênesis 1.1");
  assert.equal(imported.explanation, "A explicação bíblica.");
  assert.equal(imported.round, 2);
  assert.equal(imported.correlationType, "versiculos");
  assert.deepEqual(imported.hints, {
    correct:{ name:"Abraão", answer:"B" },
    incorrect:{ name:"Ester", answer:"D" }
  });
});

test("embaralhar alternativas atualiza também as letras das dicas", () => {
  const context = vm.createContext({});
  vm.runInContext(section("function shuffleQuestionOptions(", "async function startGame("), context);
  const question = {
    options:["Resposta errada","Resposta certa","Outra errada","Mais uma errada"],
    correct:"B",
    hints:{
      correct:{ name:"Dica certa", answer:"B" },
      incorrect:{ name:"Dica errada", answer:"D" }
    }
  };
  const shuffled = context.shuffleQuestionOptions(question);
  const letterAt = text => "ABCD"[shuffled.options.indexOf(text)];
  assert.equal(shuffled.correct, letterAt("Resposta certa"));
  assert.equal(shuffled.hints.correct.answer, letterAt("Resposta certa"));
  assert.equal(shuffled.hints.incorrect.answer, letterAt("Mais uma errada"));
  assert.notEqual(shuffled.hints.correct.answer, shuffled.hints.incorrect.answer);
});

test("nova rodada usa seleção na faixa inicial e confirmação de resposta compacta", () => {
  assert.match(source, /Nova Rodada/);
  assert.match(source, /Selecione o modo/);
  assert.match(source, /id="roundSetup"[^>]*hidden/);
  assert.match(source, /id="roundMode" aria-labelledby="roundSetupTitle"/);
  assert.doesNotMatch(source, />Modo da partida<\/label>/);
  assert.match(source, /id="confirmMode"[^>]*>Iniciar/);
  assert.match(source, /title:"Confirma\?"/);
  assert.match(source, /cancelId:"cancelConfirm",[\s\S]*cancelText:"Não"/);
  assert.match(source, /confirmId:"answerNow",[\s\S]*confirmText:"Sim"/);
  assert.match(source, /class="round-setup-actions">[\s\S]*id="confirmMode"[^>]*>Iniciar<\/button>[\s\S]*id="cancelModeSelection"[^>]*>Cancelar/);
  assert.doesNotMatch(source, />Iniciar →<\/button>/);
  assert.doesNotMatch(source, /id="questionTimer"/);
  assert.doesNotMatch(source, /<span class="play-icon">/);
  assert.match(source, /id="questionBottomTimer"/);
  assert.match(source, /<small>Pulo \$\{index \+ 1\}<\/small>/);
  assert.doesNotMatch(source, /<small>Tempo<\/small>/);
  assert.doesNotMatch(source, /Compartilhar resultado/);
  assert.match(stylesSource, /\.round-setup-controls \{ width:min\(48%,360px\); display:grid; grid-template-columns:minmax\(0,1fr\)/);
  assert.match(stylesSource, /\.round-setup-actions \{ width:min\(100%,260px\); display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(stylesSource, /\.round-confirm, \.round-cancel \{[\s\S]*border-radius:12px/);
  assert.match(stylesSource, /\.round-confirm \{[^}]*background:#00A8E8/);
  assert.match(stylesSource, /\.round-cancel \{[^}]*background:#F1F4F8/);
  assert.match(stylesSource, /\.quiz-side-panel \.confirm-button \{[\s\S]*background:linear-gradient\(180deg,#42C6F2/);
  assert.match(stylesSource, /\.quiz-side-panel \.stop-button \{[\s\S]*background:#FCE4E4!important/);
  assert.match(stylesSource, /@media \(hover:hover\) and \(pointer:fine\) \{[\s\S]*\.quiz-side-panel \.stop-button:hover:not\(:disabled\)[\s\S]*background:#F8CACA!important/);
  assert.match(stylesSource, /\.quiz-side-panel \.decision button \{[^}]*height:var\(--decision-height\)/);
  assert.match(stylesSource, /\.answer-confirmation-actions \{[^}]*width:calc\(100% \+ 28px\)/);
  assert.match(stylesSource, /\.answer-confirmation-actions button \{[^}]*width:calc\(\(100% - 16px\)\/3\);[^}]*height:var\(--decision-height\)/);
  assert.match(stylesSource, /\.quiz-app\.answer-confirming \.confirm-button \{[\s\S]*opacity:\.35!important/);
  assert.match(stylesSource, /\.quiz-side-panel \.lifelines \{[\s\S]*grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(stylesSource, /\.elimination-draw \{[^}]*position:absolute; z-index:2; inset:0 0 auto;[^}]*height:var\(--lifeline-height\)/);
  assert.match(stylesSource, /\.quiz-side-panel #hintLifeline \{ grid-column:2 \/ span 2; grid-row:2; \}/);
  assert.match(stylesSource, /\.quiz-side-panel #eliminateLifeline \{ grid-column:4 \/ span 2; grid-row:2; \}/);
  assert.match(stylesSource, /\.hero-banner \{[\s\S]*url\("Imagens\/Fundo-Uniaene-1\.svg"\)/);
  const quizAppStyle = stylesSource.match(/\.quiz-app \{[^}]*\}/)[0];
  assert.match(quizAppStyle, /linear-gradient\(180deg,#112B4A 0,#112B4A var\(--quiz-header-height\),#F3F4F6 var\(--quiz-header-height\),#F3F4F6 100%\)/);
  assert.doesNotMatch(quizAppStyle, /Fundo-Uniaene-1\.svg/);
  assert.match(stylesSource, /\.quiz-side-character \{[^}]*url\("Imagens\/Fundo-Uniaene-1\.svg"\)/);
  assert.match(stylesSource, /\.quiz-side-character \{[\s\S]*linear-gradient\(90deg, rgba\(8,24,45,\.96\)/);
  assert.match(stylesSource, /\.quiz-side-character:before \{[^}]*z-index:0;[^}]*background:radial-gradient/);
  assert.match(stylesSource, /\.quiz-side-character > \.svg-avatar \{ position:absolute; inset:0; z-index:1; \}/);
  assert.equal(fs.existsSync(path.join(__dirname, "..", "Imagens", "Fundo-Uniaene-1.svg")), true);
  assert.match(source, /<p>Em busca do povo da Bíblia\.<\/p>/);
  assert.match(stylesSource, /\.quiz-lifeline-area > \.answer-confirmation \{ grid-area:1 \/ 1; \}/);
  assert.match(stylesSource, /\.answer-confirmation #answerNow \{[^}]*background:#FFE082/);
  assert.match(stylesSource, /\.answer-confirmation #cancelStop \{[^}]*background:#F8DADA/);
  assert.match(stylesSource, /\.answer-confirmation #stopNow \{[^}]*background:#D7F2FB/);
  assert.match(stylesSource, /\.lobby-character \{[\s\S]*height:100%; z-index:7/);
});

test("cadastro filtra União, Campo, Distrito e Igreja em sequência", () => {
  assert.match(source, /const accountOrganizationHierarchy = \[\]/);
  assert.match(source, /if \(!account\) bindAccountOrganizationFilters\(accountOrganizationHierarchy\)/);
  const organizationFieldsStart = source.indexOf('<div class="account-org-fields">');
  const organizationSelectOrder = ["accountUnion","accountField","accountDistrict","accountChurch"]
    .map(id => source.indexOf(`id="${id}"`, organizationFieldsStart));
  assert(organizationSelectOrder.every((position, index) => position >= 0 && (!index || position > organizationSelectOrder[index - 1])));
  assert.match(fs.readFileSync(path.join(__dirname, "..", "cloud-account.js"), "utf8"), /organizations:readAccountOrganizations\(\)/);
  const hierarchy = [
    { name:"União A", fields:[
      { name:"Campo A", districts:[{ name:"Distrito A", churches:[{ name:"Igreja A" }] }] },
      { name:"Campo B", districts:[{ name:"Distrito B", churches:[{ name:"Igreja B" }] }] }
    ] },
    { name:"União B", fields:[
      { name:"Campo C", districts:[{ name:"Distrito C", churches:[{ name:"Igreja C" }] }] }
    ] }
  ];
  const makeSelect = () => ({
    value:"",
    disabled:false,
    innerHTML:"",
    handlers:{},
    addEventListener(event, callback) { this.handlers[event] = callback; }
  });
  const selects = new Map([
    ["#accountUnion", makeSelect()],
    ["#accountField", makeSelect()],
    ["#accountDistrict", makeSelect()],
    ["#accountChurch", makeSelect()]
  ]);
  const context = vm.createContext({
    document:{ querySelector:selector => selects.get(selector) },
    escapeHtml:value => value
  });
  vm.runInContext(section("function readAccountOrganizations()", "function logoutAccount()"), context);
  context.bindAccountOrganizationFilters(hierarchy);
  const union = selects.get("#accountUnion");
  const field = selects.get("#accountField");
  const district = selects.get("#accountDistrict");
  const church = selects.get("#accountChurch");

  assert.equal(union.disabled, false);
  assert.equal(field.disabled, true);
  assert.equal(context.readAccountOrganizations(), null);
  union.value = "União A";
  union.handlers.change();
  assert.match(field.innerHTML, /Campo A[\s\S]*Campo B/);
  assert.equal(district.disabled, true);
  field.value = "Campo A";
  field.handlers.change();
  assert.match(district.innerHTML, /Distrito A/);
  district.value = "Distrito A";
  district.handlers.change();
  assert.match(church.innerHTML, /Igreja A/);
  church.value = "Igreja A";
  assert.deepEqual(JSON.parse(JSON.stringify(context.readAccountOrganizations())), {
    union:"União A", field:"Campo A", district:"Distrito A", church:"Igreja A"
  });

  union.value = "União B";
  union.handlers.change();
  assert.match(field.innerHTML, /Campo C/);
  assert.doesNotMatch(field.innerHTML, /Campo A/);
  assert.equal(district.value, "");
  assert.equal(church.value, "");
  assert.equal(district.disabled, true);
  assert.equal(church.disabled, true);
});

test("seleção da nova rodada começa no último modo sem abrir opções automaticamente", () => {
  const elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      addEventListener(event, handler) { this[event] = handler; },
      setAttribute(name, value) { this[name] = value; },
      focus() { this.focused = true; }
    });
    return elements.get(selector);
  };
  const entries = new Map([
    ["biblia_last_played_mode_jogador", "HISTORY"]
  ]);
  const state = { screen:"lobby", mode:"PENTATEUCH", playerName:"jogador", unlockedModes:["PENTATEUCH", "HISTORY"] };
  const context = vm.createContext({
    state,
    modes:[{ value:"PENTATEUCH", name:"Pentateuco" }, { value:"HISTORY", name:"Históricos" }],
    gameStorage:{ getItem:key => entries.get(key) || null, setItem(key, value) { entries.set(key, value); } },
    getPlayerAttempts:() => [],
    renderLobby() {},
    closeRoundSetup() {},
    document:{
      querySelector:element,
      querySelectorAll:() => []
    }
  });
  vm.runInContext(
    section("function selectMode(", "function topNavMarkup(") +
    section("function getPlayerStorageKey(", "function formatAttemptDate(") +
    section("function openRoundSetup()", "function closeRoundSetup()"),
    context
  );
  context.openRoundSetup();
  assert.equal(context.state.mode, "HISTORY");
  assert.equal(element("#roundMode").value, "HISTORY");
  assert.equal(element("#roundSetup").hidden, false);
  assert.equal(element("#roundSetupTitle").focused, true);
  assert.equal(element("#roundMode").focused, undefined);
});

test("seleção de modo abre e fecha sem sair da tela inicial", () => {
  const elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      addEventListener(event, handler) { this[event] = handler; },
      setAttribute(name, value) { this[name] = value; },
      focus() { this.focused = true; }
    });
    return elements.get(selector);
  };
  let visits = 0;
  const state = { screen:"lobby", unlockedModes:["PENTATEUCH"] };
  const context = vm.createContext({
    state,
    modes:[{ value:"PENTATEUCH", name:"Pentateuco" }],
    gameStorage:{ getItem:() => null, setItem() {} },
    getPlayerAttempts:() => [],
    selectMode(mode) { state.mode = mode; },
    renderLobby() { visits++; },
    document:{ querySelector:element }
  });
  vm.runInContext(
    section("function getPlayerStorageKey(", "function formatAttemptDate(") +
    section("function renderModeSelection()", "function renderHelp()"),
    context
  );
  context.renderModeSelection();
  assert.equal(visits, 1);
  assert.equal(state.screen, "modeSelection");
  assert.equal(element("#roundSetup").hidden, false);
  assert.equal(element("#startGame")["aria-expanded"], "true");
  context.closeRoundSetup();
  assert.equal(state.screen, "lobby");
  assert.equal(element("#roundSetup").hidden, true);
  assert.equal(element("#startGame").focused, true);
});

test("guia é uma área de navegação com tópicos inicialmente recolhidos", () => {
  const app = { innerHTML:"" };
  let bound = 0;
  const context = vm.createContext({
    app, state:{}, topNavMarkup:active => `<nav>${active}</nav>`,
    bindTopNav() { bound++; }
  });
  vm.runInContext(section("function renderHelp()", "function updateAggregateModes()"), context);
  context.renderHelp();
  assert.equal(context.state.screen, "help");
  assert.equal(bound, 1);
  assert.match(app.innerHTML, /<nav>help<\/nav>/);
  assert.equal((app.innerHTML.match(/<details>/g) || []).length, 6);
  assert.doesNotMatch(app.innerHTML, /<details[^>]*\bopen\b|modal-backdrop/);
});

test("biblioteca e conquistas mantêm o menu superior visível", () => {
  const renderCode = librarySource.slice(
    librarySource.indexOf("function renderLibrary("),
    librarySource.indexOf("async function openStudyBook(")
  );
  const handlers = {};
  const app = { innerHTML:"" };
  let bound = 0;
  const context = vm.createContext({
    state:{ screen:"lobby", wallet:0, unlockedModes:["PENTATEUCH"] },
    data:null,
    modes:[],
    bookSections:[["Pentateuco",[]]],
    bibleBooks:[],
    trophyLevels:[],
    getLibraryData:() => ({ books:[], sectionWins:{}, trophies:{} }),
    formatTalents:value => String(value),
    escapeHtml:value => value,
    bookSectionUnlocked:() => true,
    renderLobby() {}, openShop() {}, openStudyBook() {},
    topNavMarkup:active => `<nav class="top-nav">${active}</nav>`,
    bindTopNav() { bound++; },
    app,
    document:{
      querySelector(selector) {
        if (!handlers[selector]) handlers[selector] = { addEventListener() {} };
        return handlers[selector];
      },
      querySelectorAll:() => []
    }
  });
  vm.runInContext(`${renderCode}; renderLibrary();`, context);
  assert.match(app.innerHTML, /COLEÇÃO/);
  assert.match(app.innerHTML, /<nav class="top-nav">library<\/nav>[\s\S]*<section class="library-content">/);
  vm.runInContext("renderLibrary('achievements');", context);
  assert.match(app.innerHTML, /<nav class="top-nav">achievements<\/nav>[\s\S]*<section class="library-content">/);
  assert.equal(bound, 2);
  assert.match(stylesSource, /\.top-nav \{[\s\S]*position:sticky; top:0; z-index:60/);
  assert.doesNotMatch(app.innerHTML, /office-scene|office-avatar|office-background|office-trophy-row/);
});

test("login preserva a conta cadastrada e não concede 500 a usuários comuns", () => {
  const entries = new Map();
  const state = {
    playerName:"",
    profile:{ sex:"female" },
    wallet:12,
    loggedIn:false,
    profileConfigured:false
  };
  const account = { name:"Ana", username:"ana.silva", sex:"female", email:"ana@example.test", password:"teste" };
  let lobby = 0;
  const context = vm.createContext({
    state, gameStorage:{
      setItem(key, value) { entries.set(key, value); }
    },
    closeModal() {}, renderLobby() { lobby++; },
    window:{},
    isMasterAccount: accountValue => accountValue.master === true
  });
  context.isMasterAccount = context.isMasterAccount;
  vm.runInContext(section("function finishAccountLogin(", "function openAccountFlow("), context);
  context.finishAccountLogin(account);
  assert.equal(state.playerName, "Ana");
  assert.equal(state.wallet, 12);
  assert.equal(state.loggedIn, true);
  assert.equal(entries.get("biblia_wallet"), "12");
  assert.equal(lobby, 1);
  assert.equal(JSON.parse(entries.get("biblia_account")).username, "jogador".replace("jogador","ana.silva"));

  state.wallet = 12;
  context.finishAccountLogin({ ...account, master:true });
  assert.equal(state.wallet, 500);
  assert.equal(entries.get("biblia_wallet"), "500");
});

test("conta local não guarda a senha em texto simples", async () => {
  const context = vm.createContext({ crypto:globalThis.crypto, TextEncoder, Uint8Array });
  vm.runInContext(section("async function hashLocalPassword(", "function openAccountFlow("), context);
  const legacy = { email:"ana@example.test", password:"segredo" };
  assert.equal(await context.verifyLocalAccount(legacy, "errada"), null);
  const secured = await context.verifyLocalAccount(legacy, "segredo");
  assert.doesNotMatch(JSON.stringify(secured), /segredo/);
  assert.equal(await context.verifyLocalAccount(secured, "errada"), null);
  assert.equal(await context.verifyLocalAccount(secured, "segredo"), secured);
});

test("avatar abre opções de personalização e preserva edição do jogador", () => {
  const elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) {
      elements.set(selector, {
        hidden:selector === "#profileMenu",
        handlers:{},
        attributes:{},
        addEventListener(event, callback) { this.handlers[event] = callback; },
        setAttribute(name, value) { this.attributes[name] = value; },
        focus() { this.focused = true; }
      });
    }
    return elements.get(selector);
  };
  const app = { innerHTML:"" };
  let action;
  const state = { wallet:0, sound:false, account:{ username:"ana.silva" }, loggedIn:true, unlockedModes:[] };
  const context = vm.createContext({
    app, state, formatTalents:value => String(value),
    getLibraryData:() => ({}), playerTrophyProgress:() => ({ level:"II", earned:1, maximum:36 }),
    document:{ querySelector:element, querySelectorAll:() => [] },
    updateAggregateModes() {}, getPlayerAttempts:() => [],
    interfaceIcon:() => "", avatarMarkup:() => "", modeOptionsMarkup:() => "", escapeHtml:value => value, modeOptionDetails:[],
    bindModeOptions() {}, playOpening() {}, syncBackgroundMusicForScreen() {},
    selectMode(mode) { state.mode = mode; },
    renderModeSelection() {}, editPlayerName() { action = "editar"; },
    toggleSound() {}, renderPerformance() {}, renderLibrary() {}, renderDistrict() {}, renderHelp() { action = "ajuda"; }, renderChallenge() {},
    leaveChallengeView() { action = "saiu do desafio"; },
    closeModal() {}, openRoundSetup() {}, closeRoundSetup() {}, ensurePlayerThenStart() {},
    openCharacterCustomizer(mode) { action = mode; }
  });
  element(".top-nav").parentElement = element(".nav-container");
  vm.runInContext(section("function topNavMarkup(", "function normalizeUsername("), context);
  context.renderLobby();
  assert.match(app.innerHTML, /Nível II · 1\/36/);
  assert.match(app.innerHTML, /class="player-level">Nível II/);
  assert.match(app.innerHTML, /id="profileMenu" hidden>[\s\S]*id="navCharacterStudio" href="personagens\.html"/);
  assert.match(app.innerHTML, /profile-menu-username">@ana\.silva/);
  assert.match(app.innerHTML, /id="logoutAccount">Sair da conta/);
  assert(app.innerHTML.indexOf('id="navHelp"') > app.innerHTML.indexOf('id="navChallenge"'));
  assert.doesNotMatch(app.innerHTML.split('<div class="nav-profile">')[0], /id="navCharacterStudio"/);
  const toggle = element("#profileMenuToggle");
  const menu = element("#profileMenu");
  toggle.handlers.click();
  assert.equal(menu.hidden, false);
  assert.equal(toggle.attributes["aria-expanded"], "true");
  element(".nav-container").handlers.keydown({ key:"Escape" });
  assert.equal(menu.hidden, true);
  assert.equal(toggle.focused, true);
  toggle.handlers.click();
  element(".nav-container").handlers.click({ target:{ closest:() => null } });
  assert.equal(menu.hidden, true);
  element("#customizeCharacter").handlers.click();
  assert.equal(action, "edit");
  element("#editName").handlers.click();
  assert.equal(action, "editar");
  context.state.unlockedModes = ["PENTATEUCH", "HISTORY"];
  element("#roundMode").handlers.change({ currentTarget:{ value:"HISTORY" } });
  assert.equal(context.state.mode, "HISTORY");
  element("#roundMode").handlers.change({ currentTarget:{ value:"POETRY" } });
  assert.equal(context.state.mode, "HISTORY");
  context.state.screen = "challenge";
  element("#navHelp").handlers.click();
  assert.equal(context.state.screen, "lobby");
  assert.equal(action, "ajuda");
});

test("personalização oferece amostras clicáveis que atualizam as opções do personagem", () => {
  const buttons = [];
  const sexButtons = [];
  const container = {
    html:"",
    set innerHTML(value) {
      this.html = value;
      buttons.length = 0;
      for (const match of value.matchAll(/<button\b([^>]*)>/g)) {
        const attributes = Object.fromEntries([...match[1].matchAll(/([a-z-]+)="([^"]*)"/g)]
          .map(attribute => [attribute[1], attribute[2]]));
        if (!attributes["data-character-option"]) continue;
        buttons.push({
          dataset:{ characterOption:attributes["data-character-option"], value:attributes["data-value"] },
          attributes,
          handlers:{},
          addEventListener(event, handler) { this.handlers[event] = handler; }
        });
      }
    },
    get innerHTML() { return this.html; },
    querySelectorAll(selector) {
      if (selector === ".character-choice-category") return [];
      if (selector === "button[data-character-option]") return buttons;
      return [];
    }
  };
  const sexContainer = {
    html:"",
    set innerHTML(value) {
      this.html = value;
      sexButtons.length = 0;
      for (const match of value.matchAll(/<button\b([^>]*)>/g)) {
        const attributes = Object.fromEntries([...match[1].matchAll(/([a-z-]+)="([^"]*)"/g)]
          .map(attribute => [attribute[1], attribute[2]]));
        if (!attributes["data-sex"]) continue;
        sexButtons.push({
          dataset:{ sex:attributes["data-sex"] },
          attributes,
          handlers:{},
          addEventListener(event, handler) { this.handlers[event] = handler; }
        });
      }
    },
    get innerHTML() { return this.html; },
    querySelectorAll(selector) { return selector === "[data-sex]" ? sexButtons : []; }
  };
  const elements = {
    "#svgOptions":container,
    "#sexOptions":sexContainer,
    "#svgCatalogStatus":{ textContent:"" },
    "#characterReady":{ disabled:false }
  };
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterCatalogData, "male") };
  const state = {
    profile:structuredClone(profile),
    characterPendingProfile:structuredClone(profile),
    characterEditMode:"initial",
    profileFirstCustomizationUsed:false,
    inventory:{ characterOutfits:[] }
  };
  const context = vm.createContext({
    CharacterCatalog, characterCatalogState:{ data:characterCatalogData, error:"" }, state,
    document:{ querySelector:selector => elements[selector] || null },
    escapeHtml:value => String(value),
    structuredClone:value => JSON.parse(JSON.stringify(value)),
    avatarMarkup:(_emotion, _compact, previewProfile, lazy) => {
      assert.equal(lazy, true);
      return `<span class="sample-preview" data-sex="${previewProfile.sex}" data-outfit="${previewProfile.character.outfitId}" data-skin="${previewProfile.character.skin}"></span>`;
    },
    refreshCharacterPreview() {}
  });
  vm.runInContext(`${section("function renderSvgOptions()", "function bindCharacterCustomizer()")}\nglobalThis.renderOptions = renderSvgOptions;`, context);
  context.renderOptions();

  assert.doesNotMatch(container.innerHTML, /<select data-character-option/);
  assert.match(container.innerHTML, /class="character-choice-preview"/);
  assert.match(container.innerHTML, /aria-pressed="true"/);
  assert.match(sexContainer.innerHTML, /Masculino/);
  assert.match(sexContainer.innerHTML, /Feminino/);
  assert.doesNotMatch(sexContainer.innerHTML, /Menino|Menina/);
  assert.match(sexContainer.innerHTML, /character-choice-preview--head/);
  assert.match(sexContainer.innerHTML, /data-sex="female"/);
  const skinMarkup = container.innerHTML.match(/<button\b[^>]*data-character-option="skin"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.match(skinMarkup, /character-color-swatch/);
  assert.doesNotMatch(skinMarkup, /sample-preview/);
  const hairColorMarkup = container.innerHTML.match(/<button\b[^>]*data-character-option="hairColor"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.match(hairColorMarkup, /character-color-swatch/);
  assert.doesNotMatch(hairColorMarkup, /sample-preview/);
  const eyeColorMarkup = container.innerHTML.match(/<button\b[^>]*data-character-option="eyeColor"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.match(eyeColorMarkup, /character-color-swatch/);
  assert.doesNotMatch(eyeColorMarkup, /sample-preview/);
  const hairMarkup = container.innerHTML.match(/<button\b[^>]*data-character-option="hairStyleId"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.match(hairMarkup, /character-choice-preview--head/);
  assert.match(hairMarkup, /character-choice--visual-only/);
  assert.doesNotMatch(hairMarkup, /character-choice-name/);
  const outfitMarkup = container.innerHTML.match(/<button\b[^>]*data-character-option="outfitId"[^>]*>[\s\S]*?<\/button>/)[0];
  assert.match(outfitMarkup, /sample-preview/);
  assert.doesNotMatch(outfitMarkup, /character-choice-preview--head/);
  assert.match(outfitMarkup, /character-choice--visual-only/);
  assert.doesNotMatch(outfitMarkup, /character-choice-name/);
  assert.match(container.innerHTML, /Escolha sua Roupa/);
  assert.doesNotMatch(container.innerHTML, /<summary|character-choice-category/);
  assert(container.innerHTML.indexOf("Cor da pele") < container.innerHTML.indexOf("Estilo de cabelo"));
  assert(container.innerHTML.indexOf("Estilo de cabelo") < container.innerHTML.indexOf("Cor do cabelo"));
  assert(container.innerHTML.indexOf("Cor do cabelo") < container.innerHTML.indexOf("Cor dos olhos"));
  assert(container.innerHTML.indexOf("Cor dos olhos") < container.innerHTML.indexOf("Escolha sua Roupa"));

  sexButtons.find(button => button.dataset.sex === "female").handlers.click();
  assert.equal(state.characterPendingProfile.sex, "female");
  assert.equal(sexButtons.find(button => button.dataset.sex === "female").attributes["aria-pressed"], "true");
  sexButtons.find(button => button.dataset.sex === "male").handlers.click();
  assert.equal(state.characterPendingProfile.sex, "male");

  const skinButton = buttons.find(button => button.dataset.characterOption === "skin" && button.dataset.value === "negra");
  assert(skinButton);
  skinButton.handlers.click();
  assert.equal(state.characterPendingProfile.character.skin, "negra");
  assert.equal(buttons.find(button => button.dataset.characterOption === "skin" && button.dataset.value === "negra").attributes["aria-pressed"], "true");

  const eyeColorButton = buttons.find(button => button.dataset.characterOption === "eyeColor" && button.dataset.value === "eye-verde");
  assert(eyeColorButton);
  eyeColorButton.handlers.click();
  assert.equal(state.characterPendingProfile.character.eyeColor, "eye-verde");

  const outfitButton = buttons.find(button => button.dataset.characterOption === "outfitId" && button.dataset.value === "masc-conjunto-02");
  assert(outfitButton);
  outfitButton.handlers.click();
  assert.equal(state.characterPendingProfile.character.outfitId, "masc-conjunto-02");
});

test("avatar publica a cor escolhida para a camada que recolore a íris", () => {
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterCatalogData, "male") };
  profile.character.eyeColor = "eye-azul";
  const context = vm.createContext({
    CharacterCatalog, characterCatalogState:{ data:characterCatalogData, error:"" },
    state:{ profile }, hintSampleProfile:{}, escapeHtml:value => String(value)
  });
  vm.runInContext(`${section("function avatarMarkup(", "async function loadCharacterCatalog()")}\nglobalThis.renderAvatar = avatarMarkup;`, context);
  const markup = context.renderAvatar("neutral", true, profile);
  assert.match(markup, /data-eye-color="#3A6EA5"/);
  assert.match(markup, /data-svg-url="\/Imagens\/personagens-jogo\/expressoes\/masculino\/normal-animado-parda\.svg"/);
});

test("personagens das dicas recebem trajes bíblicos do gênero correspondente", () => {
  const context = vm.createContext({
    CharacterCatalog,
    characterCatalogState:{ data:characterCatalogData },
    Math:{ floor:Math.floor, random:() => .4 }
  });
  vm.runInContext(hintProfileCode, context);

  for (const [name, sex, gender] of [
    ["Débora", "female", "feminino"],
    ["Moisés", "male", "masculino"],
    ["Áfia", "female", "feminino"]
  ]) {
    const profile = context.hintCharacterProfile({ name });
    const outfit = characterCatalogData.conjuntos.find(item => item.id === profile.character.outfitId);
    assert.equal(profile.sex, sex);
    assert.equal(outfit.categoria, "tempos-biblicos");
    assert.equal(outfit.genero, gender);
  }
});

test("níveis exigem troféus em ordem e contam até 36", () => {
  const sections = ["PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR","GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"];
  const context = vm.createContext({ modes, bibleBooks, state:{ unlockedModes:sections } });
  vm.runInContext(bookAccessCode + librarySource.slice(librarySource.indexOf("const trophyLevels"), librarySource.indexOf("function libraryStorageKey()")), context);
  const numerals = ["II","III","IV","V","VI","VII","VIII","IX","X"];
  const data = { sectionWins:{ HISTORY:3 }, trophies:{}, books:bibleBooks.map(book => book.id) };
  assert.equal(context.playerTrophyProgress(data).level, "I");
  sections.forEach((section, index) => {
    data.sectionWins = Object.fromEntries(sections.map((key, position) => [key, position < index ? 3 : position === index ? 1 : 3]));
    assert.equal(context.playerTrophyProgress(data).level, numerals[index]);
    data.sectionWins[section] = 3;
    for (const later of sections.slice(index + 1)) data.sectionWins[later] = 0;
    assert.equal(context.playerTrophyProgress(data).level, numerals[index]);
  });
  data.sectionWins = Object.fromEntries([...sections, "AT", "NT", "ALL"].map(section => [section, 10]));
  const complete = context.playerTrophyProgress(data);
  assert.equal(complete.level, "X");
  assert.equal(complete.earned, 36);
  assert.equal(complete.maximum, 36);
  data.sectionWins = { HISTORY:1 };
  data.trophies = { PENTATEUCH:["Fácil","Moderado","Difícil"] };
  const preserved = context.playerTrophyProgress(data);
  assert.equal(preserved.level, "III");
  assert.equal(preserved.earned, 4);
});

test("nível exige todos os livros de cada seção correspondente", () => {
  const state = { unlockedModes:["PENTATEUCH","HISTORY"] };
  const context = vm.createContext({ modes, bibleBooks, state });
  vm.runInContext(bookAccessCode + librarySource.slice(librarySource.indexOf("const trophyLevels"), librarySource.indexOf("function libraryStorageKey()")), context);
  const pentateuch = bibleBooks.filter(book => book.section === "Pentateuco");
  const history = bibleBooks.filter(book => book.section === "Livros Históricos");
  const data = {
    sectionWins:{ PENTATEUCH:3, HISTORY:1 }, trophies:{},
    books:[...pentateuch.slice(0, -1), ...history].map(book => book.id)
  };
  assert.equal(context.playerTrophyProgress(data).level, "I");
  data.books.push(pentateuch.at(-1).id);
  data.books = data.books.filter(id => id !== history.at(-1).id);
  assert.equal(context.playerTrophyProgress(data).level, "II");
  data.books.push(history.at(-1).id);
  assert.equal(context.playerTrophyProgress(data).level, "III");
  state.unlockedModes = ["PENTATEUCH"];
  assert.equal(context.playerTrophyProgress(data).level, "II");
  state.unlockedModes.push("HISTORY");
  assert.equal(context.playerTrophyProgress(data).level, "III");
});

test("troféus e níveis são calculados separadamente para cada conta", () => {
  const entries = new Map();
  const state = { account:{ email:"um@example.test" }, playerName:"Teste", unlockedModes:["PENTATEUCH"] };
  const context = vm.createContext({
    state, modes, bibleBooks, getPlayerAttempts:() => [],
    gameStorage:{
      getItem:key => entries.get(key) || null,
      setItem(key, value) { entries.set(key, value); }
    }
  });
  vm.runInContext(
    section("function getPlayerStorageKey(", "function formatAttemptDate(") +
    bookAccessCode +
    librarySource.slice(librarySource.indexOf("const trophyLevels"), librarySource.indexOf("function renderPerformance()")),
    context
  );
  context.awardSectionVictory("PENTATEUCH");
  const library = context.getLibraryData();
  library.books = bibleBooks.filter(book => book.section === "Pentateuco").map(book => book.id);
  context.saveLibraryData(library);
  assert.equal(context.playerTrophyProgress(context.getLibraryData()).level, "II");
  state.account.email = "dois@example.test";
  assert.equal(context.playerTrophyProgress(context.getLibraryData()).level, "I");
  state.account.email = "um@example.test";
  assert.equal(context.playerTrophyProgress(context.getLibraryData()).level, "II");
});

test("valores da primeira, segunda e última perguntas seguem a pontuação", () => {
  const state = { level:0, score:0 };
  const context = vm.createContext({ state, prizes });
  vm.runInContext(valuesCode, context);
  const values = () => ({ ...context.currentQuestionValues() });
  assert.deepEqual(values(), { correct:1, stop:0, wrong:0 });
  Object.assign(state, { level:1, score:1 });
  assert.deepEqual(values(), { correct:2, stop:1, wrong:0 });
  Object.assign(state, { level:15, score:35 });
  assert.deepEqual(values(), { correct:43, stop:35, wrong:0 });
});

test("cada nível mostra sua transição e inicia a pergunta somente ao continuar", () => {
  const handlers = {};
  const app = { innerHTML:"" };
  const state = { level:0, score:0, sound:true, screen:"game" };
  const spoken = [];
  const completions = [];
  const transitions = [];
  let started = 0;
  const context = vm.createContext({
    state, app, spoken, completions, transitions, interfaceIcon:() => "", escapeHtml:value => value,
    currentQuestionValues:() => ({ correct:7 }),
    clearQuestionTimer() {}, syncBackgroundMusicForScreen() {},
    openQuitConfirmation() {}, toggleSound() {},
    playVoice(number, onEnded) { spoken.push(number); completions.push(onEnded); },
    renderGame() { started++; },
    document:{ querySelector(selector) {
      if (selector === ".modal-backdrop") return null;
      if (selector === ".question-card.is-transition") return {};
      return { addEventListener(_event, handler) { handlers[selector] = handler; } };
    } }
  });
  vm.runInContext(announcementCode + section("function renderLevelTransition()", "function renderGame()"), context);

  for (const [level, audio, text] of [
    [0, 1, "Cada acerto vale 1 talento."],
    [5, 2, "Cada acerto vale 2 talentos."],
    [10, 3, "Cada acerto vale 4 talentos."],
    [15, 4, "Se acertar, você ganha o jogo!"]
  ]) {
    state.level = level;
    context.renderLevelTransition();
    assert(app.innerHTML.includes(text));
    assert.equal(spoken[spoken.length - 1], audio);
    assert.equal(typeof completions[completions.length - 1], "function");
    assert.equal(started, transitions.length);
    assert.doesNotMatch(app.innerHTML, /startLevelTransition|>Começar</);
    completions[completions.length - 1]();
    assert.equal(started, transitions.length + 1);
    transitions.push(started);
  }
  assert.equal(started, 4);
});

test("aviso de tempo escolhe um áudio aleatório uma única vez aos 15 segundos", () => {
  const state = { secondsLeft:16, timeWarningPlayed:false };
  const played = [];
  const context = vm.createContext({
    state, Math:{ random:() => .5, floor:Math.floor },
    playVoice(number) { played.push(number); }
  });
  vm.runInContext(section("function maybePlayTimeWarning()", "function resumeQuestionTimer()"), context);
  context.maybePlayTimeWarning();
  assert.deepEqual(played, []);
  state.secondsLeft = 15;
  context.maybePlayTimeWarning();
  context.maybePlayTimeWarning();
  assert.deepEqual(played, [11]);
  assert.equal(state.timeWarningPlayed, true);
});

test("músicas de abertura e perguntas alternam em loop conforme a tela", () => {
  const tracks = [];
  class FakeAudio {
    constructor(source) { this.source = source; this.paused = true; tracks.push(this); }
    addEventListener() {}
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  const state = { sound:true, screen:"lobby" };
  const context = vm.createContext({ state, Audio:FakeAudio, console });
  vm.runInContext(section("let backgroundTrack = null;", "function stopVoicePlayback()"), context);
  context.syncBackgroundMusicForScreen();
  assert.equal(tracks[0].source, "audio/Fundo-1-jogo.mp3");
  assert.equal(tracks[0].loop, true);
  assert.equal(tracks[0].volume, .14);
  context.syncBackgroundMusicForScreen();
  assert.equal(tracks.length, 1);
  state.screen = "game";
  context.syncBackgroundMusicForScreen();
  assert.equal(tracks[0].paused, true);
  assert.equal(tracks[1].source, "audio/Fundo-perguntas.mp3");
  state.screen = "result";
  context.syncBackgroundMusicForScreen();
  assert.equal(tracks[1].paused, true);
  assert.equal(tracks[2].source, "audio/Fundo-1-jogo.mp3");
  state.screen = "lobby";
  context.syncBackgroundMusicForScreen();
  assert.equal(tracks[2].paused, false);
  assert.equal(tracks.length, 3);
  state.screen = "ebook";
  context.syncBackgroundMusicForScreen();
  assert.equal(tracks[2].paused, true);
  assert.equal(tracks.length, 3);
});

test("fim do áudio vocal dispara a continuação sem interromper a música", () => {
  const audios = [];
  class FakeAudio {
    constructor(source) { this.source = source; this.paused = true; this.listeners = {}; audios.push(this); }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    emit(name) { if (this.listeners[name]) this.listeners[name](); }
  }
  const state = { sound:true, screen:"game" };
  const errors = [];
  const context = vm.createContext({
    state, Audio:FakeAudio, console:{ error(...args) { errors.push(args); }, warn() {} }
  });
  vm.runInContext(section("let backgroundTrack = null;", "function tone("), context);
  context.syncBackgroundMusicForScreen();
  let continued = 0;
  context.playVoice(1, () => continued++);
  assert.equal(audios[0].source, "audio/Fundo-perguntas.mp3");
  assert.equal(audios[1].source, "audio/Som-1.mp3");
  audios[1].emit("ended");
  audios[1].emit("error");
  assert.equal(continued, 1);
  assert.equal(errors.length, 0);
  assert.equal(audios[0].paused, false);

  context.playVoice(2, () => continued++);
  audios[2].emit("error");
  assert.equal(continued, 2);
  assert.equal(errors.length, 1);
  context.playVoice(7);
  assert.equal(audios[3].source, "audio/Som-7.mp3");
  state.sound = false;
  context.playVoice(3, () => continued++);
  assert.equal(continued, 3);
});

test("dica alterna o lado da resposta correta, usa personagens compatíveis e fecha sem interromper o tempo", () => {
  const question = {
    book:"Gênesis", correct:"A", options:["Um","Dois","Três","Quatro"],
    hints:{ correct:{ name:"Débora", answer:"A" }, incorrect:{ name:"Moisés", answer:"C" } }
  };
  const state = { level:0, confirmed:false, secondsLeft:20, questions:[question], lifelines:{ hint:true }, lastHintCorrectFirst:null };
  const feedback = { className:"", innerHTML:"" };
  const classes = new Set();
  const area = { classList:{ add:name => classes.add(name), remove:name => classes.delete(name) } };
  const closeButton = { addEventListener(_event, fn) { this.click = fn; } };
  const hintButton = {};
  let samples = 0;
  const playedSounds = [];
  const profiles = [];
  const context = vm.createContext({
    state,
    Math:{ random:() => .9 },
    modes:[
      { books:["Gênesis"], hintCharacter:{ name:"Asenate" } },
      { books:["Êxodo"], hintCharacter:{ name:"Outro" } }
    ],
    document:{
      querySelector(selector) {
        if (selector === "#characterFeedback") return feedback;
        if (selector === ".quiz-lifeline-area") return area;
        if (selector === "#hintLifeline") return hintButton;
        if (selector === "#closeHint") return closeButton;
        if (selector.startsWith(".option")) return { disabled:false };
        throw new Error(`Seletor inesperado: ${selector}`);
      }
    },
    hintCharacterProfile(character) {
      return {
        sex:character.name === "Débora" ? "female" : "male",
        hintCharacterName:character.name
      };
    },
    avatarMarkup(_emotion, _compact, profile) {
      profiles.push(profile);
      samples++;
      return "<div>personagem de amostra</div>";
    },
    escapeHtml:value => value,
    updateQuestionExpression() {},
    playVoice(number) { playedSounds.push(number); }
  });
  vm.runInContext(section("function closeHint()", "function useSkip("), context);
  context.useHint();
  assert.equal(state.hintOpen, true);
  assert.equal(state.helpExpressionActive, true);
  assert.equal(state.lifelines.hint, false);
  assert.equal(hintButton.disabled, true);
  assert.equal(classes.has("hint-open"), true);
  assert.equal(samples, 2);
  assert.equal(profiles.some(profile => profile.hintCharacterName === "Débora" && profile.sex === "female"), true);
  assert.equal(profiles.some(profile => profile.hintCharacterName === "Moisés" && profile.sex === "male"), true);
  assert.match(feedback.innerHTML, /hint-character-answer[\s\S]*hint-character-avatar[\s\S]*<strong>/);
  assert.match(feedback.innerHTML, /Débora/);
  assert.match(feedback.innerHTML, /Moisés/);
  assert.doesNotMatch(feedback.innerHTML, /Dica: quem está certo|O personagem da seção/);
  const presentedAnswers = () => [...feedback.innerHTML.matchAll(/class="hint-character" data-answer="([ABCD])"/g)]
    .map(match => match[1]);
  const firstPosition = presentedAnswers();
  const replies = [...feedback.innerHTML.matchAll(/Opção: <b>([ABCD])<\/b>/g)].map(match => match[1]);
  assert.equal(replies.length, 2);
  assert.equal(new Set(replies).size, 2);
  assert(replies.includes("A"));
  assert.doesNotMatch(feedback.innerHTML, /&quot;/);
  assert.doesNotMatch(feedback.innerHTML, /Um|Dois|Três|Quatro/);
  assert.match(feedback.innerHTML, />Conclui<\/button>/);

  state.lifelines.hint = true;
  state.hintOpen = false;
  hintButton.disabled = false;
  context.useHint();
  assert.deepEqual(presentedAnswers(), firstPosition.slice().reverse());
  assert.equal(samples, 4);
  assert.deepEqual(playedSounds, [22, 22]);

  closeButton.click();
  assert.equal(state.hintOpen, false);
  assert.equal(state.helpExpressionActive, false);
  assert.equal(state.secondsLeft, 20);
  assert.equal(classes.has("hint-open"), false);
});

test("pulo local e na nuvem tocam Som-21 apenas após trocar a pergunta", async () => {
  const original = { id:"original", difficulty:1 };
  const replacement = { id:"replacement", difficulty:1 };
  const playForState = async cloudMode => {
    const state = {
      screen:"game", quizSession:"session", level:0, confirmed:false, trophyEligible:false,
      selected:"A", questions:[original], usedIds:new Set(["original"]),
      lifelines:{ skips:[true, false, false] }
    };
    const playedSounds = [];
    let rendered = 0;
    const context = vm.createContext({
      state, questions:[replacement], shuffleQuestionOptions:question => question,
      renderGame() { rendered++; }, playClick() {},
      playVoice(number) { playedSounds.push(number); },
      ...(cloudMode ? {
        cloud:{ enabled:true, async quizSkip() { return { question:"replacement" }; } }
      } : {})
    });
    if (cloudMode) {
      vm.runInContext(section("async function submitCloudSkip(", "function endGame("), context);
      await context.submitCloudSkip(0, "original", "session", 0);
    } else {
      vm.runInContext(section("function useSkip(", "async function submitCloudSkip("), context);
      context.useSkip(0);
    }
    assert.equal(state.questions[0].id, "replacement");
    assert.deepEqual(playedSounds, [21]);
    assert.equal(rendered, 1);
  };
  await playForState(false);
  await playForState(true);
});

for (const seconds of [20, 9]) {
  test(`confirmação usa medo e respeita o tempo restante (${seconds}s)`, () => {
    const state = { selected:"A", confirmed:false, secondsLeft:seconds, helpExpressionActive:false };
    const confirmation = { setAttribute() {}, remove() { this.removed = true; } };
    const avatar = {
      dataset:{ emotion:"neutral" },
      set outerHTML(value) { this.dataset.emotion = value; }
    };
    const handlers = {};
    let answers = 0;
    const context = vm.createContext({
      state, avatarMarkup:emotion => emotion, answerQuestion() { answers++; }, playVoice() {},
      document:{
        createElement:() => confirmation,
        querySelector(selector) {
          if (selector === ".quiz-side-character .svg-avatar") return avatar;
          if (selector === ".quiz-lifeline-area") return { appendChild(element) { assert.equal(element, confirmation); } };
          if (selector === ".answer-confirmation") return confirmation;
          if (selector === ".modal-backdrop") return null;
          return { addEventListener(_event, fn) { handlers[selector] = fn; } };
        }
      }
    });
    vm.runInContext(
      section("function updateQuestionExpression()", "function updateQuestionTimer(") +
      section("function showGameConfirmation(", "function answerQuestion()") +
      section("function closeModal()", "function openShop("),
      context
    );
    context.openConfirmation();
    assert.match(confirmation.innerHTML, /id="cancelConfirm">Não<\/button>/);
    assert.match(confirmation.innerHTML, /id="answerNow">Sim<\/button>/);
    assert.equal(avatar.dataset.emotion, "worried");
    handlers["#cancelConfirm"]();
    assert.equal(state.confirmationExpressionActive, false);
    assert.equal(confirmation.removed, true);
    assert.equal(avatar.dataset.emotion, seconds < 10 ? "worried" : "neutral");
    assert.equal(answers, 0);
    context.openConfirmation();
    handlers["#answerNow"]();
    assert.equal(answers, 1);
    assert.equal(state.confirmationExpressionActive, false);
  });
}

test("cliques nos botões da confirmação não fecham o painel antes de suas ações", () => {
  let capture;
  let closed = 0;
  const context = vm.createContext({
    state:{ confirmationExpressionActive:true, hintOpen:false },
    document:{
      querySelector:selector => selector === ".quiz-app"
        ? { addEventListener(type, handler) { capture = handler; } }
        : { addEventListener() {} },
      querySelectorAll:() => []
    },
    closeModal() { closed++; }, closeHint() {},
    openConfirmation() {}, openStopConfirmation() {}, openQuitConfirmation() {},
    useEliminate() {}, useHint() {}, toggleSound() {}
  });
  vm.runInContext(section("function bindGameEvents()", "function openConfirmation()"), context);
  context.bindGameEvents();
  capture({ target:{ closest:() => ({ closest:() => ({}) }) } });
  assert.equal(closed, 0);
  capture({ target:{ closest:() => ({ closest:() => null }) } });
  assert.equal(closed, 1);
});

for (const resumed of [false, true]) {
  test(`tempo esgotado segue o valor de erro${resumed ? " após retomada" : ""}`, () => {
    let tick;
    let finished;
    const playedSounds = [];
    const timerAttributes = {};
    const timer = {
      style:{},
      classList:{ add() {} },
      setAttribute(name, value) { timerAttributes[name] = value; },
      removeAttribute() {}
    };
    const timerFill = { style:{} };
    const timerValue = { textContent:"" };
    const state = { level:8, score:11, confirmed:false, profile:{} };
    const context = vm.createContext({
      state, prizes,
      document:{
        querySelector(selector) {
          if (selector === "#questionBottomTimer") return timer;
          if (selector === "#questionBottomTimerFill") return timerFill;
          if (selector === "#questionBottomTimerValue") return timerValue;
          if (selector === ".quiz-side-character") return {};
          if (selector === ".reference") return {};
          return null;
        },
        querySelectorAll:() => []
      },
      clearQuestionTimer() {}, syncBackgroundMusicForScreen() {},
      scheduleQuestionTick(callback) { tick = callback; },
      updateQuestionExpression() {},
      closeHint() {},
      closeModal() {},
      avatarMarkup:() => "",
      playTick() {},
      playWrong() {},
      playVoice(number) { playedSounds.push(number); },
      maybePlayTimeWarning() {},
      setTimeout(callback) { finished = callback; },
      endGame(reason) { assert.equal(reason, "WRONG"); }
    });
    vm.runInContext(valuesCode + section("function updateQuestionTimer()", "function bindGameEvents()"), context);
    if (resumed) {
      state.secondsLeft = 1;
      context.resumeQuestionTimer();
    } else {
      context.startQuestionTimer();
      for (let i = 0; i < 5; i++) tick();
      state.secondsLeft = 1;
    }
    tick();
    assert.equal(state.score, 5);
    assert.equal(state.confirmed, true);
    assert.equal(typeof finished, "function");
    assert.equal(timerFill.style.width, "0%");
    assert.equal(timerValue.textContent, "0s");
    assert.equal(timerAttributes["aria-valuenow"], "0");
    assert.deepEqual(playedSounds, [20]);
    finished();
  });
}

test("mantém o resultado de Eliminar até a questão mudar", () => {
  const questions = [0, 1].map(() => ({
    difficulty:1,
    text:"Pergunta",
    options:["A", "B", "C", "D"]
  }));
  const state = {
    level:0,
    score:0,
    sound:false,
    questions,
    lifelines:{ eliminate:false, hint:false, skips:[false, false, false] },
    eliminationResult:2,
    eliminationResultQuestion:questions[0]
  };
  const app = { innerHTML:"" };
  const context = vm.createContext({
    state,
    app,
    questionLevelNames:["Fácil"],
    currentQuestionValues:() => ({ correct:10, stop:0, wrong:0 }),
    interfaceIcon:() => "",
    avatarMarkup:() => "",
    escapeHtml:value => value,
    bindGameEvents() {},
    startQuestionTimer() {},
    playTension() {},
    syncBackgroundMusicForScreen() {}
  });
  vm.runInContext(section("function renderGame()", "function clearQuestionTimer()"), context);

  context.renderGame();
  assert.match(app.innerHTML, /class="lifeline elimination-result" id="eliminateLifeline" disabled/);
  assert.match(app.innerHTML, /elimination-result-number">2<\/span>/);

  state.level = 1;
  context.renderGame();
  assert.equal(state.eliminationResult, null);
  assert.equal(state.eliminationResultQuestion, null);
  assert.doesNotMatch(app.innerHTML, /elimination-result-number/);
  assert.match(app.innerHTML, /id="eliminateLifeline" disabled/);
});

for (const eliminations of [0, 1, 2, 3]) {
  test(`anima o sorteio de ${eliminations} ${eliminations === 1 ? "eliminação" : "eliminações"} no espaço dos pulos`, () => {
    const callbacks = [];
    const playedSounds = [];
    let resumed = false;
    const question = { difficulty:1, correct:"A" };
    const state = { confirmed:false, level:0, selected:"B", lifelines:{ eliminate:true }, questions:[question] };
    const makeClassList = initial => {
      const classes = new Set(initial || []);
      return {
        add(name) { classes.add(name); },
        remove(name) { classes.delete(name); },
        contains(name) { return classes.has(name); },
        has(name) { return classes.has(name); }
      };
    };
    const options = Object.fromEntries(["A", "B", "C", "D"].map(letter => [
      letter, { disabled:false, classes:new Set(), classList:null }
    ]));
    for (const option of Object.values(options)) {
      option.classList = {
        add(name) { option.classes.add(name); },
        remove(name) { option.classes.delete(name); },
        contains(name) { return option.classes.has(name); }
      };
    }
    const timer = {};
    const confirmButton = { disabled:false, classList:makeClassList() };
    const eliminateButton = {
      disabled:false,
      innerHTML:"",
      attributes:{},
      classList:makeClassList(),
      setAttribute(name, value) { this.attributes[name] = value; }
    };
    const skipButtons = Array.from({ length:3 }, () => ({ disabled:false, hidden:false, classList:makeClassList() }));
    const controls = [...Object.values(options), confirmButton, eliminateButton, ...skipButtons];
    const paused = { callback() {}, remaining:450 };
    const numberButtons = Object.fromEntries([0, 1, 2, 3].map(number => [
      number, { classList:makeClassList() }
    ]));
    const drawPanel = {
      isConnected:false,
      classList:makeClassList(["is-drawing"]),
      setAttribute(name, value) { this[name] = value; },
      querySelector(selector) {
        const match = selector.match(/data-elimination-number="(\d)"/);
        return match ? numberButtons[Number(match[1])] : null;
      },
      remove() { this.isConnected = false; }
    };
    const lifelines = { appendChild(panel) { assert.equal(panel, drawPanel); panel.isConnected = true; } };
    const context = vm.createContext({
      state,
      eliminationWeights:[Array.from({ length:4 }, (_, i) => Number(i === eliminations))],
      document:{
        querySelector(selector) {
          if (selector === "#questionBottomTimer") return timer;
          if (selector === "#eliminateLifeline") return eliminateButton;
          if (selector === "#confirmAnswer") return confirmButton;
          if (selector === ".quiz-side-panel .lifelines") return lifelines;
          const match = selector.match(/data-letter="([ABCD])"/);
          return match ? options[match[1]] : null;
        },
        querySelectorAll(selector) {
          if (selector === "[data-skip]") return skipButtons;
          if (selector === ".quiz-app button") return controls;
          return [];
        },
        createElement(tagName) { assert.equal(tagName, "div"); return drawPanel; }
      },
      pauseQuestionTimer:() => paused,
      scheduleQuestionTick(callback, delay) {
        assert.equal(callback, paused.callback);
        assert.equal(delay, paused.remaining);
        resumed = true;
      },
      playVoice(number) { playedSounds.push(number); },
      updateQuestionExpression() {},
      setTimeout(callback, delay) { callbacks.push({ callback, delay }); }
    });
    vm.runInContext(section("function useEliminate()", "function useHint()"), context);
    context.useEliminate();
    assert.deepEqual(playedSounds, [7]);
    assert.equal(state.helpExpressionActive, true);
    assert.equal(state.eliminationAnimationActive, true);
    assert.equal(skipButtons.every(button => !button.hidden), true);
    assert.equal(controls.every(button => button.disabled), true);
    assert.equal(drawPanel.innerHTML.includes('data-elimination-number="0"'), true);
    assert.equal(drawPanel.innerHTML.includes('data-elimination-number="3"'), true);
    assert.equal(callbacks[0].delay, 2000);
    callbacks.shift().callback();
    assert.equal(numberButtons[eliminations].classList.contains("chosen"), true);
    assert.equal(drawPanel.classList.contains("is-revealed"), true);
    assert.equal(resumed, false);
    assert.equal(callbacks[0].delay, 650);
    if (eliminations) {
      assert.equal(Object.values(options).filter(option => option.classes.has("eliminating")).length, eliminations);
    }
    callbacks.shift().callback();
    assert.equal(drawPanel.isConnected, true);
    assert.equal(skipButtons.every(button => !button.hidden), true);
    assert.equal(resumed, false);
    assert.equal(callbacks[0].delay, 1000);
    callbacks.shift().callback();
    assert.equal(drawPanel.isConnected, false);
    assert.equal(skipButtons.every(button => !button.hidden), true);
    assert.equal(Object.values(options).filter(option => option.classes.has("eliminated")).length, eliminations);
    assert.equal(resumed, true);
    assert.equal(state.eliminationResult, eliminations);
    assert.equal(state.eliminationResultQuestion, question);
    assert.match(eliminateButton.innerHTML, new RegExp(`elimination-result-number">${eliminations}<`));
    assert.equal(eliminateButton.classList.contains("elimination-result"), true);
    assert.equal(state.helpExpressionActive, false);
    assert.equal(state.eliminationAnimationActive, false);
    assert.equal(options.A.disabled, false);
    assert.equal(Object.values(options).filter(option => option.disabled).length, eliminations);
    assert.equal(state.selected, options.B.disabled ? null : "B");
    assert.equal(confirmButton.disabled, options.B.disabled);
  });
}

test("eliminar nunca sorteia zero no nível fácil e aumenta a chance nos níveis altos", () => {
  const useEliminateCode = section("function useEliminate()", "function useHint()");
  const runRoll = (difficulty, randomValue) => {
    const question = { difficulty, correct:"A" };
    const state = { confirmed:false, level:0, selected:null, questions:[question], lifelines:{ eliminate:true } };
    const drawPanel = {
      classList:{ add() {}, remove() {} },
      setAttribute() {},
      remove() {}
    };
    const eliminateButton = { disabled:false, classList:{ add() {} } };
    const confirmButton = { disabled:true };
    const lifelines = { appendChild() {} };
    const context = vm.createContext({
      state,
      document:{
        querySelector(selector) {
          if (selector === "#questionBottomTimer") return {};
          if (selector === "#eliminateLifeline") return eliminateButton;
          if (selector === "#confirmAnswer") return confirmButton;
          if (selector === ".quiz-side-panel .lifelines") return lifelines;
          return null;
        },
        querySelectorAll:() => [],
        createElement:() => drawPanel
      },
      Math:{ random:() => randomValue },
      playVoice() {},
      pauseQuestionTimer:() => null,
      updateQuestionExpression() {},
      setTimeout() {}
    });
    vm.runInContext(`${eliminationWeightsCode}\n${useEliminateCode}`, context);
    context.useEliminate();
    return state.eliminationResult;
  };

  assert.equal(runRoll(1, 0), 1);
  assert.equal(runRoll(2, .29), 0);
  assert.equal(runRoll(2, .30), 1);
  assert.equal(runRoll(3, .35), 0);
  assert.equal(runRoll(3, .36), 1);
  assert.equal(runRoll(4, .39), 0);
  assert.equal(runRoll(4, .40), 1);
});

test("resposta e parada usam os valores anunciados", () => {
  for (const correct of [false, true]) {
    let finish;
    let ended;
    const state = {
      level:1, score:1, wallet:0, profile:{},
      selected:correct ? "A" : "B",
      questions:[null, { correct:"A", difficulty:1, reference:"", explanation:"" }]
    };
    const context = vm.createContext({
      state, prizes, gameStorage:{ setItem() {} },
      document:{ querySelector:() => null, querySelectorAll:() => [] },
      clearQuestionTimer() {}, closeHint() {}, playCorrect() {}, playWrong() {},
      playVoice() {},
      setTimeout(callback) { finish = callback; },
      endGame(reason) { ended = reason; }, renderGame() {},
      escapeHtml:value => value
    });
    vm.runInContext(announcementCode + valuesCode + section("function answerQuestion()", "function openQuitConfirmation()"), context);
    context.answerQuestion();
    finish();
    assert.equal(state.score, correct ? 2 : 0);
    assert.equal(state.wallet, correct ? 1 : 0);
    if (!correct) assert.equal(ended, "WRONG");
  }

  const handlers = {};
  const state = { level:1, score:1 };
  const playedSounds = [];
  const randomValues = [.1, .9];
  let confirmation;
  let ended;
  let clearCount = 0;
  let resumeCount = 0;
  const context = vm.createContext({
    state, prizes, Math:{ random:() => randomValues.shift(), floor:Math.floor },
    playVoice(number) { playedSounds.push(number); },
    document:{ querySelector:selector => ({ addEventListener(_event, fn) { handlers[selector] = fn; } }) },
    clearQuestionTimer() { clearCount++; },
    showGameConfirmation(options) {
      confirmation = options;
      handlers[`#${options.cancelId}`] = options.onCancel;
      handlers[`#${options.confirmId}`] = options.onConfirm;
    },
    closeModal() {},
    resumeQuestionTimer() { resumeCount++; },
    endGame(reason) { ended = reason; }
  });
  vm.runInContext(valuesCode + section("function openStopConfirmation()", "function openQuitConfirmation()"), context);
  context.openStopConfirmation();
  assert.deepEqual(playedSounds, [15]);
  assert.equal(clearCount, 0);
  assert.equal(confirmation.label, "Confirmação para parar a partida");
  assert.equal(confirmation.title, "Deseja parar?");
  assert.match(confirmation.detail, /Se parar = <strong>1 talento<\/strong>/);
  assert.match(confirmation.detail, /Se acertar = <strong>2 talentos<\/strong>/);
  assert.equal(confirmation.cancelText, "Não");
  assert.equal(confirmation.confirmText, "Sim");
  handlers["#cancelStop"]();
  assert.equal(clearCount, 0);
  assert.equal(resumeCount, 0);
  context.openStopConfirmation();
  assert.deepEqual(playedSounds, [15, 16]);
  handlers["#stopNow"]();
  assert.equal(state.score, 1);
  assert.equal(ended, "STOP");
  assert.equal(clearCount, 1);
});

test("dezesseis acertos creditam 43 talentos e registram a vitória", () => {
  const earned = [1,1,1,1,1,2,2,2,2,2,4,4,4,4,4,8];
  const state = {
    level:0, score:0, wallet:0.1, profile:{}, selected:"A",
    questions:earned.map(() => ({ correct:"A", difficulty:1, reference:"", explanation:"" }))
  };
  let finish;
  let ended;
  let stored;
  const transitions = [];
  const context = vm.createContext({
    state, prizes, transitions, gameStorage:{ setItem(_key, value) { stored = value; } },
    document:{ querySelector:() => null, querySelectorAll:() => [] },
    clearQuestionTimer() {}, closeHint() {}, playCorrect() {}, playWrong() {},
    playVoice() {},
    setTimeout(callback) { finish = callback; },
    endGame(reason) { ended = reason; }, renderGame() {},
    renderLevelTransition() { transitions.push(state.level); },
    escapeHtml:value => value
  });
  vm.runInContext(announcementCode + valuesCode + section("function answerQuestion()", "function openQuitConfirmation()"), context);
  vm.runInContext("renderLevelTransition = function() { transitions.push(state.level); }", context);
  let total = 0;
  earned.forEach(reward => {
    state.selected = "A";
    context.answerQuestion();
    finish();
    total += reward;
    assert.equal(state.score, total);
    assert.equal(state.wallet, Math.round((total + 0.1) * 100) / 100);
    assert.equal(stored, state.wallet);
  });
  assert.equal(total, 43);
  assert.deepEqual(transitions, [5, 10, 15]);
  assert.equal(ended, "WIN");
});

test("partida na nuvem reutiliza a solicitação de início após falha", async () => {
  const questions = Array.from({ length:16 }, (_, index) => ({ id:`q${index}` }));
  const state = { mode:"PENTATEUCH", screen:"modeSelection" };
  const calls = [];
  const buttons = {};
  let started;
  const context = vm.createContext({
    state, questions, crypto:{ randomUUID:() => "partida" }, console:{ error() {} },
    cloud:{ async quizStart(id, mode, practice) {
      calls.push({ id, mode, practice });
      if (calls.length === 1) throw new Error("rede");
      return { id, position:0, status:"playing", questions:questions.map(question => question.id) };
    } },
    shuffleQuestionOptions:question => question, beginGame:(practice, selected) => { started = { practice, selected }; },
    showModal() {}, closeModal() {}, escapeHtml:value => value,
    document:{ querySelector:selector => buttons[selector] ||= { addEventListener() {} } }
  });
  vm.runInContext(section("async function startCloudGame(", "function beginGame("), context);
  await context.startCloudGame(true);
  assert.equal(state.quizSession, undefined);
  await context.startCloudGame(true);
  assert.deepEqual(calls[0], calls[1]);
  assert.equal(state.quizSession, "partida");
  assert.equal(started.selected.length, 16);
});

test("resposta na nuvem só credita o saldo confirmado e pode ser repetida após falha", async () => {
  const question = { options:["A", "B", "C", "D"], correct:"B" };
  const state = { questions:[question], level:0, selected:"B", wallet:0, quizSession:"sessão" };
  const calls = [];
  let retry;
  let applied;
  const context = vm.createContext({
    state, console:{ error() {} }, clearQuestionTimer() {}, closeHint() {},
    document:{ querySelectorAll:() => [] },
    cloud:{ enabled:true, async quizAnswer(...args) {
      calls.push(args);
      if (calls.length === 1) throw new Error("rede");
      return { correct:true, balance:100, position:1, status:"playing" };
    } },
    errorStub:(_error, again) => { retry = again; },
    resultStub:(_question, correct) => { applied = correct; }
  });
  vm.runInContext(section("function answerQuestion()", "function openStopConfirmation()"), context);
  vm.runInContext("showCloudQuizError = errorStub; applyAnswerResult = resultStub", context);
  context.answerQuestion();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.wallet, 0);
  await retry();
  assert.equal(state.wallet, 1);
  assert.equal(applied, true);
  assert.deepEqual(calls, [["sessão", 0, "B"], ["sessão", 0, "B"]]);
});

test("reinício da economia apaga valores antigos uma vez sem apagar conta ou personagem", () => {
  const entries = new Map([
    ["biblia_account","conta"], ["biblia_player","jogador"], ["biblia_profile","personagem"],
    ["biblia_wallet","43000"], ["biblia_inventory","inventário"],
    ["biblia_unlocked_modes","seções"], ["biblia_sections_initialized","true"],
    ["biblia_attempts_jogador","histórico"], ["biblia_attempts_jogador_library","biblioteca"],
    ["biblia_attempts_outro","histórico outro jogador"]
  ]);
  const gameStorage = {
    get length() { return entries.size; },
    key(index) { return [...entries.keys()][index] ?? null; },
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, value); },
    removeItem(key) { entries.delete(key); }
  };
  const context = vm.createContext({ gameStorage });
  vm.runInContext(section("function resetPreviousEconomy()", "function readStoredState()"), context);
  context.resetPreviousEconomy();
  assert.deepEqual([...entries.keys()].sort(), ["biblia_account","biblia_economy_reset_v2","biblia_player","biblia_profile"]);
  entries.set("biblia_wallet", "12");
  context.resetPreviousEconomy();
  assert.equal(entries.get("biblia_wallet"), "12");
});

test("resultado oferece início e nova partida sem pedir novo cadastro", () => {
  const handlers = {};
  const state = { level:1, score:1, playerName:"Teste", wallet:0, questions:[], trophyEligible:false };
  const app = { innerHTML:"" };
  let destination = "";
  const context = vm.createContext({
    state, app, modes:[], questionLevelCounts:[], gameStorage:{ setItem() {} }, topNavMarkup:() => "", bindTopNav() {},
    document:{ querySelector:selector => ({ addEventListener(_event, fn) { handlers[selector] = fn; } }) },
    clearQuestionTimer() {}, syncBackgroundMusicForScreen() {},
    getPlayerAttempts:() => [],
    getPlayerAttemptKey:() => "teste",
    avatarMarkup:() => "",
    escapeHtml:value => value,
    formatAttemptDate:() => "",
    renderLobby() { destination = "inicio"; },
    renderModeSelection() { destination = "modo"; }
  });
  vm.runInContext(section("function endGame(reason)", "function showModal("), context);
  context.endGame("STOP");
  assert.match(app.innerHTML, /id="playAgain">Jogar novamente/);
  assert.match(app.innerHTML, /id="resultHome">Voltar ao início/);
  assert.doesNotMatch(app.innerHTML, /lobby/i);
  handlers["#resultHome"]();
  assert.equal(destination, "inicio");
  handlers["#playAgain"]();
  assert.equal(destination, "modo");
  assert.equal(state.score, 0);
});
