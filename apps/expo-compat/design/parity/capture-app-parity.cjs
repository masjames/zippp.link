const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const { createReadStream } = require("node:fs");
const { mkdir, stat, writeFile } = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const [exportArg, outputArg] = process.argv.slice(2);
if (!exportArg || !outputArg) {
  throw new Error("Usage: node capture-app-parity.cjs <Expo web export> <evidence directory>");
}
const webExport = path.resolve(exportArg);
const output = path.resolve(outputArg);
const reference = pathToFileURL(path.resolve(__dirname, "../../../../ZIPPP-Pivot-Kit/reference/ZIPPP-Prototype-v0.8.html")).href;
const referenceReceipt = pathToFileURL(path.resolve(__dirname, "../assets/sample-receipt.png")).href;
const frozenDate = new Date("2026-11-22T12:00:00+07:00");
const formats = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json" };
const evidence = [];

function serveExport() {
  const server = createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    const relative = pathname === "/rn/demo" ? "demo.html" : pathname.replace(/^\/rn\//, "");
    const filename = path.resolve(webExport, relative);
    if (!filename.startsWith(webExport + path.sep)) { res.writeHead(404).end(); return; }
    try {
      if (!(await stat(filename)).isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { "Content-Type": formats[path.extname(filename)] ?? "application/octet-stream" });
      createReadStream(filename).pipe(res);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function selectExpoScreen(page, url, key, index, height) {
  await page.setViewportSize({ width: 1120, height });
  await page.goto(url);
  const select = (position) => page.getByText(String(position + 1).padStart(2, "0"), { exact: true }).click();
  if (key === "inbox" || key === "receiptReview") {
    await select(4);
    await page.getByRole("button", { name: "Try a sample capture", exact: true }).click();
    if (key === "receiptReview") await page.getByRole("button", { name: "Review", exact: true }).click();
  } else if (key === "transaction") {
    await select(8);
    await page.getByRole("button", { name: /^Lunch/ }).click();
  } else if (key === "bill") {
    await select(12);
    await page.getByRole("button", { name: /^Internet\b/ }).click();
    assert.equal(await page.getByRole("textbox", { name: "Payment", exact: true }).inputValue(), "Internet");
    assert.equal(await page.getByRole("textbox", { name: "Amount", exact: true }).inputValue(), "280000");
    await page.getByRole("button", { name: "Save changes", exact: true }).waitFor();
  } else {
    await select(index);
  }
}

async function selectReferenceScreen(page, key) {
  await page.evaluate(({ screen, image }) => {
    state = defaultState();
    if (screen === "inbox" || screen === "receiptReview") {
      state.receipts = [{ id: "parity-sample", createdAt: Date.now(), status: "ready", source: "sample",
        image, amount: 95000, merchant: "Groceries", category: "Other", date: today() }];
      app.selectedReceipt = "parity-sample";
    }
    if (screen === "bill") app.selectedBill = "b1";
    app.screen = screen;
    app.render();
  }, { screen: key, image: referenceReceipt });
  await page.locator("#live").evaluate((live) => Promise.all([...live.querySelectorAll("img")].map((image) => image.decode())));
}

async function renderBoards(browser, rows, size) {
  const page = await browser.newPage({ viewport: { width: 1370, height: 1100 } });
  const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  for (let start = 0; start < rows.length; start += 6) {
    const group = rows.slice(start, start + 6);
    const pairs = group.map(({ title, key, referenceImage, expoImage }) => `
      <section><h2>${escape(title)}</h2><div class="pair">
        <figure><figcaption>Reference</figcaption><img alt="Reference ${key}" src="${pathToFileURL(referenceImage).href}"></figure>
        <figure><figcaption>Expo Web</figcaption><img alt="Expo Web ${key}" src="${pathToFileURL(expoImage).href}"></figure>
      </div></section>`).join("");
    const html = `<!doctype html><meta charset="utf-8"><style>
      html{background:#f6f1e9;color:#1f3529;font:14px system-ui,sans-serif}
      body{margin:16px}h1{font-size:21px;margin:0 0 12px}
      h2{font-size:14px;margin:4px 0 6px}
      main{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
      section{padding:7px;background:#fffbf7;border:1px solid #e8dfd5}
      .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
      figure{margin:0}figcaption{font-size:12px;margin:0 0 3px}
      img{display:block;width:100%;height:auto;border:1px solid #e8dfd5;box-sizing:border-box}
    </style><h1>ZIPPP screen comparison · ${size}</h1><main>${pairs}</main>`;
    const filename = path.join(output, `compare-${size}-${start / 6 + 1}`);
    await writeFile(filename + ".html", html);
    await page.goto(pathToFileURL(filename + ".html").href);
    await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
    await page.screenshot({ path: filename + ".png", fullPage: true });
  }
  await page.close();
}

(async () => {
  await mkdir(output, { recursive: true });
  const server = await serveExport();
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch();
    const context = await browser.newContext({ deviceScaleFactor: 1, locale: "en-US", timezoneId: "Asia/Jakarta", reducedMotion: "reduce" });
    await context.route(/^https?:/, (route) => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
    const html = await context.newPage();
    const expo = await context.newPage();
    expo.on("pageerror", (error) => evidence.push({ error: error.message }));
    await html.clock.install({ time: frozenDate });
    await expo.clock.install({ time: frozenDate });
    for (const [width, height] of [[360, 715], [390, 844]]) {
      const size = `${width}x${height}`;
      await expo.setViewportSize({ width, height });
      await expo.goto(origin + "/rn/demo");
      await expo.getByText("Spent today", { exact: true }).waitFor();
      await html.setViewportSize({ width, height });
      await html.goto(reference);
      await html.addStyleTag({ content: `
        .page{padding:0!important;margin:0;max-width:none}
        .intro,.flowbox,.left,.deskhead,.demo-note,.tinybar,.all,.page>section:not(.workbench){display:none!important}
        .workbench,.workright,.preview-row{display:block!important;margin:0!important;padding:0!important}
        .handset{width:${width}px!important;max-width:none!important;border:0;border-radius:0}
        #live .app-shell{height:${height}px!important;min-height:0!important}
        .app-main{scrollbar-width:none}*{animation:none!important}
      ` });
      const screens = await html.evaluate(() => SCREENS.map((screen) => screen.slice(0, 2)));
      assert.equal(screens.length, 18);
      const rows = [];
      for (const [index, [key, title]] of screens.entries()) {
        await selectReferenceScreen(html, key);
        await selectExpoScreen(expo, origin + "/rn/demo", key, index, height);
        await expo.setViewportSize({ width, height });
        await expo.evaluate(() => document.fonts.ready);
        const referenceImage = path.join(output, `${size}-${key}-reference.png`);
        const expoImage = path.join(output, `${size}-${key}-expo.png`);
        const shell = html.locator("#live .app-shell");
        const bounds = await shell.boundingBox();
        assert.equal(bounds.width, width, key);
        assert.equal(bounds.height, height, key);
        const geometry = await expo.evaluate(() => ({
          width: innerWidth, height: innerHeight, documentWidth: document.documentElement.scrollWidth,
          headings: [...document.querySelectorAll('[role="heading"],h1,h2')].map((element) => element.textContent.trim()),
        }));
        assert.equal(geometry.width, width);
        assert.equal(geometry.height, height);
        await shell.screenshot({ path: referenceImage });
        await expo.screenshot({ path: expoImage });
        rows.push({ key, title, referenceImage, expoImage });
        evidence.push({ key, size, ...geometry });
        console.log(`${size} ${key}`);
      }
      await renderBoards(browser, rows, size);
    }
    await writeFile(path.join(output, "capture.json"), JSON.stringify(evidence, null, 2) + "\n");
    assert.ok(evidence.every((row) => !row.error && row.documentWidth === row.width), "Expo had a rendering error or page overflow");
  } finally {
    await browser?.close();
    server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
