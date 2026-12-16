// Report what the Creative Solutions hero requests, what comes back, and why an image is blank.
// Usage: node scripts/debug-creative-hero.mjs <url>
import { spawn } from "node:child_process";

const url = process.argv[2] ?? "http://localhost:3123/businesses/creative-solutions";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9338;

const child = spawn(chrome, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--disable-gpu",
  "--no-first-run",
  "--user-data-dir=" + process.env.TEMP + "\\csdebug-profile",
  "about:blank",
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((p) => p.type === "page");
      if (page) return page;
    } catch {}
    await sleep(250);
  }
  throw new Error("no target");
}

const page = await target();
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => socket.addEventListener("open", r));
let nextId = 1;
const pending = new Map();
const responses = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
    return;
  }
  if (message.method === "Network.responseReceived" && message.params.response.url.includes("creative-solutions")) {
    responses.push({ url: message.params.response.url, status: message.params.response.status, type: message.params.type });
  }
  if (message.method === "Network.loadingFailed") {
    responses.push({ url: "FAILED", error: message.params.errorText });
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
await send("Network.enable");

for (const view of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 820, height: 1180 },
]) {
  await send("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.height, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  await sleep(4000);
  const state = await evaluate(`
    (() => {
      const hero = document.querySelector('section');
      const wrap = hero.querySelector('div.absolute');
      const images = Array.from(hero.querySelectorAll('img'));
      return images.map((img) => {
        const r = img.getBoundingClientRect();
        return {
          src: img.getAttribute('src'),
          currentSrc: img.currentSrc,
          complete: img.complete,
          natural: img.naturalWidth + 'x' + img.naturalHeight,
          rect: Math.round(r.width) + 'x' + Math.round(r.height),
          opacity: getComputedStyle(img).opacity,
        };
      });
    })()
  `);
  console.log(`\n=== ${view.name}`);
  for (const item of state ?? []) console.log("  ", JSON.stringify(item));
}

console.log("\n=== network responses");
for (const item of responses.slice(-12)) console.log("  ", JSON.stringify(item));

socket.close();
child.kill();
