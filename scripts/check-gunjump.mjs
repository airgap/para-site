import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const workspace = process.env.GUNJUMP_ROOT;
const compiler = process.env.PARABUN;
const packaged = process.argv.includes("--package");
const cli = resolve("node_modules/.bin/gunjump");
assert.ok(compiler && (packaged || workspace), "Set GUNJUMP_ROOT to the ParaBun checkout and PARABUN to its compiler binary");

for (const mode of ["standalone", "para"]) {
  const tmp = mkdtempSync(join(tmpdir(), "gunjump-guide-"));
  const para = mode === "para";
  const source = resolve(para ? "src/examples/energy.pts" : "src/examples/energy.ts");
  const app = resolve(para ? "src/examples/app.pts" : "src/examples/app.mjs");
  const useWorkspace = para && !packaged;
  try {
    for (const emit of ["wasm", "shared", "cpp", "object", "js", "exe"]) {
      const args = emit === "js" || emit === "exe" ? [app, "--kernel", source] : [source];
      if (useWorkspace) args.unshift("run", "gunjump");
      args.push("--emit", emit, "--buffer", "energy.values", "-o", join(tmp, emit));
      execFileSync(useWorkspace ? compiler : cli, args, { cwd: useWorkspace ? workspace : tmp, stdio: "inherit" });
    }
    const { instance } = await WebAssembly.instantiate(readFileSync(join(tmp, "wasm")));
    const { memory, __heap_base, energy } = instance.exports;
    memory.grow(1);
    const data = new Float64Array(memory.buffer, Number(__heap_base), 4);
    data.set([1, 2, 3, 4]);
    const expected = data.reduce((sum, x) => sum + x * x, 0);
    assert.equal(energy(data.byteOffset, data.length), expected);
    assert.equal(execFileSync(join(tmp, "exe"), { encoding: "utf8" }).trim(), String(expected));
    assert.equal(execFileSync(para ? compiler : process.execPath, [join(tmp, "js")], { encoding: "utf8" }).trim(), String(expected));
    execFileSync("python3", ["-c", `
from ctypes import CDLL, POINTER, c_double, c_uint
fn = CDLL("./shared").energy
fn.argtypes = [POINTER(c_double), c_uint]
fn.restype = c_double
for values in ([1, 2, 3, 4], [-0.5, 4, 10, 0, 3]):
    assert fn((c_double * len(values))(*values), len(values)) == sum(x*x for x in values)
`], { cwd: tmp });
    console.log("Gunjump " + mode + " built all six outputs. Native, Wasm, JS and embedded results agree.");
  } finally {
    rmSync(tmp, { recursive: true });
  }
}
