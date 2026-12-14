#!/usr/bin/env node
const { parseArgs } = require("node:util");
const { renderTable, badge, ProgressBar } = require("../src/ui");

const { values } = parseArgs({
  options: {
    "no-color": { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false }
  }
});

if (values.help) {
  console.log("Usage: nano-ui [options]\n\nOptions:\n      --no-color           Disable ANSI color codes\n  -h, --help               Show this help message");
  process.exit(0);
}

const color = !values["no-color"];
const table = renderTable([
  { service: "nano-pulse-monitor", port: 3000, status: badge("UP", "ok", { color }) },
  { service: "nano-ws-hub", port: 8240, status: badge("UP", "ok", { color }) },
  { service: "nano-dns-mock", port: 5353, status: badge("UP", "ok", { color }) }
], { color, align: { port: "right" } });

console.log(table);
const bar = new ProgressBar({ total: 20, label: "Fleet Ready", color });
console.log(bar.render(20));
