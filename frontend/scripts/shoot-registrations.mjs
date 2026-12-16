// Screenshot the Registrations section at several viewports through headless Chrome.
// Usage: node scripts/shoot-registrations.mjs <url> <output-directory> [filter]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [url = "http://localhost:3123/", outDir = ".", filter = ""] = process.argv.slice(2);
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9333;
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

async function targets() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await response.json();
      const page = list.find((item) => item.type === "page");
      if (page) return page;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome did not expose a debugging target");
}

const page = await targets();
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
  if (message.method === "Runtime.exceptionThrown") {
    problems.push(`exception: ${message.params.exceptionDetails.text}`);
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
const report = [];
for (const view of views) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: view.width,
    height: view.height,
    deviceScaleFactor: view.dpr,
    mobile: view.name === "mobile",
  });
  await send("Page.navigate", { url });
  await sleep(2500);
  await evaluate(`document.fonts.ready.then(() => true)`);
  await evaluate(`
    (async () => {
      const images = Array.from(document.querySelectorAll('img[src*="/media/organizations/"]'));
      images.forEach((image) => { image.loading = "eager"; });
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((resolve) => setTimeout(resolve, 800));
      await Promise.all(images.map((image) => image.decode().catch(() => null)));
      return true;
    })()
  `);
  const metrics = await evaluate(`
    (() => {
      const heading = Array.from(document.querySelectorAll('h3')).find((node) => node.textContent.trim() === 'Registrations');
      const row = heading.closest('div.mt-8');
      const block = row.querySelector('div.flex.flex-col');
      const rect = row.getBoundingClientRect();
      const images = Array.from(block.querySelectorAll('img[src*="/media/organizations/"]'));
      const rows = {};
      images.forEach((image) => {
        const box = image.getBoundingClientRect();
        const key = Math.round(box.top - rect.top);
        rows[key] = rows[key] || [];
        rows[key].push({ src: image.src.split('/').pop(), w: Math.round(box.width), h: Math.round(box.height), filter: getComputedStyle(image).filter, opacity: getComputedStyle(image).opacity, loaded: image.complete && image.naturalWidth > 0 });
      });
      return { top: Math.round(rect.top + window.scrollY), left: Math.round(rect.left), width: Math.round(rect.width), rows, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
    })()
  `);
  report.push({ view: view.name, ...metrics });
  const clip = {
    x: metrics.left - 4,
    y: metrics.top - 4,
    width: Math.min(metrics.width + 8, view.width - metrics.left + 4),
    height: 0,
  };
  const bodyBox = await evaluate(`
    (() => {
      const heading = Array.from(document.querySelectorAll('h3')).find((node) => node.textContent.trim() === 'Registrations');
      const block = heading.closest('div.mt-8');
      const rect = block.getBoundingClientRect();
      return { top: Math.round(rect.top + window.scrollY), height: Math.round(rect.height) };
    })()
  `);
  clip.height = bodyBox.height + 8;
  clip.y = bodyBox.top - 4;
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { ...clip, scale: 1 },
  });
  writeFileSync(join(outDir, `${filter}${filter ? "-" : ""}${view.name}.png`), Buffer.from(shot.result.data, "base64"));
  if (view.name === "mobile") {
    const diagnosis = await evaluate(`
      (() => {
        const list = Array.from(document.querySelectorAll('ul')).find((node) => node.closest('div.mt-8') && node.querySelector('img[src*="pec.jpg"]'));
        const fills = Array.from(list.querySelectorAll('li[aria-hidden]'));
        return fills.map((fill) => {
          const style = getComputedStyle(fill);
          const box = fill.getBoundingClientRect();
          return { cls: fill.className, display: style.display, w: Math.round(box.width), h: Math.round(box.height) };
        });
      })()
    `);
    console.log("grid fills:", JSON.stringify(diagnosis, null, 1));
  }
}
writeFileSync(join(outDir, `${filter || "registrations"}-metrics.json`), JSON.stringify(report, null, 2));
console.log(`page problems: ${JSON.stringify([...new Set(problems)])}`);
socket.close();
child.kill();
console.log(JSON.stringify(report, null, 1));
