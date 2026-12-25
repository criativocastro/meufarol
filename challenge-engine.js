const { randomInt } = require("crypto");

const ANNOUNCEMENT_MS = 3000;
const QUESTION_MS = 4000;
const ANSWER_MS = 15000;
const REVEAL_MS = 2000;
const RANKING_MS = 3000;
const INITIAL_BALANCE = 100000;

function challengeError(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function validText(value, max) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function validateQuestions(items, kind = "custom") {
  const minimum = kind === "section" ? 5 : 1;
  const maximum = kind === "section" ? 16 : 100;
  if (!Array.isArray(items) || items.length < minimum || items.length > maximum) {
    throw challengeError(`Informe de ${minimum} a ${maximum} perguntas.`);
  }
  return items.map(item => {
    if (!item || !validText(item.text, 500) || !Array.isArray(item.options) || item.options.length !== 4 ||
        item.options.some(option => !validText(option, 250)) || !Number.isInteger(item.correct) ||
        item.correct < 0 || item.correct > 3) throw challengeError("Preencha a pergunta, as quatro alternativas e a resposta correta.");
    return { text:item.text.trim(), options:item.options.map(option => option.trim()), correct:item.correct };
  });
}

function ranking(room) {
  return room.players.map(player => ({
    id:player.id, name:player.name, avatar:player.avatar,
    score:player.answers.reduce((sum, answer) => sum + (answer?.points || 0), 0)
  })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "pt-BR"));
}

function prizes(room, places) {
  const pool = room.fee * room.players.length;
  const shares = room.players.length <= 3 ? [100] : [50, 35, 15];
  const awards = Object.fromEntries(places.map(player => [player.id, 0]));
  let remainder = 0;
  let index = 0;
  while (index < places.length) {
    let end = index + 1;
    while (end < places.length && places[end].score === places[index].score) end++;
    const percent = shares.slice(index, end).reduce((sum, share) => sum + share, 0);
    const numerator = pool * percent + remainder;
    const groupAmount = Math.floor(numerator / 100);
    remainder = numerator % 100;
    const each = Math.floor(groupAmount / (end - index));
    let extra = groupAmount % (end - index);
    for (let i = index; i < end; i++) awards[places[i].id] = each + (extra-- > 0 ? 1 : 0);
    index = end;
  }
  return awards;
}

function phase(room, now) {
  if (room.startedAt === null) return { name:"waiting" };
  let start = room.startedAt;
  for (let index = 0; index < room.questions.length; index++) {
    const announcementEnd = start + ANNOUNCEMENT_MS;
    const questionEnd = announcementEnd + QUESTION_MS;
    const deadline = questionEnd + ANSWER_MS;
    const answers = room.players.map(player => player.answers[index]);
    const allAnswered = answers.length > 0 && answers.every(answer => Number.isFinite(answer?.answeredAt));
    const answerEnd = allAnswered
      ? Math.min(deadline, Math.max(questionEnd, ...answers.map(answer => answer.answeredAt)))
      : deadline;
    const revealEnd = answerEnd + REVEAL_MS;
    const rankingEnd = revealEnd + RANKING_MS;
    if (now < announcementEnd) return { name:"announcement", index, startsAt:start, endsAt:announcementEnd };
    if (now < questionEnd) return { name:"question", index, startsAt:announcementEnd, endsAt:questionEnd };
    if (now < answerEnd) return { name:"answer", index, startsAt:questionEnd, endsAt:answerEnd };
    if (now < revealEnd) return { name:"reveal", index, startsAt:answerEnd, endsAt:revealEnd };
    if (now < rankingEnd) return { name:"ranking", index, startsAt:revealEnd, endsAt:rankingEnd };
    start = rankingEnd;
  }
  return { name:"finished", finishedAt:start };
}

function createChallengeEngine(initial, persist, clock = Date.now) {
  let data = initial || { version:1, users:{}, rooms:{} };
  if (data.version !== 1 || !data.users || !data.rooms) throw new Error("Os dados locais de desafios são inválidos.");
  const active = new Map();

  function transact(id, action, input = {}) {
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw challengeError("Identificador de jogador inválido.");
    const now = clock();
    const draft = structuredClone(data);
    const existingUser = Object.hasOwn(draft.users, id);
    const user = draft.users[id] || (draft.users[id] = { balance:INITIAL_BALANCE });
    const code = String(input.code || "").toUpperCase();
    let room = draft.rooms[code];
    let settled = false;
    active.set(id, now);
    for (const candidate of Object.values(draft.rooms)) {
      if (candidate.startedAt !== null && !candidate.settled && phase(candidate, now).name === "finished") {
        candidate.awards = prizes(candidate, ranking(candidate));
        for (const [playerId, amount] of Object.entries(candidate.awards)) draft.users[playerId].balance += amount;
        candidate.settled = true;
        settled = true;
      }
    }

    if (action === "create") {
      if (user.balance < 5000) throw challengeError("Créditos de teste insuficientes para criar a sala.");
      if (typeof input.fee !== "number" || !Number.isFinite(input.fee) || input.fee < 0 || input.fee > 100 ||
          Math.abs(input.fee * 100 - Math.round(input.fee * 100)) > 1e-8) {
        throw challengeError("A taxa deve estar entre 0 e 100, com até duas casas decimais.");
      }
      if (!Number.isInteger(input.level) || input.level < 1 || input.level > 10) throw challengeError("Nível inválido.");
      if (!["custom", "section"].includes(input.kind)) throw challengeError("Tipo de pergunta inválido.");
      const items = validateQuestions(input.questions, input.kind);
      if (!validText(input.name, 24)) throw challengeError("Informe o nome do jogador.");
      let generated;
      do { generated = String(randomInt(100000, 1000000)); } while (draft.rooms[generated]);
      room = draft.rooms[generated] = {
        code:generated, host:id, kind:input.kind, fee:Math.round(input.fee * 100), capacity:input.level * 10,
        questions:items, players:[], startedAt:null, settled:false
      };
      if (room.kind === "section") room.players.push({ id, name:input.name.trim(), avatar:input.avatar, ready:true, answers:[] });
      user.balance -= 5000;
    } else if (action !== "balance") {
      if (!room) throw challengeError("Sala não encontrada.");
      const player = room.players.find(item => item.id === id);
      if (action === "join") {
        if (room.cancelled) throw challengeError("Esta sala foi cancelada.");
        if (room.startedAt !== null && room.host !== id && !player) throw challengeError("Esta partida já começou.");
        if (!player && !(room.host === id && room.kind === "custom")) {
          if (room.players.length >= room.capacity) throw challengeError("A sala está cheia.");
          if (!validText(input.name, 24)) throw challengeError("Informe o nome do jogador.");
          room.players.push({ id, name:input.name.trim(), avatar:input.avatar, ready:false, answers:[] });
        }
        if (player?.id === room.host) player.ready = true;
      } else if (action === "ready") {
        if (!player || room.startedAt !== null) throw challengeError("Não é possível confirmar presença agora.");
        if (room.host === id) throw challengeError("O criador da sala já está confirmado.");
        if (user.balance < room.fee) throw challengeError("Créditos de teste insuficientes para a partida.");
        player.ready = true;
      } else if (action === "remove") {
        if (room.host !== id || room.startedAt !== null) throw challengeError("Somente o organizador pode retirar jogadores antes do início.");
        const index = room.players.findIndex(item => item.id === input.playerId && item.id !== room.host);
        if (index < 0) throw challengeError("Jogador não encontrado.");
        room.players.splice(index, 1);
      } else if (action === "leave") {
        if (room.host === id) throw challengeError("O criador da sala não pode sair como convidado.");
        if (room.startedAt !== null) throw challengeError("A partida já começou; não é possível sair agora.");
        const index = room.players.findIndex(item => item.id === id);
        if (index < 0) throw challengeError("Você não participa desta sala.");
        room.players.splice(index, 1);
        persist(draft);
        data = draft;
        return { left:true };
      } else if (action === "cancel") {
        if (room.host !== id || room.startedAt !== null) throw challengeError("Somente o criador pode cancelar a sala antes do início.");
        room.cancelled = true;
        persist(draft);
        data = draft;
        return { cancelled:true };
      } else if (action === "start") {
        if (room.cancelled) throw challengeError("Esta sala foi cancelada.");
        if (room.host !== id || room.startedAt !== null) throw challengeError("Somente o organizador pode iniciar a partida.");
        if (room.players.length < 2) throw challengeError("São necessários pelo menos dois jogadores.");
        if (room.players.some(item => item.id !== room.host && (!item.ready || now - (active.get(item.id) || 0) > 10000))) {
          throw challengeError("Aguarde os demais jogadores presentes confirmarem.");
        }
        if (room.players.some(item => draft.users[item.id].balance < room.fee)) throw challengeError("Um jogador não tem créditos de teste suficientes.");
        room.players.forEach(item => { draft.users[item.id].balance -= room.fee; });
        room.startedAt = now;
      } else if (action === "answer") {
        const current = phase(room, now);
        if (!player || current.name !== "answer" || !Number.isInteger(input.answer) || input.answer < 0 || input.answer > 3) throw challengeError("Não é possível responder agora.");
        if (player.answers[current.index]) throw challengeError("Você já respondeu a esta pergunta.");
        player.answers[current.index] = {
          choice:input.answer, answeredAt:now,
          points:input.answer === room.questions[current.index].correct ? Math.ceil((current.endsAt - now) / 1000) : 0
        };
      } else if (action !== "status") {
        throw challengeError("Operação de desafio inválida.");
      }
      if (room.cancelled && action === "status") return { cancelled:true };
      if (room.host !== id && !room.players.some(item => item.id === id)) throw challengeError("Você não participa desta sala.");
    }

    if (!existingUser || settled || !["status", "balance"].includes(action)) {
      persist(draft);
      data = draft;
    }
    if (action === "balance") return { balance:user.balance, protocol:2 };
    const current = phase(room, now);
    const question = current.index === undefined ? null : room.questions[current.index];
    const own = room.players.find(item => item.id === id);
    return {
      code:room.code, host:room.host === id, hostId:room.host, player:!!own, kind:room.kind, fee:room.fee,
      capacity:room.capacity, count:room.questions.length, balance:user.balance, phase:current,
      now, finishedAt:current.finishedAt ?? null,
      question:question ? {
        text:question.text,
        options:["answer", "reveal"].includes(current.name) ? question.options : [],
        ...(current.name === "reveal" ? { correct:question.correct } : {})
      } : null,
      answered:!!own?.answers[current.index], selected:own?.answers[current.index]?.choice ?? null,
      players:ranking(room).map(item => ({
        ...item,
        ready:item.id === room.host || room.players.find(player => player.id === item.id).ready
      })), awards:room.awards || null
    };
  }
  return { transact };
}

module.exports = { createChallengeEngine, phase, prizes };
