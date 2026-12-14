import { test } from "node:test";
import assert from "node:assert/strict";
import { qCompare, scaleQ, stepQ, sumQ } from "../js/core/quantidades.js";

test("stepQ usa passos conforme a unidade", () => {
  assert.equal(stepQ("6", 1), "7");
  assert.equal(stepQ("500 g", 1), "600 g");
  assert.equal(stepQ("250 g", -1), "200 g");
  assert.equal(stepQ("1 kg", 1), "1,5 kg");
  assert.equal(stepQ("", 1), "1");
  assert.equal(stepQ("pacote", 1), "1 pacote");
  assert.equal(stepQ("1", -1), "1"); // não desce a zero
});

test("scaleQ arredonda conforme a unidade", () => {
  assert.equal(scaleQ("400 g", 1.5), "600 g");
  assert.equal(scaleQ("1 kg", 0.5), "0,5 kg");
  assert.equal(scaleQ("3 ovos", 0.5), "2 ovos");
  assert.equal(scaleQ("q.b.", 2), "q.b.");
  assert.equal(scaleQ("200 g", 1), "200 g");
});

test("sumQ soma por unidade e converte", () => {
  assert.equal(sumQ(["400 g", "700 g"]), "1,1 kg");
  assert.equal(sumQ(["50 cl", "0,5 l"]), "1 l");
  assert.equal(sumQ(["2", "1 un"]), "3");
  assert.equal(sumQ(["200 g", "q.b."]), "200 g + q.b.");
});

test("qCompare diz se o que está na lista chega", () => {
  assert.deepEqual(qCompare(["500 g"], ""), { state: "semqtd" });
  assert.deepEqual(qCompare(["500 g"], "1 kg"), { state: "chega" });
  assert.deepEqual(qCompare(["800 g"], "500 g"), { state: "falta", falta: "300 g" });
  assert.deepEqual(qCompare(["2 latas"], "500 g"), { state: "incerto" });
  assert.deepEqual(qCompare(["q.b."], "1"), { state: "incerto" });
});
