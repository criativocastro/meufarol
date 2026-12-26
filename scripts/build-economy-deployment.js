const fs = require("node:fs");
const path = require("node:path");

function stripTransaction(sql, trailing = "") {
  sql = sql.replace(/\r\n/g, "\n");
  const start = sql.indexOf("\nbegin;\n");
  const end = sql.lastIndexOf("\ncommit;");
  if (start < 0 || end <= start || sql.slice(end + "\ncommit;".length).trim() !== trailing) {
    throw new Error("Os limites da transação SQL não correspondem ao formato esperado.");
  }
  return sql.slice(0, start) + "\n" + sql.slice(start + "\nbegin;\n".length, end);
}

function build() {
  const root = path.join(__dirname, "..");
  const schema = fs.readFileSync(path.join(root, "supabase.sql"), "utf8");
  const migration = fs.readFileSync(path.join(root, "migrations", "20261225_reset_test_economy.sql"), "utf8");
  return `begin;\n${stripTransaction(schema, "notify pgrst, 'reload schema';")}\n${stripTransaction(migration)}\ncommit;\nnotify pgrst, 'reload schema';\n`;
}

module.exports = { build };
if (require.main === module) process.stdout.write(build());
