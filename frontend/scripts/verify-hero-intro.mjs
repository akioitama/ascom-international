// Screenshot the homepage hero and company introduction at several viewports and report
// their measured boxes, so content changes can be checked for overflow or overlap.
// Usage: node scripts/verify-hero-intro.mjs <url> <output-directory>
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [url = "http://localhost:3123/", outDir = "."] = process.argv.slice(2);
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9335;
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
  const detail = result.result;
  if (detail?.exceptionDetails) {
    console.log("EVAL ERROR:", JSON.stringify(detail.exceptionDetails.exception?.description ?? detail.exceptionDetails.text));
  }
  return detail?.result?.value;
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
    const box = (element) => { if (!element) return null; const r = element.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), height: Math.round(r.height) }; };
    const lines = (element) => Math.round(element.getBoundingClientRect().height / parseFloat(getComputedStyle(element).lineHeight));
    const hero = document.querySelector('section');
    const h1 = hero.querySelector('h1');
    const lead = hero.querySelector('p.text-lead');
    // The supporting line is optional: when it is not supplied, on narrow screens the hero
    // introduction is the last text block in the copy column, so it stands in; on wide screens
    // that introduction moves into the side facts, and the title is the last text block.
    const lastText = hero.querySelector('p.text-lead') || hero.querySelector('p[class~="text-[0.9375rem]"]') || h1;
    const buttons = hero.querySelector('div.mt-7');
    const sideFacts = hero.querySelector('dl');
    const nav = hero.querySelector('nav');
    const heroRect = hero.getBoundingClientRect();
    const introH2 = document.querySelector('h2');
    const introSection = Array.from(document.querySelectorAll('section')).find((section) => section.contains(introH2) && section.querySelector('p')) || document.body;
    const overlaps = (a, b) => !!(a && b) && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    return {
      heroHeight: Math.round(heroRect.height),
      heroTextFits: box(lastText).bottom <= box(nav).top,
      gapToButtons: box(buttons).top - box(lastText).bottom,
      h1: { right: box(h1).right, fontSize: getComputedStyle(h1).fontSize, lines: lines(h1) },
      viewport: window.innerHeight,
      lead: lead ? { fontSize: getComputedStyle(lead).fontSize, lines: lines(lead) } : null,
      lastText: { tag: lastText.tagName.toLowerCase(), fontSize: getComputedStyle(lastText).fontSize, lines: lines(lastText) },
      intro: lastText === h1 ? null : { tag: lastText.tagName.toLowerCase(), colour: getComputedStyle(lastText).color, fontSize: getComputedStyle(lastText).fontSize, lines: lines(lastText) },
      textColumnOverlapsFacts: overlaps(box(buttons), box(sideFacts)),
      factsVisible: !!sideFacts && sideFacts.getBoundingClientRect().width > 0,
      h1Overflow: box(h1).right - Math.round(heroRect.right),
      lastTextOverflow: box(lastText).right - Math.round(heroRect.right),
      introSectionHeight: Math.round(introSection.getBoundingClientRect().height),
      introH2: { fontSize: getComputedStyle(introH2).fontSize, lines: lines(introH2) },
      introParagraphs: Array.from(introSection.querySelectorAll('p')).map((p) => ({ len: p.textContent.length, lines: lines(p) })),
      horizontalOverflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  })()
`;

const report = [];
for (const view of views) {
  await send("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.height, deviceScaleFactor: view.dpr, mobile: view.name === "mobile" });
  await send("Page.navigate", { url });
  await sleep(2000);
  const metrics = await evaluate(measure);
  const heroShot = await send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: view.width, height: Math.min(view.height, metrics.heroHeight), scale: 1 },
  });
  writeFileSync(join(outDir, `hero-${view.name}.png`), Buffer.from(heroShot.result.data, "base64"));
  const introTop = await evaluate("(() => { const s = document.querySelector('h2').closest('section'); return Math.round(s.getBoundingClientRect().top + window.scrollY); })()");
  // Reveal animations start hidden and play when scrolled into view, so scroll there first.
  await evaluate(`(() => { const s = document.querySelector('h2').closest('section'); window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 40); return true; })()`);
  await sleep(1600);
  const introShot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: introTop, width: view.width, height: Math.min(metrics.introSectionHeight, 1400), scale: 1 },
  });
  writeFileSync(join(outDir, `intro-${view.name}.png`), Buffer.from(introShot.result.data, "base64"));
  report.push({ view: view.name, width: view.width, ...metrics });
}

writeFileSync(join(outDir, "hero-intro-report.json"), JSON.stringify(report, null, 2));
console.log(`page problems: ${JSON.stringify([...new Set(problems)])}`);
for (const entry of report) {
  console.log(`\n=== ${entry.view} (${entry.width}px) hero=${entry.heroHeight}px viewport=${entry.viewport} textFits=${entry.heroTextFits} gapToButtons=${entry.gapToButtons} overlapFacts=${entry.textColumnOverlapsFacts} factsVisible=${entry.factsVisible} hOverflow=${entry.horizontalOverflow}`);
  console.log(`  h1    ${entry.h1.fontSize} lines=${entry.h1.lines} rightOverflow=${entry.h1Overflow}`);
  console.log(`  lead  ${entry.lead ? `${entry.lead.fontSize} lines=${entry.lead.lines}` : "not supplied"}`);
  console.log(`  last  ${entry.lastText.tag} ${entry.lastText.fontSize} lines=${entry.lastText.lines} overflow=${entry.lastTextOverflow} intro=${entry.intro ? `${entry.intro.colour} lines=${entry.intro.lines}` : "not supplied"}`);
  console.log(`  h2    ${entry.introH2.fontSize} lines=${entry.introH2.lines}`);
  console.log(`  paragraphs: ${JSON.stringify(entry.introParagraphs)}`);
}
socket.close();
child.kill();

