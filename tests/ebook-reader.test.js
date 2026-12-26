const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const librarySource = fs.readFileSync(path.join(root, "library.js"), "utf8");
const catalogCode = librarySource.slice(0, librarySource.indexOf("const paintings"));
const readerHelpers = librarySource.slice(librarySource.indexOf("function ebookFilePath("));

test("cada livro resolve para um ebook existente com metadados correspondentes", () => {
  const context = vm.createContext({ cryptoId:name => name.toLowerCase() });
  vm.runInContext(catalogCode + readerHelpers, context);
  const books = JSON.parse(vm.runInContext(
    "JSON.stringify(bibleBooks.map(book => ({ id:book.id, name:book.name, path:ebookFilePath(book) })))",
    context
  ));

  assert.equal(books.length, 66);
  for (const [index, book] of books.entries()) {
    const ebookPath = path.join(root, book.path);
    assert(fs.existsSync(ebookPath), `Ebook ausente para ${book.name}: ${book.path}`);
    context.ebookSource = fs.readFileSync(ebookPath, "utf8");
    context.ebookBookId = book.id;
    const metadata = vm.runInContext(
      "parseEbookMarkdown(ebookSource, bibleBooks.find(book => book.id === ebookBookId)).metadata",
      context
    );
    assert.equal(metadata.ordem, index + 1, `Ordem incorreta para ${book.name}`);
  }
});
