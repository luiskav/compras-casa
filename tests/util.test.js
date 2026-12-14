import { test } from "node:test";
import assert from "node:assert/strict";
import { addD, cap, esc, eur, monday, parseEur, shiftYm, slug } from "../js/core/util.js";

test("parseEur lê valores em formato português", () => {
  assert.equal(parseEur("54,30"), 5430);
  assert.equal(parseEur("1.234,56 €"), 123456);
  assert.equal(parseEur("12.5"), 1250);
  assert.equal(parseEur("0"), null);
  assert.equal(parseEur("abc"), null);
});

test("eur formata cêntimos", () => {
  assert.match(eur(1234), /12,34\s€/);
  assert.match(eur(0), /0,00\s€/);
});

test("slug tira acentos e espaços", () => {
  assert.equal(slug("Pão de forma"), "pao-de-forma");
  assert.equal(slug("Lacticínios & Ovos"), "lacticinios-ovos");
  assert.equal(slug("!!!"), "x");
});

test("cap e esc", () => {
  assert.equal(cap("  leite "), "Leite");
  assert.equal(cap(""), "");
  assert.equal(esc('<a href="x">'), "&lt;a href=&quot;x&quot;&gt;");
});

test("datas: shiftYm, addD e monday", () => {
  assert.equal(shiftYm("2026-12", 1), "2027-01");
  assert.equal(shiftYm("2026-01", -1), "2025-12");
  assert.equal(addD("2026-12-31", 1), "2027-01-01");
  assert.equal(monday("2026-12-17"), "2026-12-14"); // quinta -> segunda
  assert.equal(monday("2026-12-20"), "2026-12-14"); // domingo -> segunda anterior
});
