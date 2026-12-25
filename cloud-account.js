// Telas de acesso e ranking usadas quando o Supabase está configurado.
let cloudRankingUsers = [];
let cloudRankingAt = 0;

function showCloudStatus(message, retry = false) {
  app.innerHTML = `<main class="account-entry-screen"><section class="account-entry-card">
    <span class="account-entry-brand">MEU FAROL</span><p role="status">${escapeHtml(message)}</p>
    ${retry ? '<div class="modal-actions"><button class="modal-secondary" id="cloudLeave">Sair da conta</button><button class="modal-primary" id="cloudRetry">Tentar novamente</button></div>' : ""}
  </section></main>`;
  document.querySelector("#cloudRetry")?.addEventListener("click", () => window.location.reload());
  document.querySelector("#cloudLeave")?.addEventListener("click", logoutCloudAccount);
}

async function startCloudSession() {
  showCloudStatus("Conectando…");
  try {
    const account = await cloud.restore();
    if (account) enterCloudAccount(account, false);
    else renderAccountScreen("login");
  } catch (error) {
    console.error("Erro ao conectar ao Supabase:", error);
    showCloudStatus(error.message, true);
  }
}

function enterCloudAccount(account, freshLogin) {
  Object.assign(state, readStoredState(), { account, loggedIn:true });
  window.syncDevicePreviewAccess?.();
  if (!state.profileConfigured) {
    state.playerName = account.name;
    state.profile.sex = account.sex;
    state.wallet = isMasterAccount(account) ? 500 : 0;
    gameStorage.setItem("biblia_player", account.name);
    gameStorage.setItem("biblia_wallet", String(state.wallet));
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
      organizations:["accountChurch","accountDistrict","accountField","accountUnion"].some(value) ? { ...defaultDistrictUnits } : null
    };
    if (!isValidUsername(username)) {
      document.querySelector("#accountUsernameError").textContent = "Informe um nome com 3–20 caracteres, começando por uma letra, sem espaços ou acentos.";
      return;
    }
    if (details.name.length < 2 || !details.birth || !email.includes("@") || password.length < 6) {
      errorNode.textContent = "Preencha nome, data de nascimento, email e uma senha com pelo menos 6 caracteres.";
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
      enterCloudAccount(account, true);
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
