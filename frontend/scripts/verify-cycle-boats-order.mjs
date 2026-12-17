// Check the Cycle boats gallery end to end in a real browser and print what it actually shows:
// the frames' files, the bytes on screen at each step of the walk, the served markup's first frame,
// the card on the Manufacturing page, and every other project card's first frame.
// Usage: node scripts/verify-cycle-boats-order.mjs <base-url> [business-path]
import { existsSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";

const base = process.argv[2] || "http://localhost:3211";
const page = process.argv[3] || "/businesses/manufacturing";
const TITLE = "Cycle boats";
const CANDIDATES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
];
const BROWSER = process.env.CHROME_PATH || CANDIDATES.find((path) => existsSync(path));
if (!BROWSER) throw new Error("No Edge or Chrome found; set CHROME_PATH.");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const browser = spawn(BROWSER, [
  "--headless=new",
  "--remote-debugging-port=9445",
  "--user-data-dir=" + process.env.TEMP + "\\ascom-cdp-cycle-boats",
  "--no-first-run",
  "--disable-gpu",
  "about:blank",
]);

let target;
for (let attempt = 0; attempt < 60; attempt++) {
  try {
    const list = await fetch("http://127.0.0.1:9445/json/list").then((response) => response.json());
    target = list.find((item) => item.type === "page");
    if (target) break;
  } catch {
    /* browser is still starting */
  }
  await sleep(250);
}
if (!target) throw new Error("Browser did not expose a page target");

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});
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
const evaluate = async (expression) => {
  const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  return response.result?.result?.value;
};

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setVisibleSize", { width: 1440, height: 1000 });

// The card is the <article> holding an h3 with the project title, on either page.
const card = (body) => `(() => {
  const article = [...document.querySelectorAll("article")].find((node) => [...node.querySelectorAll("h3")].some((h) => h.textContent.trim() === ${JSON.stringify(TITLE)}));
  if (!article) return { error: "card not found" };
  ${body}
})()`;

const waitForCard = async () => {
  for (let attempt = 0; attempt < 40; attempt++) {
    const state = await evaluate(card(`const img = article.querySelector("img"); return { ready: Boolean(img && img.naturalWidth > 0), frames: article.querySelectorAll("img").length };`));
    if (state?.ready) return state;
    await sleep(250);
  }
  return null;
};

// The photograph on screen. The bytes are read from the underlying /media file, because next/image
// re-encodes each requested width, so the same photograph hashes differently at another size. The
// frame's own currentSrc supplies the URL; the file and alt come straight from the rendered frame.
const shown = async (label) => {
  const value = await evaluate(
    card(`
    return (async () => {
      const images = [...article.querySelectorAll("img")];
      const active = images.findIndex((img) => img.parentElement.getAttribute("data-active") === "true");
      const img = images[active];
      const request = new URL(img.currentSrc || img.src, location.href);
      const source = request.searchParams.get("url") || request.pathname;
      const buffer = await fetch(source).then((response) => response.arrayBuffer());
      const sha256 = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buffer))].map((b) => b.toString(16).padStart(2, "0")).join("");
      return {
        frame: active + 1,
        frames: images.length,
        file: source.split("/").pop(),
        natural: img.naturalWidth + "x" + img.naturalHeight,
        bytes: buffer.byteLength,
        sha256,
        alt: img.alt,
        counter: article.querySelector("span.tabular-nums")?.textContent?.trim(),
      };
    })();`),
  );
  console.log(
    `  ${label.padEnd(11)} frame ${value.frame}/${value.frames}  ${value.file}  ${String(value.bytes).padStart(7)}B  sha ${value.sha256.slice(0, 16)}  ${(value.alt || "(hidden)").padEnd(28)} ${value.counter}`,
  );
  return value;
};

// 1. The Projects listing, loaded as the first page, walked through all three frames and back.
await send("Page.navigate", { url: base + "/projects" });
await waitForCard();
// Real mouse presses on the arrows, which reach React where a script click does not.
const press = async (which) => {
  const box = await evaluate(
    card(`
    const arrow = [...article.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").startsWith(${JSON.stringify(which)}));
    arrow.scrollIntoView({ block: "center" });
    const r = arrow.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`),
  );
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
    await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
  }
  await sleep(900);
};
const currentFrame = async () =>
  evaluate(card(`const images = [...article.querySelectorAll("img")]; return images.findIndex((img) => img.parentElement.getAttribute("data-active") === "true") + 1;`));

// The arrows only respond once React has attached. Press until a frame counter changes, then rewind
// to the first photograph so the walk below starts where a visitor starts.
for (let attempt = 1; attempt <= 12; attempt++) {
  const before = await currentFrame();
  await press("Next");
  if ((await currentFrame()) !== before) {
    await press("Previous");
    console.log(`  (arrows live after ${attempt} probe${attempt === 1 ? "" : "s"})`);
    break;
  }
  await sleep(500);
}

console.log("== /projects: Cycle boats ==");
const walk = [await shown("initial")];
for (let step = 1; step <= 3; step++) {
  await press("Next");
  walk.push(await shown(`Next #${step}`));
}
for (let step = 1; step <= 2; step++) {
  await press("Previous");
  await shown(`Previous #${step}`);
}
const three = walk.slice(0, 3);
console.log(`  three frames, three distinct photographs: ${new Set(three.map((item) => item.sha256)).size === 3 ? "yes" : "NO"}`);

// 2. The markup the server sends, so the first frame is known before any script runs. Each card is
//    split on data-project-card and the one whose markup carries the project title and a cycle boats
//    file is the card under test.
const served = await evaluate(`(async () => {
  const html = await fetch("/projects").then((response) => response.text());
  const chunk = html
    .split("data-project-card")
    .find((part) => part.includes(${JSON.stringify(TITLE)}) && part.includes("cycle-boats%2F"));
  if (!chunk) return { error: "cycle boats card not in markup" };
  const first = (chunk.match(/data-active="true"[\\s\\S]{0,800}?cycle-boats%2F(0[1-4])\\.jpg/) || [])[1];
  const firstAlt = (chunk.match(/<img alt="([^"]*)"/) || [])[1];
  const files = [...new Set([...chunk.matchAll(/cycle-boats%2F(0[1-4])\\.jpg/g)].map((m) => m[1] + ".jpg"))];
  return { firstFrameFile: first ? first + ".jpg" : null, firstAlt, files };
})()`);
console.log(`  served markup: first frame ${served.firstFrameFile || "?"}, first alt "${served.firstAlt || ""}", frames in markup ${(served.files || []).join(" ")}`);
console.log(`  markup leads with 01.jpg: ${served.firstFrameFile === "01.jpg" ? "yes" : "NO"}`);

// 3. Every project card on the listing, so the other galleries can be compared.
const cards = await evaluate(`(() =>
  [...document.querySelectorAll("[data-project-card]")].map((article) => {
    const images = [...article.querySelectorAll("img")];
    const active = images.findIndex((img) => img.parentElement.getAttribute("data-active") === "true");
    const shown = images[active];
    return {
      title: article.querySelector("h3")?.textContent?.trim(),
      client: article.querySelector("p.eyebrow")?.textContent?.trim(),
      frame: active + 1,
      frames: images.length,
      file: shown ? decodeURIComponent(new URL(shown.currentSrc || shown.src).searchParams.get("url") || "").replace(/^.*\\//, "") : null,
      alt: shown?.alt ?? null,
    };
  }))()`);
console.log("== first frame of every project card on /projects ==");
cards.forEach((item) => console.log(`  ${item.file ?? "(none)"}  frame ${item.frame}/${item.frames}  ${(item.title || "").padEnd(38)} ${item.client || ""}`));

// 4. The business page's card for the same project, and a screenshot of it.
await send("Page.navigate", { url: base + page });
await waitForCard();
console.log(`== ${page}: Cycle boats ==`);
await shown("initial");
const box = await evaluate(
  card(`const r = article.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height };`),
);
await evaluate(`window.scrollTo(0, ${Math.max(0, Math.round(box.y - 120))}); true`);
await sleep(600);
const shot = await send("Page.captureScreenshot", { format: "png" });
if (shot.result?.data) {
  const file = process.env.TEMP + "\\cycle-boats-manufacturing.png";
  writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  console.log("  screenshot: " + file);
}

socket.close();
browser.kill();

