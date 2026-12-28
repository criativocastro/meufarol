const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { PGlite } = require("@electric-sql/pglite");
const { randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { createChallengeEngine } = require("../challenge-engine");
const { build:buildDeployment } = require("../scripts/build-economy-deployment");
const CharacterCatalog = require("../character-catalog");
const characterData = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "Imagens", "personagens-jogo", "dados.json"), "utf8"));

const schema = fs.readFileSync(path.join(__dirname, "..", "supabase.sql"), "utf8");
const resetEconomy = fs.readFileSync(path.join(__dirname, "..", "migrations", "20261225_reset_test_economy.sql"), "utf8");
const characterOutfits = fs.readFileSync(path.join(__dirname, "..", "migrations", "20261227_character_outfits.sql"), "utf8");
const characterEyeColors = fs.readFileSync(path.join(__dirname, "..", "migrations", "20261228_character_eye_colors.sql"), "utf8");
const generalOutfitPrices = fs.readFileSync(path.join(__dirname, "..", "migrations", "20261229_general_outfits_price.sql"), "utf8");
const securityHardening = fs.readFileSync(path.join(__dirname, "..", "migrations", "20261230_security_hardening.sql"), "utf8");
const names = ["ana", "bia", "caio", "davi", "eva"];
const ids = names.map((_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);

// Reproduz o mínimo do ambiente do Supabase, inclusive os privilégios padrão abertos do esquema public.
const supabaseStub = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb, email text, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

async function database({ migrated = true } = {}) {
  const db = new PGlite();
  await db.exec(supabaseStub);
  await db.exec(schema);
  await db.exec(schema);
  if (migrated) await db.exec(resetEconomy);
  await db.exec(characterOutfits);
  await db.exec(characterEyeColors);
  await db.exec(generalOutfitPrices);
  await db.exec(securityHardening);
  await db.exec(`create or replace function private.now_ms() returns bigint language sql volatile set search_path = ''
    as $$ select current_setting('test.now')::bigint $$; set test.now = '100000';`);
  for (const [index, id] of ids.entries()) {
    await db.query("insert into auth.users (id, raw_user_meta_data) values ($1, $2)", [id, { username:names[index], full_name:names[index] }]);
  }
  const as = async (id, sql, params, role = "authenticated") => {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
    await db.exec(`set role ${role}`);
    try { return (await db.query(sql, params)).rows; }
    finally { await db.exec("reset role"); }
  };
  return { db, as };
}

test("salas no banco respondem igual ao motor local em partidas completas", async () => {
  const { db, as } = await database();
  for (const id of ids) {
    await db.query("select private.apply_talent_transaction($1, gen_random_uuid(), 100000, 'saldo para teste')", [id]);
    await db.query("insert into private.character_profiles values ($1, $2, 1)", [id, { sex:"male" }]);
  }
  let time = 100000;
  const engine = createChallengeEngine(undefined, () => {}, () => time);
  const codes = {};
  const outcome = async run => {
    try { return { result:JSON.parse(JSON.stringify(await run())) }; }
    catch (error) { return { error:error.message }; }
  };
  async function step(user, action, input = {}, room = "main") {
    await db.query("select set_config('test.now', $1, false)", [String(time)]);
    const payload = { avatar:{ sex:"male" }, ...input, name:names[user] };
    const local = await outcome(() => engine.transact(ids[user], action, { ...payload, code:codes[room]?.local }));
    const cloud = await outcome(async () => (await as(ids[user], "select public.challenge($1, $2) as value",
      [action, { ...payload, protocol:3, ...(action === "create" ? { requestId:randomUUID() } : {}), code:codes[room]?.cloud }]))[0].value);
    if (action === "create" && local.result) {
      codes[room] = { local:local.result.code, cloud:cloud.result?.code };
    }
    if (action === "balance" && local.result) local.result.protocol = 3;
    for (const side of [local, cloud]) if (side.result?.code) side.result.code = room;
    assert.deepEqual(cloud, local, `${names[user]} ${action} em ${time}`);
    return local.result || local;
  }
  const questions = Array.from({ length:5 }, (_, index) => ({
    text:` Pergunta ${index + 1}? `, options:["A", "B", "C", " D "], correct:index % 4
  }));
  for (const [index, question] of questions.entries()) {
    await db.query("insert into private.quiz_questions (id, section, difficulty, text, options, answer) values ($1, 'PENTATEUCH', 1, $2, $3, $4)",
      [`test-question-${index}`, question.text, question.options, question.options[question.correct]]);
  }
  const settings = { kind:"section", section:"PENTATEUCH", fee:0.29, level:1, questions };

  await step(0, "create", { ...settings, fee:0.291 });
  await step(0, "create", { ...settings, fee:101 });
  await step(0, "create", { ...settings, level:0 });
  await step(0, "create", { ...settings, kind:"outro" });
  await step(0, "create", { ...settings, questions:questions.slice(0, 4) });
  await step(0, "create", { ...settings, questions:[...questions.slice(0, 4), { ...questions[4], correct:4 }] });
  await step(1, "join");
  await step(0, "create", settings);
  await step(1, "status");
  for (const user of [1, 2, 3, 4]) await step(user, "join");
  await step(4, "leave");
  await step(4, "status");
  await step(0, "leave");
  await step(0, "ready");
  await step(1, "start");
  await step(0, "start");
  for (const user of [1, 2, 3]) await step(user, "ready");
  time += 11000;
  await step(0, "start");
  for (const user of [1, 2, 3]) await step(user, "status");
  let view = await step(0, "start");
  await step(4, "join");
  await step(1, "leave");
  await step(1, "answer", { answer:0 });

  for (let index = 0; index < questions.length; index++) {
    if (index) {
      time = view.phase.endsAt;
      view = await step(1, "status");
    }
    assert.equal(view.phase.name, "announcement");
    time = view.phase.endsAt;
    view = await step(1, "status");
    assert.equal(view.phase.name, "question");
    time = view.phase.endsAt;
    view = await step(1, "status");
    assert.equal(view.phase.name, "answer");
    const correct = questions[index].correct;
    time += 500;
    await step(0, "answer", { answer:correct });
    await step(0, "answer", { answer:correct });
    time += 1200;
    await step(1, "answer", { answer:(correct + 1) % 4 });
    await step(2, "answer", { answer:(correct + 1) % 4 });
    if (index % 2) await step(3, "answer", { answer:correct });
    view = await step(1, "status");
    if (view.phase.name === "answer") {
      time = view.phase.endsAt;
      view = await step(2, "status");
    }
    assert.equal(view.phase.name, "reveal");
    time = view.phase.endsAt;
    view = await step(3, "status");
    assert.equal(view.phase.name, "ranking");
  }
  time = view.phase.endsAt;
  view = await step(0, "status");
  assert.equal(view.phase.name, "finished");
  assert.equal(Object.values(view.awards).reduce((sum, value) => sum + value, 0), 116);
  for (const user of [0, 1, 2, 3]) await step(user, "balance");
  const entries = () => db.query("select reason, amount from private.talent_transactions where reason like '%desafio %'");
  const beforeRetry = (await entries()).rows;
  assert.equal(beforeRetry.filter(entry => entry.reason.startsWith("taxa")).length, 4);
  assert.equal(beforeRetry.filter(entry => entry.reason.startsWith("taxa")).reduce((sum, entry) => sum + Number(entry.amount), 0), -116);
  assert.equal(beforeRetry.filter(entry => entry.reason.startsWith("prêmio")).reduce((sum, entry) => sum + Number(entry.amount), 0), 116);
  await step(0, "status");
  assert.equal((await entries()).rows.length, beforeRetry.length);
  assert.equal(Number((await db.query("select count(*) as count from public.challenge_wallets")).rows[0].count), 0);

  await step(0, "create", { ...settings, fee:0, kind:"custom", questions:questions.slice(0, 1) }, "custom");
  await step(0, "join", {}, "custom");
  await step(1, "join", {}, "custom");
  await step(2, "remove", { playerId:ids[1] }, "custom");
  await step(0, "remove", { playerId:ids[0] }, "custom");
  await step(0, "remove", { playerId:ids[1] }, "custom");
  await step(1, "status", {}, "custom");
  await step(1, "join", {}, "custom");
  await step(1, "cancel", {}, "custom");
  await step(0, "cancel", {}, "custom");
  await step(1, "status", {}, "custom");
  await step(2, "join", {}, "custom");
  await step(0, "start", {}, "custom");
  await db.close();
});

test("desafios exigem migração e não concedem saldo inicial", async () => {
  const { db, as } = await database({ migrated:false });
  const [ana] = ids;
  const call = (action, input = {}) => as(ana, "select public.challenge($1, $2) as value", [action, input]);
  await assert.rejects(call("balance"), /migração de talentos/);
  await db.exec(resetEconomy);
  assert.equal((await call("balance"))[0].value.balance, 0);
  await assert.rejects(call("create"), /atualize o aplicativo/i);
  await assert.rejects(call("create", { protocol:3, requestId:randomUUID(), kind:"custom", level:1, fee:0, questions:[] }), /talentos insuficientes/i);
  assert.equal(Number((await db.query("select count(*) as count from private.talent_transactions")).rows[0].count), 0);
  await db.close();
});

test("repetir criação de sala não cobra talentos duas vezes", async () => {
  const { db, as } = await database();
  const [ana] = ids;
  await db.query("select private.apply_talent_transaction($1, $2, 5000, 'saldo para teste')", [ana, randomUUID()]);
  const input = {
    protocol:3, requestId:randomUUID(), kind:"custom", level:1, fee:0,
    questions:[{ text:"Pergunta?", options:["A","B","C","D"], correct:0 }]
  };
  const create = payload => as(ana, "select public.challenge('create', $1) as value", [payload]);
  const first = (await create(input))[0].value;
  const retry = (await create(input))[0].value;
  assert.equal(first.code, retry.code);
  assert.equal(retry.balance, 0);
  await assert.rejects(create({ ...input, fee:1 }), /dados diferentes/i);
  assert.equal(Number((await db.query("select count(*) as count from public.challenge_rooms")).rows[0].count), 1);
  assert.equal(Number((await db.query("select count(*) as count from private.talent_transactions where reason like 'criação de desafio %'")).rows[0].count), 1);
  await db.close();
});

test("criação pendente pode ser descartada sem cobrança e não é recriada depois", async () => {
  const { db, as } = await database();
  const [ana] = ids;
  await db.query("select private.apply_talent_transaction($1, $2, 10000, 'teste')", [ana, randomUUID()]);
  const request = randomUUID();
  const cancel = id => as(ana, "select public.cancel_pending_challenge($1) as value", [id]);
  assert.deepEqual((await cancel(request))[0].value, { created:false });
  assert.deepEqual((await cancel(request))[0].value, { created:false });
  const input = {
    protocol:3, requestId:request, kind:"custom", level:1, fee:0,
    questions:[{ text:"Pergunta?", options:["A","B","C","D"], correct:0 }]
  };
  await assert.rejects(as(ana, "select public.challenge('create', $1)", [input]), /descartada/i);
  const createdRequest = randomUUID();
  await as(ana, "select public.challenge('create', $1)", [{ ...input, requestId:createdRequest }]);
  assert.deepEqual((await cancel(createdRequest))[0].value, { created:true });
  assert.equal(Number((await as(ana, "select public.talent_balance() as balance"))[0].balance), 5000);
  await db.close();
});

test("desafios usam o personagem salvo, não o avatar enviado pelo navegador", async () => {
  const { db, as } = await database();
  const [ana] = ids;
  const profile = { sex:"female", character:{ outfitId:"fem-conjunto-01" } };
  await db.query("insert into private.character_profiles values ($1, $2, 1)", [ana, profile]);
  await db.query("select private.apply_talent_transaction($1, $2, 5000, 'teste')", [ana, randomUUID()]);
  const sectionQuestions = Array.from({ length:5 }, (_, i) => ({ text:`Pergunta ${i}?`, options:["A","B","C","D"], correct:0 }));
  for (const [index, question] of sectionQuestions.entries()) {
    await db.query("insert into private.quiz_questions (id, section, difficulty, text, options, answer) values ($1, 'PENTATEUCH', 1, $2, $3, $4)",
      [`test-avatar-${index}`, question.text, question.options, "A"]);
  }
  const input = {
    protocol:3, requestId:randomUUID(), kind:"section", level:1, fee:0,
    section:"PENTATEUCH",
    avatar:{ sex:"male", character:{ outfitId:"masc-conjunto-01" }, svgParts:{ male:{ shirt:"não autorizada.svg" } } },
    questions:sectionQuestions
  };
  const room = (await as(ana, "select public.challenge('create', $1) as value", [input]))[0].value;
  assert.deepEqual(room.players[0].avatar, profile);
  await db.query("select private.apply_talent_transaction($1, $2, 5000, 'teste')", [ana, randomUUID()]);
  await assert.rejects(as(ana, "select public.challenge('create', $1)",
    [{ ...input, requestId:randomUUID(), section:"HISTORY" }]), /desbloqueie/i);
  const altered = sectionQuestions.map((question, index) => index ? question : { ...question, correct:1 });
  await assert.rejects(as(ana, "select public.challenge('create', $1)",
    [{ ...input, requestId:randomUUID(), questions:altered }]), /não correspondem/i);
  await assert.rejects(as(ana, "select public.challenge('create', $1)",
    [{ ...input, requestId:randomUUID(), questions:Array(5).fill(sectionQuestions[0]) }]), /não correspondem/i);
  assert.equal(Number((await as(ana, "select public.talent_balance() as balance"))[0].balance), 5000);
  await db.close();
});

test("capacidade do Desafiar usa nível calculado pelo servidor", async () => {
  const { db, as } = await database();
  const [ana] = ids;
  await db.query("insert into private.purchased_books (user_id, book_id) select $1, id from private.book_catalogue where section = 'PENTATEUCH'", [ana]);
  await db.query("insert into private.trophy_progress (user_id, mode, wins) values ($1, 'PENTATEUCH', 1)", [ana]);
  await db.query("select private.apply_talent_transaction($1, $2, 5000, 'teste')", [ana, randomUUID()]);
  const input = {
    protocol:3, requestId:randomUUID(), kind:"custom", level:10, fee:0,
    questions:[{ text:"Pergunta?", options:["A","B","C","D"], correct:0 }]
  };
  const room = (await as(ana, "select public.challenge('create', $1) as value", [input]))[0].value;
  assert.equal(room.capacity, 20);
  await db.close();
});

test("cada conta só acessa os próprios dados e nunca as respostas das salas", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  for (const table of ["challenge_rooms", "challenge_players", "challenge_wallets"]) {
    await assert.rejects(as(ana, `select * from public.${table}`), /permission denied/);
  }
  await assert.rejects(as("", "select public.challenge('balance')", [], "anon"), /permission denied/);
  await assert.rejects(as(ana, "select private.settle('1', 1)"), /permission denied/);
  await assert.rejects(as(ana, "update public.profiles set score = 999"), /permission denied/);
  await assert.rejects(as(ana, "update public.profiles set username = 'outro'"), /permission denied/);

  const save = "select public.save_progress($1, $2, $3, $4) as revision";
  await db.query("insert into private.quiz_sessions (id, user_id, mode, practice, questions, used_questions, position) values ($1, $2, 'PENTATEUCH', false, '{}', '{}', 16), ($3, $2, 'PENTATEUCH', false, '{}', '{}', 2)",
    [randomUUID(), ana, randomUUID()]);
  assert.equal(Number((await as(ana, save, [ana, { biblia_wallet:"500" }, 0, 40]))[0].revision), 1);
  await assert.rejects(as(ana, save, [ana, {}, 0, 0]), /SAVE_CONFLICT/);
  assert.equal(Number((await as(ana, save, [ana, { biblia_wallet:"490" }, 1, 45]))[0].revision), 2);
  await assert.rejects(as(bia, save, [ana, {}, 2, 0]), /Entre na sua conta/);
  assert.equal((await as(bia, "select * from public.player_saves")).length, 0);
  assert.deepEqual((await as(bia, "select username from public.profiles")).map(row => row.username), ["bia"]);

  assert.equal((await as(bia, "select * from public.get_ranking()")).length, 0);
  await as(ana, "update public.profiles set church = 'Uniaene'");
  const ranking = await as(bia, "select username, score, is_current from public.get_ranking()");
  assert.deepEqual(ranking, [{ username:"ana", score:45, is_current:false }]);

  assert.equal((await as("", "select public.username_available(' Ana ') as free", [], "anon"))[0].free, false);
  await assert.rejects(db.query("insert into auth.users values ($1, $2)",
    ["00000000-0000-4000-8000-000000000099", { username:"ana" }]), /duplicate key/);
  await db.close();
});

test("carteira de talentos inicia zerada e lançamentos são atômicos e idempotentes", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const first = "10000000-0000-4000-8000-000000000001";
  const second = "10000000-0000-4000-8000-000000000002";
  const insufficient = "10000000-0000-4000-8000-000000000003";
  const apply = (user, operation, amount, reason) => db.query(
    "select private.apply_talent_transaction($1, $2, $3, $4) as balance",
    [user, operation, amount, reason]
  );
  assert.equal(Number((await as(ana, "select public.talent_balance() as balance"))[0].balance), 0);
  assert.equal(Number((await apply(ana, first, 1234, "prêmio")).rows[0].balance), 1234);
  assert.equal(Number((await apply(ana, second, -234, "compra")).rows[0].balance), 1000);
  assert.equal(Number((await apply(ana, first, 1234, "prêmio")).rows[0].balance), 1000);
  await assert.rejects(apply(ana, first, 1235, "prêmio"), /duplicada/);
  await assert.rejects(apply(ana, insufficient, -1001, "compra"), /insuficientes/);
  await assert.rejects(apply(ana, insufficient, 2147483647, "prêmio"), /limite de talentos/i);
  assert.equal(Number((await as(ana, "select public.talent_balance() as balance"))[0].balance), 1000);
  assert.equal(Number((await as(bia, "select public.talent_balance() as balance"))[0].balance), 0);
  assert.equal(Number((await db.query("select count(*) as count from private.talent_transactions")).rows[0].count), 2);
  await assert.rejects(as(ana, "select * from private.talent_wallets"), /permission denied/);
  await assert.rejects(as(ana, "select private.apply_talent_transaction($1, $2, $3, $4)",
    [ana, insufficient, 100000, "prêmio"]), /permission denied/);
  await assert.rejects(as("", "select public.talent_balance()", [], "anon"), /permission denied/);
  await db.close();
});

test("catálogo de livros no servidor corresponde aos livros, seções e preços do jogo", async () => {
  const { db } = await database();
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const library = fs.readFileSync(path.join(__dirname, "..", "library.js"), "utf8");
  const modesStart = app.indexOf("const modes =");
  const hashStart = app.indexOf("function cryptoId(");
  const source = [
    app.slice(modesStart, app.indexOf("\n];", modesStart) + 3),
    app.slice(hashStart, app.indexOf("\n}", hashStart) + 2),
    library.slice(0, library.indexOf("\nconst bookIcons")),
    "bibleBooks.map(book => ({ id:book.id, section:modes.find(mode => mode.name === book.section).value, price:book.price * 100 }))"
  ].join("\n");
  const expected = JSON.parse(JSON.stringify(vm.runInNewContext(source)));
  const rows = (await db.query("select id, section, price from private.book_catalogue")).rows
    .map(row => ({ ...row, price:Number(row.price) }));
  const byId = (a, b) => a.id.localeCompare(b.id);
  assert.deepEqual(rows.sort(byId), expected.sort(byId));
  await db.close();
});

test("compras no servidor validam saldo, seção, titularidade e repetição", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const sectionOperation = randomUUID();
  const bookOperation = randomUUID();
  const alreadyOwnedOperation = randomUUID();
  const call = async (user, fn, item, operation, price = fn === "purchase_book" ? 2400 : 5000) =>
    (await as(user, `select public.${fn}($1, $2, $3) as result`, [item, operation, price]))[0].result;
  await db.query("select private.apply_talent_transaction($1, $2, 20000, 'teste')", [ana, randomUUID()]);
  await assert.rejects(call(ana, "purchase_book", "book-16q3pe", randomUUID()), /desbloqueie a seção/i);
  await assert.rejects(call(ana, "purchase_book", "inexistente", randomUUID()), /não encontrado/i);
  await assert.rejects(call(ana, "purchase_section", "ALL", randomUUID()), /inválida/i);
  await assert.rejects(call(bia, "purchase_section", "HISTORY", randomUUID()), /insuficientes/i);
  assert.deepEqual(await call(ana, "purchase_section", "HISTORY", sectionOperation), { balance:15000, alreadyOwned:false });
  assert.deepEqual(await call(ana, "purchase_section", "HISTORY", sectionOperation), { balance:15000, alreadyOwned:true });
  assert.deepEqual(await call(ana, "purchase_section", "HISTORY", alreadyOwnedOperation), { balance:15000, alreadyOwned:true });
  await assert.rejects(call(ana, "purchase_section", "POETRY", alreadyOwnedOperation), /outra operação/i);
  await assert.rejects(call(ana, "purchase_section", "POETRY", sectionOperation), /outra operação/i);
  assert.deepEqual(await call(ana, "purchase_book", "book-16q3pe", bookOperation), { balance:12600, alreadyOwned:false });
  assert.deepEqual(await call(ana, "purchase_book", "book-16q3pe", bookOperation), { balance:12600, alreadyOwned:true });
  await assert.rejects(call(ana, "purchase_section", "POETRY", bookOperation), /outra operação/i);
  await assert.rejects(call(ana, "purchase_section", "POETRY", randomUUID()), /preço.*mudou/i);
  assert.deepEqual(await call(ana, "purchase_section", "POETRY", randomUUID(), 6000), { balance:6600, alreadyOwned:false });
  assert.deepEqual((await as(ana, "select public.talent_inventory() as result"))[0].result,
    { sections:["HISTORY", "POETRY"], books:["book-16q3pe"], outfits:[] });
  assert.deepEqual((await as(bia, "select public.talent_inventory() as result"))[0].result,
    { sections:[], books:[], outfits:[] });
  await db.query("delete from private.purchased_books where user_id = $1", [ana]);
  await assert.rejects(call(ana, "purchase_book", "book-16q3pe", bookOperation), /não está mais disponível/i);
  await assert.rejects(as(ana, "select * from private.purchased_books"), /permission denied/);
  await assert.rejects(as("", "select public.talent_inventory()", [], "anon"), /permission denied/);
  await db.close();
});

test("compras ficam bloqueadas antes da migração", async () => {
  const { db, as } = await database({ migrated:false });
  await assert.rejects(as(ids[0], "select public.purchase_section($1, $2, $3)", ["HISTORY", randomUUID(), 5000]), /migração/i);
  await assert.rejects(as(ids[0], "select public.talent_inventory()"), /migração/i);
  await db.close();
});

test("o ranking não aceita pontuação acima das partidas registradas e preserva a anterior à migração", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const save = "select public.save_progress($1, '{}', $2, $3)";
  const score = async id => (await db.query("select score from public.profiles where id = $1", [id])).rows[0].score;
  await as(ana, save, [ana, 0, 2147483647]);
  assert.equal(await score(ana), 0);
  await db.query("insert into private.quiz_sessions (id, user_id, mode, practice, questions, used_questions, position) values ($1, $2, 'PENTATEUCH', false, '{}', '{}', 5)", [randomUUID(), ana]);
  await as(ana, save, [ana, 1, 999]);
  assert.equal(await score(ana), 5);

  await db.query("delete from private.score_baselines");
  await db.query("update public.profiles set score = 80 where id = $1", [bia]);
  await db.exec("create table public.leaderboard (id integer); grant all on public.leaderboard to anon;");
  await db.exec(securityHardening);
  await db.exec(securityHardening);
  await as(bia, save, [bia, 0, 999]);
  assert.equal(await score(bia), 80);
  await assert.rejects(as("", "select * from public.leaderboard", [], "anon"), /permission denied/);
  await assert.rejects(as(ana, "select private.score_limit($1)", [ana]), /permission denied/);
  await db.close();
});

test("apenas a conta master cadastrada por ID recebe 500 talentos ao entrar", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const login = randomUUID();
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ session_id:login })]);
  assert.equal(Number((await as(ana, "select public.talent_login() as balance"))[0].balance), 0);
  await assert.rejects(as(ana, "insert into private.master_accounts values ($1)", [ana]), /permission denied/);
  // A migração reconhece quem já havia entrado como master.
  await db.query("insert into private.master_logins values ($1, $2)", [ana, randomUUID()]);
  await db.query("delete from private.migration_history where name = '20261230_security_hardening'");
  await db.exec(securityHardening);
  assert.equal((await as(ana, "select public.talent_state() as state"))[0].state.master, true);
  assert.equal((await as(bia, "select public.talent_state() as state"))[0].state.master, false);
  assert.equal(Number((await as(ana, "select public.talent_login() as balance"))[0].balance), 50000);
  await db.query("select private.apply_talent_transaction($1, $2, -5000, 'teste')", [ana, randomUUID()]);
  assert.equal(Number((await as(ana, "select public.talent_login() as balance"))[0].balance), 45000);
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ session_id:randomUUID() })]);
  assert.equal(Number((await as(ana, "select public.talent_login() as balance"))[0].balance), 50000);
  assert.equal(Number((await as(bia, "select public.talent_login() as balance"))[0].balance), 0);
  await db.close();
});

test("compras de conjuntos usam preço do catálogo, saldo e titularidade do servidor", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const outfit = characterData.conjuntos.find(item => item.categoria === "tempos-biblicos" && item.genero === "masculino");
  const price = CharacterCatalog.outfitPrice(outfit) * 100;
  const operation = randomUUID();
  const buy = async (user, id, request, expectedPrice = price) =>
    (await as(user, "select public.purchase_character_outfit($1, $2, $3) as result",
      [id, request, expectedPrice]))[0].result;
  await db.query("select private.apply_talent_transaction($1, $2, 30000, 'saldo para teste')", [ana, randomUUID()]);
  await assert.rejects(buy(ana, "inexistente", randomUUID()), /não encontrado/i);
  await assert.rejects(buy(ana, outfit.id, randomUUID(), price + 100), /preço.*mudou/i);
  assert.deepEqual(await buy(ana, outfit.id, operation), { balance:15000, alreadyOwned:false });
  assert.deepEqual(await buy(ana, outfit.id, operation), { balance:15000, alreadyOwned:true });
  await assert.rejects(buy(ana, outfit.id, operation, price + 100), /preço.*mudou/i);
  const professional = characterData.conjuntos.find(item => item.categoria === "profissoes" && item.genero === "masculino");
  await assert.rejects(buy(ana, professional.id, randomUUID(), CharacterCatalog.outfitPrice(professional) * 100), /insuficientes/i);
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  profile.character.outfitId = outfit.id;
  assert.deepEqual((await as(ana, "select public.character_save($1, 0, $2, 0) as result",
    [randomUUID(), profile]))[0].result.profile, profile);
  await assert.rejects(as(bia, "select public.character_save($1, 0, $2, 0)",
    [randomUUID(), profile]), /compre este conjunto/i);
  assert.deepEqual((await as(ana, "select public.talent_inventory() as result"))[0].result,
    { sections:[], books:[], outfits:[outfit.id] });
  await assert.rejects(as(ana, "select * from private.purchased_character_outfits"), /permission denied/);
  await db.close();
});

test("primeira personalização libera e registra roupa geral gratuita; as demais custam 20 talentos", async () => {
  const { db, as } = await database();
  const [ana] = ids;
  const freeOutfit = characterData.conjuntos.find(item =>
    item.categoria === "estilo-geral" && item.genero === "masculino");
  const nextOutfit = characterData.conjuntos.find(item =>
    item.categoria === "estilo-geral" && item.genero === "masculino" && item.id !== freeOutfit.id);
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  profile.character.outfitId = freeOutfit.id;
  await db.query("select private.apply_talent_transaction($1, $2, 10000, 'saldo para teste')", [ana, randomUUID()]);
  assert.equal(Number((await db.query("select price from private.character_catalog where id = $1", [nextOutfit.id])).rows[0].price), 2000);
  assert.deepEqual((await as(ana, "select public.character_save($1, 0, $2, 0) as result",
    [randomUUID(), profile]))[0].result, { balance:10000, profile, revision:1 });
  assert.deepEqual((await as(ana, "select public.talent_inventory() as result"))[0].result.outfits, [freeOutfit.id]);

  const changedProfile = structuredClone(profile);
  changedProfile.character.outfitId = nextOutfit.id;
  await assert.rejects(as(ana, "select public.character_save($1, 1, $2, 0)",
    [randomUUID(), changedProfile]), /compre este conjunto/i);
  assert.deepEqual((await as(ana, "select public.purchase_character_outfit($1, $2, $3) as result",
    [nextOutfit.id, randomUUID(), 2000]))[0].result, { balance:8000, alreadyOwned:false });
  assert.deepEqual((await as(ana, "select public.character_save($1, 1, $2, 0) as result",
    [randomUUID(), changedProfile]))[0].result, { balance:8000, profile:changedProfile, revision:2 });
  assert.deepEqual((await as(ana, "select public.talent_inventory() as result"))[0].result.outfits,
    [freeOutfit.id, nextOutfit.id].sort());
  await db.close();
});

test("a migração mantém como adquirida a roupa geral já equipada por contas existentes", async () => {
  const db = new PGlite();
  await db.exec(supabaseStub);
  await db.exec(schema);
  await db.exec(schema);
  await db.exec(resetEconomy);
  await db.exec(characterOutfits);
  await db.exec(characterEyeColors);
  const [user] = ids;
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  await db.query("insert into auth.users (id, raw_user_meta_data) values ($1, $2)",
    [user, { username:names[0], full_name:names[0] }]);
  await db.query("insert into private.character_profiles (user_id, profile, revision) values ($1, $2, 1)",
    [user, profile]);

  await db.exec(generalOutfitPrices);

  const outfitId = profile.character.outfitId;
  assert.equal(Number((await db.query("select price from private.character_catalog where id = $1", [outfitId])).rows[0].price), 2000);
  assert.deepEqual((await db.query("select outfit_id from private.purchased_character_outfits where user_id = $1", [user])).rows,
    [{ outfit_id:outfitId }]);
  await db.close();
});

test("personalização salva pele, cabelo e olhos e cobra cada opção editável", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const initial = { sex:"female", character:CharacterCatalog.defaultOptions(characterData, "female") };
  const changed = structuredClone(initial);
  changed.character.hairStyleId = characterData.cabelos.find(item =>
    item.genero === "feminino" && item.estilo_id !== changed.character.hairStyleId).estilo_id;
  const save = async (operation, revision, profile, cost = revision ? 2000 : 0) =>
    (await as(ana, "select public.character_save($1, $2, $3, $4) as result", [operation, revision, profile, cost]))[0].result;
  await db.query("select private.apply_talent_transaction($1, $2, 5000, 'teste')", [ana, randomUUID()]);
  assert.deepEqual(await save(randomUUID(), 0, initial), { balance:5000, profile:initial, revision:1 });
  const operation = randomUUID();
  assert.deepEqual(await save(operation, 1, changed), { balance:3000, profile:changed, revision:2 });
  assert.deepEqual(await save(operation, 1, changed), { balance:3000, profile:changed, revision:2 });
  await assert.rejects(save(operation, 1, initial), /já utilizado/i);
  await assert.rejects(save(randomUUID(), 1, initial), /CHARACTER_CONFLICT/);
  const eyeChanged = structuredClone(changed);
  eyeChanged.character.eyeColor = CharacterCatalog.eyeColorId(characterData.paleta_olhos.find(item => item.slug === "verde"));
  await assert.rejects(save(randomUUID(), 2, eyeChanged, 0), /custo da personalização mudou/i);
  assert.deepEqual(await save(randomUUID(), 2, eyeChanged, 2000), { balance:1000, profile:eyeChanged, revision:3 });
  const invalid = structuredClone(changed);
  invalid.character.hairStyleId = "não-existe";
  await assert.rejects(save(randomUUID(), 3, invalid), /cabelo do personagem inválido/i);
  const invalidEye = structuredClone(eyeChanged);
  invalidEye.character.eyeColor = "azul";
  await assert.rejects(save(randomUUID(), 3, invalidEye, 2000), /cor dos olhos inválida/i);
  const male = { sex:"male", character:CharacterCatalog.defaultOptions(characterData, "male") };
  await db.query("select private.apply_talent_transaction($1, $2, 2000, 'saldo para teste')", [ana, randomUUID()]);
  await as(ana, "select public.purchase_character_outfit($1, $2, $3)",
    [male.character.outfitId, randomUUID(), 2000]);
  await assert.rejects(save(randomUUID(), 3, male, 6000), /insuficientes/i);
  assert.deepEqual((await as(ana, "select public.character_profile() as result"))[0].result,
    { profile:eyeChanged, revision:3 });
  assert.deepEqual((await as(bia, "select public.character_profile() as result"))[0].result,
    { profile:null, revision:0 });
  await assert.rejects(as(ana, "select * from private.character_profiles"), /permission denied/);
  await db.close();
});

test("catálogo SQL do quiz acompanha as perguntas do aplicativo", () => {
  execFileSync(process.execPath, [path.join(__dirname, "..", "scripts", "generate-quiz-catalog.js"), "--check"]);
  execFileSync(process.execPath, [path.join(__dirname, "..", "scripts", "generate-character-catalog.js"), "--check"]);
});

test("quiz credita apenas respostas corretas em ordem, uma vez por pergunta", async () => {
  const { db, as } = await database();
  const [ana, bia] = ids;
  const session = randomUUID();
  await db.query("insert into private.quiz_questions (id, section, difficulty, text, options, answer, active) values ('retirada', 'PENTATEUCH', 1, 'Retirada?', $1, 'A', false)",
    [["A", "B", "C", "D"]]);
  const start = () => as(ana, "select public.quiz_start($1, $2, $3) as result", [session, "PENTATEUCH", false]);
  const first = (await start())[0].result;
  assert.equal(first.questions.length, 16);
  assert.equal(first.questions.includes("retirada"), false);
  assert.equal(new Set(first.questions).size, 16);
  assert.deepEqual((await start())[0].result.questions, first.questions);
  await assert.rejects(as(bia, "select public.quiz_answer($1, $2, $3)", [session, 0, "x"]), /não encontrada/i);
  await assert.rejects(as(ana, "select public.quiz_answer($1, $2, $3)", [session, 1, "x"]), /não está disponível/i);
  await assert.rejects(as(ana, "select public.quiz_start($1, $2, $3)", [randomUUID(), "HISTORY", true]), /desbloqueie/i);
  const answers = (await db.query("select id, answer from private.quiz_questions where id = any($1::text[])", [first.questions])).rows;
  const byId = Object.fromEntries(answers.map(row => [row.id, row.answer]));
  for (const [position, id] of first.questions.entries()) {
    const answer = byId[id];
    const result = (await as(ana, "select public.quiz_answer($1, $2, $3) as result", [session, position, answer]))[0].result;
    assert.equal(result.correct, true);
    if (position === 0) {
      assert.equal(result.balance, 100);
      assert.equal((await as(ana, "select public.quiz_answer($1, $2, $3) as result", [session, position, answer]))[0].result.balance, 100);
      await assert.rejects(as(ana, "select public.quiz_answer($1, $2, $3)", [session, position, "outra"]), /já foi respondida/i);
    }
  }
  assert.equal(Number((await as(ana, "select public.talent_balance() as balance"))[0].balance), 4300);
  assert.equal(Number((await db.query("select count(*) as count from private.talent_transactions where user_id = $1", [ana])).rows[0].count), 16);
  assert.equal(Number((await db.query("select wins from private.trophy_progress where user_id = $1 and mode = 'PENTATEUCH'", [ana])).rows[0].wins), 1);
  await as(ana, "select public.quiz_answer($1, $2, $3)", [session, 15, byId[first.questions[15]]]);
  assert.equal(Number((await db.query("select wins from private.trophy_progress where user_id = $1 and mode = 'PENTATEUCH'", [ana])).rows[0].wins), 1);
  assert.equal((await start())[0].result.status, "won");
  await assert.rejects(as(ana, "select * from private.quiz_questions"), /permission denied/);
  await db.close();
});

test("quiz encerra ao errar e pulo é validado e idempotente", async () => {
  const { db, as } = await database();
  const [ana] = ids;
  const session = randomUUID();
  const start = (await as(ana, "select public.quiz_start($1, $2, $3) as result", [session, "PENTATEUCH", true]))[0].result;
  const skip = question => as(ana, "select public.quiz_skip($1, $2, $3) as result", [session, 0, question]);
  const skipped = (await skip(start.questions[0]))[0].result.question;
  assert.notEqual(skipped, start.questions[0]);
  assert.equal((await skip(start.questions[0]))[0].result.question, skipped);
  await assert.rejects(skip("pergunta falsa"), /não é possível/i);
  const wrong = (await as(ana, "select public.quiz_answer($1, $2, $3) as result", [session, 0, "resposta inexistente"]))[0].result;
  assert.equal(wrong.correct, false);
  assert.equal(wrong.balance, 0);
  assert.equal(wrong.status, "wrong");
  await assert.rejects(as(ana, "select public.quiz_answer($1, $2, $3)", [session, 1, "x"]), /não está disponível/i);
  await db.close();
});

test("migração zera saldos e cancela salas antigas somente uma vez", async () => {
  const { db, as } = await database({ migrated:false });
  const [ana, bia, caio] = ids;
  await db.query("insert into public.player_saves (user_id, data, revision) values ($1, $2, 4)",
    [ana, {
      biblia_wallet:"500", biblia_profile:'{"sex":"female","outfit":"preservado"}', biblia_profile_configured:"true",
      biblia_unlocked_modes:'["PENTATEUCH","HISTORY"]',
      biblia_attempts_ana:'[{"score":5}]',
      biblia_attempts_ana_library:JSON.stringify({ books:["book-i595b7"], trophies:{ PENTATEUCH:["Fácil"] }, paintings:["ark"] })
    }]);
  await db.query("insert into public.player_saves (user_id, data, revision) values ($1, $2, 7)",
    [bia, { biblia_profile:"sem saldo" }]);
  await db.query("insert into public.challenge_wallets (user_id, balance) values ($1, 90000)", [ana]);
  await db.query("insert into public.challenge_rooms (code, host, kind, fee, capacity, questions, started_at) values ('123456', $1, 'custom', 100, 10, '[]', 1000)", [ana]);
  await db.query("select private.apply_talent_transaction($1, $2, 500, 'teste')",
    [ana, "20000000-0000-4000-8000-000000000001"]);
  await db.query("insert into private.purchased_sections values ($1, 'HISTORY')", [ana]);
  await db.query("insert into private.purchased_books values ($1, 'book-16q3pe')", [ana]);
  await db.query("insert into private.purchase_requests values ($1, $2, 'seção HISTORY')",
    [ana, "20000000-0000-4000-8000-000000000001"]);

  await db.exec(resetEconomy);
  const saves = (await db.query("select user_id, data, revision from public.player_saves order by user_id")).rows;
  const migratedProfile = JSON.parse(saves[0].data.biblia_profile);
  assert.equal(migratedProfile.sex, "female");
  assert.equal(migratedProfile.outfit, "preservado");
  assert.equal(migratedProfile.character.outfitId, "fem-conjunto-01");
  assert.deepEqual((await as(ana, "select public.character_profile() as result"))[0].result,
    { profile:migratedProfile, revision:1 });
  assert.equal(saves[0].data.biblia_wallet, undefined);
  assert.equal(saves[0].data.biblia_economy_reset_v2, "done");
  assert.equal(saves[0].data.biblia_attempts_ana, '[{"score":5}]');
  assert.deepEqual(JSON.parse(saves[0].data.biblia_unlocked_modes), ["PENTATEUCH"]);
  assert.deepEqual(JSON.parse(saves[0].data.biblia_attempts_ana_library),
    { trophies:{ PENTATEUCH:["Fácil"] }, paintings:["ark"] });
  const trophy = (await db.query("select wins, legacy_levels from private.trophy_progress where user_id = $1 and mode = 'PENTATEUCH'", [ana])).rows[0];
  assert.equal(Number(trophy.wins), 1);
  assert.deepEqual(trophy.legacy_levels, ["Fácil"]);
  assert.equal(Number(saves[0].revision), 5);
  assert.equal(Number(saves[1].revision), 8);
  assert.deepEqual((await db.query("select cancelled, settled from public.challenge_rooms where code = '123456'")).rows[0],
    { cancelled:true, settled:true });
  assert.equal(Number((await db.query("select balance from public.challenge_wallets where user_id = $1", [ana])).rows[0].balance), 0);
  assert.equal(Number((await db.query("select balance from private.talent_wallets where user_id = $1", [ana])).rows[0].balance), 0);
  assert.equal(Number((await db.query("select count(*) as count from private.talent_transactions")).rows[0].count), 2);
  assert.equal(Number((await db.query("select count(*) as count from private.purchased_books")).rows[0].count), 0);
  assert.equal(Number((await db.query("select count(*) as count from private.purchased_sections")).rows[0].count), 0);
  assert.equal(Number((await db.query("select count(*) as count from private.purchase_requests")).rows[0].count), 0);
  await assert.rejects(as(ana, "select public.purchase_section($1, $2, $3)",
    ["HISTORY", "20000000-0000-4000-8000-000000000001", 5000]), /já utilizado/i);
  await assert.rejects(as(bia, "select public.save_progress($1, $2, $3, $4)", [bia, { biblia_unlocked_modes:'["HISTORY"]' }, 7, 0]), /SAVE_CONFLICT/);
  await db.query("insert into public.challenge_wallets (user_id) values ($1)", [caio]);
  assert.equal(Number((await db.query("select balance from public.challenge_wallets where user_id = $1", [caio])).rows[0].balance), 0);

  await db.query("select private.apply_talent_transaction($1, $2, 250, 'novo prêmio')",
    [ana, "20000000-0000-4000-8000-000000000002"]);
  await db.query("insert into private.purchased_sections values ($1, 'HISTORY')", [ana]);
  await db.query("insert into private.purchased_books values ($1, 'book-16q3pe')", [ana]);
  await db.query("insert into public.challenge_rooms (code, host, kind, fee, capacity, questions) values ('654321', $1, 'custom', 0, 10, '[]')", [ana]);
  await db.exec(resetEconomy);
  assert.equal(Number((await db.query("select balance from private.talent_wallets where user_id = $1", [ana])).rows[0].balance), 250);
  assert.equal(Number((await db.query("select revision from public.player_saves where user_id = $1", [ana])).rows[0].revision), 5);
  assert.equal(Number((await db.query("select count(*) as count from private.purchased_books")).rows[0].count), 1);
  assert.equal(Number((await db.query("select count(*) as count from private.purchased_sections")).rows[0].count), 1);
  assert.deepEqual((await db.query("select cancelled, settled from public.challenge_rooms where code = '654321'")).rows[0],
    { cancelled:false, settled:false });
  await db.close();
});

test("migração falha por inteiro quando a biblioteca salva é inválida", async () => {
  const { db } = await database({ migrated:false });
  const [ana] = ids;
  await db.query("insert into public.player_saves (user_id, data, revision) values ($1, $2, 1)",
    [ana, { biblia_wallet:"500", biblia_attempts_ana_library:"[]" }]);
  await db.query("insert into public.challenge_wallets (user_id, balance) values ($1, 90000)", [ana]);
  await assert.rejects(db.exec(resetEconomy), /biblioteca inválida/i);
  await db.exec("rollback");
  assert.equal(Number((await db.query("select count(*) as count from private.migration_history where name = '20261225_reset_test_economy'")).rows[0].count), 0);
  assert.equal(Number((await db.query("select balance from public.challenge_wallets where user_id = $1", [ana])).rows[0].balance), 90000);
  assert.equal((await db.query("select data from public.player_saves where user_id = $1", [ana])).rows[0].data.biblia_wallet, "500");
  await db.close();
});

test("migração preserva troféus antigos e reconstrói vitórias a partir do histórico", async () => {
  const { db, as } = await database({ migrated:false });
  const [ana] = ids;
  const attempts = [
    { reason:"WIN", practice:false, questions:16, modeName:"Pentateuco" },
    { reason:"WIN", practice:true, questions:16, modeName:"Pentateuco" },
    { reason:"WIN", practice:false, questions:15, modeName:"Pentateuco" }
  ];
  const library = { books:["book-i595b7"], trophies:{ PENTATEUCH:["Moderado", "Difícil"] } };
  await db.query("insert into public.player_saves (user_id, data, revision) values ($1, $2, 1)",
    [ana, { biblia_attempts_ana:JSON.stringify(attempts), biblia_attempts_ana_library:JSON.stringify(library) }]);
  await db.exec(resetEconomy);
  const economy = (await as(ana, "select public.talent_state() as result"))[0].result;
  assert.equal(economy.wins.PENTATEUCH, 2);
  assert.deepEqual(economy.trophies.PENTATEUCH, ["Moderado", "Difícil"]);
  const data = (await db.query("select data from public.player_saves where user_id = $1", [ana])).rows[0].data;
  assert.deepEqual(JSON.parse(data.biblia_attempts_ana), attempts);
  assert.deepEqual(JSON.parse(data.biblia_attempts_ana_library), { trophies:library.trophies });
  await db.close();
});

test("instalação e migração combinadas executam em uma única transação", async () => {
  const db = new PGlite();
  await db.exec(supabaseStub);
  const deployment = buildDeployment();
  await db.exec(deployment);
  assert.equal(Number((await db.query("select count(*) as count from private.migration_history where name = '20261225_reset_test_economy'")).rows[0].count), 1);
  await db.exec(deployment);
  assert.equal(Number((await db.query("select count(*) as count from private.migration_history where name = '20261225_reset_test_economy'")).rows[0].count), 1);
  await db.close();
});

test("instalação combinada reverte também o esquema quando a migração falha", async () => {
  const { db } = await database({ migrated:false });
  await db.query("insert into public.player_saves (user_id, data, revision) values ($1, $2, 1)",
    [ids[0], { biblia_attempts_ana_library:"[]" }]);
  await db.query("update private.book_catalogue set price = 777 where id = 'book-i595b7'");
  await assert.rejects(db.exec(buildDeployment()), /biblioteca inválida/i);
  await db.exec("rollback");
  assert.equal(Number((await db.query("select price from private.book_catalogue where id = 'book-i595b7'")).rows[0].price), 777);
  assert.equal(Number((await db.query("select count(*) as count from private.migration_history where name = '20261225_reset_test_economy'")).rows[0].count), 0);
  await db.close();
});
