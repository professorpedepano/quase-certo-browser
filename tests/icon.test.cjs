const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

test("ícone PNG tem transparência e 256 × 256 pixels", () => {
  const png = readFileSync(join(__dirname, "../assets/icon.png"));
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.equal(png.readUInt32BE(16), 256);
  assert.equal(png.readUInt32BE(20), 256);
  assert.equal(png[25], 6);
});
test("ICO possui tamanhos de 16 até 256 pixels", () => {
  const ico = readFileSync(join(__dirname, "../assets/icon.ico"));
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 7);
  assert.deepEqual(Array.from({ length: 7 }, (_, i) => ico[6 + i * 16] || 256), [16, 24, 32, 48, 64, 128, 256]);
});
