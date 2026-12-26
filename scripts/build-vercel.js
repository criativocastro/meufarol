// Gera em dist/ somente o que o navegador precisa, para hospedagem estática (Vercel).
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { listCharacterFiles, readCombinationFiles } = require("../server");

const root = path.join(__dirname, "..");
const publicFiles = [
  "index.html", "styles.css", "device-preview.css", "challenge.css", "supabase-config.js", "cloud.js", "app.js",
  "cloud-account.js", "library.js", "challenge.js", "device-preview.js"
];

function checkSupabaseConfig() {
  const context = vm.createContext({ window:{ localStorage:{ getItem:() => null } }, atob });
  for (const file of ["supabase-config.js", "cloud.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), context, { filename:file });
  }
  const { url, publishableKey } = context.window.MEU_FAROL_SUPABASE || {};
  if (!url || !publishableKey) {
    throw new Error("Preencha a URL e a chave publicável em supabase-config.js antes de publicar.");
  }
  if (context.isSecretSupabaseKey(publishableKey.trim())) {
    throw new Error("supabase-config.js contém uma chave secreta. Troque a chave no Supabase e use a publicável.");
  }
}

async function build(output = path.join(root, "dist")) {
  checkSupabaseConfig();
  fs.rmSync(output, { recursive:true, force:true });
  fs.mkdirSync(path.join(output, "dados"), { recursive:true });
  for (const file of publicFiles) fs.copyFileSync(path.join(root, file), path.join(output, file));
  fs.cpSync(path.join(root, "banco-perguntas"), path.join(output, "banco-perguntas"), { recursive:true });
  fs.cpSync(path.join(root, "ebooks"), path.join(output, "ebooks"), { recursive:true });
  // Na versão publicada não há servidor para gravar arquivos, então o Estúdio fica de fora.
  fs.appendFileSync(path.join(output, "supabase-config.js"), "\nwindow.MEU_FAROL_PUBLISHED = true;\n");
  fs.cpSync(path.join(root, "Imagens"), path.join(output, "Imagens"), {
    recursive:true,
    filter:source => fs.statSync(source).isDirectory() || source.toLowerCase().endsWith(".svg")
  });
  const save = (name, value) => fs.writeFileSync(path.join(output, "dados", name), JSON.stringify(value));
  for (const sex of ["male", "female"]) save(`arquivos-${sex}.json`, await listCharacterFiles(sex));
  save("combinacoes-male.json", (await readCombinationFiles("male")).map(item => item.data.combination));
}

module.exports = { build };

if (require.main === module) {
  build().then(() => console.log("Site gerado em dist/."), error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
