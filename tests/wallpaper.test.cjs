const { test } = require("node:test");
const assert = require("node:assert/strict");
const { wallpaperMime } = require("../dist/shared/wallpaper.js");

test("detecta os formatos de imagem aceitos", () => {
  assert.equal(wallpaperMime(Buffer.from([137,80,78,71,13,10,26,10])), "image/png");
  assert.equal(wallpaperMime(Buffer.from([255,216,255])), "image/jpeg");
  assert.equal(wallpaperMime(Buffer.from("RIFF0000WEBP")), "image/webp");
});
test("rejeita SVG, HTML e formatos desconhecidos", () => {
  assert.equal(wallpaperMime(Buffer.from("<svg onload='alert(1)'>")), null);
  assert.equal(wallpaperMime(Buffer.from("<html>")), null);
  assert.equal(wallpaperMime(Buffer.from("GIF89a")), null);
});
