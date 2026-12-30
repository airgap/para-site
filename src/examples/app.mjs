import numeric from "gunjump-kernel";
numeric.memory.grow(1);
const data = new Float64Array(numeric.memory.buffer, Number(numeric.__heap_base), 4);
data.set([1, 2, 3, 4]);
console.log(numeric.energy(data.byteOffset, data.length));
