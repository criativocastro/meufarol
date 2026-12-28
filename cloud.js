// Contas, progresso e salas no Supabase. Sem configuração, o jogo continua usando apenas o navegador.
const supabaseLibraryUrl = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js";
// Ao mudar a versão, gere o hash de novo: o navegador recusa a biblioteca se o conteúdo for diferente.
const supabaseLibraryIntegrity = "sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p";
const cloudUserKey = "meu_farol_cloud_user";
const deviceOnlyKeys = new Set([
  "biblia_account", "biblia_logged_in", "biblia_registered_usernames",
  "biblia_wallet", "biblia_unlocked_modes", "biblia_sections_initialized"
]);

function isSecretSupabaseKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  try { return JSON.parse(atob(key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; }
  catch { return false; }
}

function loadSupabaseLibrary() {
  if (window.supabase) return Promise.resolve(window.supabase);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = supabaseLibraryUrl;
    script.integrity = supabaseLibraryIntegrity;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve(window.supabase);
    script.onerror = () => {
      script.remove();
      reject(new Error("Não foi possível conectar. Verifique sua internet."));
    };
    document.head.append(script);
  });
}

function cloudErrorMessage(error) {
  const messages = {
    invalid_credentials:"Email ou senha incorretos.",
    email_not_confirmed:"Confirme seu email pelo link recebido antes de entrar.",
    user_already_exists:"Este email já está cadastrado.",
    weak_password:"Senha fraca. Use pelo menos 8 caracteres.",
    over_email_send_rate_limit:"Muitos emails enviados. Aguarde alguns minutos e tente novamente.",
    over_request_rate_limit:"Muitas tentativas. Aguarde um pouco e tente novamente."
  };
  if (messages[error.code]) return messages[error.code];
  if (error.message?.includes("CHARACTER_CONFLICT")) return "O personagem foi alterado em outro aparelho. Atualize a página antes de tentar novamente.";
  if (/failed to fetch|networkerror|load failed/i.test(error.message)) return "Não foi possível conectar. Verifique sua internet.";
  return error.message;
}

function createCloud(config, local, loadLibrary = loadSupabaseLibrary) {
  const url = String(config?.url || "").trim().replace(/\/+$/, "");
  const key = String(config?.publishableKey || "").trim();
  const enabled = Boolean(url && key);
  let userId = enabled ? local.getItem(cloudUserKey) || "" : "";
  let client;
  let timer;
  let pushing = Promise.resolve();

  const prefix = () => `meu_farol_cloud:${userId || "guest"}:`;
  const metaKey = name => `meu_farol_sync:${userId}:${name}`;
  const storedKeys = () => {
    const start = prefix();
    return Array.from({ length:local.length }, (_, index) => local.key(index))
      .filter(item => item.startsWith(start)).map(item => item.slice(start.length));
  };

  function fail(error) {
    if (error) throw new Error(cloudErrorMessage(error));
  }

  function schedule(delay = 1500) {
    clearTimeout(timer);
    timer = setTimeout(() => flush().catch(error => {
      console.error("Progresso ainda não sincronizado:", error);
      schedule(15000);
    }), delay);
  }

  function changed(name) {
    if (!userId || deviceOnlyKeys.has(name)) return;
    local.setItem(metaKey("dirty"), `${Date.now()}-${Math.random()}`);
    schedule();
  }

  // Cada conta tem um espaço próprio, sem tocar nos dados locais do navegador.
  const storage = !enabled ? local : {
    getItem:name => local.getItem(prefix() + name),
    setItem(name, value) {
      if (local.getItem(prefix() + name) === String(value)) return;
      local.setItem(prefix() + name, String(value));
      changed(name);
    },
    removeItem(name) {
      if (local.getItem(prefix() + name) === null) return;
      local.removeItem(prefix() + name);
      changed(name);
    },
    key:index => storedKeys()[index] ?? null,
    get length() { return storedKeys().length; }
  };

  async function connect() {
    if (client) return client;
    if (isSecretSupabaseKey(key)) {
      throw new Error("A chave secreta do Supabase não pode ser usada no jogo. Use a chave publicável e troque a chave secreta no painel.");
    }
    const library = await loadLibrary();
    client = library.createClient(url, key);
    return client;
  }

  async function rpc(name, params = {}) {
    await connect();
    const { data, error } = await client.rpc(name, params);
    fail(error);
    return data;
  }

  async function push() {
    const owner = userId;
    const token = owner && local.getItem(metaKey("dirty"));
    if (!token) return;
    // Outra aba pode ter trocado de conta; nunca grave o progresso de uma na outra.
    const { data:{ session } } = await client.auth.getSession();
    if (session?.user.id !== owner || userId !== owner) return;
    const snapshot = Object.fromEntries(storedKeys().filter(name => !deviceOnlyKeys.has(name))
      .map(name => [name, local.getItem(prefix() + name)]));
    const score = Object.entries(snapshot)
      .filter(([name]) => name.startsWith("biblia_attempts_") && !name.endsWith("_library"))
      .flatMap(([, value]) => JSON.parse(value))
      .reduce((total, attempt) => total + (Number(attempt.score) || 0), 0);
    const { data, error } = await client.rpc("save_progress", {
      p_user:owner, p_data:snapshot, p_revision:Number(local.getItem(metaKey("revision")) || 0), p_score:Math.round(score)
    });
    if (error?.message.includes("SAVE_CONFLICT")) {
      // Outro aparelho salvou primeiro: vale o que está na nuvem.
      local.removeItem(metaKey("dirty"));
      window.location.reload();
      return;
    }
    fail(error);
    local.setItem(metaKey("revision"), String(data));
    if (local.getItem(metaKey("dirty")) === token) local.removeItem(metaKey("dirty"));
    else schedule();
  }

  function flush() {
    clearTimeout(timer);
    pushing = pushing.catch(() => {}).then(push);
    return pushing;
  }

  async function pull() {
    const { data, error } = await client.from("player_saves").select("data, revision").eq("user_id", userId).maybeSingle();
    fail(error);
    const revision = String(data?.revision || 0);
    if (local.getItem(metaKey("dirty")) && (local.getItem(metaKey("revision")) || "0") === revision) {
      await flush();
      return;
    }
    storedKeys().forEach(name => local.removeItem(prefix() + name));
    Object.entries(data?.data || {}).forEach(([name, value]) => {
      if (!deviceOnlyKeys.has(name) && typeof value === "string") local.setItem(prefix() + name, value);
    });
    local.setItem(metaKey("revision"), revision);
    local.removeItem(metaKey("dirty"));
  }

  async function open(user) {
    userId = user.id;
    local.setItem(cloudUserKey, userId);
    await pull();
    const { data, error } = await client.from("profiles")
      .select("username, full_name, birth, sex, church, district, field, union_name").eq("id", userId).single();
    fail(error);
    const organizations = data.church || data.district || data.field || data.union_name
      ? { church:data.church, district:data.district, field:data.field, union:data.union_name } : null;
    return { name:data.full_name, username:data.username, birth:data.birth, sex:data.sex, email:user.email, organizations };
  }

  function forget() {
    clearTimeout(timer);
    userId = "";
    local.removeItem(cloudUserKey);
  }

  return {
    enabled,
    storage,
    userId:() => userId,
    flush:() => client ? flush() : Promise.resolve(),
    async restore() {
      await connect();
      const { data:{ session }, error } = await client.auth.getSession();
      fail(error);
      if (!session) {
        forget();
        return null;
      }
      return open(session.user);
    },
    async signIn(email, password) {
      await connect();
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      fail(error);
      return open(data.user);
    },
    // Retorna null quando o Supabase exige a confirmação do email antes do primeiro acesso.
    async signUp({ email, password, organizations, ...profile }, redirectTo) {
      await connect();
      const available = await client.rpc("username_available", { p_username:profile.username });
      fail(available.error);
      if (!available.data) throw new Error("Esse nome de usuário já está em uso. Escolha outro.");
      const { data, error } = await client.auth.signUp({
        email, password,
        options:{
          emailRedirectTo:redirectTo,
          data:{
            username:profile.username, full_name:profile.name, birth:profile.birth, sex:profile.sex,
            church:organizations?.church, district:organizations?.district,
            field:organizations?.field, union_name:organizations?.union
          }
        }
      });
      fail(error);
      return data.session ? open(data.user) : null;
    },
    async signOut() {
      if (!client) return forget();
      await flush().catch(error => console.error("Progresso será enviado no próximo acesso:", error));
      forget();
      const { error } = await client.auth.signOut({ scope:"local" });
      fail(error);
    },
    async updateOrganizations({ church, district, field, union }) {
      const { error } = await client.from("profiles")
        .update({ church, district, field, union_name:union }).eq("id", userId);
      fail(error);
    },
    async ranking() {
      await flush();
      const { data, error } = await client.rpc("get_ranking");
      fail(error);
      return data.map(row => ({
        username:row.username, avatar:row.username.charAt(0).toUpperCase(), score:row.score,
        church:row.church || "", district:row.district || "", field:row.field || "", union:row.union_name || "",
        isCurrent:row.is_current
      }));
    },
    async challenge(action, input) {
      return rpc("challenge", { p_action:action, p_input:input });
    },
    talentLogin:() => rpc("talent_login"),
    talentState:() => rpc("talent_state"),
    purchaseSection:(section, operation, price) => rpc("purchase_section", { p_section:section, p_operation:operation, p_expected_price:price }),
    purchaseBook:(book, operation, price) => rpc("purchase_book", { p_book:book, p_operation:operation, p_expected_price:price }),
    purchaseCharacterOutfit:(outfit, operation, price) => rpc("purchase_character_outfit", {
      p_outfit:outfit, p_operation:operation, p_expected_price:price
    }),
    saveCharacter:(operation, revision, profile, cost) => rpc("character_save", {
      p_operation:operation, p_revision:revision, p_profile:profile, p_expected_cost:cost
    }),
    quizStart:(session, mode, practice) => rpc("quiz_start", { p_session:session, p_mode:mode, p_practice:practice }),
    quizAnswer:(session, position, answer) => rpc("quiz_answer", { p_session:session, p_position:position, p_answer:answer }),
    quizSkip:(session, position, question) => rpc("quiz_skip", { p_session:session, p_position:position, p_question:question }),
    quizStop:session => rpc("quiz_stop", { p_session:session }),
    cancelPendingChallenge:request => rpc("cancel_pending_challenge", { p_request:request })
  };
}

const cloud = createCloud(window.MEU_FAROL_SUPABASE, window.localStorage);
const gameStorage = cloud.storage;
