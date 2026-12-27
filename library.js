const bookSections = [
  ["Pentateuco", [["Gênesis",50],["Êxodo",40],["Levítico",27],["Números",36],["Deuteronômio",34]]],
  ["Livros Históricos", [["Josué",24],["Juízes",21],["Rute",4],["1 Samuel",31],["2 Samuel",24],["1 Reis",22],["2 Reis",25],["1 Crônicas",29],["2 Crônicas",36],["Esdras",10],["Neemias",13],["Ester",10]]],
  ["Livros Poéticos", [["Jó",42],["Salmos",150],["Provérbios",31],["Eclesiastes",12],["Cantares",8]]],
  ["Profetas Maiores", [["Isaías",66],["Jeremias",52],["Lamentações",5],["Ezequiel",48],["Daniel",12]]],
  ["Profetas Menores", [["Oseias",14],["Joel",3],["Amós",9],["Obadias",1],["Jonas",4],["Miqueias",7],["Naum",3],["Habacuque",3],["Sofonias",3],["Ageu",2],["Zacarias",14],["Malaquias",4]]],
  ["Evangelhos e Atos", [["Mateus",28],["Marcos",16],["Lucas",24],["João",21],["Atos",28]]],
  ["Cartas Paulinas", [["Romanos",16],["1 Coríntios",16],["2 Coríntios",13],["Gálatas",6],["Efésios",6],["Filipenses",4],["Colossenses",4],["1 Tessalonicenses",5],["2 Tessalonicenses",3],["1 Timóteo",6],["2 Timóteo",4],["Tito",3],["Filemom",1]]],
  ["Cartas Gerais", [["Hebreus",13],["Tiago",5],["1 Pedro",5],["2 Pedro",3],["1 João",5],["2 João",1],["3 João",1],["Judas",1]]],
  ["Apocalipse", [["Apocalipse",22]]]
];

const bibleBooks = bookSections.flatMap(([section, books]) =>
  books.map(([name, chapters]) => ({ id:`book-${cryptoId(name)}`, name, section, chapters, price:chapters }))
);

const bookIcons = {
  "Gênesis":"◎", "Êxodo":"≋", "Levítico":"✧", "Números":"№", "Deuteronômio":"▣",
  "Josué":"⚑", "Juízes":"⚖", "Rute":"❧", "1 Samuel":"♜", "2 Samuel":"♛",
  "1 Reis":"♔", "2 Reis":"♚", "1 Crônicas":"∑", "2 Crônicas":"≡", "Esdras":"⌂",
  "Neemias":"▦", "Ester":"♕", "Jó":"☁", "Salmos":"♫", "Provérbios":"❖",
  "Eclesiastes":"◷", "Cantares":"♡", "Isaías":"✦", "Jeremias":"◌", "Lamentações":"⌁",
  "Ezequiel":"◉", "Daniel":"♙", "Oseias":"♧", "Joel":"✺", "Amós":"⊙",
  "Obadias":"△", "Jonas":"◒", "Miqueias":"◇", "Naum":"⚒", "Habacuque":"?", 
  "Sofonias":"☄", "Ageu":"⌂", "Zacarias":"☼", "Malaquias":"✉", "Mateus":"♚",
  "Marcos":"➜", "Lucas":"✚", "João":"◈", "Atos":"⤴", "Romanos":"§",
  "1 Coríntios":"∪", "2 Coríntios":"⋈", "Gálatas":"⚓", "Efésios":"∞", "Filipenses":"☻",
  "Colossenses":"⊕", "1 Tessalonicenses":"⌁", "2 Tessalonicenses":"⌛", "1 Timóteo":"†",
  "2 Timóteo":"⚔", "Tito":"✓", "Filemom":"↔", "Hebreus":"↑", "Tiago":"☞",
  "1 Pedro":"◆", "2 Pedro":"◧", "1 João":"♥", "2 João":"♡", "3 João":"✿",
  "Judas":"⟁", "Apocalipse":"◐"
};

const sectionBookHues = [198, 22, 267, 8, 126, 214, 38, 168, 302];

function bookAppearance(book) {
  const sectionIndex = bookSections.findIndex(([section]) => section === book.section);
  const bookIndex = bookSections[sectionIndex][1].findIndex(([name]) => name === book.name);
  const hue = (sectionBookHues[sectionIndex] + (bookIndex % 4 - 1) * 5 + 360) % 360;
  const saturation = 48 + (bookIndex % 3) * 6;
  const lightness = 34 + (bookIndex % 5) * 4;
  return {
    icon:bookIcons[book.name] || "▤",
    style:`--book-one:hsl(${hue} ${saturation}% ${lightness}%);--book-two:hsl(${(hue + 8) % 360} ${Math.min(72, saturation + 7)}% ${Math.min(60, lightness + 12)}%)`
  };
}

function bookSectionUnlocked(book) {
  const mode = modes.find(item => item.books && item.name === book.section);
  if (!mode) throw new Error(`Seção não encontrada para o livro ${book.name}: ${book.section}.`);
  return state.unlockedModes.includes(mode.value);
}

const paintings = [
  { id:"ark", name:"A arca de Noé", icon:"⛵", price:100000, color:"#3479a1" },
  { id:"sea", name:"A travessia do mar", icon:"🌊", price:125000, color:"#28768e" },
  { id:"sinai", name:"Moisés no Sinai", icon:"⛰", price:150000, color:"#926b46" },
  { id:"bethlehem", name:"A estrela de Belém", icon:"✦", price:175000, color:"#344b83" },
  { id:"shepherd", name:"O bom pastor", icon:"🐑", price:200000, color:"#648650" },
  { id:"garden", name:"O jardim vazio", icon:"🌅", price:225000, color:"#ac7661" }
];

const trophyLevels = [
  { name:"Bronze", color:"bronze", previous:"Fácil", image:"Trofeu-Bronze.svg" },
  { name:"Prata", color:"silver", previous:"Moderado", image:"Trofeu-Prata.svg" },
  { name:"Ouro", color:"gold", previous:"Difícil", image:"Trofeu-Ouro.svg" }
];
const officeTrophyRows = [
  ["PENTATEUCH","HISTORY","POETRY"],
  ["MAJOR","MINOR","GOSPEL_ACTS"],
  ["PAULINE","GENERAL","REVELATION"],
  ["ALL","AT","NT"]
];

function trophyEarned(data, mode, level, index) {
  return (data.sectionWins[mode] || 0) >= index + 1 ||
    (data.trophies[mode] || []).includes(level.previous);
}

function playerTrophyProgress(data) {
  const sections = [
    "PENTATEUCH","HISTORY","POETRY","MAJOR","MINOR",
    "GOSPEL_ACTS","PAULINE","GENERAL","REVELATION"
  ];
  const numerals = ["I","II","III","IV","V","VI","VII","VIII","IX","X"];
  const counts = Object.fromEntries(officeTrophyRows.flat().map(mode => [
    mode, trophyLevels.filter((trophy, index) => trophyEarned(data, mode, trophy, index)).length
  ]));
  const ownedBooks = new Set(data.books);
  let level = 0;
  for (const section of sections) {
    if (!counts[section]) break;
    const mode = modes.find(item => item.value === section);
    if (!mode) throw new Error(`Seção de nível não encontrada: ${section}.`);
    const books = bibleBooks.filter(book => book.section === mode.name);
    if (!books.length || books.length !== mode.books.length || books.some(book => !mode.books.includes(book.name))) {
      throw new Error(`Livros da seção ${mode.name} não correspondem ao catálogo.`);
    }
    if (!bookSectionUnlocked(books[0]) || !books.every(book => ownedBooks.has(book.id))) break;
    level++;
    if (counts[section] < trophyLevels.length) break;
  }
  return {
    level:numerals[level],
    earned:Object.values(counts).reduce((total, count) => total + count, 0),
    maximum:officeTrophyRows.flat().length * trophyLevels.length
  };
}

function libraryStorageKey() {
  return `${getPlayerAttemptKey()}_library`;
}

function getLibraryData() {
  const stored = JSON.parse(gameStorage.getItem(libraryStorageKey()) || "{}");
  const data = {
    ...stored,
    books: stored.books || [],
    paintings: stored.paintings || [],
    activePainting: stored.activePainting || null,
    trophies: stored.trophies || {}
  };
  if (!Object.prototype.hasOwnProperty.call(stored, "sectionWins")) {
    data.sectionWins = {};
    getPlayerAttempts().forEach(entry => {
      if (entry.reason !== "WIN" || entry.practice !== false || entry.questions !== 16) return;
      const mode = modes.find(item => item.name === entry.modeName);
      if (mode) data.sectionWins[mode.value] = (data.sectionWins[mode.value] || 0) + 1;
    });
    Object.entries(data.trophies).forEach(([mode, levels]) => {
      const previousTrophies = new Set(levels.filter(level => ["Fácil","Moderado","Difícil","Salomão"].includes(level))).size;
      data.sectionWins[mode] = Math.max(data.sectionWins[mode] || 0, previousTrophies);
    });
    saveLibraryData(data);
  }
  return data;
}

function saveLibraryData(data) {
  gameStorage.setItem(libraryStorageKey(), JSON.stringify(data));
}

function awardSectionVictory(mode) {
  const data = getLibraryData();
  data.sectionWins[mode] = (data.sectionWins[mode] || 0) + 1;
  saveLibraryData(data);
  return data.sectionWins[mode];
}

function renderPerformance() {
  state.screen = "performance";
  const attempts = [...getPlayerAttempts()].sort((a,b) => new Date(b.date) - new Date(a.date));
  app.innerHTML = `<main class="dashboard-app">
    ${topNavMarkup("performance")}
    <section class="navigation-page performance-modal">
      <div class="library-dialog-heading"><h1>Meu desempenho</h1></div>
      <p>Histórico das suas partidas</p>
      <div class="performance-list">
        ${attempts.length ? attempts.map(entry => `
          <article class="performance-row">
            <div><strong>${escapeHtml(formatAttemptDate(entry.date))}</strong><small>${escapeHtml(entry.modeName || "Seção não registrada")} · ${escapeHtml(entry.difficulty || (typeof entry.practice === "boolean" ? "Níveis progressivos" : "Nível não registrado"))}</small></div>
            <div><strong>${Number(entry.score).toLocaleString("pt-BR")} pontos</strong><small>${entry.reason === "WIN" ? "Vitória" : entry.reason === "STOP" ? "Parou" : "Resposta incorreta"} · ${entry.questions || 0}/16</small></div>
          </article>`).join("") : "<p>Você ainda não registrou partidas.</p>"}
      </div>
    </section>
  </main>`;
  bindTopNav();
}

function renderLibrary(active = "library") {
  state.screen = "library";
  if (typeof syncBackgroundMusicForScreen === "function") syncBackgroundMusicForScreen();
  const data = getLibraryData();
  const ownedBooks = bibleBooks.filter(book => data.books.includes(book.id));
  const trophyModes = modes.filter(mode => mode.books).concat(modes.filter(mode => ["AT","NT","ALL"].includes(mode.value)));
  app.innerHTML = `
    <main class="library-app">
      ${topNavMarkup(active)}
      <section class="library-content">
        <section class="library-shelves">
          <header><div><span>COLEÇÃO</span><h2>Estante de livros</h2></div><strong>${ownedBooks.length}/66 livros</strong></header>
          ${bookSections.map(([section], sectionIndex) => {
            const books = ownedBooks.filter(book => book.section === section);
            return `<div class="bookshelf section-palette-${sectionIndex + 1}"><h3><span>${sectionIndex + 1}</span>${escapeHtml(section)}</h3><div class="bookshelf-row">
              ${books.length ? books.map(book => {
                const locked = !bookSectionUnlocked(book);
                const appearance = bookAppearance(book);
                return `<button class="library-book" style="${appearance.style}" data-book="${book.id}" title="${escapeHtml(locked ? `${book.name} · seção bloqueada` : book.name)}" ${locked ? "disabled" : ""}><span class="library-book-icon" aria-hidden="true">${appearance.icon}</span>${escapeHtml(book.name)}${locked ? "<small>Seção bloqueada</small>" : ""}</button>`;
              }).join("") : '<span class="shelf-empty">Compre livros na loja para colocá-los aqui.</span>'}
            </div></div>`;
          }).join("")}
        </section>
        <section class="library-trophies" id="trophyShelf">
          <header><div><span>CONQUISTAS</span><h2>Estante de troféus</h2></div><p>Conquiste a mesma seção novamente para evoluir seus troféus.</p></header>
          <div class="trophy-shelves">
            ${trophyModes.map(mode => `<div class="trophy-shelf ${mode.value === "ALL" ? "grand" : ["AT","NT"].includes(mode.value) ? "large" : ""}">
              <strong>${escapeHtml(mode.name)}</strong>
              <span class="trophy-victories">${data.sectionWins[mode.value] || 0} ${(data.sectionWins[mode.value] || 0) === 1 ? "vitória" : "vitórias"}</span>
              <div class="trophy-line">${trophyLevels.map((level, index) => {
                const wins = data.sectionWins[mode.value] || 0;
                const preserved = (data.trophies[mode.value] || []).includes(level.previous);
                const earned = trophyEarned(data, mode.value, level, index);
                const status = earned ? (preserved && wins < index + 1 ? "conquistado anteriormente" : "conquistado") : "não conquistado";
                const description = `${level.name}: ${index + 1} ${index === 0 ? "vitória" : "vitórias"}, ${status}`;
                return `<div class="trophy ${level.color} ${earned ? "earned" : "locked"}" title="${escapeHtml(description)}" aria-label="${escapeHtml(description)}"><img src="Imagens/Biblioteca/${level.image}" alt=""><small>${escapeHtml(level.name)}<br>${index + 1} ${index === 0 ? "vitória" : "vitórias"}</small></div>`;
              }).join("")}</div>
            </div>`).join("")}
          </div>
        </section>
      </section>
    </main>
  `;
  bindTopNav();
  document.querySelectorAll(".library-book").forEach(button => button.addEventListener("click", () => openStudyBook(button.dataset.book)));
}

async function openStudyBook(bookId) {
  const book = bibleBooks.find(item => item.id === bookId);
  if (!book || !getLibraryData().books.includes(bookId)) return;
  if (!bookSectionUnlocked(book)) {
    showModal(`<h2>Seção bloqueada</h2><p>Desbloqueie ${escapeHtml(book.section)} para ler este livro.</p><div class="modal-actions"><button class="modal-primary" id="closeLockedBook">Entendi</button></div>`);
    document.querySelector("#closeLockedBook").addEventListener("click", closeModal);
    return;
  }
  state.screen = "ebook";
  if (typeof syncBackgroundMusicForScreen === "function") syncBackgroundMusicForScreen();
  app.innerHTML = `
    <main class="library-app ebook-app">
      ${topNavMarkup("library")}
      <section class="ebook-reader-page" id="ebookReader">
        <header class="ebook-toolbar">
          <button class="ebook-back" id="ebookBack" type="button">← Biblioteca</button>
          <div class="ebook-toolbar-title">
            <span>LEITURA</span>
            <h1 id="ebookTitle">${escapeHtml(book.name)}</h1>
          </div>
          <div class="ebook-controls" aria-label="Controles de leitura">
            <div class="ebook-font-controls" aria-label="Tamanho da fonte">
              <button id="ebookFontDecrease" type="button" aria-label="Diminuir tamanho da fonte">A−</button>
              <span id="ebookFontSize" aria-live="polite">18 px</span>
              <button id="ebookFontIncrease" type="button" aria-label="Aumentar tamanho da fonte">A+</button>
            </div>
            <button id="ebookThemeToggle" type="button" aria-pressed="false">Modo escuro</button>
          </div>
        </header>
        <p class="ebook-source" id="ebookSource"></p>
        <article class="ebook-content" id="ebookContent" aria-busy="true">
          <p>Carregando leitura...</p>
        </article>
      </section>
    </main>
  `;
  bindTopNav();
  const content = document.querySelector("#ebookContent");
  const reader = document.querySelector("#ebookReader");
  const fontSizeLabel = document.querySelector("#ebookFontSize");
  const themeToggle = document.querySelector("#ebookThemeToggle");
  let fontSize = 18;

  document.querySelector("#ebookBack").addEventListener("click", () => renderLibrary());
  document.querySelector("#ebookFontDecrease").addEventListener("click", () => {
    fontSize = Math.max(14, fontSize - 2);
    content.style.setProperty("--ebook-font-size", `${fontSize}px`);
    fontSizeLabel.textContent = `${fontSize} px`;
  });
  document.querySelector("#ebookFontIncrease").addEventListener("click", () => {
    fontSize = Math.min(28, fontSize + 2);
    content.style.setProperty("--ebook-font-size", `${fontSize}px`);
    fontSizeLabel.textContent = `${fontSize} px`;
  });
  themeToggle.addEventListener("click", () => {
    const isDark = reader.classList.toggle("is-dark");
    themeToggle.textContent = isDark ? "Modo claro" : "Modo escuro";
    themeToggle.setAttribute("aria-pressed", String(isDark));
  });

  try {
    const response = await fetch(ebookFilePath(book));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const ebook = parseEbookMarkdown(await response.text(), book);
    if (!content.isConnected) return;
    document.querySelector("#ebookTitle").textContent = ebook.metadata.titulo;
    document.querySelector("#ebookSource").textContent =
      `${ebook.metadata.capitulos} capítulos · ${ebook.metadata.versao_biblica}`;
    content.innerHTML = renderEbookMarkdown(ebook.body);
    content.setAttribute("aria-busy", "false");
  } catch (error) {
    if (!content.isConnected) return;
    console.error(`Não foi possível carregar o ebook de ${book.name}:`, error);
    content.textContent = "Não foi possível carregar este ebook. Verifique se o servidor está ativo e tente novamente.";
    content.setAttribute("aria-busy", "false");
  }
}

function ebookFilePath(book) {
  const order = bibleBooks.findIndex(item => item.id === book.id) + 1;
  if (order < 1) throw new Error(`Livro não encontrado no catálogo: ${book.name}.`);
  const slugOverrides = {
    "Atos":"atos-dos-apostolos",
    "Cantares":"cantares-de-salomao",
    "Lamentações":"lamentacoes-de-jeremias"
  };
  const slug = slugOverrides[book.name] || book.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `ebooks/${String(order).padStart(2, "0")}-${slug}.md`;
}

function parseEbookMarkdown(source, book) {
  const match = String(source).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) throw new Error(`Frontmatter ausente no ebook de ${book.name}.`);
  const metadata = {};
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim();
    const rawValue = line.slice(separator + 1).trim();
    const quotedValue = rawValue.match(/^"(.*)"$/);
    const value = quotedValue ? quotedValue[1] : rawValue;
    metadata[key] = /^\d+$/.test(value) ? Number(value) : value;
  }
  const order = bibleBooks.findIndex(item => item.id === book.id) + 1;
  const expectedNames = {
    "Atos":"Atos dos Apóstolos",
    "Cantares":"Cantares de Salomão",
    "Lamentações":"Lamentações de Jeremias"
  };
  const expectedName = expectedNames[book.name] || book.name;
  if (metadata.ordem !== order || metadata.livro !== expectedName ||
      metadata.capitulos !== book.chapters || metadata.idioma !== "pt-BR" ||
      typeof metadata.titulo !== "string") {
    throw new Error(`Metadados incompatíveis no ebook de ${book.name}.`);
  }
  const body = match[2].replace(/^\s*#\s+[^\r\n]*\r?\n+/, "").trim();
  if (!body) throw new Error(`Conteúdo vazio no ebook de ${book.name}.`);
  return { metadata, body };
}

function renderEbookMarkdown(markdown) {
  const output = [];
  let paragraph = [];
  let listType = "";
  const closeList = () => {
    if (listType) output.push(`</${listType}>`);
    listType = "";
  };
  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${renderEbookInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    const listItem = line.match(/^\s*(?:[-*+]\s+|\d+\.\s+)(.+)$/);
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1].length;
      output.push(`<h${level}>${renderEbookInline(heading[2])}</h${level}>`);
    } else if (listItem) {
      flushParagraph();
      const nextType = /^\s*\d+\.\s+/.test(line) ? "ol" : "ul";
      if (listType !== nextType) {
        closeList();
        output.push(`<${nextType}>`);
        listType = nextType;
      }
      output.push(`<li>${renderEbookInline(listItem[1])}</li>`);
    } else if (quote) {
      flushParagraph();
      closeList();
      output.push(`<blockquote><p>${renderEbookInline(quote[1])}</p></blockquote>`);
    } else if (/^\s*---+\s*$/.test(line)) {
      flushParagraph();
      closeList();
      output.push("<hr>");
    } else if (!line.trim()) {
      flushParagraph();
      closeList();
    } else {
      closeList();
      paragraph.push(line.trim());
    }
  }
  flushParagraph();
  closeList();
  return output.join("\n");
}

function renderEbookInline(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/__(.+?)__/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/_(.+?)_/g, "<em>$1</em>");
}
