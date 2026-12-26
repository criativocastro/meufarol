const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "device-preview.js"), "utf8");
function section(start, end) {
  const first = source.indexOf(start);
  const last = source.indexOf(end, first);
  assert(first >= 0 && last > first, `Trecho não encontrado: ${start}`);
  return source.slice(first, last);
}

test("controles suspensos da prévia foram retirados", () => {
  assert.doesNotMatch(source, /data-preview="mobile"|data-preview="desktop"|device-preview-controls/);
});

test("prévia copia os valores atuais e impede a interação com a cópia", () => {
  class Input {}
  class Textarea {}
  const input = Object.assign(new Input(), { type:"text", value:"atual", checked:false });
  const textarea = Object.assign(new Textarea(), { value:"anotação atual" });
  const select = { options:[{ selected:false }, { selected:true }] };
  const node = () => ({
    attributes:{},
    setAttribute(name, value) { this.attributes[name] = value; },
    toggleAttribute(name, value) { this.attributes[name] = value; }
  });
  const inputCopy = node();
  const textareaCopy = node();
  const selectCopy = { options:[node(), node()] };
  const interactive = [node(), node()];
  let removedRoot = false;
  let removedScript = false;
  let base;
  const copy = {
    outerHTML:"<html>cópia</html>",
    querySelector(selector) {
      if (selector === "#devicePreviewRoot") return { remove() { removedRoot = true; } };
      return { prepend(value) { base = value; } };
    },
    querySelectorAll(selector) {
      if (selector === "script") return [{ remove() { removedScript = true; } }];
      if (selector === "input, textarea, select") return [inputCopy, textareaCopy, selectCopy];
      return interactive;
    }
  };
  const document = {
    baseURI:"http://localhost:3000/",
    documentElement:{ cloneNode:() => copy },
    querySelectorAll:() => [input, textarea, select],
    createElement:() => ({})
  };
  const context = vm.createContext({ document, HTMLInputElement:Input, HTMLTextAreaElement:Textarea });
  vm.runInContext(section("function snapshot()", "function fit()"), context);
  assert.match(context.snapshot(), /^<!doctype html>/);
  assert.equal(removedRoot, true);
  assert.equal(removedScript, true);
  assert.equal(inputCopy.attributes.value, "atual");
  assert.equal(textareaCopy.textContent, "anotação atual");
  assert.equal(selectCopy.options[1].attributes.selected, true);
  assert.equal(interactive[0].attributes.inert, "");
  assert.equal(base.href, document.baseURI);
});

test("prévia reduz o quadro sem alterar o tamanho do dispositivo simulado", () => {
  const wrapper = { style:{} };
  const frame = { style:{} };
  const context = vm.createContext({
    dimensions:{ width:390, height:844 }, dialog:{ open:true },
    stage:{ clientWidth:211, clientHeight:438 }, wrapper, frame
  });
  vm.runInContext(section("function fit()", 'root.querySelectorAll("[data-preview]")'), context);
  context.fit();
  assert.equal(wrapper.style.width, "195px");
  assert.equal(wrapper.style.height, "422px");
  assert.equal(frame.style.width, "390px");
  assert.equal(frame.style.height, "844px");
  assert.equal(frame.style.transform, "scale(0.5)");
});
