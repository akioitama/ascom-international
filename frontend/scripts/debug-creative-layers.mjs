// Inspect the stacking and coverage of layers inside the Creative Solutions hero.
// Usage: node scripts/debug-creative-layers.mjs <url>
import { spawn } from "node:child_process";

const url = process.argv[2] ?? "http://localhost:3123/businesses/creative-solutions";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9339;

const child = spawn(chrome, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--disable-gpu",
  "--no-first-run",
  "--hide-scrollbars",
  "--user-data-dir=" + process.env.TEMP + "\\cslayers-profile",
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
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url });
await sleep(4000);

const info = await evaluate(`
  (() => {
    const hero = document.querySelector('section');
    const describe = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        cls: (el.className || '').toString().slice(0, 90),
        bg: s.backgroundColor,
        z: s.zIndex,
        pos: s.position,
        opacity: s.opacity,
        rect: Math.round(r.width) + 'x' + Math.round(r.height),
        visible: s.display !== 'none' && s.visibility !== 'hidden',
      };
    };
    const stack = [];
    // Walk the hero's element stack from the copy downwards.
    let node = document.querySelector('h1');
    while (node && node !== hero) {
      stack.push(describe(node));
      node = node.parentElement;
    }
    const images = Array.from(hero.querySelectorAll('img')).map(describe);
    // What is painted at the centre of the hero band (excluding text nodes)?
    const heroRect = hero.getBoundingClientRect();
    const point = document.elementFromPoint(heroRect.left + heroRect.width * 0.75, heroRect.top + 200);
    return { stack, images, topmostAtPoint: point ? describe(point) : null };
  })()
`);

console.log("copy -> hero stack (top first):");
for (const item of info.stack) console.log("  ", JSON.stringify(item));
console.log("\nimages:");
for (const item of info.images) console.log("  ", JSON.stringify(item));
console.log("\ntopmost element at hero point:", JSON.stringify(info.topmostAtPoint));

socket.close();
child.kill();
