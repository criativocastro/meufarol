const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("menu principal aparece na espera e no resultado, mas não durante a partida", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const app = { innerHTML:"" };
  let bindings = 0;
  const context = vm.createContext({
    app, state:{}, topNavMarkup:() => "<nav>menu</nav>", bindTopNav() { bindings++; },
    document:{ querySelector:() => ({ textContent:"", addEventListener() {} }) }
  });
  vm.runInContext(source, context);
  context.challengePage("<p>Espera</p>");
  assert.match(app.innerHTML, /<nav>menu<\/nav>/);
  assert.equal(bindings, 1);
  context.challengePage("<p>Partida</p>", true);
  assert.doesNotMatch(app.innerHTML, /<nav>menu<\/nav>/);
  assert.equal(bindings, 1);
});

test("menu não permite sair durante uma operação de desafio pendente", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const nav = { inert:false };
  let resolveRequest;
  const context = vm.createContext({
    state:{ screen:"challenge" }, nav, cloud:{ enabled:true },
    document:{ querySelector:selector => selector === ".top-nav" ? nav : null, querySelectorAll:() => [] },
    setInterval:() => 1, console
  });
  vm.runInContext(source, context);
  context.requestStub = () => new Promise(resolve => { resolveRequest = resolve; });
  vm.runInContext("challengeRequest = requestStub; challengeRenderRoom = () => {};", context);
  const operation = vm.runInContext('challengeAction("ready", { code:"123456" })', context);
  assert.equal(nav.inert, true);
  resolveRequest({ code:"123456" });
  assert.equal((await operation).code, "123456");
  assert.equal(nav.inert, false);
});

test("resposta não é ignorada por consulta em andamento nem substituída por resultado antigo", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  let resolvePoll;
  const calls = [];
  const context = vm.createContext({
    state:{ screen:"challenge" },
    document:{ querySelectorAll:() => [], querySelector:() => null },
    setInterval:() => 1,
    console
  });
  vm.runInContext(source, context);
  context.requestStub = (action) => {
    calls.push(action);
    if (action === "status") return new Promise(resolve => { resolvePoll = resolve; });
    return Promise.resolve({ code:"123456", answered:true });
  };
  vm.runInContext(`
    challengeRoom = "123456";
    challengeTimer = 1;
    challengeRequest = requestStub;
    challengeRenderRoom = () => {};
  `, context);
  const poll = vm.runInContext("challengePoll()", context);
  await vm.runInContext('challengeAction("answer", { code:"123456", answer:0 })', context);
  resolvePoll({ code:"123456", answered:false });
  await poll;
  assert.deepEqual(calls, ["status", "answer"]);
  assert.equal(vm.runInContext("challengeState.answered", context), true);
});

test("alternativa escolhida e resposta correta são destacadas nas fases adequadas", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({ escapeHtml:value => value });
  vm.runInContext(source, context);
  context.room = {
    phase:{ name:"answer" }, player:true, answered:true, selected:0,
    question:{ options:["A","B","C","D"] }
  };
  let html = vm.runInContext("challengeOptions(room)", context);
  assert.match(html, /class="is-selected" data-answer="0" disabled/);
  assert.match(html, /class="is-dimmed" data-answer="1" disabled/);
  context.room.phase.name = "reveal";
  context.room.question.correct = 1;
  html = vm.runInContext("challengeOptions(room)", context);
  assert.match(html, /class="is-dimmed" data-answer="0" disabled/);
  assert.match(html, /class="is-correct" data-answer="1" disabled/);
});

test("barra de tempo começa preenchida conforme o tempo decorrido", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({});
  vm.runInContext(source, context);
  const html = vm.runInContext('challengeTimerBar({ startsAt:1000, endsAt:21000 }, 6000)', context);
  assert.match(html, /aria-valuenow="25"/);
  assert.match(html, /--timer-start:25%;--timer-duration:15000ms/);
});

test("código da sala pode ser copiado pelo botão de compartilhar", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  let copied = "";
  const button = { textContent:"Copiar", classList:{ add() {}, remove() {} } };
  const context = vm.createContext({
    navigator:{ clipboard:{ writeText:async value => { copied = value; } } },
    setTimeout:() => {}
  });
  vm.runInContext(source, context);
  await vm.runInContext('copyChallengeRoomCode("123456", button)', Object.assign(context, { button }));
  assert.equal(copied, "123456");
  assert.equal(button.textContent, "Copiado!");
});

test("pódio ao vivo mostra até três líderes na classificação", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({
    escapeHtml:value => value,
    avatarMarkup:() => '<div class="svg-avatar"></div>'
  });
  vm.runInContext(source, context);
  context.players = [
    { name:"Ana", score:20, avatar:{} },
    { name:"Bia", score:15, avatar:{} },
    { name:"Caio", score:10, avatar:{} },
    { name:"Davi", score:5, avatar:{} }
  ];
  const html = vm.runInContext("challengePodium(players)", context);
  assert.match(html, /place-1[\s\S]*Ana/);
  assert.match(html, /place-2[\s\S]*Bia/);
  assert.match(html, /place-3[\s\S]*Caio/);
  assert.doesNotMatch(html, /Davi/);
});

test("sala de espera mostra status individual de confirmação", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({
    escapeHtml:value => value,
    avatarMarkup:() => '<div class="svg-avatar"></div>',
    cloud:{ enabled:true, userId:() => "host" }
  });
  vm.runInContext(source, context);
  context.players = [
    { id:"host", name:"Organizador", score:0, ready:true, avatar:{} },
    { id:"guest", name:"Convidado", score:0, ready:false, avatar:{} }
  ];
  const html = vm.runInContext('challengeRanking(players, null, true, true, "host")', context);
  assert.match(html, /<span>1º<\/span>[\s\S]*Organizador[\s\S]*challenge-player-status creator[\s\S]*Criador do jogo/);
  assert.match(html, /<span>2º<\/span>[\s\S]*Convidado[\s\S]*challenge-player-status pending[\s\S]*Falta confirmar/);
});

test("classificação e pódio mostram posições sequenciais mesmo com empate", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({
    escapeHtml:value => value,
    avatarMarkup:() => '<div class="svg-avatar"></div>'
  });
  vm.runInContext(source, context);
  context.players = [
    { id:"a", name:"Ana", score:10 },
    { id:"b", name:"Bia", score:10 }
  ];
  assert.match(vm.runInContext("challengeRanking(players)", context), /<span>1º<\/span>[\s\S]*Ana[\s\S]*<span>2º<\/span>[\s\S]*Bia/);
  assert.match(vm.runInContext("challengePodium(players)", context), /1º lugar[\s\S]*Ana[\s\S]*2º lugar[\s\S]*Bia/);
});

test("servidor antigo é detectado antes de criar ou entrar em uma sala", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({
    cloud:{ enabled:true, challenge:async () => ({ balance:100000 }) }
  });
  vm.runInContext(source, context);
  await assert.rejects(vm.runInContext('challengeRequest("balance")', context), /servidor de desafios está desatualizado/i);
});

test("Desafiar envia protocolo de talentos e atualiza o saldo", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const calls = [];
  const state = { wallet:0 };
  const context = vm.createContext({
    state, cloud:{ enabled:true, async challenge(action, input) {
      calls.push({ action, input:JSON.parse(JSON.stringify(input)) });
      return action === "balance" ? { protocol:3, balance:1234 } : { code:"123456", hostId:"ana", balance:1000 };
    } }
  });
  vm.runInContext(source, context);
  await vm.runInContext('challengeRequest("balance")', context);
  assert.equal(state.wallet, 12.34);
  await vm.runInContext('challengeRequest("join", { code:"123456" })', context);
  assert.deepEqual(calls[1], { action:"join", input:{ code:"123456", protocol:3 } });
  assert.equal(state.wallet, 10);
});

test("criação pendente conserva o identificador após falha e recuperação", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const entries = new Map();
  const calls = [];
  const context = vm.createContext({
    window:{ localStorage:{
      getItem:key => entries.get(key) || null,
      setItem:(key, value) => entries.set(key, value),
      removeItem:key => entries.delete(key)
    } },
    cloud:{ enabled:true, userId:() => "ana" },
    state:{ profile:{ sex:"female" } },
    crypto:{ randomUUID:() => "id-persistente" },
    playerTrophyProgress:() => ({ level:"I" }), getLibraryData:() => ({}), console
  });
  vm.runInContext(source, context);
  context.actionStub = async (action, input) => {
    calls.push({ action, input:JSON.parse(JSON.stringify(input)) });
    return calls.length === 1 ? undefined : { code:"123456" };
  };
  vm.runInContext("challengeAction = actionStub", context);
  await vm.runInContext('challengeCreate({ kind:"custom" }, [{ text:"teste" }])', context);
  assert.equal(entries.size, 1);
  await vm.runInContext("retryChallengeCreation()", context);
  assert.deepEqual(calls[1], calls[0]);
  assert.equal(calls[0].input.requestId, "id-persistente");
  assert.equal(entries.size, 0);
});

test("descarte de criação preserva a recuperação se a sala já existe", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const entries = new Map([["meu_farol_challenge_pending:ana", JSON.stringify({ requestId:"pedido", input:{} })]]);
  const errors = [];
  let created = true;
  const context = vm.createContext({
    window:{ localStorage:{ getItem:key => entries.get(key) || null, removeItem:key => entries.delete(key) } },
    cloud:{ userId:() => "ana", cancelPendingChallenge:async () => ({ created }) },
    document:{ querySelectorAll:() => [], querySelector:() => null }, console:{ error() {} },
    errorStub:error => errors.push(error.message), renderStub:async () => {}
  });
  vm.runInContext(source, context);
  vm.runInContext("challengeErrorMessage = errorStub; renderChallenge = renderStub", context);
  await vm.runInContext("discardChallengeCreation()", context);
  assert.equal(entries.size, 1);
  assert.match(errors[0], /já foi criada/i);
  created = false;
  await vm.runInContext("discardChallengeCreation()", context);
  assert.equal(entries.size, 0);
});

test("Desafiar não usa a carteira local sem Supabase", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({ cloud:{ enabled:false } });
  vm.runInContext(source, context);
  await assert.rejects(vm.runInContext('challengeRequest("balance")', context), /somente com uma conta conectada ao Supabase/i);
});

test("participante vê o status da própria presença em destaque", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  assert.match(source, /challenge-own-status \${ownPlayer\.ready \? "confirmed" : "pending"}/);
  assert.match(source, /Sua presença: <strong>\${ownPlayer\.ready \? "Confirmado" : "Falta confirmar"}/);
  assert.match(source, /ownPlayer\?\.ready[\s\S]*Sair da sala[\s\S]*Confirmar presença/);
  assert.match(source, /hostId:room\.hostId/);
  assert.match(source, /Cancelar partida/);
});

test("seções exigem entre cinco e dezesseis perguntas enquanto perguntas próprias mantêm o limite ampliado", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({});
  vm.runInContext(source, context);
  assert.deepEqual(
    JSON.parse(JSON.stringify(vm.runInContext('challengeQuestionCountLimits("section", 77)', context))),
    { min:5, max:16 }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(vm.runInContext('challengeQuestionCountLimits("section", 8)', context))),
    { min:5, max:8 }
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(vm.runInContext('challengeQuestionCountLimits("custom", 8)', context))),
    { min:1, max:100 }
  );
});

test("desafios usam o nome de usuário da conta sem solicitar um nome", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  const context = vm.createContext({
    state:{ account:{ username:"ana.silva" }, playerName:"Ana Silva", profile:{ sex:"female" } },
    escapeHtml:value => value,
    avatarMarkup:() => '<div class="svg-avatar">avatar</div>'
  });
  vm.runInContext(source, context);
  assert.equal(vm.runInContext("challengePlayerName()", context), "ana.silva");
  assert.match(vm.runInContext("challengePlayerIdentity()", context), /challenge-avatar[\s\S]*challenge-avatar-layers/);
  assert.match(vm.runInContext("challengePlayerIdentity()", context), /Você aparecerá na sala como[\s\S]*@ana\.silva/);
  assert.doesNotMatch(source.slice(source.indexOf("function challengeJoinForm()"), source.indexOf("function challengeCreateForm()")), /name="name"/);
  assert.doesNotMatch(source.slice(source.indexOf("function challengeCreateForm()"), source.indexOf("function challengeQuestionForm(")), /name="name"/);
});

test("consultas do mesmo estado atualizam a barra sem reconstruir os botões", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "challenge.js"), "utf8");
  let renders = 0;
  let progress;
  const timer = { setAttribute(_name, value) { progress = value; } };
  const context = vm.createContext({
    state:{ screen:"challenge" },
    document:{
      querySelector:selector => selector === ".challenge-room-header" ? {} : selector === ".challenge-timer" ? timer : null,
      querySelectorAll:() => []
    },
    escapeHtml:value => value,
    formatTalents:value => String(value),
    render() { renders++; }
  });
  vm.runInContext(source, context);
  vm.runInContext(`
    challengePage = render;
    challengeState = {
      code:"123456", host:false, player:true, fee:0, capacity:10, count:1, balance:100,
      phase:{ name:"answer", index:0, startsAt:1000, endsAt:21000 }, now:1000,
      question:{ text:"Pergunta", options:["A","B","C","D"] },
      answered:false, selected:null, players:[], awards:null
    };
    challengeRenderRoom();
    challengeState.now = 6000;
    challengeRenderRoom();
  `, context);
  assert.equal(renders, 1);
  assert.equal(progress, "25");
});
