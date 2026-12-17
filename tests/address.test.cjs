const { test } = require("node:test");
const assert = require("node:assert/strict");
const { addressToUrl, isWebUrl, isSearchEngine } = require("../dist/shared/address.js");

test("converte domínios e URLs", () => {
  assert.equal(addressToUrl("example.com", "google"), "https://example.com/");
  assert.equal(addressToUrl("https://example.com/a", null), "https://example.com/a");
  assert.equal(addressToUrl("localhost:3000", null), "http://localhost:3000/");
});
test("pesquisa pelo mecanismo escolhido", () => {
  assert.equal(addressToUrl("anime novo", "google"), "https://www.google.com/search?q=anime%20novo");
  assert.equal(addressToUrl("teste", "duckduckgo"), "https://duckduckgo.com/?q=teste");
  assert.equal(addressToUrl("teste", "bing"), "https://www.bing.com/search?q=teste");
});
test("bloqueia esquemas privilegiados e credenciais em URLs", () => {
  for (const url of ["file:///etc/passwd", "javascript:alert(1)", "data:text/html,hey", "chrome://settings", "https://user:secret@example.com/"]) {
    assert.equal(isWebUrl(url), false);
    assert.throws(() => addressToUrl(url, "google"));
  }
});
test("exige um mecanismo de busca e entrada válida", () => {
  assert.throws(() => addressToUrl("uma pesquisa", null));
  assert.throws(() => addressToUrl(" ", "google"));
  assert.equal(isSearchEngine("duckduckgo"), true);
  assert.equal(isSearchEngine("desconhecido"), false);
});
