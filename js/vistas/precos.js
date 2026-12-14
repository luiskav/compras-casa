// Vista "Preços" (tabela de preços por produto).
// ATENÇÃO: no original esta vista existe mas não tem separador nem rota — está inacessível.
// Ver tarefa no ROADMAP ("Reativar a vista Preços").
import { S } from "../core/estado.js";
import { CATN, starter } from "../core/catalogo.js";
import { allProds, avg, prodOf } from "../core/produtos.js";
import { $, esc, eur, slug } from "../core/util.js";
import { delProd, putProd } from "../dados/armazenamento.js";
import { toast } from "../ui/folha.js";

export function renderPrices() {
  if (document.activeElement && document.activeElement.closest && document.activeElement.closest("#ptb select")) return;
  const n = slug(S.pq.trim());
  const l = allProds()
    .filter((p) => p.precos.length || S.prods[p.id])
    .filter((p) => !S.pq.trim() || slug(p.nome).includes(n))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt"));
  $("ptb").innerHTML = l.length
    ? l
        .map((p) => {
          const last = p.precos[p.precos.length - 1];
          const kg = last && last.kg ? "/kg" : "";
          const best = {};
          p.precos.forEach((x) => {
            if (x.loja && (!best.v || x.v < best.v)) {
              best.v = x.v;
              best.l = x.loja;
            }
          });
          return `<tr><td><b>${esc(p.nome)}</b></td><td><select data-cat="${esc(p.id)}" aria-label="Categoria de ${esc(p.nome)}">${CATN.map((c) => `<option${c === p.cat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></td><td class="r num">${avg(p) ? eur(avg(p)) + kg : "—"}</td><td class="r"><span class="num">${last ? eur(last.v) + kg : "—"}</span>${last ? `<span class="small" style="display:block">${esc(last.loja)} · ${esc(last.d.split("-").reverse().join("/"))}</span>` : ""}</td><td class="cheap">${best.l ? esc(best.l) + ` <span class="num small">${eur(best.v)}</span>` : "—"}</td><td class="r" style="white-space:nowrap">${p.precos.length ? `<button class="ghost" data-clr="${esc(p.id)}">Limpar preços</button> ` : ""}${S.prods[p.id] && !starter[p.id] ? `<button class="ghost" data-delp="${esc(p.id)}">Apagar</button>` : ""}</td></tr>`;
        })
        .join("")
    : `<tr><td colspan="6" class="empty">Ainda não há preços. Fotografe um recibo depois das compras e os preços aparecem aqui.</td></tr>`;
}

$("pq").addEventListener("input", (e) => {
  S.pq = e.target.value;
  renderPrices();
});
$("ptb").addEventListener("change", (e) => {
  const s = e.target.closest("[data-cat]");
  if (s) {
    const p = prodOf(s.dataset.cat);
    if (p) putProd({ ...p, cat: s.value });
  }
});
$("ptb").addEventListener("click", (e) => {
  const d = e.target.closest("[data-delp]");
  if (d) {
    const old = S.prods[d.dataset.delp];
    if (!old) return;
    delProd(old.id);
    toast(`${old.nome} apagado`, () => putProd(old));
    return;
  }
  const b = e.target.closest("[data-clr]");
  if (!b) return;
  const p = prodOf(b.dataset.clr);
  if (!p) return;
  const old = { ...p };
  putProd({ ...p, precos: [] });
  toast(`Preços de ${p.nome} limpos`, () => putProd(old));
});

// Tabelas com a classe "stack": cada célula recebe data-l com o título da coluna
// (para o CSS as poder mostrar em cartões num ecrã estreito).
new MutationObserver(() => {
  for (const c of document.querySelectorAll(".stack td:not([data-l])")) {
    let i = 0,
      p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest("table").rows[0].cells[i]?.textContent || "";
  }
}).observe(document.body, { childList: true, subtree: true });
