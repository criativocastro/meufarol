const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const CharacterCatalog = require("../character-catalog");

const root = path.join(__dirname, "..", "Imagens", "personagens-jogo");
const data = CharacterCatalog.validateCatalog(JSON.parse(fs.readFileSync(path.join(root, "dados.json"), "utf8")));

function usedAssetPaths() {
  const itemById = new Map(data.itens.map(item => [item.id, item]));
  return [
    ...data.bases.map(item => item.arquivo),
    ...data.tons_de_pele.flatMap(item => Object.values(item.arquivos)),
    ...data.cabelos.flatMap(item => item.variacoes.flatMap(variation => Object.values(variation.arquivos))),
    ...data.conjuntos.flatMap(outfit => Object.values(outfit.itens).map(id => {
      const item = itemById.get(id);
      assert(item, `Peça ausente: ${outfit.id}/${id}`);
      return item.arquivo;
    })),
    ...data.conjuntos.flatMap(outfit => (outfit.variacoes_shirt || []).map(item => item.arquivo)),
    ...data.expressoes.flatMap(item => item.variacoes_tom_de_pele.flatMap(variation =>
      Object.values(variation.arquivos).filter(file => typeof file === "string")))
  ];
}

test("catálogo e arquivos ativos de personagem estão completos", () => {
  assert.equal(data.conjuntos.length, 96);
  assert.equal(fs.readdirSync(root, { withFileTypes:true })
    .filter(entry => entry.isDirectory()).length, 6);
  for (const asset of usedAssetPaths()) {
    const resolved = path.resolve(root, asset);
    assert(resolved.startsWith(`${root}${path.sep}`), `Caminho escapou do pacote: ${asset}`);
    assert(fs.statSync(resolved).isFile(), `SVG não encontrado: ${asset}`);
  }
});

test("conjuntos têm preços definidos por categoria e só os pagos exigem posse", () => {
  assert.deepEqual(CharacterCatalog.categoryPrices, {
    "estilo-geral":20,
    "tempos-biblicos":150,
    soldados:200,
    esportes:150,
    profissoes:350,
    adventista:500
  });
  for (const outfit of data.conjuntos) {
    const price = CharacterCatalog.outfitPrice(outfit);
    assert.equal(CharacterCatalog.canUseOutfit(outfit, []), false);
    assert.equal(CharacterCatalog.canUseOutfit(outfit, [outfit.id]), true);
  }
});

test("roupas gerais são liberadas na primeira personalização e depois exigem posse", () => {
  const general = data.conjuntos.find(item => item.categoria === "estilo-geral");
  const paid = data.conjuntos.find(item => item.categoria === "tempos-biblicos");
  assert.equal(CharacterCatalog.canCustomizeOutfit(general, [], null, true), true);
  assert.equal(CharacterCatalog.canCustomizeOutfit(general, [], null, false), false);
  assert.equal(CharacterCatalog.canCustomizeOutfit(general, [], general.id, false), true);
  assert.equal(CharacterCatalog.canCustomizeOutfit(paid, [], null, true), false);
});

test("camadas usam os novos modelos, tons, cabelos e expressões para os dois gêneros", () => {
  for (const [sex, gender] of [["male", "masculino"], ["female", "feminino"]]) {
    const profile = { sex, character:CharacterCatalog.defaultOptions(data, sex) };
    const normal = CharacterCatalog.buildLayers(data, profile, "neutral");
    const slots = normal.map(layer => layer.slot);
    assert(slots.includes("base"));
    assert(slots.includes("expressao"));
    assert(slots.includes("hair-front"));
    assert(normal.every((layer, index) => index === 0 || normal[index - 1].order <= layer.order));
    assert(normal.find(layer => layer.slot === "expressao").url.includes(`expressoes/${gender}/normal-animado-parda.svg`));
    assert.equal(normal.find(layer => layer.slot === "expressao").eyeColor, "#6B4226");
    assert(CharacterCatalog.buildLayers(data, profile, "happy")
      .find(layer => layer.slot === "expressao").url.includes(`expressoes/${gender}/alegria-parda.svg`));
    assert(CharacterCatalog.buildLayers(data, profile, "sad")
      .find(layer => layer.slot === "expressao").url.includes(`expressoes/${gender}/tristeza-parda.svg`));
    assert(CharacterCatalog.buildLayers(data, profile, "worried")
      .find(layer => layer.slot === "expressao").url.includes(`expressoes/${gender}/medo-parda.svg`));
    assert(CharacterCatalog.buildLayers(data, profile, "victory")
      .find(layer => layer.slot === "expressao").url.includes(`expressoes/${gender}/vitoria-parda.svg`));
  }
});

test("tons alternativos e as três cores do conjunto UNIAENE escolhem seus SVGs próprios", () => {
  const profile = { sex:"male", character:CharacterCatalog.defaultOptions(data, "male") };
  profile.character.skin = "negra";
  profile.character.eyeColor = CharacterCatalog.eyeColorId(data.paleta_olhos.find(item => item.slug === "verde"));
  profile.character.outfitId = "masc-adventista-03";
  profile.character.shirtColor = "azul-marinho";
  const layers = CharacterCatalog.buildLayers(data, profile);
  assert(layers.find(layer => layer.slot === "skin").url.includes("masculino/pele-negra.svg"));
  assert(layers.find(layer => layer.slot === "shirt").url.includes("moletom-uniaene-moletom-uniaene-azul-marinho.svg"));
  assert.equal(layers.find(layer => layer.slot === "expressao").eyeColor, "#3E7C4F");
});

test("catálogo inválido e caminhos fora do pacote são rejeitados", () => {
  assert.throws(() => CharacterCatalog.validateCatalog({}), /estrutura inválida/i);
  const invalidPalette = structuredClone(data);
  invalidPalette.paleta_olhos[0].hex = "marrom";
  assert.throws(() => CharacterCatalog.validateCatalog(invalidPalette), /paleta de cores dos olhos é inválida/i);
  assert.throws(() => CharacterCatalog.assetUrl("../segredo.svg"), /caminho inválido/i);
});
