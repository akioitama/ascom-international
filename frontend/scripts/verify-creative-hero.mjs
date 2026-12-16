// Screenshot the Creative Solutions hero at several viewports and report how the collages sit.
// Usage: node scripts/verify-creative-hero.mjs <url> <output-directory>
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [url = "http://localhost:3123/businesses/creative-solutions", outDir = "."] = process.argv.slice(2);
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9337;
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
    problems.push(`console.${message.params.type}: ${message.params.args.map((a) => a.value ?? a.description ?? "").join(" ")}`);
  }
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
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");

const report = [];
for (const view of [
  { name: "desktop", width: 1440, height: 900, dpr: 1 },
  { name: "tablet", width: 820, height: 1180, dpr: 1 },
  { name: "mobile", width: 390, height: 844, dpr: 2 },
]) {
  await send("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.height, deviceScaleFactor: view.dpr, mobile: view.name === "mobile" });
  await send("Page.navigate", { url });
  await sleep(2500);
  const metrics = await evaluate(`
    (() => {
      const hero = document.querySelector('section');
      const images = Array.from(hero.querySelectorAll('img'));
      const current = images.find((img) => img.getAttribute('data-active') === 'true') || images[0];
      const state = document.querySelector('[aria-live="polite"]');
      return {
        heroHeight: Math.round(hero.getBoundingClientRect().height),
        slideCount: document.querySelectorAll('[aria-label="Photographs"] li').length,
        loaded: images.map((img) => ({ src: img.currentSrc.split('/').pop().split('?')[0], ok: img.complete && img.naturalWidth > 0, natural: img.naturalWidth + 'x' + img.naturalHeight })),
        counter: state ? state.textContent.trim().slice(0, 40) : '',
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        activeSrc: current ? current.currentSrc : '',
      };
    })()
  `);
  const shots = [];
  for (let step = 0; step < 3; step += 1) {
    const data = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: view.width, height: Math.min(metrics.heroHeight, view.height), scale: 1 } });
    writeFileSync(join(outDir, `creative-hero-${view.name}-${step + 1}.png`), Buffer.from(data.result.data, "base64"));
    shots.push(step + 1);
    // Advance the slideshow with the pager button for the next frame.
    await evaluate(`(() => { const buttons = document.querySelectorAll('[aria-label="Photographs"] button'); if (buttons[${step + 1}]) buttons[${step + 1}].click(); return true; })()`);
    await sleep(1400);
  }
  report.push({ view: view.name, ...metrics, shots });
}

console.log(`page problems: ${JSON.stringify([...new Set(problems)])}`);
for (const entry of report) {
  console.log(`\n=== ${entry.view} hero=${entry.heroHeight}px slides=${entry.slideCount} overflow=${entry.overflow} counter="${entry.counter}"`);
  for (const image of entry.loaded) console.log(`   ${image.src.padEnd(42)} loaded=${image.ok} natural=${image.natural}`);
}
socket.close();
child.kill();
