import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { after, test } from "node:test";
import { parabunPreprocess } from "@lyku/para-preprocess";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { chromium } from "playwright";
import { compile, preprocess } from "svelte/compiler";
import { preview } from "vite";
import { unstable_dev } from "wrangler";
import WebSocket from "ws";

const compiler = process.env.PARABUN ?? "parabun";
const examples = "src/content/docs/docs/examples";
const read = file => readFileSync(file, "utf8");
const root = mkdtempSync(resolve(".doc-test-"));
after(() => rmSync(root, { recursive: true }));
const blocks = file => [...read(file).matchAll(/^\x60{3}(\w+)\n([\s\S]*?)^\x60{3}$/gm)]
  .map(([, lang, code]) => ({ lang, code }));
const sources = Object.fromEntries(readdirSync(examples).filter(name => name.endsWith(".mdx"))
  .map(name => [name.slice(0, -4), blocks(join(examples, name))]));
function run(program, args, cwd = root) {
  return execFileSync(program, args, { cwd, encoding: "utf8", timeout: 60000, stdio: "pipe" }).trim();
}

test("score.pts produces the documented output on ParaBun and Node", () => {
  const file = resolve("src/examples/score.pts");
  const [{ code }] = blocks("src/content/docs/docs/quickstart.mdx").filter(b => b.lang === "text");
  assert.equal(run(compiler, [file]), code.trim());
  run(compiler, ["build", file, "--target", "node", "--outfile", "score.mjs"]);
  assert.equal(run(process.execPath, ["score.mjs"]), code.trim());
});

test("Gunjump browser module and the published Para compiler agree on typed buffers", async () => {
  run(compiler, ["build", resolve("src/examples/energy.pts"), "--target", "browser", "--outfile", "energy.mjs"]);
  const js = await import(join(root, "energy.mjs"));
  run(resolve("node_modules/.bin/gunjump"), [resolve("src/examples/energy.ts"), "-o", "standalone.mjs"]);
  const standalone = await import(join(root, "standalone.mjs"));
  const { instance } = await WebAssembly.instantiate(readFileSync("public/gunjump/energy.wasm"));
  const { memory, energy, __heap_base } = instance.exports;
  memory.grow(1);
  for (const input of [[], [1,2,3,4], [-1.5, 0, 7], Array.from({ length: 1024 }, (_, i) => i / 2)]) {
    const values = new Float64Array(memory.buffer, Number(__heap_base) + 8, input.length);
    values.set(input);
    const expected = input.reduce((total, x) => total + x * x, 0);
    assert.equal(js.energy(values), expected);
    assert.equal(standalone.energy(values), expected);
    assert.equal(energy(values.byteOffset, values.length), expected);
  }
});

test("every JS and Para fence in the worked examples compiles, including hardware source", () => {
  for (const [page, snippets] of Object.entries(sources)) {
    for (const [i, { lang, code }] of snippets.entries()) {
      if (lang === "json") JSON.parse(code);
      if (!["ts","js","pjs","pts","parabun"].includes(lang)) continue;
      const file = page + i + "." + (lang === "parabun" ? "pts" : lang);
      writeFileSync(join(root, file), code);
      // These include multi-file excerpts, devices and models. Only compile them here.
      run(compiler, ["build", file, "--target", "bun", "--external", "*", "--outfile", file + ".js"]);
    }
  }
});

test("the runtime index lists importable built-ins", () => {
  const index = read("public/runtime/index.html");
  const names = [...index.matchAll(/class="mod-pill[^"]*"[^>]*>(para(?:bun)?:\w+)<\/a>/g)].map(m => m[1]);
  assert.ok(names.includes("parabun:gpu") && names.includes("para:signals"));
  run(compiler, ["-e", names.map(name => "await import(" + JSON.stringify(name) + ");").join("\n")]);
});

test("the published counter and the workspace dashboard compile as Svelte components", async () => {
  const src = process.env.PARA_SOURCE;
  assert.ok(src, "Set PARA_SOURCE to the Para checkout used for the dashboard");
  const entry = resolve(src, "packages/para-preprocess/src/index.ts");
  run("bun", ["build", entry, "--target", "node", "--external", "vite", "--outfile", "preprocess.mjs"]);
  const workspace = await import(join(root, "preprocess.mjs"));
  const dashboard = sources["live-dashboard"].find(block => block.lang === "pui").code;
  const extracted = workspace.extractServerSources(dashboard.split('<script lang="ts">')[1].split("</script>")[0]);
  assert.deepEqual(extracted.diagnostics, []);
  assert.deepEqual(extracted.sources.map(s => s.params), [["meId"]]);
  assert.match(extracted.serverModule, /db\.server\.js.*aggregateStats/);
  for (const [page, transform] of [
    [blocks("src/content/docs/docs/pui.md"), parabunPreprocess],
    [sources["live-dashboard"], workspace.parabunPreprocess],
  ]) {
    const [{ code }] = page.filter(block => block.lang === "pui");
    const filename = "+page.pui";
    const result = await preprocess(code, [transform({ runtime: "svelte" }), vitePreprocess({ script: true })], { filename });
    const { js } = compile(result.code, { filename });
    assert.ok(js.code.length > 0);
    assert.doesNotMatch(js.code, /db\.server|aggregateStats/);
  }
});

test("the Parquet filters and SIMD pipeline process real input", () => {
  for (const page of ["parquet-etl", "streaming-etl"]) {
    const { code, lang } = sources[page][0];
    const file = page + "." + lang;
    writeFileSync(join(root, file), code);
    const output = run(compiler, [file]);
    if (page === "parquet-etl") {
      assert.equal(output, "50000 10000 10000");
      assert.equal(readFileSync(join(root, "events.parquet")).subarray(0, 4).toString(), "PAR1");
    } else {
      const [, fast, slow] = output.match(/SIMD pipeline: (\d+) .*?\nNaive .*?: (\d+) /);
      assert.ok(Math.abs(fast - slow) < Number(slow) * 0.0001, output);
    }
  }
});

function project(page, names, variant = 0) {
  const cwd = join(root, page + variant);
  mkdirSync(join(cwd, "src"), { recursive: true });
  const snippets = sources[page];
  const files = snippets.filter(b => ["html", "pts", "pjs", "jsonc"].includes(b.lang));
  for (const [name, index] of Object.entries(names)) writeFileSync(join(cwd, name), files[index].code);
  const manifest = JSON.parse(snippets.filter(b => b.lang === "json")[variant].code);
  writeFileSync(join(cwd, "package.json"), JSON.stringify(manifest));
  for (const [name, version] of Object.entries(manifest.dependencies)) {
    assert.equal(JSON.parse(read("package.json")).devDependencies[name], version);
  }
  const [build, vite] = manifest.scripts.build.split(" && ");
  const [program, ...args] = build.split(" ");
  assert.equal(program, "parabun");
  run(compiler, args, cwd);
  if (vite) {
    assert.equal(vite, "vite build");
    run(resolve("node_modules/.bin/vite"), ["build"], cwd);
  }
  return cwd;
}

test("the frontend guide builds with Vite and updates the DOM", async t => {
  const dir = project("frontend", { "index.html": 0, "src/main.pjs": 1 });
  const server = await preview({ root: dir, preview: { host: "127.0.0.1", port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(server.resolvedUrls.local[0]);
  await page.fill("#new", "A <test>");
  await page.click("#add");
  assert.equal(await page.textContent("#list span"), "A <test>");
  assert.equal(await page.textContent("#count"), "1 open");
  await page.click("#list input");
  await page.locator("#toast").waitFor();
  await page.selectOption("#filter", "open");
  assert.equal(await page.locator("li").count(), 0);
});

for (const [variant, lang] of ["pts","pjs"].entries()) {
  test("the Node " + lang + " server echoes messages and reports live counts", { timeout: 20000 }, async t => {
    const cwd = project("backend", { ["src/server." + lang]: variant }, variant);
    const child = spawn(process.execPath, ["dist/server.js"], { cwd, env: { ...process.env, PORT: "0" }, stdio: ["ignore","pipe","inherit"] });
    t.after(() => child.kill());
    const lines = createInterface({ input: child.stdout });
    const [address] = await once(lines, "line", { signal: AbortSignal.timeout(7000) });
    const port = address.match(/port: (\d+)/)[1];
    const socket = new WebSocket("ws://127.0.0.1:" + port + "/ws");
    t.after(() => socket.terminate());
    await once(socket, "open");
    socket.send("ping");
    const [data] = await once(socket, "message");
    assert.equal(data.toString(), "ping");
    const res = await fetch("http://127.0.0.1:" + port + "/stats");
    const stream = res.body.getReader();
    const { value } = await stream.read();
    await stream.cancel();
    assert.deepEqual(JSON.parse(new TextDecoder().decode(value).slice(6)), { active: 1, messages: 1 });
  });
}

test("the local Worker allows 100 requests and refuses the 101st", { timeout: 40000 }, async t => {
  const dir = project("edge", { "src/limiter.pjs": 0, "src/index.pjs": 1, "wrangler.jsonc": 2 });
  const worker = await unstable_dev(join(dir, "dist/index.js"), {
    local: true, config: join(dir, "wrangler.jsonc"), persist: false,
    experimental: { disableExperimentalWarning: true, watch: false },
  });
  t.after(() => worker.stop());
  for (let i = 1; i <= 101; i++) {
    const res = await worker.fetch("/", { headers: { "cf-connecting-ip": "192.0.2.1" } });
    assert.equal(res.status, i <= 100 ? 200 : 429);
    assert.equal(res.headers.get("cache-control"), "no-store");
    if (i <= 100) assert.equal((await res.json()).remaining, 100-i);
    else assert.equal(res.headers.get("Retry-After"), "60");
  }
});
