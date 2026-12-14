const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
  bgGreen: "\x1b[42m",
  bgRed: "\x1b[41m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
  black: "\x1b[30m",
  white: "\x1b[97m"
};

function stripAnsi(str) {
  return String(str ?? "").replace(/\x1b\[[0-9;]*m/g, "");
}

function visibleWidth(str) {
  return Array.from(stripAnsi(str)).length;
}

function padVisible(str, width, align = "left") {
  const raw = String(str ?? "");
  const pad = Math.max(0, width - visibleWidth(raw));
  if (align === "right") return " ".repeat(pad) + raw;
  if (align === "center") {
    const left = Math.floor(pad / 2);
    return " ".repeat(left) + raw + " ".repeat(pad - left);
  }
  return raw + " ".repeat(pad);
}

function colorize(text, code, enabled = true) {
  if (!enabled || !code) return String(text);
  return code + String(text) + ANSI.reset;
}

function badge(label, tone = "info", opts = {}) {
  const enabled = opts.color !== false;
  const text = " " + String(label).toUpperCase() + " ";
  if (!enabled) return "[" + String(label).toUpperCase() + "]";
  const palette = {
    ok: ANSI.bgGreen + ANSI.black + ANSI.bold,
    success: ANSI.bgGreen + ANSI.black + ANSI.bold,
    warn: ANSI.bgYellow + ANSI.black + ANSI.bold,
    error: ANSI.bgRed + ANSI.white + ANSI.bold,
    info: ANSI.bgBlue + ANSI.white + ANSI.bold
  };
  return (palette[tone] || palette.info) + text + ANSI.reset;
}

function renderTable(rows = [], opts = {}) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  const color = opts.color !== false;
  const alignments = opts.align || {};

  const keys = opts.columns || Array.from(
    rows.reduce((set, row) => {
      for (const k of Object.keys(row)) set.add(k);
      return set;
    }, new Set())
  );

  const headers = opts.headers || Object.fromEntries(keys.map((k) => [k, k.toUpperCase()]));
  const widths = {};

  for (const k of keys) {
    widths[k] = visibleWidth(headers[k] ?? k);
    for (const row of rows) {
      widths[k] = Math.max(widths[k], visibleWidth(row[k]));
    }
  }

  const top = "┌" + keys.map((k) => "─".repeat(widths[k] + 2)).join("┬") + "┐";
  const mid = "├" + keys.map((k) => "─".repeat(widths[k] + 2)).join("┼") + "┤";
  const bot = "└" + keys.map((k) => "─".repeat(widths[k] + 2)).join("┴") + "┘";

  const headerCells = keys.map((k) => {
    const label = padVisible(headers[k] ?? k, widths[k], alignments[k] || "left");
    return " " + colorize(label, ANSI.bold + ANSI.cyan, color) + " ";
  });
  const headerRow = "│" + headerCells.join("│") + "│";

  const bodyRows = rows.map((row) => {
    const cells = keys.map((k) => {
      const val = row[k] === null || row[k] === undefined ? "" : String(row[k]);
      return " " + padVisible(val, widths[k], alignments[k] || "left") + " ";
    });
    return "│" + cells.join("│") + "│";
  });

  return [top, headerRow, mid, ...bodyRows, bot].join("\n");
}

class ProgressBar {
  constructor(opts = {}) {
    this.total = Math.max(1, Number(opts.total ?? 100));
    this.width = Math.max(5, Number(opts.width ?? 28));
    this.label = opts.label || "Progress";
    this.stream = opts.stream || process.stdout;
    this.color = opts.color !== false;
    this.current = 0;
  }

  render(current = this.current) {
    this.current = Math.min(this.total, Math.max(0, Number(current)));
    const ratio = this.current / this.total;
    const filled = Math.round(ratio * this.width);
    const empty = this.width - filled;
    const bar = colorize("█".repeat(filled), ANSI.green, this.color) + colorize("░".repeat(empty), ANSI.gray, this.color);
    const pct = String(Math.round(ratio * 100)).padStart(3, " ") + "%";
    return `${this.label} [${bar}] ${pct} (${this.current}/${this.total})`;
  }

  update(current) {
    const line = this.render(current);
    if (this.stream && this.stream.isTTY) {
      this.stream.write("\r" + line);
      if (this.current >= this.total) this.stream.write("\n");
    }
    return line;
  }
}

class Spinner {
  constructor(opts = {}) {
    this.text = opts.text || "Working...";
    this.frames = opts.frames || ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
    this.intervalMs = Math.max(20, Number(opts.intervalMs ?? 80));
    this.stream = opts.stream || process.stdout;
    this.color = opts.color !== false;
    this.index = 0;
    this.timer = null;
  }

  start(text) {
    if (text) this.text = text;
    if (this.timer) return this;
    this.timer = setInterval(() => {
      const frame = colorize(this.frames[this.index % this.frames.length], ANSI.cyan, this.color);
      this.index += 1;
      if (this.stream && this.stream.isTTY) {
        this.stream.write("\r" + frame + " " + this.text);
      }
    }, this.intervalMs);
    if (this.timer.unref) this.timer.unref();
    return this;
  }

  stop(finalText) {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.stream && this.stream.isTTY) {
      this.stream.write("\r\x1b[2K" + (finalText ? finalText + "\n" : ""));
    }
  }

  succeed(text) {
    this.stop(colorize("✔", ANSI.green + ANSI.bold, this.color) + " " + (text || this.text));
  }

  fail(text) {
    this.stop(colorize("✖", ANSI.red + ANSI.bold, this.color) + " " + (text || this.text));
  }
}

module.exports = {
  ANSI,
  stripAnsi,
  visibleWidth,
  padVisible,
  colorize,
  badge,
  renderTable,
  ProgressBar,
  Spinner
};
