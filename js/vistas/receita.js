// HTML de uma receita (ingredientes escalados para n pessoas e passos).
import { pesTxt } from "../core/plano.js";
import { scaleQ } from "../core/quantidades.js";
import { esc } from "../core/util.js";

export function recHtml(r, n) {
  const f = n && r.doses ? n / r.doses : 1;
  const info = n
    ? "Quantidades para " + pesTxt(n) + (r.doses && r.doses !== n ? ` (receita original para ${r.doses})` : "")
    : r.doses
      ? pesTxt(r.doses)
      : "";
  return `<p class="small">${r.tempo ? r.tempo + " minutos · " : ""}${info}</p><h4 style="margin:14px 0 0">Ingredientes</h4><ul class="ing">${r.ingredientes
    .map(
      (i) =>
        `<li><span>${esc(i.produto)}${i.despensa ? ` <span class="small">(despensa)</span>` : ""}</span><span class="num">${esc(scaleQ(i.qtd, f))}</span></li>`,
    )
    .join("")}</ul><h4 style="margin:0">Preparação</h4><ol class="steps">${r.passos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>`;
}
