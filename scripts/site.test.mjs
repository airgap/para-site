import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { chromium } from "playwright";
import { preview } from "vite";

function records(file) {
  const [header, ...rows] = readFileSync("public/benchmarks/" + file, "utf8").trim().split("\n");
  const keys = header.split(",");
  return rows.map(row => {
    const values = row.split(",");
    assert.equal(keys.length, values.length);
    return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
  });
}

const matches = records("rotor-mortis.csv");
const sum = (rows, field) => rows.reduce((n, row) => n + Number(row[field]), 0);
const mean = rows => (sum(rows, "sim_total") / sum(rows, "sim_n")).toFixed(1);

test("case study totals match the per-match timings and display samples", () => {
  const text = readFileSync("src/content/docs/docs/rotor-mortis.mdx", "utf8");
  for (const [run, total] of [["comparison", 65], ["renderer", 71], ["sampled", 93]]) {
    const rows = matches.filter(r => r.device === "mobile" && r.run === run);
    assert.equal(rows.length, 42);
    assert.equal(sum(rows, "frames_late"), total);
  }
  for (const device of ["desktop", "mobile"]) {
    const rows = matches.filter(r => r.run === "comparison" && r.device === device);
    const times = ["gunjump", "v8", "gd"].map(engine => {
      const group = rows.filter(r => r.engine === engine);
      assert.equal(group.length, 14);
      assert.equal(sum(group, "sim_n"), 27434);
      return mean(group);
    });
    for (const value of times) assert.ok(text.includes(value + " µs"));
    assert.ok(text.includes(Math.round(100 * (1 - times[0]/times[1])) + "%"));
  }
  const display = records("dex-presentation.csv");
  assert.equal(display.length, 42);
  assert.equal(sum(display, "sampled"), 80654);
  assert.equal(sum(display, "late"), 0);
});

test("all local pages linked from the public guides exist in the build", () => {
  for (const path of globSync("dist/**/*.html")) {
    const html = readFileSync(path, "utf8");
    assert.doesNotMatch(html, /\| ---/);
    for (const [, url] of html.matchAll(/href="(\/[^"?#]*)/g)) {
      const file = join("dist", url);
      assert.ok(existsSync(url.endsWith("/") ? join(file, "index.html") : file), path + " → " + url);
    }
  }
});

test("visitors can run Gunjump, compare both devices and use the playground", { timeout: 60000 }, async t => {
  const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const width of [390, 1360]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce", colorScheme: width === 390 ? "dark" : "light" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(8000);
    const base = server.resolvedUrls.local[0];
    await page.route("**/*", route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    for (const route of ["", "runtime/", "lang/", "libs/", "docs/quickstart/", "gunjump/", "docs/rotor-mortis/", "playground/"]) {
      await page.goto(base + route);
      if (route === "") {
        assert.equal(await page.getByRole("link", { name: /Gunjump/ }).getAttribute("href"), "/gunjump/");
        await page.locator('.transpile-menu button').filter({ hasText: "signals" }).click();
        assert.match(await page.locator(".transpile-source-code").innerText(), /signal/);
      }
      if (route === "gunjump/") {
        await page.getByRole("heading", { name: "Gunjump compiler preview", level: 1 }).waitFor();
        await page.getByRole("link", {name: "Gunjump 0.1.0 package"}).waitFor();
        await page.locator("#sum", {hasText: /^30$/}).waitFor();
        await page.getByLabel("Sample 1").press("ArrowRight");
        assert.equal(await page.locator("#sum").innerText(), "33");
        await page.getByRole("button", {name:"Reset", exact:true}).click();
        assert.equal(await page.locator("#sum").innerText(), "30");
      }
      if (route === "docs/rotor-mortis/") {
        for (const device of ["desktop", "mobile"]) {
          await page.locator('label[for="' + device + '"]').click();
          const table = page.locator(".timings table." + device);
          assert.equal(await table.isVisible(), true);
          await table.getByRole("columnheader", { name: "Gunjump" }).waitFor();
          assert.equal(await table.locator("tbody tr").count(), 7);
          const arena = matches.filter(r => r.device === device && r.stage === "dynamo" && r.run === "comparison" && r.engine === "gunjump");
          assert.equal(await table.locator("tr").filter({ hasText: "Dynamo" }).locator(".gunjump").innerText(), mean(arena));
        }
      }
      if (route === "playground/") {
        await page.locator("#pg-sample").selectOption("pure");
        await page.locator("#pg-output .cm-content").filter({ hasText: "function" }).waitFor();
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, route);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
});
