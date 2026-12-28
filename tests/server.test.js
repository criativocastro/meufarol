const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { server } = require("../server");

test("servidor local recusa hosts externos, arquivos ocultos e endereços malformados sem cair", async context => {
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  context.after(() => server.close());
  const { port } = server.address();
  const get = (path, host = "127.0.0.1:3000") => new Promise((resolve, reject) => {
    http.get({ host:"127.0.0.1", port, path, headers:{ host }, agent:false }, response => {
      response.resume();
      response.on("end", () => resolve(response));
    }).on("error", reject);
  });
  assert.equal((await get("/", "site-externo.example:3000")).statusCode, 403);
  for (const path of ["/%", "/%00", "//"]) assert.equal((await get(path)).statusCode, 400, path);
  for (const path of ["/.git/config", "/.gitignore", "/node_modules/x", "/%2e%2e%2fPlano-B-copia/x", "/..%5c..%5cx"]) {
    assert.equal((await get(path)).statusCode, 403, path);
  }
  const page = await get("/");
  assert.equal(page.statusCode, 200);
  assert.match(page.headers["content-security-policy"], /frame-ancestors 'none'/);
  assert.equal(page.headers["x-content-type-options"], "nosniff");
});
