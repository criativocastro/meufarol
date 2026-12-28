// Telas de acesso e ranking usadas quando o Supabase está configurado.
let cloudRankingUsers = [];
let cloudRankingAt = 0;

function showCloudStatus(message, retry = false) {
  app.innerHTML = `<main class="account-entry-screen"><section class="account-entry-card">
    <span class="account-entry-brand">BibliaPlay</span><p role="status">${escapeHtml(message)}</p>
    ${retry ? '<div class="modal-actions"><button class="modal-secondary" id="cloudLeave">Sair da conta</button><button class="modal-primary" id="cloudRetry">Tentar novamente</button></div>' : ""}
  </section></main>`;
  document.querySelector("#cloudRetry")?.addEventListener("click", () => window.location.reload());
  document.querySelector("#cloudLeave")?.addEventListener("click", logoutCloudAccount);
}

async function startCloudSession() {
  showCloudStatus("Conectando…");
  try {
    const account = await cloud.restore();
    if (account) await enterCloudAccount(account, false);
    else renderAccountScreen("login");
  } catch (error) {
    console.error("Erro ao conectar ao Supabase:", error);
    showCloudStatus(error.message, true);
  }
}

async function refreshCloudEconomy() {
  const owner = cloud.userId();
  const economy = await cloud.talentState();
  const trophyModes = ["PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR","GOSPEL_ACTS","PAULINE","GENERAL","REVELATION","AT","NT","ALL"];
  if (!owner || cloud.userId() !== owner) throw new Error("A conta mudou durante a atualização dos talentos.");
  if (!economy || !Number.isSafeInteger(economy.balance) || economy.balance < 0 ||
      !Array.isArray(economy.sections) || !economy.sections.every(section => typeof section === "string") ||
      !Array.isArray(economy.books) || !economy.books.every(book => typeof book === "string") ||
      !Array.isArray(economy.outfits) || !economy.outfits.every(outfit => typeof outfit === "string") ||
      !Number.isSafeInteger(economy.characterRevision) || economy.characterRevision < 0 ||
      !economy.wins || !economy.trophies || trophyModes.some(mode =>
        !Number.isSafeInteger(economy.wins[mode]) || economy.wins[mode] < 0 || !Array.isArray(economy.trophies[mode])) ||
      (economy.profile !== null && (typeof economy.profile !== "object" || Array.isArray(economy.profile)))) {
    throw new Error("O servidor retornou dados inválidos da carteira.");
  }
  state.wallet = economy.balance / 100;
  state.unlockedModes = ["PENTATEUCH", ...economy.sections];
  updateAggregateModes();
  state.inventory.characterOutfits = economy.outfits;
  gameStorage.setItem("biblia_inventory", JSON.stringify(state.inventory));
  state.characterRevision = economy.characterRevision;
  if (economy.profile) state.profile = economy.profile;
  const library = getLibraryData();
  const wins = { ...library.sectionWins, ...economy.wins };
  const trophies = { ...library.trophies, ...economy.trophies };
  if (JSON.stringify(library.books) !== JSON.stringify(economy.books) ||
      JSON.stringify(library.sectionWins) !== JSON.stringify(wins) || JSON.stringify(library.trophies) !== JSON.stringify(trophies)) {
    library.books = economy.books;
    library.sectionWins = wins;
    library.trophies = trophies;
    saveLibraryData(library);
  }
  return economy;
}

async function enterCloudAccount(account, freshLogin) {
  Object.assign(state, readStoredState(), { account, loggedIn:true });
  await cloud.talentLogin();
  const economy = await refreshCloudEconomy();
  account.master = economy.master === true;
  if (state.profileConfigured && !economy.profile) {
    throw new Error("Não foi possível carregar o personagem salvo. Atualize a página ou procure suporte.");
  }
  if (!state.profileConfigured && economy.profile) {
    state.profileConfigured = true;
    gameStorage.setItem("biblia_profile_configured", "true");
  }
  window.syncDevicePreviewAccess?.();
  if (!state.profileConfigured) {
    state.playerName = account.name;
    state.profile.sex = account.sex;
    gameStorage.setItem("biblia_player", account.name);
    gameStorage.setItem("biblia_account", JSON.stringify(account));
    window.syncDevicePreviewAccess?.();
    closeModal();
    openCharacterCustomizer();
    return;
  }
  if (freshLogin) finishAccountLogin(account);
  else renderLobby();
}

async function submitCloudAccount(isLogin) {
  const value = id => document.querySelector(`#${id}`).value;
  const button = document.querySelector("#saveAccount");
  const errorNode = document.querySelector("#accountAuthError");
  const email = value("accountEmail").trim();
  const password = value("accountPassword");
  let details;
  if (!isLogin) {
    const username = normalizeUsername(value("accountUsername"));
    details = {
      name:value("accountName").trim(), username, birth:value("accountBirth"), sex:value("accountSex"), email, password,
      organizations:readAccountOrganizations()
    };
    if (!isValidUsername(username)) {
      document.querySelector("#accountUsernameError").textContent = "Informe um nome com 3–20 caracteres, começando por uma letra, sem espaços ou acentos.";
      return;
    }
    if (details.name.length < 2 || !details.birth || !email.includes("@") || password.length < 8) {
      errorNode.textContent = "Preencha nome, data de nascimento, email e uma senha com pelo menos 8 caracteres.";
      document.querySelector(".account-modal").classList.add("account-error");
      return;
    }
  }
  button.disabled = true;
  errorNode.textContent = "";
  try {
    const account = isLogin
      ? await cloud.signIn(email, password)
      : await cloud.signUp(details, window.location.origin + window.location.pathname);
    if (account) {
      await enterCloudAccount(account, true);
      return;
    }
    openAccountFlow("login", true);
    document.querySelector("#accountEmail").value = email;
    document.querySelector("#accountAuthError").textContent = "Conta criada! Abra o link enviado ao seu email e depois entre.";
    document.querySelector(".account-modal").classList.add("account-error");
  } catch (error) {
    console.error("Erro de acesso:", error);
    button.disabled = false;
    errorNode.textContent = error.message;
    document.querySelector(".account-modal")?.classList.add("account-error");
  }
}

async function logoutCloudAccount() {
  try { await cloud.signOut(); }
  catch (error) { console.error("Erro ao sair da conta:", error); }
  Object.assign(state, readStoredState(), { account:null, loggedIn:false });
  cloudRankingUsers = [];
  cloudRankingAt = 0;
  window.syncDevicePreviewAccess?.();
  renderAccountScreen("login");
}

async function refreshCloudRanking(division) {
  if (Date.now() - cloudRankingAt < 15000) return;
  cloudRankingAt = Date.now();
  try {
    cloudRankingUsers = (await cloud.ranking()).filter(user => !user.isCurrent);
    if (state.screen === "district") renderDistrict(division);
  } catch (error) {
    console.error("Erro ao carregar o ranking:", error);
    cloudRankingAt = 0;
  }
}

async function saveCloudOrganizations(organizations) {
  try {
    await cloud.updateOrganizations(organizations);
    cloudRankingAt = 0;
    if (state.screen === "district") renderDistrict();
  } catch (error) {
    console.error("Erro ao salvar a comunidade:", error);
    showModal(`<h2>Não foi possível salvar</h2><p>${escapeHtml(error.message)}</p>
      <div class="modal-actions"><button class="modal-primary" id="closeCloudError">Entendi</button></div>`);
    document.querySelector("#closeCloudError").addEventListener("click", closeModal);
  }
}

if (cloud.enabled) {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      cloud.flush().catch(error => console.error("Progresso ainda não sincronizado:", error));
    }
  });
}
