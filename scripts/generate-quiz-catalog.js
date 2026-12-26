const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const sqlPath = path.join(root, "supabase.sql");
const migrationPath = path.join(root, "migrations", "20261226_import_bible_questions.sql");
const bankPath = path.join(root, "banco-perguntas");
const fileNames = [
  "secao-1-pentateuco.json",
  "secao-2-livros-historicos.json",
  "secao-3-livros-poeticos.json",
  "secao-4-profetas-maiores.json",
  "secao-5-profetas-menores.json",
  "secao-6-evangelhos-e-atos.json",
  "secao-7-cartas-paulinas.json",
  "secao-8-cartas-gerais.json",
  "secao-9-apocalipse.json"
];
const sectionValues = [
  "PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR",
  "GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"
];
const bookAliases = {
  "Atos dos Apóstolos":"Atos",
  "Cantares de Salomão":"Cantares",
  "Lamentações de Jeremias":"Lamentações"
};
const startModes = app.indexOf("const modes =");
const endModes = app.indexOf("\n];", startModes) + 3;
if (startModes < 0 || endModes < 3) throw new Error("Não foi possível localizar as seções do quiz.");
const modes = vm.runInNewContext(`${app.slice(startModes, endModes)}\nmodes`);
const allRecords = fileNames.flatMap((file, index) => {
  const contents = JSON.parse(fs.readFileSync(path.join(bankPath, file), "utf8"));
  if (!Array.isArray(contents)) throw new Error(`${file} não contém uma lista de perguntas.`);
  return contents.map(record => ({ ...record, sourceSection:index + 1 }));
});
const ids = new Set();
const catalog = allRecords.map(record => {
  const section = sectionValues[record.secao - 1];
  const mode = modes.find(item => item.value === section);
  const book = bookAliases[record.livro] || record.livro;
  const options = ["A","B","C","D"].map(letter => record.opcoes?.[letter]);
  const invalid = !section || record.sourceSection !== record.secao ||
    record.testamento !== (record.secao <= 5 ? 1 : 2) ||
    !mode?.books?.includes(book) || typeof record.id !== "string" || !record.id.trim() ||
    ids.has(record.id) || ![1,2,3,4].includes(record.dificuldade) ||
    ![1,2,3].includes(record.rodada) || typeof record.pergunta !== "string" ||
    !record.pergunta.trim() || record.pergunta.length > 500 ||
    options.some(option => typeof option !== "string" || !option.trim() || option.length > 250) ||
    new Set(options.map(option => option.trim())).size !== 4 ||
    !["A","B","C","D"].includes(record.resposta) ||
    typeof record.referencia !== "string" || !record.referencia.trim() ||
    typeof record.explicacao !== "string" || !record.explicacao.trim() ||
    record.dicas?.certa?.letra !== record.resposta ||
    !["A","B","C","D"].includes(record.dicas?.errada?.letra) ||
    record.dicas.errada.letra === record.resposta ||
    !record.dicas.certa.personagem || !record.dicas.errada.personagem ||
    ["deus","jesus"].includes(String(record.dicas.certa.personagem).trim().toLowerCase()) ||
    ["deus","jesus"].includes(String(record.dicas.errada.personagem).trim().toLowerCase());
  if (invalid) throw new Error(`Pergunta inválida ou duplicada: ${record.id || "(sem ID)"}.`);
  ids.add(record.id);
  return {
    id:record.id,
    section,
    difficulty:record.dificuldade,
    text:record.pergunta,
    options,
    answer:options["ABCD".indexOf(record.resposta)]
  };
});

const quote = value => `'${value.replace(/'/g, "''")}'`;
const rows = catalog.map(question =>
  `  (${quote(question.id)}, ${quote(question.section)}, ${question.difficulty}, ${quote(question.text)}, ${quote(JSON.stringify(question.options))}::jsonb, ${quote(question.answer)})`
);
const insert = `update private.quiz_questions set active = false;\ninsert into private.quiz_questions (id, section, difficulty, text, options, answer) values\n${rows.join(",\n")}\non conflict (id) do update set section = excluded.section, difficulty = excluded.difficulty, text = excluded.text, options = excluded.options, answer = excluded.answer, active = true;`;
const sql = fs.readFileSync(sqlPath, "utf8");
const begin = "-- BEGIN GENERATED QUIZ CATALOG";
const end = "-- END GENERATED QUIZ CATALOG";
const before = sql.indexOf(begin);
const after = sql.indexOf(end, before);
if (before < 0 || after < 0) throw new Error("Marcadores do catálogo não encontrados no SQL.");
const generatedSql = `${begin}\n${insert}\n${end}`;
const generatedMigration = `-- Generated from banco-perguntas/*.json. Replaces the active quiz catalog.\nbegin;\n${insert}\ncommit;\n`;
const resultSql = sql.slice(0, before) + generatedSql + sql.slice(after + end.length);
if (process.argv.includes("--check")) {
  if (resultSql !== sql) throw new Error("O catálogo SQL está desatualizado. Execute node scripts\\generate-quiz-catalog.js.");
  if (!fs.existsSync(migrationPath) || fs.readFileSync(migrationPath, "utf8") !== generatedMigration) {
    throw new Error("A migração de perguntas está desatualizada. Execute node scripts\\generate-quiz-catalog.js.");
  }
} else {
  fs.writeFileSync(sqlPath, resultSql);
  fs.writeFileSync(migrationPath, generatedMigration);
  console.log(`Catálogo validado: ${catalog.length} perguntas em ${sectionValues.length} seções.`);
}
