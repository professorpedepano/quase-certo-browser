const { test } = require("node:test");
const assert = require("node:assert/strict");
const { normalizeHex, hexToHSV, hsvToHex, accessibleAccent } = require("../dist/shared/theme.js");
const { reorderTabs } = require("../dist/shared/tabs.js");

test("cores hexadecimais aceitas e normalizadas", () => {
  assert.equal(normalizeHex("#abC"), "#AABBCC");
  assert.equal(normalizeHex("ff4400"), "#FF4400");
  assert.equal(normalizeHex("#123456"), "#123456");
  for (const invalid of ["#GG00FF", "red", "#1234", "", null]) assert.equal(normalizeHex(invalid), null);
});
test("círculo HSV converte cores com precisão", () => {
  for (const color of ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#A7A9AE", "#AB43EF"]) {
    assert.equal(hsvToHex(hexToHSV(color)), color);
  }
  assert.equal(hsvToHex({ h: 180, s: 1, v: 1 }), "#00FFFF");
  assert.notEqual(accessibleAccent("#000000").accent, "#000000");
});
test("abas podem ser movidas sem modificar a origem", () => {
  const tabs = ["a", "b", "c", "d"].map(id => ({ id }));
  assert.deepEqual(reorderTabs(tabs, "a", "c", "after").map(t => t.id), ["b", "c", "a", "d"]);
  assert.deepEqual(reorderTabs(tabs, "d", "b", "before").map(t => t.id), ["a", "d", "b", "c"]);
  assert.deepEqual(tabs.map(t => t.id), ["a", "b", "c", "d"]);
  assert.equal(reorderTabs(tabs, "unknown", "b", "before"), tabs);
  assert.equal(reorderTabs(tabs, "a", "a", "before"), tabs);
});
