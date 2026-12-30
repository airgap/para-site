import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const cwd = process.env.GUNJUMP_ROOT;
const compiler = process.env.PARABUN;
assert.ok(cwd && compiler, "Set GUNJUMP_ROOT to the ParaBun checkout and PARABUN to its compiler binary");
const tmp = mkdtempSync(join(tmpdir(), "gunjump-guide-"));
const source = resolve("src/examples/energy.pts");
const app = resolve("src/examples/app.pts");

try {
  for (const emit of ["wasm", "shared", "cpp", "object", "exe"]) {
    const args = emit === "exe" ? [app, "--kernel", source] : [source, "--emit", emit];
    execFileSync(compiler, ["run", "gunjump", ...args, "--buffer", "energy.values", "-o", join(tmp, emit)], { cwd, stdio: "inherit" });
  }
  const { instance } = await WebAssembly.instantiate(readFileSync(join(tmp, "wasm")));
  const { memory, __heap_base, energy } = instance.exports;
  memory.grow(1);
  const data = new Float64Array(memory.buffer, Number(__heap_base), 4);
  data.set([1, 2, 3, 4]);
  assert.equal(energy(data.byteOffset, data.length), 30);
  assert.equal(execFileSync(join(tmp, "exe"), { encoding: "utf8" }).trim(), String(energy(data.byteOffset, data.length)));
  execFileSync("python3", ["-c", `
from ctypes import CDLL, POINTER, c_double, c_uint
fn = CDLL("./shared").energy
fn.argtypes = [POINTER(c_double), c_uint]
fn.restype = c_double
for values in ([1, 2, 3, 4], [-0.5, 4, 10, 0, 3]):
    assert fn((c_double * len(values))(*values), len(values)) == sum(x*x for x in values)
`], {cwd: tmp});
  console.log("Gunjump built all five outputs. Native, Wasm and embedded results agree.");
} finally {
  rmSync(tmp, { recursive: true });
}
