import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { S } from "../js/core/estado.js";
import { budget, cleanCompra, monthItems, total } from "../js/core/compras.js";
import { avg, cleanProd, findId, priceTag } from "../js/core/produtos.js";
import { cleanPlan, cleanRec, freeSlots, tipoOf } from "../js/core/plano.js";

beforeEach(() => {
  S.compras = [];
  S.prods = {};
  S.orc = { base: 40000, meses: {}, agregado: 4, refeicoes: 14 };
  S.plan = { slots: {}, receitas: {}, pessoas: {} };
  S.wk = "2026-12-21";
});

test("cleanCompra rejeita dados inválidos", () => {
  assert.equal(cleanCompra("a", { data: "14/12/2026", valor: 100 }), null);
  assert.equal(cleanCompra("a", { data: "2026-12-14", valor: -5 }), null);
  const c = cleanCompra("a", { data: "2026-12-14", valor: "530.4", loja: "Lidl" });
  assert.equal(c.valor, 530);
  assert.deepEqual(c.itens, []);
});

test("orçamento: valor do mês ou valor base; totais por mês", () => {
  S.orc.meses = { "2026-11": 35000 };
  assert.equal(budget("2026-11"), 35000);
  assert.equal(budget("2026-12"), 40000);
  S.compras = [
    { id: "1", data: "2026-12-01", valor: 1000, criado: 1 },
    { id: "2", data: "2026-12-10", valor: 2500, criado: 2 },
    { id: "3", data: "2026-11-30", valor: 999, criado: 3 },
  ];
  assert.equal(total("2026-12"), 3500);
  assert.deepEqual(
    monthItems("2026-12").map((c) => c.id),
    ["2", "1"],
  );
});

test("produtos: validação, id por nome e preço médio", () => {
  const p = cleanProd("leite", { nome: "leite", cat: "Inventada", precos: [{ v: 89 }, { v: 0 }, { v: 99, kg: true }] });
  assert.equal(p.nome, "Leite");
  assert.equal(p.cat, "Outros");
  assert.equal(p.precos.length, 2);
  assert.equal(avg(p), 94);
  assert.match(priceTag(p), /0,94\s€\/kg/);
  assert.equal(findId("Ovo"), "ovos"); // produto de partida "Ovos"
  assert.equal(findId("Kiwi"), "kiwi"); // produto novo
});

test("plano: receitas e plano inválidos são limpos", () => {
  assert.equal(cleanRec({}), null);
  const r = cleanRec({ nome: "Arroz de pato", tipo: "pato", ingredientes: [{ produto: "arroz", qtd: "300 g" }, {}] });
  assert.equal(r.tipo, "");
  assert.equal(r.ingredientes.length, 1);
  assert.equal(r.ingredientes[0].produto, "Arroz");
  const p = cleanPlan({
    slots: { "2026-12-21|a": "r1", "2026-12-21|j": "fora", lixo: "r1", "2026-12-22|a": "naoexiste" },
    receitas: { r1: { nome: "Sopa" } },
    pessoas: { "2026-12-21|a": 2, "2026-12-21|j": 99 },
  });
  assert.deepEqual(Object.keys(p.slots).sort(), ["2026-12-21|a", "2026-12-21|j"]);
  assert.deepEqual(p.pessoas, { "2026-12-21|a": 2 });
});

test("plano: refeições livres e tipo adivinhado", () => {
  assert.equal(freeSlots().length, 14);
  S.plan.slots["2026-12-21|a"] = "fora";
  assert.equal(freeSlots().length, 13);
  const rec = (nome, ings = []) => cleanRec({ nome, ingredientes: ings.map((produto) => ({ produto })) });
  assert.equal(tipoOf(rec("Bacalhau à Brás")), "bacalhau");
  assert.equal(tipoOf(rec("Arroz no forno", ["Frango"])), "frango");
  assert.equal(tipoOf(rec("Salada de grão")), "leguminosas");
  assert.equal(tipoOf(rec("Salada fresca", ["Alface"])), "vegetariano");
});
