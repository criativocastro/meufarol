const test = require("node:test");
const assert = require("node:assert/strict");
const { createChallengeEngine, phase, prizes } = require("../challenge-engine");

const ids = [1, 2, 3, 4].map(number => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`);
const question = { text:"Pergunta?", options:["A","B","C","D"], correct:0 };

function setup(kind = "custom", fee = 10, items = kind === "section" ? Array(5).fill(question) : [question]) {
  let time = 100000;
  let saved;
  const engine = createChallengeEngine(undefined, data => { saved = structuredClone(data); }, () => time);
  const call = (id, action, input) => engine.transact(id, action, input);
  const room = call(ids[0], "create", { kind, fee, level:1, questions:items, name:"Organizador" });
  return { call, room, setTime:value => { time = value; }, saved:() => saved };
}

test("sala cobra criação e só exige confirmação dos participantes que não são o criador", () => {
  const { call, room, setTime } = setup();
  assert.equal(room.balance, 95000);
  const code = room.code;
  call(ids[1], "join", { code, name:"Ana" });
  call(ids[2], "join", { code, name:"Bia" });
  assert.throws(() => call(ids[0], "start", { code }), /confirmarem/);
  assert.throws(() => call(ids[0], "ready", { code }), /não é possível confirmar/i);
  assert.equal(call(ids[1], "balance").balance, 100000);
  call(ids[1], "ready", { code });
  call(ids[2], "ready", { code });
  setTime(111000);
  assert.throws(() => call(ids[0], "start", { code }), /confirmarem/);
  call(ids[1], "status", { code });
  call(ids[2], "status", { code });
  call(ids[0], "start", { code });
  assert.equal(call(ids[1], "balance").balance, 99000);
  assert.equal(call(ids[2], "balance").balance, 99000);
  assert.equal(call(ids[0], "balance").balance, 95000);
});

test("salas antigas também consideram o criador confirmado", () => {
  let time = 100000;
  let saved;
  const engine = createChallengeEngine(undefined, data => { saved = structuredClone(data); }, () => time);
  const room = engine.transact(ids[0], "create", {
    kind:"section", fee:0, level:1, questions:Array(5).fill(question), name:"Organizador"
  });
  saved.rooms[room.code].players.find(player => player.id === ids[0]).ready = false;
  const restored = createChallengeEngine(saved, () => {}, () => time);
  const joined = restored.transact(ids[1], "join", { code:room.code, name:"Ana" });
  assert.equal(joined.hostId, ids[0]);
  assert.equal(joined.players.find(player => player.id === ids[0]).ready, true);
  assert.throws(() => restored.transact(ids[0], "start", { code:room.code }), /confirmarem/);
  restored.transact(ids[1], "ready", { code:room.code });
  assert.equal(restored.transact(ids[0], "start", { code:room.code }).phase.name, "announcement");
});

test("participante pode sair antes da partida e deixa de participar da sala", () => {
  const { call, room } = setup("section", 0);
  call(ids[1], "join", { code:room.code, name:"Ana" });
  call(ids[1], "ready", { code:room.code });
  assert.deepEqual(call(ids[1], "leave", { code:room.code }), { left:true });
  assert.throws(() => call(ids[1], "status", { code:room.code }), /não participa/);
});

test("criador cancela a sala e todos recebem o encerramento", () => {
  const { call, room } = setup("section", 0);
  call(ids[1], "join", { code:room.code, name:"Ana" });
  assert.deepEqual(call(ids[0], "cancel", { code:room.code }), { cancelled:true });
  assert.deepEqual(call(ids[1], "status", { code:room.code }), { cancelled:true });
  assert.throws(() => call(ids[2], "join", { code:room.code, name:"Bia" }), /cancelada/);
});

test("as fases e a pontuação usam o relógio do servidor, e só aceitam uma resposta", () => {
  const { call, room, setTime } = setup("section", 0);
  const code = room.code;
  call(ids[1], "join", { code, name:"Ana" });
  call(ids[1], "ready", { code });
  call(ids[0], "start", { code });
  assert.equal(call(ids[0], "status", { code }).phase.name, "announcement");
  setTime(103000);
  assert.equal(call(ids[0], "status", { code }).phase.name, "question");
  assert.throws(() => call(ids[0], "answer", { code, answer:0 }), /agora/);
  setTime(107000);
  const first = call(ids[0], "answer", { code, answer:0 });
  assert.equal(first.players.find(p => p.id === ids[0]).score, 15);
  assert.equal(first.selected, 0);
  assert.equal(Object.hasOwn(first.question, "correct"), false);
  assert.equal(call(ids[1], "status", { code }).selected, null);
  assert.throws(() => call(ids[0], "answer", { code, answer:0 }), /já respondeu/);
  setTime(108001);
  const last = call(ids[1], "answer", { code, answer:0 });
  assert.equal(last.players.find(p => p.id === ids[1]).score, 14);
  assert.equal(last.phase.name, "reveal");
  assert.equal(last.question.correct, 0);
  assert.deepEqual(last.question.options, question.options);
  setTime(110000);
  assert.equal(call(ids[0], "status", { code }).phase.name, "reveal");
  setTime(110001);
  assert.equal(call(ids[0], "status", { code }).phase.name, "ranking");
  assert.throws(() => call(ids[1], "answer", { code, answer:0 }), /agora/);
  setTime(221001);
  const finished = call(ids[0], "status", { code });
  assert.equal(finished.phase.name, "finished");
  assert.equal(finished.finishedAt, 221001);
});

test("tempo esgotado mostra resposta por dois segundos e preserva partida antiga", () => {
  const { call, room, setTime } = setup("section", 0);
  const code = room.code;
  call(ids[1], "join", { code, name:"Ana" });
  call(ids[1], "ready", { code });
  call(ids[0], "start", { code });
  setTime(107000);
  call(ids[0], "answer", { code, answer:1 });
  setTime(121999);
  assert.equal(call(ids[1], "status", { code }).phase.name, "answer");
  setTime(122000);
  const reveal = call(ids[1], "status", { code });
  assert.equal(reveal.phase.name, "reveal");
  assert.equal(reveal.question.correct, 0);
  assert.equal(reveal.players.find(player => player.id === ids[0]).score, 0);
  setTime(123999);
  assert.equal(call(ids[1], "status", { code }).phase.name, "reveal");
  setTime(124000);
  assert.equal(call(ids[1], "status", { code }).phase.name, "ranking");
  assert.equal(phase({
    startedAt:100000, questions:[question], players:[{ answers:[{ points:20 }] }, { answers:[{ points:19 }] }]
  }, 121999).name, "answer");
});

test("próxima pergunta acompanha o encerramento antecipado da anterior", () => {
  const { call, room, setTime, saved } = setup("section", 0, Array(5).fill(question));
  const code = room.code;
  call(ids[1], "join", { code, name:"Ana" });
  call(ids[1], "ready", { code });
  call(ids[0], "start", { code });
  setTime(107000);
  call(ids[0], "answer", { code, answer:0 });
  setTime(108000);
  call(ids[1], "answer", { code, answer:1 });
  setTime(113000);
  const next = call(ids[0], "status", { code });
  assert.equal(next.phase.name, "announcement");
  assert.equal(next.phase.index, 1);
  const restarted = createChallengeEngine(saved(), () => {}, () => 120000);
  assert.equal(restarted.transact(ids[0], "status", { code }).phase.name, "answer");
});

test("o organizador pode retirar jogador ausente antes do início", () => {
  const { call, room } = setup();
  const code = room.code;
  call(ids[1], "join", { code, name:"Ana" });
  assert.throws(() => call(ids[1], "remove", { code, playerId:ids[1] }), /organizador/);
  assert.equal(call(ids[0], "remove", { code, playerId:ids[1] }).players.length, 0);
  assert.throws(() => call(ids[1], "status", { code }), /não participa/);
});

test("prêmio considera até três jogadores, quatro jogadores e empates", () => {
  const players = ids.map((id, index) => ({ id, score:30 - index * 10 }));
  assert.deepEqual(Object.values(prizes({ fee:100, players:players.slice(0, 3) }, players.slice(0, 3))), [300, 0, 0]);
  assert.deepEqual(Object.values(prizes({ fee:100, players }, players)), [200, 140, 60, 0]);
  players[1].score = players[0].score;
  assert.deepEqual(Object.values(prizes({ fee:100, players }, players)), [170, 170, 60, 0]);
});

test("taxas aceitam centavos sem perda no total dos prêmios", () => {
  const { call, room } = setup("custom", 0.29);
  assert.equal(room.fee, 29);
  assert.throws(() => call(ids[1], "create", {
    kind:"custom", fee:0.291, level:1, questions:[question], name:"Outro"
  }), /duas casas/);
  const players = ids.map((id, index) => ({ id, score:30 - index * 10 }));
  const awards = prizes({ fee:29, players }, players);
  assert.equal(Object.values(awards).reduce((sum, value) => sum + value, 0), 116);
});

test("salas com perguntas de seção aceitam somente de cinco a dezesseis perguntas", () => {
  const engine = createChallengeEngine(undefined, () => {}, () => 100000);
  const create = items => engine.transact(ids[0], "create", {
    kind:"section", fee:0, level:1, questions:items, name:"Organizador"
  });
  assert.throws(() => create(Array(4).fill(question)), /5 a 16/);
  assert.equal(create(Array(5).fill(question)).count, 5);
  assert.equal(create(Array(16).fill(question)).count, 16);
  assert.throws(() => create(Array(17).fill(question)), /5 a 16/);
});

test("resultado e crédito do prêmio sobrevivem à reinicialização sem pagamento duplicado", () => {
  const { call, room, setTime, saved } = setup("section", 10);
  const code = room.code;
  call(ids[1], "join", { code, name:"Ana" });
  call(ids[1], "ready", { code });
  call(ids[0], "start", { code });
  setTime(107000);
  call(ids[0], "answer", { code, answer:0 });
  setTime(235000);
  const result = call(ids[0], "status", { code });
  assert.equal(result.awards[ids[0]], 2000);
  assert.equal(result.balance, 96000);
  const restarted = createChallengeEngine(saved(), () => {}, () => 236000);
  assert.equal(restarted.transact(ids[0], "status", { code }).balance, 96000);
});
