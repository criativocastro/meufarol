const fs = require("node:fs");
const path = require("node:path");
const CharacterCatalog = require("../character-catalog");

const root = path.join(__dirname, "..");
const packageRoot = path.join(root, "Imagens", "personagens-jogo");
const data = CharacterCatalog.validateCatalog(JSON.parse(
  fs.readFileSync(path.join(packageRoot, "dados.json"), "utf8")
));
const quote = value => `'${String(value).replace(/'/g, "''")}'`;
const nullable = value => value == null ? "null" : quote(value);

const itemById = new Map(data.itens.map(item => [item.id, item]));
const assets = new Set([
  ...data.bases.map(item => item.arquivo),
  ...data.tons_de_pele.flatMap(item => Object.values(item.arquivos)),
  ...data.cabelos.flatMap(item => item.variacoes.flatMap(variation => Object.values(variation.arquivos))),
  ...data.conjuntos.flatMap(outfit => Object.values(outfit.itens).map(id => {
    const item = itemById.get(id);
    if (!item) throw new Error(`O conjunto ${outfit.id} referencia a peça ausente ${id}.`);
    return item.arquivo;
  })),
  ...data.conjuntos.flatMap(outfit => (outfit.variacoes_shirt || []).map(item => item.arquivo)),
  ...data.expressoes.flatMap(item => item.variacoes_tom_de_pele.flatMap(variation =>
    Object.values(variation.arquivos).filter(file => typeof file === "string")))
]);
for (const asset of assets) {
  const resolved = path.resolve(packageRoot, asset);
  if (!resolved.startsWith(`${packageRoot}${path.sep}`) || !fs.statSync(resolved).isFile()) {
    throw new Error(`Arquivo SVG ausente ou fora do pacote: ${asset}`);
  }
}

const defaultOutfitIds = new Set();
const defaultHairIds = new Set();
for (const gender of ["masculino", "feminino"]) {
  const outfit = data.conjuntos.find(item => item.genero === gender && item.categoria === "estilo-geral");
  const hair = data.cabelos.find(item => item.genero === gender);
  if (!outfit || !hair) throw new Error(`Faltam opções padrão para ${gender}.`);
  defaultOutfitIds.add(outfit.id);
  defaultHairIds.add(hair.estilo_id);
}
const rows = [];
for (const outfit of data.conjuntos) {
  const shirtColors = (outfit.variacoes_shirt || []).map(item => item.cor);
  const defaultShirt = outfit.variacoes_shirt?.find(item => item.item_id === outfit.itens.shirt);
  rows.push({
    id:outfit.id, kind:"outfit", gender:outfit.genero, category:outfit.categoria,
    price:CharacterCatalog.outfitPrice(outfit) * 100, isDefault:defaultOutfitIds.has(outfit.id),
    shirtColors, defaultShirtColor:defaultShirt?.cor || null
  });
}
for (const hair of data.cabelos) {
  rows.push({
    id:hair.estilo_id, kind:"hair", gender:hair.genero, category:null, price:0,
    isDefault:defaultHairIds.has(hair.estilo_id), shirtColors:[], defaultShirtColor:null
  });
}
for (const skin of data.tons_de_pele) {
  rows.push({
    id:skin.slug, kind:"skin", gender:null, category:null, price:0,
    isDefault:skin.slug === "parda", shirtColors:[], defaultShirtColor:null
  });
}
for (const color of data.paleta_cabelo) {
  rows.push({
    id:color.slug, kind:"hair-color", gender:null, category:null, price:0,
    isDefault:color.slug === "preto", shirtColors:[], defaultShirtColor:null
  });
}
for (const color of data.paleta_olhos) {
  rows.push({
    id:CharacterCatalog.eyeColorId(color), kind:"eye-color", gender:null, category:null, price:0,
    isDefault:color.padrao, shirtColors:[], defaultShirtColor:null
  });
}
if (new Set(rows.map(row => row.id)).size !== rows.length) {
  throw new Error("Os identificadores do catálogo SQL não são únicos.");
}
const begin = "-- BEGIN GENERATED CHARACTER CATALOG";
const end = "-- END GENERATED CHARACTER CATALOG";
const files = [
  { file:path.join(root, "supabase.sql"), rows },
  {
    file:path.join(root, "migrations", "20261227_character_outfits.sql"),
    rows:rows.filter(row => row.kind !== "eye-color").map(row =>
      row.category === "estilo-geral" ? { ...row, price:0 } : row)
  }
];
let staleFiles = [];
for (const { file, rows:fileRows } of files) {
  const sql = fs.readFileSync(file, "utf8");
  const start = sql.indexOf(begin);
  const finish = sql.indexOf(end, start);
  if (start < 0 || finish < 0) throw new Error(`Marcadores de catálogo não encontrados em ${path.basename(file)}.`);
  const generatedRows = fileRows.map(row =>
    `insert into private.character_catalog (id, kind, gender, category, price, is_default, shirt_colors, default_shirt_color) values (` +
    `${quote(row.id)}, ${quote(row.kind)}, ${nullable(row.gender)}, ${nullable(row.category)}, ${row.price}, ${row.isDefault}, ` +
    `${quote(JSON.stringify(row.shirtColors))}::jsonb, ${nullable(row.defaultShirtColor)}) ` +
    `on conflict (id) do update set kind = excluded.kind, gender = excluded.gender, category = excluded.category, ` +
    `price = excluded.price, active = true, is_default = excluded.is_default, shirt_colors = excluded.shirt_colors, ` +
    `default_shirt_color = excluded.default_shirt_color;`
  ).join("\n");
  const generated = `${begin}\n${generatedRows}\n${end}`;
  const result = sql.slice(0, start) + generated + sql.slice(finish + end.length);
  if (result !== sql) staleFiles.push({ file, result });
}
if (process.argv.includes("--check")) {
  if (staleFiles.length) {
    throw new Error(`Catálogo SQL desatualizado. Execute node scripts\\generate-character-catalog.js (${staleFiles.map(item => path.basename(item.file)).join(", ")}).`);
  }
} else {
  for (const { file, result } of staleFiles) fs.writeFileSync(file, result);
}
