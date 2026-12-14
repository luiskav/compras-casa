// "Pôr ingredientes na lista": junta os ingredientes das receitas da semana (escalados às pessoas
// de cada refeição), compara com o que já está na lista e acrescenta o que falta.
import { S } from "../core/estado.js";
import { CATN } from "../core/catalogo.js";
import { agr, pesOf } from "../core/plano.js";
import { avg, findId, priceTag, prodOf } from "../core/produtos.js";
import { qCompare, scaleQ, sumQ } from "../core/quantidades.js";
import { $, cap, esc } from "../core/util.js";
import { putProd } from "../dados/armazenamento.js";
import { closeSheet, openSheet, toast } from "../ui/folha.js";

/**
 * Ingredientes necessários para o plano: [{ id, nome, cat, q:[quantidades], for:[receitas], desp }].
 * Também devolve os nomes das receitas ignoradas por terem os ingredientes já comprados.
 */
export function ingredientesDoPlano(plan) {
  const g = {};
  const tot = {};
  for (const [k, id] of Object.entries(plan.slots)) if (id !== "fora" && plan.receitas[id]) tot[id] = (tot[id] || 0) + pesOf(k);
  const skip = Object.keys(tot)
    .filter((id) => plan.receitas[id].comprado)
    .map((id) => plan.receitas[id].nome);
  for (const id in tot) {
    const r = plan.receitas[id];
    if (r.comprado) continue;
    const f = tot[id] / (r.doses || agr());
    for (const i of r.ingredientes) {
      const pid = findId(i.produto);
      const o = g[pid] || (g[pid] = { id: pid, nome: i.produto, cat: i.cat, q: [], for: [], desp: true });
      if (i.qtd) o.q.push(scaleQ(i.qtd, f));
      if (!o.for.includes(r.nome)) o.for.push(r.nome);
      if (!i.despensa) o.desp = false;
    }
  }
  const l = Object.values(g).sort(
    (a, b) => a.desp - b.desp || CATN.indexOf(a.cat) - CATN.indexOf(b.cat) || a.nome.localeCompare(b.nome, "pt"),
  );
  return { lista: l, ignoradas: skip };
}

$("planList").onclick = () => {
  const { lista: l, ignoradas: skip } = ingredientesDoPlano(S.plan);
  if (!l.length) {
    toast(skip.length ? "Os ingredientes das receitas desta semana já foram comprados." : "Ainda não há receitas no plano desta semana.");
    return;
  }
  openSheet(`<div class="sh"><h3>Ingredientes da semana</h3><button class="ghost" data-close>Fechar</button></div>
  <p class="small">Comparo com as quantidades que já estão na lista. Desmarque o que já tem em casa; os básicos de despensa vêm desmarcados.</p>${skip.length ? `<p class="small" style="color:var(--blue);font-weight:500">Não entram, porque os ingredientes já foram comprados: ${esc(skip.join(", "))}.</p>` : ""}
  ${l
    .map((o, n) => {
      const p = prodOf(o.id),
        inl = p && p.lista,
        need = sumQ(o.q);
      const c = inl ? qCompare(o.q, p.qtd) : null;
      o.cmp = c;
      const on = !o.desp && (!inl || c.state === "falta" || c.state === "semqtd");
      const note = !inl
        ? ""
        : c.state === "chega"
          ? `Já na lista: ${p.qtd} — chega`
          : c.state === "falta"
            ? `Na lista: ${p.qtd} · faltam ${c.falta} → passa a ${need}`
            : c.state === "semqtd"
              ? "Já na lista, sem quantidade → fica " + need
              : `Na lista: ${p.qtd} — confirme se chega`;
      const para = o.for.length > 3 ? o.for.slice(0, 3).join(", ") + ` e mais ${o.for.length - 3}` : o.for.join(", ");
      return `<label class="lrow"><input type="checkbox" data-li="${n}" ${on ? "checked" : ""}><span><b>${esc(o.nome)}</b> <span class="num small">${esc(need)}</span>${note ? `<span class="for" style="color:${c.state === "falta" ? "var(--over)" : "var(--blue)"};font-weight:500">${esc(note)}</span>` : ""}<span class="for">${esc(para)}</span></span><span class="num small">${p && avg(p) ? esc(priceTag(p)) : ""}</span></label>`;
    })
    .join("")}
  <div class="acts" style="margin-top:16px"><button class="btn y" id="lGo">Adicionar à lista</button></div>`);
  $("lGo").onclick = async () => {
    const sel = l.filter((o, n) => $("sheet").querySelector(`[data-li="${n}"]`).checked);
    await Promise.all(
      sel.map((o) => {
        const p = prodOf(o.id) || { id: o.id, nome: cap(o.nome), cat: o.cat, precos: [], lista: false, apanhado: false, u: 0, qtd: "" };
        // se não deu para comparar, junta as quantidades em vez de substituir
        const keep = p.lista && o.cmp && o.cmp.state === "incerto" && p.qtd;
        return putProd({
          ...p,
          lista: true,
          apanhado: false,
          u: Date.now(),
          qtd: keep ? (p.qtd + " + " + sumQ(o.q)).slice(0, 60) : sumQ(o.q),
        });
      }),
    );
    closeSheet();
    toast(`${sel.length} produtos adicionados à lista`);
    location.hash = "lista";
  };
};
