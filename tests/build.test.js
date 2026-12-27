const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { build } = require("../scripts/build-vercel");

const { rewrites } = require("../vercel.json");

test("o site publicado tem tudo o que a página carrega e nada do servidor", async context => {
  const output = fs.mkdtempSync(path.join(os.tmpdir(), "meu-farol-dist-"));
  context.after(() => fs.rmSync(output, { recursive:true, force:true }));
  await build(output);
  const exists = file => fs.existsSync(path.join(output, file));

  const page = fs.readFileSync(path.join(output, "index.html"), "utf8");
  const assets = [...page.matchAll(/(?:src|href)="(?!https?:)([^"]+)"/g)].map(match => match[1]);
  assert(assets.length > 5);
  for (const asset of [...assets, ...rewrites.map(rule => rule.destination)]) {
    assert(exists(asset), `Faltou ${asset}`);
  }
  const questionFiles = fs.readdirSync(path.join(output, "banco-perguntas")).filter(file => file.endsWith(".json"));
  assert.equal(questionFiles.length, 9);
  assert(exists(path.join("banco-perguntas", "README.md")));
  const ebookFiles = fs.readdirSync(path.join(output, "ebooks")).filter(file => /^\d{2}-.*\.md$/.test(file));
  assert.equal(ebookFiles.length, 66);
  assert(exists(path.join("ebooks", "README.md")));
  for (const file of ["Fundo-1-jogo.mp3","Fundo-perguntas.mp3","Som-1.mp3","Som-7.mp3","Som-19.mp3","Som-20.mp3","Som-21.mp3","Som-22.mp3"]) {
    assert(exists(path.join("audio", file)), `Faltou audio/${file}`);
  }
  const characters = JSON.parse(fs.readFileSync(path.join(output, "Imagens", "personagens-jogo", "dados.json"), "utf8"));
  assert.equal(characters.conjuntos.length, 96);
  assert(exists(path.join("Imagens", "personagens-jogo", "bases", "base-masculina.svg")));
  assert(exists(path.join("Imagens", "personagens-jogo", "expressoes", "masculino", "normal-animado-parda.svg")));
  assert(!exists(path.join("Imagens", "Masculino", "Base-Masculina.svg")));
  for (const file of ["server.js", "challenge-engine.js", "supabase.sql", "personagens.html", "tests", "package.json"]) {
    assert(!exists(file), `${file} não deveria ser publicado`);
  }
});
