const test = require("node:test");
const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { stripAnsi, visibleWidth, badge, renderTable, ProgressBar } = require("../src/ui");

const execFileAsync = promisify(execFile);

test("renderTable aligns ANSI-colored cells accurately by visibleWidth", () => {
  const table = renderTable([
    { name: "api", status: badge("OK", "ok", { color: true }), ms: 12 },
    { name: "worker", status: badge("WARN", "warn", { color: true }), ms: 145 }
  ], { align: { ms: "right" } });

  const lines = table.split("\n");
  assert.equal(lines.length, 6);
  const widths = lines.map((l) => visibleWidth(l));
  assert.equal(new Set(widths).size, 1);
  assert.match(stripAnsi(lines[3]), /OK/);
});

test("ProgressBar renders accurate percentage and filled blocks", () => {
  const bar = new ProgressBar({ total: 10, width: 10, label: "Sync", color: false });
  assert.equal(bar.render(5), "Sync [█████░░░░░]  50% (5/10)");
  assert.equal(bar.render(10), "Sync [██████████] 100% (10/10)");
});

test("CLI --help exits 0 and prints usage", async () => {
  const { stdout } = await execFileAsync(process.execPath, ["bin/cli.js", "--help"], { encoding: "utf8" });
  assert.match(stdout, /Usage: nano-ui/);
});
