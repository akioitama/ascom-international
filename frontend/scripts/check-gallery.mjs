// Drive a headless Chrome over the DevTools protocol and report, for one project card on a page,
// every photograph frame: its source, its alt text and whether the browser decoded the bitmap.
// Usage: node scripts/check-gallery.mjs <base-url> <path> [project-title]
const [, , base, path, title = "Wildlife ranger vehicle branding"] = process.argv;
const CHROME = process.env.CHROME_PATH;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const { spawn } = await import("node:child_process");
  const browser = spawn(CHROME, [
    "--headless=new",
    "--remote-debugging-port=9333",
    "--user-data-dir=" + process.env.TEMP + "\\ascom-cdp-profile",
    "--no-first-run",
    "--disable-gpu",
    "about:blank",
  ]);
  let target;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const list = await fetch("http://127.0.0.1:9333/json/list").then((r) => r.json());
      target = list.find((item) => item.type === "page");
      if (target) break;
    } catch {
      /* browser is still starting */
    }
    await sleep(250);
  }
  if (!target) throw new Error("Chrome did not expose a page target");

  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let nextId = 1;
  const pending = new Map();
  const consoleErrors = [];
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
    if (message.method === "Runtime.exceptionThrown") consoleErrors.push(message.params.exceptionDetails.text);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "));
    }
    if (message.method === "Network.loadingFailed") consoleErrors.push("failed: " + message.params.errorText);
  });
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const id = nextId++;
      pending.set(id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });

  await send("Runtime.enable");
  await send("Network.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  if (process.argv[5]) {
    const width = Number(process.argv[5]);
    await send("Emulation.setDeviceMetricsOverride", { width, height: Math.round(width * 0.625), deviceScaleFactor: 1, mobile: width < 768 });
  }
  await send("Page.navigate", { url: base + path });
  await sleep(4000);

  const expression = `(() => {
    const title = ${JSON.stringify(title)};
    const article = [...document.querySelectorAll("article")].find((node) => node.querySelector("h3")?.textContent?.trim() === title);
    const broken = [...document.querySelectorAll("img")].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => ({
      src: decodeURIComponent(img.currentSrc || img.src),
      bucket: [img.width, img.height].includes(1) ? "1px" : img.getBoundingClientRect().width + "x" + img.getBoundingClientRect().height,
      alt: img.alt,
      sizes: img.getAttribute("sizes"),
      parent: (img.parentElement?.className || "").slice(0, 60),
    }));
    if (!article) return { error: "card not found", broken };
    const frames = [...article.querySelectorAll("img")].map((img) => {
      const frame = img.parentElement;
      return {
        opacity: getComputedStyle(frame).opacity,
        active: frame.getAttribute("data-active"),
        src: decodeURIComponent(img.currentSrc || img.src),
        alt: img.alt,
        natural: img.naturalWidth + "x" + img.naturalHeight,
      };
    });
    const buttons = [...article.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    const counter = article.querySelector("span.tabular-nums")?.textContent?.trim();
    return { frames, buttons, counter, broken, images: document.querySelectorAll("img").length };
  })()`;
  const evaluate = async (expression) => {
    const response = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    return response.result?.result?.value;
  };

  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  const value = result.result?.result?.value;

  console.log("route:", path);
  if (!value || value.error) {
    console.log("ERROR:", value?.error ?? JSON.stringify(result).slice(0, 400));
  } else {
    console.log("counter:", value.counter, "| controls:", value.buttons.length, "| images on page:", value.images);
    value.frames.forEach((frame, index) => {
      console.log(
        `  ${String(index + 1).padStart(2, "0")} ${frame.active === "true" ? "shown " : "      "} ${frame.natural} ${frame.src.replace(base, "").split("wildlife-vehicle-branding/")[1] ?? frame.src}  ${frame.alt}`,
      );
    });
    console.log("broken images:", value.broken.length ? value.broken : "none");
  }

  // Press the card's Next arrow and report which frame is shown and what the counter reads.
  const clickNext = async () => {
    await evaluate(`(() => {
      const title = ${JSON.stringify(title)};
      const article = [...document.querySelectorAll("article")].find((node) => node.querySelector("h3")?.textContent?.trim() === title);
      const next = [...article.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") || "").startsWith("Next"));
      next.click();
    })()`);
    await sleep(700);
    return evaluate(`(() => {
      const title = ${JSON.stringify(title)};
      const article = [...document.querySelectorAll("article")].find((node) => node.querySelector("h3")?.textContent?.trim() === title);
      const shown = [...article.querySelectorAll("img")].findIndex((img) => img.parentElement.getAttribute("data-active") === "true");
      const counter = article.querySelector("span.tabular-nums")?.textContent?.trim();
      const alt = article.querySelectorAll("img")[shown]?.alt;
      return { shown: shown + 1, counter, alt };
    })()`);
  };
  if (!value?.error) {
    for (let step = 1; step <= 12; step++) {
      const state = await clickNext();
      console.log(`  next #${String(step).padStart(2, "0")} -> frame ${String(state.shown).padStart(2, "0")} counter ${state.counter} ${state.alt ?? ""}`);
    }
  }
  console.log("console errors:", consoleErrors.length ? consoleErrors : "none");

  socket.close();
  browser.kill();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
