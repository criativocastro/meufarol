const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function storage() {
  const entries = new Map();
  return {
    get length() { return entries.size; },
    key:index => [...entries.keys()][index] ?? null,
    getItem:key => entries.get(key) ?? null,
    setItem:(key, value) => entries.set(key, String(value)),
    removeItem:key => entries.delete(key)
  };
}

const trophyModes = ["PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR","GOSPEL_ACTS","PAULINE","GENERAL","REVELATION","AT","NT","ALL"];
const wins = Object.fromEntries(trophyModes.map(mode => [mode, mode === "PENTATEUCH" ? 1 : 0]));
const trophies = Object.fromEntries(trophyModes.map(mode => [mode, mode === "PENTATEUCH" ? ["Fácil"] : []]));

test("sincronização não envia saldo nem desbloqueios locais para o save", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "cloud.js"), "utf8");
  const local = storage();
  const calls = [];
  const client = {
    auth:{ async getSession() { return { data:{ session:{ user:{ id:"ana", email:"ana@example.test" } } }, error:null }; } },
    from(table) {
      return {
        select() { return this; }, eq() { return this; },
        async maybeSingle() { assert.equal(table, "player_saves"); return { data:null, error:null }; },
        async single() { return { data:{ username:"ana", full_name:"Ana", sex:"female" }, error:null }; }
      };
    },
    async rpc(name, params) {
      calls.push({ name, params:JSON.parse(JSON.stringify(params)) });
      return { data:name === "save_progress" ? 1 : { balance:500 }, error:null };
    }
  };
  const context = vm.createContext({
    window:{ MEU_FAROL_SUPABASE:{}, localStorage:local }, console,
    setTimeout:() => 1, clearTimeout() {}, atob() { throw new Error("não é JWT"); }
  });
  vm.runInContext(`${source}\nglobalThis.makeCloud = createCloud;`, context);
  const cloud = context.makeCloud({ url:"https://example.test", publishableKey:"public" }, local,
    async () => ({ createClient:() => client }));
  await cloud.restore();
  cloud.storage.setItem("biblia_wallet", "999");
  cloud.storage.setItem("biblia_unlocked_modes", '["ALL"]');
  cloud.storage.setItem("biblia_sections_initialized", "true");
  cloud.storage.setItem("biblia_profile", '{"sex":"female"}');
  await cloud.flush();
  await cloud.purchaseCharacterOutfit("fem-conjunto-21", "00000000-0000-4000-8000-000000000001", 15000);
  const save = calls.find(call => call.name === "save_progress").params;
  assert.deepEqual(save.p_data, { biblia_profile:'{"sex":"female"}' });
  assert.deepEqual(calls.find(call => call.name === "purchase_character_outfit"), {
    name:"purchase_character_outfit",
    params:{
      p_outfit:"fem-conjunto-21",
      p_operation:"00000000-0000-4000-8000-000000000001",
      p_expected_price:15000
    }
  });
  assert.deepEqual(JSON.parse(JSON.stringify(await cloud.talentState())), { balance:500 });
});

test("carteira na nuvem sincroniza saldo, livros e progressão sem apagar itens locais", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "cloud-account.js"), "utf8");
  const code = source.slice(source.indexOf("async function refreshCloudEconomy()"), source.indexOf("async function enterCloudAccount("));
  const state = { wallet:999, unlockedModes:["ALL"], profile:{ sex:"male" }, inventory:{} };
  const library = { books:["antigo"], sectionWins:{ PENTATEUCH:8 }, trophies:{ PENTATEUCH:["Difícil"] }, paintings:["ark"] };
  let saved = 0;
  const context = vm.createContext({
    state, cloud:{ userId:() => "ana", async talentState() {
      return { balance:1234, sections:["HISTORY"], books:["novo"], outfits:["fem-tempos-biblicos-01"], profile:{ sex:"female" }, characterRevision:3, wins, trophies };
    } },
    updateAggregateModes() {}, getLibraryData:() => library, saveLibraryData() { saved++; },
    gameStorage:{ setItem() {} }
  });
  vm.runInContext(code, context);
  await context.refreshCloudEconomy();
  assert.equal(state.wallet, 12.34);
  assert.deepEqual(JSON.parse(JSON.stringify(state.unlockedModes)), ["PENTATEUCH", "HISTORY"]);
  assert.deepEqual(state.profile, { sex:"female" });
  assert.deepEqual(JSON.parse(JSON.stringify(state.inventory.characterOutfits)), ["fem-tempos-biblicos-01"]);
  assert.deepEqual(library.books, ["novo"]);
  assert.equal(library.sectionWins.PENTATEUCH, 1);
  assert.deepEqual(library.trophies.PENTATEUCH, ["Fácil"]);
  assert.deepEqual(library.paintings, ["ark"]);
  assert.equal(saved, 1);
});

test("carteira rejeita resposta sem progressão antes de alterar os dados locais", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "cloud-account.js"), "utf8");
  const code = source.slice(source.indexOf("async function refreshCloudEconomy()"), source.indexOf("async function enterCloudAccount("));
  const state = { wallet:4 };
  const context = vm.createContext({
    state, cloud:{ userId:() => "ana", async talentState() {
      return { balance:1234, sections:[], books:[], profile:null, characterRevision:0 };
    } }
  });
  vm.runInContext(code, context);
  await assert.rejects(context.refreshCloudEconomy(), /dados inválidos da carteira/i);
  assert.equal(state.wallet, 4);
});

test("resposta atrasada de uma conta não altera a conta seguinte", async () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "cloud-account.js"), "utf8");
  const code = source.slice(source.indexOf("async function refreshCloudEconomy()"), source.indexOf("async function enterCloudAccount("));
  let owner = "ana";
  let resolve;
  const state = { wallet:4 };
  const context = vm.createContext({
    state, cloud:{ userId:() => owner, talentState:() => new Promise(done => { resolve = done; }) }
  });
  vm.runInContext(code, context);
  const pending = context.refreshCloudEconomy();
  owner = "bia";
  resolve({ balance:1234, sections:[], books:[], profile:null, characterRevision:0 });
  await assert.rejects(pending, /conta mudou/i);
  assert.equal(state.wallet, 4);
});
