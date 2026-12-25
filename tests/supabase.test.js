const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { PGlite } = require("@electric-sql/pglite");
const { createChallengeEngine } = require("../challenge-engine");

const schema = fs.readFileSync(path.join(__dirname, "..", "supabase.sql"), "utf8");
const names = ["ana", "bia", "caio", "davi", "eva"];
const ids = names.map((_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);

// Reproduz o mínimo do ambiente do Supabase, inclusive os privilégios padrão abertos do esquema public.
const supabaseStub = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

async function database() {
  const db = new PGlite();
  await db.exec(supabaseStub);
  await db.exec(schema);
  await db.exec(schema);
  await db.exec(`create or replace function private.now_ms() returns bigint language sql volatile set search_path = ''
    as $$ select current_setting('test.now')::bigint $$; set test.now = '100000';`);
  for (const [index, id] of ids.entries()) {
    await db.query("insert into auth.users values ($1, $2)", [id, { username:names[index], full_name:names[index] }]);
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
      [action, { ...payload, code:codes[room]?.cloud }]))[0].value);
    if (action === "create" && local.result) {
      codes[room] = { local:local.result.code, cloud:cloud.result?.code };
    }
    for (const side of [local, cloud]) if (side.result?.code) side.result.code = room;
    assert.deepEqual(cloud, local, `${names[user]} ${action} em ${time}`);
    return local.result || local;
  }
  const questions = Array.from({ length:5 }, (_, index) => ({
    text:` Pergunta ${index + 1}? `, options:["A", "B", "C", " D "], correct:index % 4
  }));
  const settings = { kind:"section", fee:0.29, level:1, questions };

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
