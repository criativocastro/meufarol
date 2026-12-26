let challengeTimer;
let challengeBusy = false;
let challengePolling = false;
let challengeRevision = 0;
let challengeRoom = "";
let challengeState;
let challengeErrorText = "";
let challengeViewKey = "";

function challengeId() {
  return cloud.userId();
}

async function challengeRequest(action, input = {}) {
  if (!cloud.enabled) throw new Error("O Desafiar está disponível somente com uma conta conectada ao Supabase.");
  const result = await cloud.challenge(action, action === "balance" ? input : { ...input, protocol:3 });
  if (!result || (action === "balance" && result.protocol !== 3) ||
      (result.code && typeof result.hostId !== "string")) {
    throw new Error("O servidor de desafios está desatualizado. Reinicie o servidor e atualize todas as abas antes de continuar.");
  }
  if (typeof state !== "undefined" && Number.isSafeInteger(result.balance) && result.balance >= 0) state.wallet = result.balance / 100;
  return result;
}

function challengePendingKey() {
  return `meu_farol_challenge_pending:${challengeId()}`;
}

function challengePendingCreate() {
  const value = window.localStorage.getItem(challengePendingKey());
  if (!value) return null;
  const pending = JSON.parse(value);
  if (!pending || typeof pending.requestId !== "string" || !pending.input || typeof pending.input !== "object") {
    throw new Error("A criação pendente da sala está inválida.");
  }
  return pending;
}

function leaveChallengeView() {
  clearInterval(challengeTimer);
  challengeTimer = null;
  challengeRoom = "";
  challengeState = null;
  challengeViewKey = "";
  challengeRevision++;
}

function challengePage(content, playing = false) {
  app.innerHTML = `<main class="challenge-page">${playing ? "" : topNavMarkup("challenge")}<header><button id="challengeHome">← Início</button><h1>Desafiar</h1></header>
    <div class="challenge-content">
    <div id="challengeError" role="alert"></div>${content}</div></main>`;
  if (!playing) bindTopNav();
  document.querySelector("#challengeError").textContent = challengeErrorText;
  document.querySelector("#challengeHome").addEventListener("click", () => {
    leaveChallengeView();
    state.screen = "lobby";
    renderLobby();
  });
}

function challengeErrorMessage(error) {
  challengeErrorText = error.message || "Não foi possível acessar o servidor local.";
  const node = document.querySelector("#challengeError");
  if (node) node.textContent = challengeErrorText;
  console.error("Erro no Desafiar:", error);
}

async function renderChallenge() {
  clearInterval(challengeTimer);
  challengeTimer = null;
  challengeRoom = "";
  challengeRevision++;
  challengeErrorText = "";
  state.screen = "challenge";
  if (!cloud.enabled) {
    challengePage(`<section class="challenge-card"><h2>Desafiar indisponível</h2><p>Para participar, configure o Supabase e entre na sua conta.</p></section>`);
    return;
  }
  let pending;
  try { pending = challengePendingCreate(); }
  catch (error) {
    challengePage('<section class="challenge-card"><h2>Não foi possível carregar a sala pendente</h2></section>');
    challengeErrorMessage(error);
    return;
  }
  challengePage(`<section class="challenge-card"><h2>Jogue com seus amigos</h2><p id="challengeBalance">Consultando talentos…</p><div class="challenge-actions"><button id="challengeJoin">Entrar em uma sala</button><button id="challengeCreate">Criar uma sala</button>${pending ? '<button id="challengeRecover">Retomar criação pendente</button><button id="challengeDiscard">Descartar criação pendente</button>' : ""}</div><p>Cada jogador entra com a própria conta e usa o código da sala.</p></section>`);
  const join = document.querySelector("#challengeJoin");
  const create = document.querySelector("#challengeCreate");
  const recover = document.querySelector("#challengeRecover");
  const discard = document.querySelector("#challengeDiscard");
  join.disabled = true;
  create.disabled = true;
  if (recover) recover.disabled = true;
  if (discard) discard.disabled = true;
  join.addEventListener("click", challengeJoinForm);
  create.addEventListener("click", challengeCreateForm);
  recover?.addEventListener("click", retryChallengeCreation);
  discard?.addEventListener("click", discardChallengeCreation);
  try {
    const result = await challengeRequest("balance");
    const balance = document.querySelector("#challengeBalance");
    if (balance && document.querySelector("#challengeJoin") === join) {
      balance.textContent = `Talentos: ${formatTalents(result.balance / 100)}`;
      join.disabled = false;
      create.disabled = Boolean(pending);
      if (recover) recover.disabled = false;
      if (discard) discard.disabled = false;
    }
  } catch (error) { challengeErrorMessage(error); }
}

function challengeProfile() {
  return { sex:state.profile.sex, svgParts:state.profile.svgParts };
}

function challengePlayerName() {
  return String(state.account?.username || "").trim();
}

function challengePlayerIdentity() {
  const name = challengePlayerName();
  if (!name) {
    return `<div class="challenge-player-identity challenge-player-missing">
      <i class="challenge-avatar">${challengeAvatar(challengeProfile())}</i>
      <span><small>Identificação da sala</small><strong>Cadastre um nome de usuário para participar</strong>
      <button type="button" id="challengeAccount">Entrar ou cadastrar</button></span>
    </div>`;
  }
  return `<div class="challenge-player-identity">
    <i class="challenge-avatar">${challengeAvatar(challengeProfile())}</i>
    <span><small>Você aparecerá na sala como</small><strong>@${escapeHtml(name)}</strong></span>
  </div>`;
}

function bindChallengeIdentity() {
  document.querySelector("#challengeAccount")?.addEventListener("click", () => openAccountFlow());
  return !!challengePlayerName();
}

function challengeSectionQuestions(section) {
  const mode = modes.find(item => item.value === section);
  const seen = new Set();
  return questions.filter(question => {
    if (!mode.books.includes(question.book) || seen.has(question.id)) return false;
    seen.add(question.id);
    return true;
  });
}

function challengeQuestionCountLimits(kind, available) {
  return kind === "section"
    ? { min:5, max:Math.min(16, available) }
    : { min:1, max:100 };
}

function challengeJoinForm() {
  challengePage(`<section class="challenge-card"><h2>Entrar em uma sala</h2>
    <form id="challengeJoinForm">${challengePlayerIdentity()}
    <label>Código da sala<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label>
    <p>Entrar na sala é gratuito. A taxa da partida é cobrada ao iniciar.</p>
    <div class="challenge-actions"><button type="button" id="challengeBack">Voltar</button><button>Entrar</button></div></form></section>`);
  document.querySelector("#challengeBack").addEventListener("click", renderChallenge);
  if (!bindChallengeIdentity()) document.querySelector("#challengeJoinForm button:last-child").disabled = true;
  document.querySelector("#challengeJoinForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await challengeAction("join", { code:form.get("code"), name:challengePlayerName(), avatar:challengeProfile() });
  });
}

function challengeCreateForm() {
  const sections = modes.filter(mode => mode.books && state.unlockedModes.includes(mode.value));
  challengePage(`<section class="challenge-card"><h2>Criar uma sala</h2>
    <p>Custo de criação: 50 talentos. Até três jogadores: prêmio integral para o primeiro; a partir de quatro: 50%, 35% e 15%. Empates dividem os prêmios das posições.</p>
    <form id="challengeSetup">
      ${challengePlayerIdentity()}
      <label>Taxa de cada jogador (0 a 100)<input name="fee" type="number" min="0" max="100" step="0.01" value="0" required></label>
      <label>Perguntas<select name="kind" id="challengeKind"><option value="section">Seção do jogo</option><option value="custom">Criar minhas perguntas</option></select></label>
      <label id="challengeSectionLabel">Seção<select name="section" id="challengeSection">${sections.map(mode => {
        const available = challengeSectionQuestions(mode.value).length;
        return `<option value="${mode.value}" ${available < 5 ? "disabled" : ""}>${escapeHtml(mode.name)}${available < 5 ? ` — indisponível (${available}/5 perguntas)` : ""}</option>`;
      }).join("")}</select></label>
      <label>Quantidade de perguntas<input name="count" id="challengeCount" type="number" min="5" max="16" value="5" required></label>
      <small id="challengeAvailable"></small>
      <p>O limite é de 10 jogadores por nível. Com perguntas próprias, você apenas organiza; com uma seção, você também joga.</p>
      <div class="challenge-actions"><button type="button" id="challengeBack">Voltar</button><button>Continuar</button></div>
    </form></section>`);
  document.querySelector("#challengeBack").addEventListener("click", renderChallenge);
  if (!bindChallengeIdentity()) document.querySelector("#challengeSetup button:last-child").disabled = true;
  const kind = document.querySelector("#challengeKind");
  const section = document.querySelector("#challengeSection");
  const count = document.querySelector("#challengeCount");
  function update() {
    const custom = kind.value === "custom";
    document.querySelector("#challengeSectionLabel").hidden = custom;
    const available = challengeSectionQuestions(section.value).length;
    const limits = challengeQuestionCountLimits(kind.value, available);
    count.min = limits.min;
    count.max = limits.max;
    if (Number(count.value) < limits.min) count.value = limits.min;
    if (Number(count.value) > Number(count.max)) count.value = count.max;
    document.querySelector("#challengeAvailable").textContent = custom
      ? "Você preencherá cada pergunta na próxima tela."
      : `${available} perguntas disponíveis nesta seção. Selecione de 5 a ${limits.max}.`;
  }
  kind.addEventListener("change", update);
  section.addEventListener("change", update);
  update();
  document.querySelector("#challengeSetup").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const settings = { name:challengePlayerName(), fee:Number(data.get("fee")), kind:data.get("kind"), count:Number(data.get("count")), section:data.get("section") };
    if (settings.kind === "custom") {
      challengeQuestionForm(settings);
    } else {
      const selected = challengeSectionQuestions(settings.section).sort(() => Math.random() - 0.5).slice(0, settings.count);
      challengeCreate(settings, selected.map(question => ({ text:question.text, options:question.options, correct:"ABCD".indexOf(question.correct) })));
    }
  });
}

function challengeQuestionForm(settings) {
  challengePage(`<section class="challenge-card"><h2>Crie suas perguntas</h2><form id="challengeQuestions">
    ${Array.from({ length:settings.count }, (_, index) => `<fieldset><legend>Pergunta ${index + 1}</legend>
      <label>Enunciado<textarea name="text-${index}" maxlength="500" required></textarea></label>
      ${["A","B","C","D"].map((letter, option) => `<label>Opção ${letter}<input name="option-${index}-${option}" maxlength="250" required></label>`).join("")}
      <label>Resposta correta<select name="correct-${index}">${["A","B","C","D"].map((letter, option) => `<option value="${option}">${letter}</option>`).join("")}</select></label>
    </fieldset>`).join("")}
    <div class="challenge-actions"><button type="button" id="challengeBack">Voltar</button><button>Criar sala · 50 talentos</button></div></form></section>`);
  document.querySelector("#challengeBack").addEventListener("click", challengeCreateForm);
  document.querySelector("#challengeQuestions").addEventListener("submit", event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const items = Array.from({ length:settings.count }, (_, index) => ({
      text:form.get(`text-${index}`),
      options:Array.from({ length:4 }, (_, option) => form.get(`option-${index}-${option}`)),
      correct:Number(form.get(`correct-${index}`))
    }));
    challengeCreate(settings, items);
  });
}

async function challengeCreate(settings, items) {
  const numerals = ["I","II","III","IV","V","VI","VII","VIII","IX","X"];
  const level = numerals.indexOf(playerTrophyProgress(getLibraryData()).level) + 1;
  try {
    const input = { ...settings, level, questions:items, avatar:challengeProfile() };
    const pending = challengePendingCreate();
    if (pending) {
      challengeErrorMessage(new Error("Existe uma criação pendente. Volte e selecione Retomar criação pendente."));
      return;
    }
    window.localStorage.setItem(challengePendingKey(), JSON.stringify({ requestId:crypto.randomUUID(), input }));
    await retryChallengeCreation();
  } catch (error) {
    challengeErrorMessage(error);
  }
}

async function retryChallengeCreation() {
  try {
    const pending = challengePendingCreate();
    if (!pending) throw new Error("Não há criação de sala pendente.");
    const result = await challengeAction("create", { ...pending.input, requestId:pending.requestId });
    if (result?.code || result?.cancelled) window.localStorage.removeItem(challengePendingKey());
  } catch (error) {
    challengeErrorMessage(error);
  }
}

async function discardChallengeCreation() {
  if (challengeBusy) return;
  challengeBusy = true;
  const buttons = Array.from(document.querySelectorAll(".challenge-card button"))
    .map(button => ({ button, disabled:button.disabled }));
  buttons.forEach(({ button }) => { button.disabled = true; });
  const nav = document.querySelector(".top-nav");
  if (nav) nav.inert = true;
  try {
    const pending = challengePendingCreate();
    if (!pending) throw new Error("Não há criação de sala pendente.");
    const result = await cloud.cancelPendingChallenge(pending.requestId);
    if (typeof result?.created !== "boolean") throw new Error("Resposta inválida ao descartar a criação.");
    if (result.created) throw new Error("A sala já foi criada. Retome a criação para acessá-la.");
    window.localStorage.removeItem(challengePendingKey());
    await renderChallenge();
  } catch (error) {
    challengeErrorMessage(error);
    buttons.forEach(({ button, disabled }) => { button.disabled = disabled; });
  } finally {
    challengeBusy = false;
    if (nav) nav.inert = false;
  }
}

async function challengeAction(action, input = {}) {
  if (challengeBusy) return;
  challengeBusy = true;
  const revision = ++challengeRevision;
  const buttons = Array.from(document.querySelectorAll("#challengeHome, .challenge-card button"))
    .map(button => ({ button, disabled:button.disabled }));
  buttons.forEach(({ button }) => { button.disabled = true; });
  const nav = document.querySelector(".top-nav");
  if (nav) nav.inert = true;
  try {
    const result = await challengeRequest(action, input);
    if (revision !== challengeRevision || state.screen !== "challenge") return;
    if (result.left) {
      clearInterval(challengeTimer);
      challengeTimer = null;
      challengeRoom = "";
      challengeState = null;
      challengeErrorText = "";
      state.screen = "lobby";
      renderLobby();
      return;
    }
    if (result.cancelled) {
      clearInterval(challengeTimer);
      challengeTimer = null;
      challengeRoom = "";
      challengeState = null;
      challengeErrorText = "";
      state.screen = "lobby";
      renderLobby();
      return result;
    }
    challengeErrorText = "";
    const errorNode = document.querySelector("#challengeError");
    if (errorNode) errorNode.textContent = "";
    challengeRoom = result.code;
    challengeState = result;
    challengeRenderRoom();
    if (!challengeTimer) challengeTimer = setInterval(challengePoll, cloud.enabled ? 500 : 250);
    return result;
  } catch (error) {
    if (revision === challengeRevision && state.screen === "challenge") challengeErrorMessage(error);
  } finally {
    buttons.forEach(({ button, disabled }) => { button.disabled = disabled; });
    challengeBusy = false;
    if (nav) nav.inert = false;
  }
}

async function challengePoll() {
  if (state.screen !== "challenge" || !challengeRoom || challengeBusy || challengePolling) return;
  challengePolling = true;
  const revision = challengeRevision;
  const code = challengeRoom;
  try {
    const result = await challengeRequest("status", { code });
    if (revision !== challengeRevision || state.screen !== "challenge") return;
    if (result.cancelled) {
      clearInterval(challengeTimer);
      challengeTimer = null;
      challengeRoom = "";
      challengeState = null;
      challengeErrorText = "";
      state.screen = "lobby";
      renderLobby();
      return;
    }
    challengeState = result;
    challengeRenderRoom();
  } catch (error) {
    if (revision === challengeRevision && state.screen === "challenge") challengeErrorMessage(error);
  } finally { challengePolling = false; }
}

function challengeAvatar(profile) {
  const safeProfile = profile && typeof profile === "object" ? profile : { sex:"male" };
  return avatarMarkup("neutral", true, safeProfile).replace('class="svg-avatar', 'class="challenge-avatar-layers');
}

function challengeRanking(players, awards, removable = false, showStatus = false, creatorId = "") {
  return `<ol class="challenge-ranking">${players.map((player, index) => {
    const creator = player.id === creatorId;
    return `<li>
    <span>${index + 1}º</span><i class="challenge-avatar">${challengeAvatar(player.avatar)}</i>
    <strong>${escapeHtml(player.name)}</strong>
    ${showStatus ? `<small class="challenge-player-status ${creator ? "creator" : player.ready ? "confirmed" : "pending"}">${creator ? "Criador do jogo" : player.ready ? "Confirmado" : "Falta confirmar"}</small>` : ""}
    <b>${player.score} pontos</b>
    ${awards ? `<small>♛ ${formatTalents((awards[player.id] || 0) / 100)}</small>` : ""}
    ${removable && player.id !== challengeId() ? `<button class="challenge-remove" data-remove-player="${escapeHtml(player.id)}">Retirar</button>` : ""}
    </li>`;
  }).join("")}</ol>`;
}

function confirmChallengeLeave(code) {
  showModal(`<h2>Sair da sala?</h2>
    <p>Você deixará de participar desta sala até entrar novamente.</p>
    <div class="modal-actions">
      <button class="modal-secondary" id="challengeCancelLeave">Não</button>
      <button class="modal-primary" id="challengeConfirmLeave">Sim</button>
    </div>`);
  document.querySelector("#challengeCancelLeave").addEventListener("click", closeModal);
  document.querySelector("#challengeConfirmLeave").addEventListener("click", () => {
    closeModal();
    challengeAction("leave", { code });
  });
}

function confirmChallengeCancel(code) {
  showModal(`<h2>Cancelar a partida?</h2>
    <p>A sala será encerrada para todos os participantes.</p>
    <div class="modal-actions">
      <button class="modal-secondary" id="challengeKeepRoom">Não</button>
      <button class="modal-primary" id="challengeCancelRoom">Sim</button>
    </div>`);
  document.querySelector("#challengeKeepRoom").addEventListener("click", closeModal);
  document.querySelector("#challengeCancelRoom").addEventListener("click", () => {
    closeModal();
    challengeAction("cancel", { code });
  });
}

function challengeTimerProgress(current, now) {
  const duration = current.endsAt - current.startsAt;
  const elapsed = Math.max(0, Math.min(duration, now - current.startsAt));
  return elapsed / duration * 100;
}

function challengeTimerBar(current, now) {
  const duration = current.endsAt - current.startsAt;
  const progress = challengeTimerProgress(current, now);
  const remaining = duration * (1 - progress / 100);
  return `<div class="challenge-timer" role="progressbar" aria-label="Tempo decorrido" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}">
    <span style="--timer-start:${progress}%;--timer-duration:${remaining}ms"></span></div>`;
}

function challengePodium(players) {
  return `<div class="challenge-live-podium">${players.slice(0, 3).map((player, index) => `
    <article class="place-${index + 1}">
      <span>${index + 1}º lugar</span>
      <i class="challenge-avatar">${challengeAvatar(player.avatar)}</i>
      <strong>${escapeHtml(player.name)}</strong>
      <b>${player.score} pontos</b>
    </article>`).join("")}</div>`;
}

function challengeOptions(room) {
  const revealing = room.phase.name === "reveal";
  return `<div class="challenge-options">${room.question.options.map((option, index) => {
    let style = "";
    if (revealing) style = index === room.question.correct ? "is-correct" : "is-dimmed";
    else if (room.answered && room.selected !== null) style = index === room.selected ? "is-selected" : "is-dimmed";
    const disabled = revealing || !room.player || room.answered;
    return `<button class="${style}" data-answer="${index}" ${disabled ? "disabled" : ""}><b>${"ABCD"[index]}</b> ${escapeHtml(option)}</button>`;
  }).join("")}</div>`;
}

async function copyChallengeRoomCode(code, button) {
  try {
    await navigator.clipboard.writeText(code);
    button.textContent = "Copiado!";
    button.classList.add("copied");
    setTimeout(() => {
      button.textContent = "Copiar";
      button.classList.remove("copied");
    }, 1800);
  } catch (error) {
    challengeErrorMessage(new Error("Não foi possível copiar o código. Selecione-o e copie manualmente."));
  }
}

function challengeRenderRoom() {
  if (state.screen !== "challenge" || !challengeState) return;
  const room = challengeState;
  const current = room.phase;
  const reveal = current.name === "finished" ? Math.min(3, Math.floor((room.now - room.finishedAt) / 2000) + 1) : null;
  const viewKey = JSON.stringify({
    code:room.code, host:room.host, hostId:room.hostId, player:room.player, fee:room.fee, capacity:room.capacity,
    count:room.count, balance:room.balance, phase:current, question:room.question,
    answered:room.answered, selected:room.selected,
    players:["waiting", "ranking", "finished"].includes(current.name) ? room.players : null,
    awards:room.awards, reveal
  });
  if (challengeViewKey === viewKey && document.querySelector(".challenge-room-header")) {
    const timer = document.querySelector(".challenge-timer");
    if (timer) timer.setAttribute("aria-valuenow", String(Math.round(challengeTimerProgress(current, room.now))));
    return;
  }
  challengeViewKey = viewKey;
  let body;
  if (current.name === "waiting") {
    const ownPlayer = room.players.find(player => player.id === challengeId());
    const creatorId = room.hostId || "";
    const confirmedCount = room.players.filter(player => player.id === creatorId || player.ready).length;
    const ownStatus = room.host
      ? `<p class="challenge-own-status confirmed">Sua presença: <strong>Confirmado automaticamente como criador</strong></p>`
      : ownPlayer
        ? `<p class="challenge-own-status ${ownPlayer.ready ? "confirmed" : "pending"}">Sua presença: <strong>${ownPlayer.ready ? "Confirmado" : "Falta confirmar"}</strong></p>`
        : "";
    body = `<h2>Sala</h2><p>Compartilhe o código com seus convidados.</p>
      <p>Jogadores: ${room.players.length}/${room.capacity} · Taxa: ${formatTalents(room.fee / 100)} talentos</p>
      ${challengeRanking(room.players, null, room.host, true, creatorId)}
      <p>${confirmedCount} de ${room.players.length} jogadores confirmaram presença.</p>
      ${ownStatus}
      <div class="challenge-actions">${room.player && !room.host
        ? ownPlayer?.ready
          ? '<button id="challengeLeave">Sair da sala</button>'
          : '<button id="challengeReady">Confirmar presença</button>'
        : ""}
      ${room.host ? '<button id="challengeStart">Iniciar partida</button><button class="challenge-cancel-room" id="challengeCancel" type="button">Cancelar partida</button>' : ""}</div>`;
  } else if (current.name === "announcement") {
    body = `<h2>Pergunta ${current.index + 1}</h2><p>Prepare-se…</p>`;
  } else if (current.name === "question" || current.name === "answer" || current.name === "reveal") {
    body = `<h2>Pergunta ${current.index + 1} de ${room.count}</h2><p class="challenge-question">${escapeHtml(room.question.text)}</p>
      <p>${current.name === "question" ? "As alternativas aparecerão em instantes…" : current.name === "reveal" ? "Resposta correta" : "Tempo para responder"}</p>
      ${current.name === "answer" ? challengeTimerBar(current, room.now) : ""}
      ${current.name !== "question" ? challengeOptions(room) : ""}
      ${current.name === "answer" && room.answered ? "<p>Resposta registrada!</p>" : ""}`;
  } else if (current.name === "ranking") {
    body = `<h2>Classificação</h2>${challengePodium(room.players)}${challengeRanking(room.players)}<p>Próxima etapa…</p>`;
  } else {
    const podium = room.players.slice(0, 3).map((player, index) => ({ player, index })).reverse()
      .filter(({ index }) => index >= 3 - reveal);
    body = `<h2>Resultado final</h2><p>Prêmios em talentos</p>
      <div class="challenge-podium">${podium.map(({ player, index }) => `<article><span>${index + 1}º lugar</span>
      <i class="challenge-avatar">${challengeAvatar(player.avatar)}</i><strong>${escapeHtml(player.name)}</strong>
      <b>${player.score} pontos · ♛ ${formatTalents((room.awards?.[player.id] || 0) / 100)}</b></article>`).join("")}</div>
      ${reveal === 3 ? challengeRanking(room.players, room.awards) : ""}`;
  }
  challengePage(`<section class="challenge-card"><div class="challenge-room-header">
    <div class="challenge-room-code"><span>Sala</span><strong>${escapeHtml(room.code)}</strong><button id="challengeCopyCode" type="button" aria-label="Copiar código da sala">Copiar</button></div>
    <strong class="challenge-room-balance">♛ ${formatTalents(room.balance / 100)} talentos</strong>
  </div>${body}</section>`, !["waiting", "finished"].includes(current.name));
  document.querySelector("#challengeCopyCode")?.addEventListener("click", event => copyChallengeRoomCode(room.code, event.currentTarget));
  document.querySelector("#challengeReady")?.addEventListener("click", () => challengeAction("ready", { code:room.code }));
  document.querySelector("#challengeLeave")?.addEventListener("click", () => confirmChallengeLeave(room.code));
  document.querySelector("#challengeStart")?.addEventListener("click", () => challengeAction("start", { code:room.code }));
  document.querySelector("#challengeCancel")?.addEventListener("click", () => confirmChallengeCancel(room.code));
  document.querySelectorAll("[data-answer]").forEach(button => button.addEventListener("click", () => challengeAction("answer", { code:room.code, answer:Number(button.dataset.answer) })));
  document.querySelectorAll("[data-remove-player]").forEach(button => button.addEventListener("click", () => challengeAction("remove", { code:room.code, playerId:button.dataset.removePlayer })));
}
