// Screenshot the Registrations section at several viewports through headless Chrome
// and report the computed styles of every registration logo.
// Usage: node scripts/verify-registrations.mjs <url> <output-directory>
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [url = "http://localhost:3123/", outDir = "."] = process.argv.slice(2);
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9334;
mkdirSync(outDir, { recursive: true });

const child = spawn(chrome, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--disable-gpu",
  "--no-first-run",
  "--hide-scrollbars",
  "--user-data-dir=" + join(outDir, "chrome-profile"),
  "about:blank",
]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function target() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((item) => item.type === "page");
      if (page) return page;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome did not expose a debugging target");
}

const page = await target();
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve));
let nextId = 1;
const pending = new Map();
const problems = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
    return;
  }
  if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
    problems.push(`console.${message.params.type}: ${message.params.args.map((arg) => arg.value ?? arg.description ?? "").join(" ")}`);
  }
  if (message.method === "Runtime.exceptionThrown") problems.push(`exception: ${message.params.exceptionDetails.text}`);
  if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
    problems.push(`log: ${message.params.entry.text} ${message.params.entry.url ?? ""}`);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return result.result?.result?.value;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");

const views = [
  { name: "desktop", width: 1440, height: 900, dpr: 1 },
  { name: "tablet", width: 820, height: 1180, dpr: 1 },
  { name: "mobile", width: 390, height: 844, dpr: 2 },
];


const measure = `
  (() => {
    const heading = Array.from(document.querySelectorAll('h3')).find((node) => node.textContent.trim() === 'Registrations');
    const label = heading.closest('div.flex');
    const body = label.nextElementSibling;
    const lists = Array.from(body.querySelectorAll('ul'));
    const box = (element) => { const r = element.getBoundingClientRect(); return { top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height) }; };
    const rows = lists.map((list) => ({
      box: box(list),
      columns: getComputedStyle(list).gridTemplateColumns.split(' ').length,
      logos: Array.from(list.querySelectorAll('img')).map((image) => {
        const style = getComputedStyle(image);
        const rect = image.getBoundingClientRect();
        const cell = image.parentElement.getBoundingClientRect();
        return {
          src: image.src.split('/').pop(),
          alt: image.alt,
          w: Math.round(rect.width),
          h: Math.round(rect.height),
          filter: style.filter,
          opacity: style.opacity,
          loaded: image.complete && image.naturalWidth > 0,
          natural: image.naturalWidth + 'x' + image.naturalHeight,
          inside: rect.left >= cell.left - 1 && rect.right <= cell.right + 1,
        };
      }),
    }));
    const cells = Array.from(body.querySelectorAll('li')).filter((cell) => !cell.getAttribute('aria-hidden'));
    const heights = cells.map((cell) => Math.round(cell.getBoundingClientRect().height));
    return {
      label: box(label),
      body: box(body),
      labelStacksAbove: box(label).top < box(body).top,
      rowGap: rows.length > 1 ? rows[1].box.top - (rows[0].box.top + rows[0].box.height) : null,
      rows,
      cellCount: cells.length,
      cellHeight: { min: Math.min(...heights), max: Math.max(...heights) },
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  })()
`;

const report = [];
for (const view of views) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: view.width,
    height: view.height,
    deviceScaleFactor: view.dpr,
    mobile: view.name === "mobile",
  });
  await send("Page.navigate", { url });
  await sleep(1800);
  await evaluate("window.scrollTo(0, document.body.scrollHeight); true");
  await sleep(1500);
  const metrics = await evaluate(measure);
  const origin = await evaluate("document.documentElement.getBoundingClientRect().top");
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: {
      x: Math.max(0, metrics.label.left - 12),
      y: Math.max(0, metrics.label.top - origin - 12),
      width: Math.min(metrics.label.width + metrics.body.width + 36, view.width),
      height: Math.max(metrics.body.height, metrics.label.height) + 32,
      scale: 1,
    },
  });
  writeFileSync(join(outDir, `registrations-${view.name}.png`), Buffer.from(shot.result.data, "base64"));
  report.push({ view: view.name, width: view.width, ...metrics });
}

writeFileSync(join(outDir, "registrations-report.json"), JSON.stringify(report, null, 2));
console.log(`page problems: ${JSON.stringify([...new Set(problems)])}`);
for (const entry of report) {
  const columns = entry.rows.map((row) => row.columns).join("/");
  console.log(`\n=== ${entry.view} (${entry.width}px) columns=${columns} cells=${entry.cellCount} rowGap=${entry.rowGap} cellH=${entry.cellHeight.min}-${entry.cellHeight.max} labelAbove=${entry.labelStacksAbove} overflow=${entry.overflow}`);
  entry.rows.forEach((row, index) => {
    console.log(`  row ${index + 1} top=${row.box.top} h=${row.box.height} logos=${row.logos.length}`);
    for (const logo of row.logos) {
      console.log(`    ${(logo.src ?? "").padEnd(30)} ${String(logo.w).padStart(4)}x${String(logo.h).padStart(3)} filter=${logo.filter} opacity=${logo.opacity} loaded=${logo.loaded} natural=${logo.natural} inside=${logo.inside}`);
    }
  });
}
socket.close();
child.kill();
