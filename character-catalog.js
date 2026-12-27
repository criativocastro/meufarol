(function exposeCharacterCatalog(root, factory) {
  const catalog = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = catalog;
  if (root) root.CharacterCatalog = catalog;
})(typeof globalThis === "undefined" ? this : globalThis, function createCharacterCatalog() {
  const categoryPrices = Object.freeze({
    "estilo-geral":20,
    "tempos-biblicos":150,
    soldados:200,
    esportes:150,
    profissoes:350,
    adventista:500
  });
  const emotionIds = {
    neutral:"normal",
    happy:"alegria",
    sad:"tristeza",
    worried:"medo",
    victory:"vitoria"
  };
  const genderForSex = sex => sex === "female" ? "feminino" : "masculino";
  const eyeColorId = color => `eye-${color.slug}`;

  function validateCatalog(data) {
    if (!data || !Array.isArray(data.bases) || !Array.isArray(data.tons_de_pele) ||
        !Array.isArray(data.paleta_cabelo) || !Array.isArray(data.paleta_olhos) || !Array.isArray(data.cabelos) ||
        !Array.isArray(data.conjuntos) || !Array.isArray(data.itens) ||
        !Array.isArray(data.expressoes) || !Array.isArray(data.ordem_de_camadas)) {
      throw new Error("O catálogo de personagens tem uma estrutura inválida.");
    }
    const eyeColorDefaults = data.paleta_olhos.filter(color => color.padrao);
    if (!data.paleta_olhos.length || eyeColorDefaults.length !== 1 ||
        data.paleta_olhos.some(color => !color || typeof color.slug !== "string" ||
          typeof color.padrao !== "boolean" || !/^#[0-9a-f]{6}$/i.test(color.hex)) ||
        new Set(data.paleta_olhos.map(color => color.slug)).size !== data.paleta_olhos.length) {
      throw new Error("A paleta de cores dos olhos é inválida.");
    }
    const categories = new Set((data.categorias || []).map(category => category.id));
    if (Object.keys(categoryPrices).some(category => !categories.has(category))) {
      throw new Error("O catálogo de roupas não contém todas as categorias esperadas.");
    }
    const uniqueIds = records => {
      const ids = records.map(record => record.id || record.estilo_id);
      return ids.every(id => typeof id === "string" && id.length > 0) && new Set(ids).size === ids.length;
    };
    if (!uniqueIds(data.conjuntos) || !uniqueIds(data.cabelos) || !uniqueIds(data.itens)) {
      throw new Error("O catálogo de personagens contém identificadores ausentes ou duplicados.");
    }
    return data;
  }

  function defaultOptions(data, sex) {
    const gender = genderForSex(sex);
    const outfit = data.conjuntos.find(item => item.genero === gender && item.categoria === "estilo-geral");
    const hair = data.cabelos.find(item => item.genero === gender);
    const skin = data.tons_de_pele.find(item => item.slug === "parda");
    const hairColor = data.paleta_cabelo[0];
    const eyeColor = data.paleta_olhos.find(item => item.padrao);
    if (!outfit || !hair || !skin || !hairColor || !eyeColor) {
      throw new Error(`O catálogo não tem opções padrão para ${gender}.`);
    }
    const options = {
      outfitId:outfit.id,
      skin:skin.slug,
      hairStyleId:hair.estilo_id,
      hairColor:hairColor.slug,
      eyeColor:eyeColorId(eyeColor)
    };
    const defaultShirt = outfit.variacoes_shirt?.find(item => item.item_id === outfit.itens.shirt);
    if (defaultShirt) options.shirtColor = defaultShirt.cor;
    return options;
  }

  function characterOptions(data, profile) {
    const sex = profile?.sex === "female" ? "female" : "male";
    const gender = genderForSex(sex);
    const options = { ...defaultOptions(data, sex), ...(profile?.character || {}) };
    const outfit = data.conjuntos.find(item => item.id === options.outfitId && item.genero === gender);
    const hair = data.cabelos.find(item => item.estilo_id === options.hairStyleId && item.genero === gender);
    const skin = data.tons_de_pele.find(item => item.slug === options.skin);
    const hairColor = data.paleta_cabelo.find(item => item.slug === options.hairColor);
    const eyeColor = data.paleta_olhos.find(item => eyeColorId(item) === options.eyeColor);
    if (!outfit || !hair || !skin || !hairColor || !eyeColor) {
      throw new Error("A personalização salva não corresponde às opções disponíveis.");
    }
    if (outfit.variacoes_shirt?.length) {
      const selectedShirt = outfit.variacoes_shirt.find(item => item.cor === options.shirtColor);
      if (!selectedShirt) {
        const defaultShirt = outfit.variacoes_shirt.find(item => item.item_id === outfit.itens.shirt);
        options.shirtColor = (defaultShirt || outfit.variacoes_shirt[0]).cor;
      }
    } else {
      delete options.shirtColor;
    }
    return options;
  }

  function assetUrl(relativePath) {
    if (typeof relativePath !== "string" || relativePath.startsWith("/") ||
        relativePath.split("/").some(part => !part || part === "." || part === "..")) {
      throw new Error("O catálogo contém o caminho inválido de um arquivo de personagem.");
    }
    return `/Imagens/personagens-jogo/${relativePath.split("/").map(encodeURIComponent).join("/")}`;
  }

  function outfitPrice(outfit) {
    if (!outfit || !Object.hasOwn(categoryPrices, outfit.categoria)) {
      throw new Error("O conjunto de roupas não tem uma categoria válida.");
    }
    return categoryPrices[outfit.categoria];
  }

  function canUseOutfit(outfit, ownedOutfits) {
    return outfitPrice(outfit) === 0 || ownedOutfits.includes(outfit.id);
  }

  function canCustomizeOutfit(outfit, ownedOutfits, currentOutfitId, firstCustomization) {
    return canUseOutfit(outfit, ownedOutfits) || outfit.id === currentOutfitId ||
      (firstCustomization && outfit.categoria === "estilo-geral");
  }

  function buildLayers(data, profile, emotion = "neutral") {
    const sex = profile?.sex === "female" ? "female" : "male";
    const gender = genderForSex(sex);
    const options = characterOptions(data, profile);
    const outfit = data.conjuntos.find(item => item.id === options.outfitId);
    const hair = data.cabelos.find(item => item.estilo_id === options.hairStyleId);
    const hairVariant = hair.variacoes.find(item => item.cor === options.hairColor);
    const eyeColor = data.paleta_olhos.find(item => eyeColorId(item) === options.eyeColor);
    const layersBySlot = Object.fromEntries(data.ordem_de_camadas.map(item => [item.slot, item.z_index]));
    const layers = [];
    const add = (slot, file, metadata = {}) => {
      if (file) layers.push({ slot, url:assetUrl(file), order:layersBySlot[slot], ...metadata });
    };

    add("hair-back", hairVariant.arquivos["hair-back"]);
    add("base", data.bases.find(item => item.genero === gender)?.arquivo);
    if (options.skin !== "parda") {
      add("skin", data.tons_de_pele.find(item => item.slug === options.skin)?.arquivos[gender]);
    }
    const selectedItems = { ...outfit.itens };
    if (outfit.variacoes_shirt?.length) {
      const shirt = outfit.variacoes_shirt.find(item => item.cor === options.shirtColor);
      if (shirt) selectedItems.shirt = shirt.item_id;
    }
    for (const [slot, id] of Object.entries(selectedItems)) {
      const item = data.itens.find(candidate => candidate.id === id);
      if (!item) throw new Error(`O conjunto ${outfit.id} referencia uma peça ausente.`);
      add(slot, item.arquivo);
    }
    const expressionId = emotionIds[emotion] || "normal";
    const expression = data.expressoes.find(item =>
      item.genero === gender && item.id.endsWith(`-${expressionId}`)) ||
      data.expressoes.find(item => item.genero === gender && item.id.endsWith("-normal"));
    const expressionVariant = expression?.variacoes_tom_de_pele.find(item => item.tom_de_pele === options.skin);
    add("expressao", expressionVariant?.arquivos.animado || expressionVariant?.arquivos.principal, {
      eyeColor:eyeColor.hex
    });
    add("hair-front", hairVariant.arquivos["hair-front"]);
    layers.sort((first, second) => first.order - second.order);
    return layers;
  }

  return Object.freeze({
    categoryPrices,
    eyeColorId,
    validateCatalog,
    defaultOptions,
    characterOptions,
    assetUrl,
    outfitPrice,
    canUseOutfit,
    canCustomizeOutfit,
    buildLayers
  });
});
