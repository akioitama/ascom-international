// Screenshot the homepage navigation strip and the division page heading.
// Usage: node scripts/shoot-safety-nav.mjs <url> <output-directory>
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [url = "http://localhost:3123/", outDir = "."] = process.argv.slice(2);
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9336;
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
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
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

for (const view of [
  { name: "desktop", width: 1440, height: 900, dpr: 1 },
  { name: "mobile", width: 390, height: 844, dpr: 2 },
]) {
  await send("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.height, deviceScaleFactor: view.dpr, mobile: view.name === "mobile" });
  await send("Page.navigate", { url });
  await sleep(1800);
  const box = await evaluate(`
    (() => {
      const nav = document.querySelector('nav[aria-label="Businesses"]');
      const r = nav.getBoundingClientRect();
      const items = Array.from(nav.querySelectorAll('a span:last-child')).map((s) => s.textContent);
      return { x: 0, y: Math.round(r.top + window.scrollY), width: window.innerWidth, height: Math.round(r.height), items };
    })()
  `);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 },
  });
  writeFileSync(join(outDir, `nav-${view.name}.png`), Buffer.from(shot.result.data, "base64"));
  console.log(view.name, JSON.stringify(box.items));
}

// Division page hero heading.
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: url.replace(/\/$/, "") + "/businesses/safety" });
await sleep(1800);
const heroShot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1440, height: 760, scale: 1 } });
writeFileSync(join(outDir, "division-hero.png"), Buffer.from(heroShot.result.data, "base64"));

socket.close();
child.kill();
