// Browser tests run offline against the same dialog and sample data as the demo.
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const {pathToFileURL} = require("node:url");

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined});
  try {
    const page = await browser.newPage({viewport: {width: 930, height: 880}, colorScheme: "light"});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", e => errors.push(e));
    await page.route(/^https?:/, route => {
      errors.push("Unexpected network access");
      return route.abort();
    });
    const $ = selector => page.locator(selector);
    const click = selector => $(selector).click();
    const rows = $(".item label");
    const search = $("input[type=search]");
    await page.goto(pathToFileURL(path.resolve(__dirname, "../demo/index.html")).href);
    await rows.first().waitFor();
    assert.equal(await rows.count(), 9);
    assert.equal(await $(".item input:disabled").count(), 2);
    await rows.nth(1).click();
    await rows.nth(3).click({modifiers: ["Shift"]});
    assert.equal(await $("#badge").innerText(), "3");
    await page.mouse.move(0, 0);
    if (process.env.CAPTURE) await page.screenshot({path: process.env.CAPTURE});
    await search.fill("coffee");
    assert.match(await $("#selection").innerText(), /3 outside/);
    await click("#delete");
    assert.equal(await $(".review").count(), 3);
    await page.keyboard.press("Escape");
    assert.equal(await rows.count(), 1);
    await click("[data-group=selected]");
    await $(".item button").first().click();
    assert.equal(await rows.count(), 2);
    await click("#archive");
    await click("#confirm");
    await $("#undo").waitFor();
    assert.match(await $("#notice").innerText(), /Archived 2 of 2/);
    await click("#undo");
    await click("#confirm");
    await rows.first().waitFor();
    assert.equal(await rows.count(), 9);
    assert.match(await $("#notice").innerText(), /Restored 2 of 2/);

    await click("#loadAll");
    await $("#paging").waitFor({state: "hidden"});
    assert.equal(await rows.count(), 18);
    await click("[data-group=repeated]");
    assert.equal(await rows.count(), 6);
    await $("#age").selectOption("90");
    assert.equal(await rows.count(), 1);
    await click("#all");
    await click("#delete");
    await click("#confirm");
    await $("#filters").waitFor();
    assert.equal(await rows.count(), 0);
    await click(".empty button");
    assert.equal(await rows.count(), 17);
    await click("#all");
    await click("#delete");
    assert.equal(await $("#confirm").isDisabled(), true);
    await $("#safety input").fill("DELETE");
    assert.equal(await $("#confirm").isDisabled(), false);
    await click("#confirm");
    await click("#stop");
    await $("#filters").waitFor();
    assert.match(await $("#notice").innerText(), /Stopped/);
    assert.equal(await rows.count(), 16);
    await click("#theme");
    await page.setViewportSize({width: 375, height: 720});
    assert.ok(await $("dialog.dark").isVisible());
    assert.ok(await $("dialog").evaluate(el => el.scrollWidth <= el.clientWidth));
    await click("#close");
    assert.equal(await $("dialog").count(), 0);

    // Simulate a dropped response and a title containing markup.
    await page.addInitScript(() => {
      let mock;
      Object.defineProperty(window, "BulkDemo", {
        get: () => mock,
        set(value) {
          const original = value.fetch;
          window.writes = 0;
          mock = {...value, async fetch(path, options) {
            if (options.method === "PATCH") {
              window.writes++;
              throw Error("network interrupted");
            }
            const response = await original(path, options);
            const data = await response.json();
            if (data.items) data.items[1].title = "<img src=x>";
            return {ok: true, json: async () => data};
          }};
        }
      });
    });
    await page.reload();
    assert.equal(await $(".item .title").nth(1).innerText(), "<img src=x>");
    assert.equal(await $(".item img").count(), 0);
    await click("#all");
    await click("#delete");
    await click("#confirm");
    await $("#filters").waitFor();
    assert.equal(await page.evaluate(() => window.writes), 1);
    assert.match(await $("#notice").innerText(), /unverified/);
    assert.equal(await $(".item input:disabled").count(), 3);
    assert.equal(await $(".item button:disabled").count(), 1);
    assert.deepEqual(errors, []);
    console.log("Browser checks passed (offline demo, batch controls and interrupted requests).");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
