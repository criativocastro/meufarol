const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const sqlPath = path.join(root, "supabase.sql");
const sexes = { male:"Masculino", female:"Feminino" };
const combo = JSON.parse(fs.readFileSync(path.join(root, "Imagens", "Masculino", "Combinações",
  "Homem Empresário - bafac759-2176-404d-9b92-e2d8d03df70a.json"), "utf8")).combination;
const defaults = Object.fromEntries(Object.entries(combo.selections).map(([slot, reference]) =>
  [slot, !reference || reference.hidden || (slot === "base" && reference.builtin) ? "" : reference.name]
));
const quote = value => `'${value.replace(/'/g, "''")}'`;
const rows = [];
for (const [sex, folder] of Object.entries(sexes)) {
  const directory = path.join(root, "Imagens", folder);
  const faces = fs.readdirSync(path.join(directory, "Olhos e expressão"))
    .filter(name => path.extname(name).toLowerCase() === ".svg")
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  const face = faces.find(name => /normal/i.test(name)) || faces.find(name => /feliz/i.test(name)) || faces[0] || "";
  rows.push(`insert into private.character_defaults (sex, selections, face) values (${quote(sex)}, ${quote(JSON.stringify(sex === "male" ? defaults : {}))}::jsonb, ${quote(face)}) on conflict (sex) do update set selections = excluded.selections, face = excluded.face;`);
  const file = path.join(directory, "Pares de cabelo.json");
  const pairs = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
  if (!Array.isArray(pairs) || pairs.some(pair => !pair.front || !pair.back) ||
      new Set(pairs.map(pair => pair.front)).size !== pairs.length) {
    throw new Error(`Pares de cabelo inválidos: ${folder}.`);
  }
  for (const pair of pairs) {
    rows.push(`insert into private.character_hair_pairs (sex, front, back) values (${quote(sex)}, ${quote(pair.front)}, ${quote(pair.back)});`);
  }
}
const sql = fs.readFileSync(sqlPath, "utf8");
const begin = "-- BEGIN GENERATED CHARACTER CATALOG";
const end = "-- END GENERATED CHARACTER CATALOG";
const before = sql.indexOf(begin);
const after = sql.indexOf(end, before);
if (before < 0 || after < 0) throw new Error("Marcadores do catálogo de personagens não encontrados.");
const generated = `${begin}\ndelete from private.character_hair_pairs;\n${rows.join("\n")}\n${end}`;
const result = sql.slice(0, before) + generated + sql.slice(after + end.length);
if (process.argv.includes("--check")) {
  if (result !== sql) throw new Error("O catálogo SQL de personagens está desatualizado. Execute node scripts\\generate-character-catalog.js.");
} else {
  fs.writeFileSync(sqlPath, result);
}
