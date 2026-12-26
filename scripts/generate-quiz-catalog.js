const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const sqlPath = path.join(root, "supabase.sql");
const startModes = app.indexOf("const modes =");
const endModes = app.indexOf("\n];", startModes) + 3;
const startQuestions = app.indexOf("const questions =");
const endQuestions = app.indexOf("\nfunction resetPreviousEconomy()", startQuestions);
if (startModes < 0 || endModes < 3 || startQuestions < 0 || endQuestions < 0) {
  throw new Error("Não foi possível localizar o catálogo do quiz.");
}
const catalog = vm.runInNewContext([
  app.slice(startModes, endModes),
  app.slice(startQuestions, endQuestions),
  `questions.map(question => ({
    id:question.id,
    section:modes.find(mode => mode.books?.includes(question.book))?.value,
    difficulty:question.difficulty,
    text:question.text,
    options:question.options,
    answer:question.options["ABCD".indexOf(question.correct)]
  }))`
].join("\n"));
if (new Set(catalog.map(question => question.id)).size !== catalog.length ||
    catalog.some(question => !question.section || typeof question.text !== "string" ||
      !question.text.trim() || question.text.length > 500 || !question.answer ||
      !Array.isArray(question.options) || question.options.length !== 4 ||
      question.options.some(option => typeof option !== "string" || !option.trim() || option.length > 250) ||
      new Set(question.options.map(option => option.trim())).size !== 4 ||
      ![1, 2, 3, 4].includes(question.difficulty))) {
  throw new Error("O catálogo contém perguntas inválidas ou duplicadas.");
}
const quote = value => `'${value.replace(/'/g, "''")}'`;
const rows = catalog.map(question =>
  `  (${quote(question.id)}, ${quote(question.section)}, ${question.difficulty}, ${quote(question.text)}, ${quote(JSON.stringify(question.options))}::jsonb, ${quote(question.answer)})`
);
const sql = fs.readFileSync(sqlPath, "utf8");
const begin = "-- BEGIN GENERATED QUIZ CATALOG";
const end = "-- END GENERATED QUIZ CATALOG";
const before = sql.indexOf(begin);
const after = sql.indexOf(end, before);
if (before < 0 || after < 0) throw new Error("Marcadores do catálogo não encontrados no SQL.");
const generated = `${begin}\nupdate private.quiz_questions set active = false;\ninsert into private.quiz_questions (id, section, difficulty, text, options, answer) values\n${rows.join(",\n")}\non conflict (id) do update set section = excluded.section, difficulty = excluded.difficulty, text = excluded.text, options = excluded.options, answer = excluded.answer, active = true;\n${end}`;
const result = sql.slice(0, before) + generated + sql.slice(after + end.length);
if (process.argv.includes("--check")) {
  if (result !== sql) throw new Error("O catálogo SQL do quiz está desatualizado. Execute node scripts\\generate-quiz-catalog.js.");
} else {
  fs.writeFileSync(sqlPath, result);
}
