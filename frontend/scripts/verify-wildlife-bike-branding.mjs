// Check the two Wildlife Ranger galleries after the bike-branding split, end to end in a real
// browser: that the vehicle project shows ten frames and no longer shows 05.jpg, 08.jpg or 10.jpg,
// that the bike project shows exactly those three in that order, that the arrows and counters walk
// both galleries, and that the Creative Solutions page lists both cards.
// Usage: node scripts/verify-wildlife-bike-branding.mjs <base-url>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";

const base = process.argv[2] || "http://localhost:3211";
const VEHICLE = "Wildlife ranger vehicle branding";
const BIKE = "Wildlife ranger bike branding";
const MOVED = ["05.jpg", "08.jpg", "10.jpg"];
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
  "--remote-debugging-port=9446",
  "--user-data-dir=" + process.env.TEMP + "\\ascom-cdp-wildlife-bike",
  "--no-first-run",
  "--disable-gpu",
  "about:blank",
]);

let target;
for (let attempt = 0; attempt < 60; attempt++) {
  try {
    const list = await fetch("http://127.0.0.1:9446/json/list").then((response) => response.json());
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

// Animation frames completed, so a React state change has painted before it is read.
const tick = async () => {
  await evaluate(`new Promise((resolve) => { let left = 3; const step = () => (--left <= 0 ? resolve(true) : requestAnimationFrame(step)); requestAnimationFrame(step); })`);
};

const failures = [];
const check = (label, ok) => {
  console.log(`  ${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failures.push(label);
};

// The card is the <article> holding an h3 with the project title.
const card = (title, body) => `(() => {
  const title = ${JSON.stringify(title)};
  const article = [...document.querySelectorAll("article")].find((node) => [...node.querySelectorAll("h3")].some((h) => h.textContent.trim() === title));
  if (!article) return { error: "card not found", title };
  ${body}
})()`;

const frames = (title) =>
  evaluate(
    card(
      title,
      `const images = [...article.querySelectorAll("img")];
      const fileOf = (img) => decodeURIComponent(new URL(img.currentSrc || img.src).searchParams.get("url") || "").split("/").pop();
      const active = images.findIndex((img) => img.parentElement.getAttribute("data-active") === "true");
      return {
        shown: active + 1,
        count: images.length,
        counter: article.querySelector("span.tabular-nums")?.textContent?.trim() ?? null,
        controls: [...article.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")),
        files: images.map(fileOf),
        // Only the frame on screen carries alt text in ProjectPhoto; the rest are aria-hidden.
        altsByFrame: Object.fromEntries(images.map((img) => [fileOf(img), img.alt])),
        client: article.querySelector("p.eyebrow")?.textContent?.trim() ?? null,
      };`,
    ),
  );

// Read the card until it matches the frame the press was meant to show, or give up.
const framesAt = async (title, shown) => {
  let state;
  for (let attempt = 0; attempt < 16; attempt++) {
    const value = await frames(title);
    state = value;
    if (value && !value.error && value.shown === shown) return value;
    await sleep(250);
  }
  console.log(`    (wanted frame ${shown}, last saw ${state?.shown ?? "?"} "${state?.counter ?? ""}")`);
  return state;
};

const framesNow = async (title) => {
  for (let attempt = 0; attempt < 16; attempt++) {
    const value = await frames(title);
    if (value && !value.error) return value;
    await sleep(250);
  }
  return null;
};

const waitForCard = async (title) => {
  for (let attempt = 0; attempt < 40; attempt++) {
    const state = await evaluate(card(title, `return { ready: [...article.querySelectorAll("img")].every((img) => img.complete && img.naturalWidth > 0) };`));
    if (state?.ready) return true;
    await sleep(250);
  }
  return false;
};

// Real mouse presses on the arrows, which reach React where a script click does not.
const press = async (title, which) => {
  const box = await evaluate(
    card(
      title,
      `const arrow = [...article.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").startsWith(${JSON.stringify(which)}));
      if (!arrow) return { error: "no arrow" };
      arrow.scrollIntoView({ block: "center" });
      const r = arrow.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`,
    ),
  );
  if (box?.error) throw new Error(`${title}: no ${which} button`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
    await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
  }
  await sleep(120);
  await tick();
};

// Walk a card to the first frame, probing until React answers the arrows, then step forward through
// every frame and back again, checking the counter at each step. The card's index is cyclic, so a
// press that lands before React has attached is treated as the probe rather than assumed to work.
const walk = async (title, expected) => {
  const pad = (value) => String(value).padStart(2, "0");
  // Worst case one probe press and one rewind press per starting frame.
  for (let attempt = 0; attempt < expected.length + 2; attempt++) {
    const before = await framesNow(title);
    await press(title, "Next");
    const after = await framesNow(title);
    if (after && after.shown !== before.shown) {
      await press(title, "Previous");
      return walkFrom(title, expected, pad, attempt);
    }
  }
  check(`${title}: arrows became live`, false);
  return null;
};

const walkFrom = async (title, expected, pad, probes) => {
  const count = expected.length;
  const first = await framesNow(title);
  console.log(`  ${title}: ${first.count} frames, controls ${first.controls.length}, counter ${first.counter} (arrows live after ${probes} probe${probes === 1 ? "" : "s"})`);
  first.files.forEach((file, index) => console.log(`    ${pad(index + 1)} ${file}  ${first.altsByFrame[file] || "(alt not shown: frame not active when read)"}`));
  let ok = first.shown === 1 && first.counter === `01 / ${pad(count)}` && first.count === count;
  const seen = [];
  for (let step = 2; step <= count; step++) {
    await press(title, "Next");
    const state = await framesAt(title, step);
    ok = ok && Boolean(state) && state.shown === step && state.counter === `${pad(step)} / ${pad(count)}`;
  }
  const forward = await framesNow(title);
  for (let step = 1; step <= count; step++) seen.push(forward?.files[step - 1] ?? null);
  for (let step = count - 1; step >= 1; step--) {
    await press(title, "Previous");
    const state = await framesAt(title, step);
    ok = ok && Boolean(state) && state.counter === `${pad(step)} / ${pad(count)}`;
  }
  ok = ok && seen.join(",") === expected.join(",");
  check(`${title}: arrows and counter step through ${count} frames and back`, ok);
  return { ...first, seen };
};

// 1. The main Projects listing.
await send("Page.navigate", { url: base + "/projects" });
await waitForCard(VEHICLE);
await waitForCard(BIKE);
console.log("== /projects: Creative Solutions wildlife galleries ==");
const vehicleExpected = ["01.jpg", "02.jpg", "03.jpg", "04.jpg", "06.jpg", "07.jpg", "09.jpg", "11.jpg", "13.jpg", "14.jpg"];
const vehicle = await walk(VEHICLE, vehicleExpected);
const bike = await walk(BIKE, MOVED);
if (!vehicle || !bike) {
  socket.close();
  browser.kill();
  throw new Error("a card could not be walked");
}
check(`${VEHICLE} keeps 10 photographs`, vehicle.count === 10);
check(`${VEHICLE} no longer shows 05.jpg, 08.jpg or 10.jpg`, !vehicle.files.some((file) => MOVED.includes(file)));
check(`${VEHICLE} keeps the other frames in order`, vehicle.seen.join(",") === vehicleExpected.join(","));
check(`${BIKE} has exactly 05.jpg, 08.jpg and 10.jpg in that order`, bike.seen.join(",") === MOVED.join(","));
check(`${BIKE} names the Wildlife and Parks Department`, (bike.client || "").includes("Wildlife and Parks Department"));
check(`${BIKE} leads with 05.jpg`, bike.files[0] === "05.jpg");

// The label every frame is published with, from the content the pages are built from. In the
// rendered card only the frame on screen carries a label (the rest are aria-hidden), so this checks
// each frame has a label of its own rather than that all three are visible at once.
const published = JSON.parse(readFileSync(new URL("../content/site.json", import.meta.url), "utf8"));
const bikeProject = published.projects.find((project) => project.slug === "wildlife-bike-branding");
console.log("  published bike frames:", bikeProject.images.map((image) => `${image.url.split("/").pop()} = ${image.alt}`));
check(`${BIKE} has alt text on every frame`, bikeProject.images.length === 3 && bikeProject.images.every((image) => Boolean(image.alt?.trim())));

// 2. The Creative Solutions page lists both cards, for the same business.
await send("Page.navigate", { url: base + "/businesses/creative-solutions" });
await waitForCard(VEHICLE);
await waitForCard(BIKE);
console.log("== /businesses/creative-solutions ==");
const vehicleCard = await walk(VEHICLE, vehicleExpected);
const bikeCard = await walk(BIKE, MOVED);
if (!vehicleCard || !bikeCard) {
  socket.close();
  browser.kill();
  throw new Error("a card could not be walked on the business page");
}
console.log(`  ${VEHICLE}: ${vehicleCard.count} frames, leads with ${vehicleCard.files[0]}`);
console.log(`  ${BIKE}: ${bikeCard.count} frames, leads with ${bikeCard.files[0]}`);
check(`${VEHICLE} card on Creative Solutions keeps 10 photographs`, vehicleCard.count === 10 && vehicleCard.seen.join(",") === vehicleExpected.join(","));
check(`${BIKE} card on Creative Solutions shows the three moved photographs in order`, bikeCard.seen.join(",") === MOVED.join(","));
const box = await evaluate(card(BIKE, `const r = article.getBoundingClientRect(); return { y: r.y + scrollY };`));
await evaluate(`window.scrollTo(0, ${Math.max(0, Math.round(box.y - 160))}); true`);
await sleep(600);
const shot = await send("Page.captureScreenshot", { format: "png" });
if (shot.result?.data) {
  const file = process.env.TEMP + "\\wildlife-bike-branding-creative-solutions.png";
  writeFileSync(file, Buffer.from(shot.result.data, "base64"));
  console.log("  screenshot: " + file);
}

socket.close();
browser.kill();
console.log(failures.length ? `FAILED: ${failures.length}` : "all checks passed");
if (failures.length) process.exitCode = 1;
