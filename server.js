const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { randomUUID } = require("crypto");
const { createChallengeEngine } = require("./challenge-engine");

const root = __dirname;
const port = Number(process.env.PORT) || 3000;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};
const characterFolders = {
  base: "Modelo base",
  skin: "Pele e rosto",
  clothes: "Roupas anteriores",
  shirt: "Camisa",
  pants: "Calça",
  shoes: "Sapato",
  face: "Olhos e expressão",
  nose: "Nariz",
  mouth: "Boca",
  "hair-front": "Cabelo à frente",
  "hair-back": "Cabelo atrás",
  accessories: "Acessórios"
};
const characterSexes = { male:"Masculino", female:"Feminino" };
const combinationIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let combinationWrites = Promise.resolve();
const challengeDirectory = path.join(os.homedir(), ".meu-farol");
const challengeFile = path.join(challengeDirectory, "desafios-local.json");
let challengeData;
try {
  challengeData = JSON.parse(fs.readFileSync(challengeFile, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const challenges = createChallengeEngine(challengeData, data => {
  fs.mkdirSync(challengeDirectory, { recursive:true });
  const temporary = path.join(challengeDirectory, `desafios-${randomUUID()}.tmp`);
  try {
    fs.writeFileSync(temporary, JSON.stringify(data), { flag:"wx" });
    fs.renameSync(temporary, challengeFile);
  } finally {
    try { fs.unlinkSync(temporary); } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
});

function requestError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateCombination(combination) {
  if (!combination || !combinationIdPattern.test(combination.id) ||
      typeof combination.name !== "string" || !combination.name.trim() || combination.name.length > 200 ||
      !combination.selections || typeof combination.selections !== "object" || Array.isArray(combination.selections)) {
    throw requestError(400, "A combinação tem dados inválidos.");
  }
  for (const [slot, reference] of Object.entries(combination.selections)) {
    if (!Object.hasOwn(characterFolders, slot) || (reference !== null &&
        (!reference || typeof reference.builtin !== "boolean" || typeof reference.name !== "string" ||
         typeof reference.hidden !== "boolean" || (!reference.builtin &&
         !Number.isInteger(reference.id) && !(typeof reference.id === "string" &&
         reference.id.startsWith(`pasta:${slot}:`)))))) {
      throw requestError(400, "A combinação contém uma referência de peça inválida.");
    }
  }
}

function safeFileName(name, extension) {
  let base = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").replace(/[. ]+$/g, "");
  if (extension && base.toLowerCase().endsWith(extension)) base = base.slice(0, -extension.length);
  base = base.slice(0, 100).replace(/[. ]+$/g, "") || "arquivo";
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(base)) base = `_${base}`;
  return base + extension;
}

async function checkDirectory(directory) {
  if (!(await fs.promises.lstat(directory)).isDirectory()) {
    throw new Error(`O caminho não é uma pasta: ${directory}`);
  }
}

function characterDirectory(sex) {
  if (!Object.hasOwn(characterSexes, sex)) throw requestError(400, "Sexo de personagem inválido.");
  return path.join(root, "Imagens", characterSexes[sex]);
}

async function readCombinationFiles(sex) {
  const combinationsDirectory = path.join(characterDirectory(sex), "Combinações");
  await checkDirectory(combinationsDirectory);
  const entries = await fs.promises.readdir(combinationsDirectory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile() || path.extname(entry.name).toLowerCase() !== ".json") continue;
    const file = path.join(combinationsDirectory, entry.name);
    try {
      if (!(await fs.promises.lstat(file)).isFile()) throw new Error("Não é um arquivo regular.");
      const data = JSON.parse(await fs.promises.readFile(file, "utf8"));
      if (!data || data.version !== 1) throw new Error("Formato não reconhecido.");
      validateCombination(data.combination);
      if (files.some(item => item.data.combination.id === data.combination.id)) {
        throw new Error("Identificador duplicado.");
      }
      files.push({ file, data });
    } catch (error) {
      throw new Error(`Não foi possível ler ${entry.name}: ${error.message}`);
    }
  }
  return files;
}

async function copyCombinationPiece(sex, slot, reference, attachment) {
  if (!attachment || attachment.id !== reference.id || typeof attachment.svg !== "string") {
    throw requestError(400, `A peça ${reference.name} não está disponível no navegador.`);
  }
  const directory = path.join(characterDirectory(sex), characterFolders[slot]);
  await checkDirectory(directory);
  const originalName = safeFileName(reference.name, ".svg");
  const base = originalName.slice(0, -4);
  for (let suffix = 0; suffix < 10000; suffix++) {
    const name = suffix ? `${base} - ${suffix}.svg` : originalName;
    const target = path.join(directory, name);
    try {
      await fs.promises.writeFile(target, attachment.svg, { encoding:"utf8", flag:"wx" });
      return name;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      const info = await fs.promises.lstat(target);
      if (info.isFile() && await fs.promises.readFile(target, "utf8") === attachment.svg) return name;
    }
  }
  throw new Error(`Não há nome disponível para ${reference.name}.`);
}

async function readHairPairs(sex) {
  const file = path.join(characterDirectory(sex), "Pares de cabelo.json");
  let contents;
  try {
    contents = await fs.promises.readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const pairs = JSON.parse(contents);
  if (!Array.isArray(pairs) || pairs.some(pair => !pair || typeof pair.front !== "string" ||
      typeof pair.back !== "string" || !pair.front || !pair.back) ||
      new Set(pairs.map(pair => pair.front)).size !== pairs.length) {
    throw new Error("O arquivo de pares de cabelo é inválido.");
  }
  return pairs;
}

async function saveHairPair(sex, payload) {
  const parts = [payload?.front, payload?.back];
  if (parts.some(part => !part || typeof part.name !== "string" || !part.name.toLowerCase().endsWith(".svg") ||
      typeof part.svg !== "string" || !part.svg.trim())) {
    throw requestError(400, "Envie os dois arquivos SVG do cabelo.");
  }
  const pairs = await readHairPairs(sex);
  const front = await copyCombinationPiece(sex, "hair-front", { id:0, name:parts[0].name }, { id:0, svg:parts[0].svg });
  const back = await copyCombinationPiece(sex, "hair-back", { id:0, name:parts[1].name }, { id:0, svg:parts[1].svg });
  const previous = pairs.find(pair => pair.front === front);
  if (previous && previous.back !== back) {
    throw requestError(409, "Esta frente já está vinculada a outro cabelo atrás. Os SVGs enviados permanecem nas pastas.");
  }
  if (!previous) {
    pairs.push({ front, back });
    const target = path.join(characterDirectory(sex), "Pares de cabelo.json");
    const temporary = path.join(characterDirectory(sex), `.cabelos-${randomUUID()}.tmp`);
    await fs.promises.writeFile(temporary, JSON.stringify(pairs, null, 2), { flag:"wx" });
    try {
      await fs.promises.rename(temporary, target);
    } finally {
      await fs.promises.unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; });
    }
  }
  return { front, back };
}

async function handleHairPairs(req, res, sex) {
  try {
    if (req.method !== "POST") throw requestError(405, "Operação não permitida.");
    authorizeCombinationWrite(req);
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
      throw requestError(415, "Envie os cabelos como JSON.");
    }
    const payload = await readJsonBody(req);
    const pair = await queueCombinationWrite(() => saveHairPair(sex, payload));
    sendJson(res, 200, pair);
  } catch (error) {
    if (!error.status || error.status >= 500) console.error("Erro ao salvar cabelo:", error);
    sendJson(res, error.status || 500, { error:error.status ? error.message : `Falha ao salvar o cabelo: ${error.message}` });
  }
}

async function saveCombination(sex, payload) {
  const combination = payload && payload.combination;
  validateCombination(combination);
  const combinationsDirectory = path.join(characterDirectory(sex), "Combinações");
  const files = await readCombinationFiles(sex);
  const existing = files.find(item => item.data.combination.id === combination.id);
  if (existing) {
    if (JSON.stringify(existing.data.original) !== JSON.stringify(combination) &&
        JSON.stringify(existing.data.combination) !== JSON.stringify(combination)) {
      throw requestError(409, "Já existe outra combinação com este identificador.");
    }
    return existing.data.combination;
  }
  if (!payload.migration && files.some(item =>
    item.data.combination.name.toLocaleLowerCase("pt-BR") === combination.name.toLocaleLowerCase("pt-BR"))) {
    throw requestError(409, "Já existe uma combinação com esse nome.");
  }
  const selections = {};
  for (const [slot, reference] of Object.entries(combination.selections)) {
    if (reference && !reference.builtin && Number.isInteger(reference.id)) {
      const name = await copyCombinationPiece(sex, slot, reference, payload.attachments && payload.attachments[slot]);
      selections[slot] = { ...reference, id:`pasta:${slot}:${name}`, name };
    } else {
      selections[slot] = reference;
    }
  }
  const saved = { ...combination, selections };
  const target = path.join(combinationsDirectory, `${safeFileName(combination.name, "")} - ${combination.id}.json`);
  const temporary = path.join(combinationsDirectory, `.temporario-${randomUUID()}`);
  await fs.promises.writeFile(temporary, JSON.stringify({ version:1, combination:saved, original:combination }, null, 2), { flag:"wx" });
  try {
    await fs.promises.link(temporary, target);
  } finally {
    await fs.promises.unlink(temporary);
  }
  return saved;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
      size += chunk.length;
      if (size <= 50 * 1024 * 1024) chunks.push(chunk);
    });
    req.on("end", () => {
      if (size > 50 * 1024 * 1024) return reject(requestError(413, "A combinação excede o limite de 50 MB."));
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(requestError(400, "O conteúdo enviado não é um JSON válido."));
      }
    });
    req.on("error", reject);
    req.on("aborted", () => reject(requestError(400, "A transferência foi interrompida.")));
  });
}

function authorizeCombinationWrite(req) {
  const allowedHosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  if (!allowedHosts.includes(req.headers.host) || req.headers.origin !== `http://${req.headers.host}`) {
    throw requestError(403, "Origem não autorizada.");
  }
}

function queueCombinationWrite(operation) {
  const result = combinationWrites.then(operation);
  combinationWrites = result.then(() => undefined, () => undefined);
  return result;
}

function sendJson(res, status, value) {
  res.writeHead(status, { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" });
  res.end(JSON.stringify(value));
}

async function handleCombinations(req, res, urlPath, sex) {
  try {
    if (req.method === "GET" && urlPath === "/api/personagens/combinacoes") {
      await combinationWrites;
      const files = await readCombinationFiles(sex);
      sendJson(res, 200, files.map(item => item.data.combination));
    } else if (req.method === "POST" && urlPath === "/api/personagens/combinacoes") {
      authorizeCombinationWrite(req);
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
        throw requestError(415, "Envie a combinação como JSON.");
      }
      const payload = await readJsonBody(req);
      const saved = await queueCombinationWrite(() => saveCombination(sex, payload));
      sendJson(res, 200, saved);
    } else if (req.method === "DELETE" && urlPath.startsWith("/api/personagens/combinacoes/")) {
      authorizeCombinationWrite(req);
      const id = urlPath.slice("/api/personagens/combinacoes/".length);
      if (!combinationIdPattern.test(id)) throw requestError(400, "Identificador inválido.");
      await queueCombinationWrite(async () => {
        const files = await readCombinationFiles(sex);
        const existing = files.find(item => item.data.combination.id === id);
        if (!existing) throw requestError(404, "Combinação não encontrada na pasta.");
        await fs.promises.unlink(existing.file);
      });
      sendJson(res, 200, { ok:true });
    } else {
      throw requestError(405, "Operação não permitida.");
    }
  } catch (error) {
    if (!error.status || error.status >= 500) console.error("Erro nas combinações:", error);
    sendJson(res, error.status || 500, { error:error.status ? error.message : `Falha ao acessar as combinações: ${error.message}` });
  }
}

async function listCharacterFiles(sex) {
  const sexDirectory = characterDirectory(sex);
  const sexFolder = characterSexes[sex];
  await combinationWrites;
  const pairs = await readHairPairs(sex);
  const groups = await Promise.all(Object.entries(characterFolders).map(async ([slot, folder]) => {
    const directory = path.join(sexDirectory, folder);
    try {
      await checkDirectory(directory);
    } catch (error) {
      // O Git não guarda pastas vazias, então uma cópia do projeto pode não tê-las.
      if (error.code === "ENOENT") return [];
      throw error;
    }
    const entries = await fs.promises.readdir(directory, { withFileTypes: true });
    const files = entries.filter(entry => entry.isFile() && path.extname(entry.name).toLowerCase() === ".svg")
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    return Promise.all(files.map(async entry => {
      const info = await fs.promises.lstat(path.join(directory, entry.name));
      if (!info.isFile()) throw new Error(`O arquivo deixou de ser regular: ${entry.name}`);
      const revision = `${info.mtimeMs}-${info.size}`;
      const url = `/Imagens/${encodeURIComponent(sexFolder)}/${encodeURIComponent(folder)}/${encodeURIComponent(entry.name)}?v=${revision}`;
      const pair = slot === "hair-front" ? pairs.find(item => item.front === entry.name) : null;
      return { slot, name: entry.name, url, revision, ...(pair ? { hairBack:pair.back } : {}) };
    }));
  }));
  return groups.flat();
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, "http://localhost");
  const urlPath = decodeURIComponent(requestUrl.pathname);
  const sex = requestUrl.searchParams.get("sexo") || "male";
  if (urlPath === "/api/desafios") {
    (async () => {
      try {
        if (req.method !== "POST") throw requestError(405, "Operação não permitida.");
        authorizeCombinationWrite(req);
        if (!/^application\/json(?:\s*;|$)/i.test(req.headers["content-type"] || "")) {
          throw requestError(415, "Envie os dados como JSON.");
        }
        const payload = await readJsonBody(req);
        sendJson(res, 200, challenges.transact(payload.id, payload.action, payload));
      } catch (error) {
        if (!error.status) console.error("Erro no desafio:", error);
        sendJson(res, error.status || 500, { error:error.status ? error.message : "Não foi possível acessar o desafio local." });
      }
    })();
    return;
  }
  if (urlPath === "/api/personagens/cabelos") {
    handleHairPairs(req, res, sex);
    return;
  }
  if (urlPath === "/api/personagens/combinacoes" || urlPath.startsWith("/api/personagens/combinacoes/")) {
    handleCombinations(req, res, urlPath, sex);
    return;
  }
  if (urlPath === "/api/personagens/arquivos" && req.method === "GET") {
    listCharacterFiles(sex).then(files => {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(files));
    }).catch(error => {
      console.error("Erro ao listar arquivos de personagens:", error);
      res.writeHead(error.status || 500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ error: error.status ? error.message : "Não foi possível ler as pastas de personagens." }));
    });
    return;
  }
  const relative = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const file = path.resolve(root, relative);

  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Cache-Control":"no-store"
    });
    res.end(data);
  });
});

if (require.main === module) {
  server.listen(port, "127.0.0.1", () => {
    console.log(`Meu Farol local: http://127.0.0.1:${port}`);
  });
}

module.exports = { listCharacterFiles, readCombinationFiles };
