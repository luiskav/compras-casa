// Separador "Orçamento": talão do mês, configuração, registo à mão, compras, lojas e histórico.
import { S, ui } from "../core/estado.js";
import { budget, monthItems, total } from "../core/compras.js";
import { ic } from "../core/icones.js";
import { $, curYm, esc, eur, newId, now, parseEur, shiftYm, today, ymLabel } from "../core/util.js";
import { delCompra, putCompra, putOrc, werr } from "../dados/armazenamento.js";
import { toast } from "../ui/folha.js";

export function renderBudget() {
  const ym = S.ym,
    items = monthItems(ym),
    spent = items.reduce((s, c) => s + c.valor, 0),
    orc = budget(ym),
    rest = orc - spent;
  const [y, m] = ym.split("-").map(Number),
    days = new Date(y, m, 0).getDate();
  const elapsed = ym === curYm ? now.getDate() : ym < curYm ? days : 0;
  const pes = Math.max(1, Number(S.orc.agregado) || 1),
    ref = Math.max(1, Number(S.orc.refeicoes) || 1);

  // talão do mês
  $("mlabel").textContent = ymLabel(ym);
  $("rhm").textContent = "Talão · " + ymLabel(ym);
  $("rhn").textContent = items.length + (items.length === 1 ? " compra" : " compras");
  $("rcpt").classList.toggle("over", rest < 0);
  $("biglab").textContent = rest < 0 ? "Excedido em" : "Restam";
  $("bigv").textContent = eur(Math.abs(rest));
  const pct = orc ? spent / orc : 0;
  $("bar").style.width = Math.min(100, pct * 100) + "%";
  $("pct").textContent = `${Math.round(pct * 100)}% do orçamento gasto`;
  if (ym === curYm) {
    $("pace").hidden = false;
    $("pace").style.left = `calc(${(elapsed / days) * 100}% - 1px)`;
    $("pacel").textContent = `Marca amarela: dia ${elapsed} de ${days}`;
  } else {
    $("pace").hidden = true;
    $("pacel").textContent = "";
  }
  $("orc").textContent = eur(orc);
  $("gasto").textContent = eur(spent);
  $("prevRow").hidden = $("diaRow").hidden = ym !== curYm;
  if (ym === curYm) {
    $("prevv").textContent = eur(Math.round((spent / Math.max(1, elapsed)) * days));
    $("dia").textContent = eur(rest > 0 ? Math.floor(rest / (days - elapsed + 1)) : 0);
  }
  const mealsMonth = (ref / 7) * days,
    mealsSoFar = (ref / 7) * Math.max(1, elapsed);
  $("orcRef").textContent = eur(Math.round(orc / mealsMonth));
  $("orcPes").textContent = eur(Math.round(orc / mealsMonth / pes));
  $("custRef").textContent = elapsed && spent ? eur(Math.round(spent / mealsSoFar)) : "—";
  $("custPes").textContent = elapsed && spent ? eur(Math.round(spent / mealsSoFar / pes)) : "—";

  // compras do mês
  $("list").innerHTML = items.length
    ? items
        .map(
          (c) =>
            `<li><span class="d">${c.data.slice(8)} ${esc(ymLabel(ym, 1))}</span><span class="s">${esc(c.loja || "Sem loja")}${c.nota ? `<span class="n">${esc(c.nota)}</span>` : ""}</span><span class="num">${eur(c.valor)}</span><span class="ia"><button data-e="${esc(c.id)}">Editar</button><button data-x="${esc(c.id)}">Apagar</button></span></li>`,
        )
        .join("")
    : `<li class="empty" style="display:block">Ainda não há compras neste mês.</li>`;

  // por loja
  const by = {};
  items.forEach((c) => {
    const k = c.loja || "Sem loja";
    by[k] = (by[k] || 0) + c.valor;
  });
  const st = Object.entries(by).sort((a, b) => b[1] - a[1]);
  $("stores").innerHTML = st.length
    ? st
        .map(
          ([k, v]) =>
            `<div class="br"><div class="t"><span>${esc(k)}</span><span class="num">${eur(v)} · ${Math.round((v / spent) * 100)}%</span></div><div class="tr"><i style="width:${(v / st[0][1]) * 100}%"></i></div></div>`,
        )
        .join("")
    : `<p class="empty" style="padding:0">Sem dados neste mês.</p>`;

  // últimos 6 meses
  const vals = [...Array(6)].map((_, i) => shiftYm(ym, i - 5)).map((k) => ({ k, t: total(k), b: budget(k) }));
  const mx = Math.max(1, ...vals.map((v) => Math.max(v.t, v.b)));
  $("hist").innerHTML = vals
    .map(
      (v) =>
        `<button class="hb${v.t > v.b ? " o" : ""}${v.k === ym ? " cur" : ""}" data-m="${v.k}" aria-label="${esc(ymLabel(v.k))}: ${eur(v.t)} de ${eur(v.b)}"><span class="hv num">${v.t ? Math.round(v.t / 100) + " €" : ""}</span><span class="col"><i style="height:${(v.t / mx) * 100}%"></i><b style="bottom:${(v.b / mx) * 100}%"></b></span><span class="ml2">${esc(ymLabel(v.k, 1))}</span></button>`,
    )
    .join("");

  // formulário de configuração (não mexer enquanto o utilizador está a escrever)
  if (document.activeElement?.closest?.("#cfgf") == null) {
    $("cOrc").value = (budget(ym) / 100).toFixed(2).replace(".", ",");
    $("cPes").value = pes;
    $("cRef").value = ref;
  }
}

$("cfgf").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = parseEur($("cOrc").value);
  const p = Math.round(Number($("cPes").value)),
    r = Math.round(Number($("cRef").value));
  if (!v || !(p >= 1) || !(r >= 1)) return;
  document.activeElement.blur();
  try {
    await putOrc({ ...S.orc, base: v, meses: { ...(S.orc.meses || {}), [S.ym]: v }, agregado: p, refeicoes: r });
    toast("Orçamento guardado");
  } catch (err) {
    werr(err);
  }
});

/** Repõe o formulário de compra (escondido, data de hoje ou dia 1 do mês visível). */
export function resetForm() {
  S.editId = null;
  $("form").reset();
  $("form").hidden = true;
  $("fdata").value = S.ym === curYm ? today : S.ym + "-01";
  $("ftitle").textContent = "Registar compra à mão";
  $("fsub").textContent = "Registar";
  $("fcan").hidden = true;
  $("ferr").textContent = "";
}

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = parseEur($("fval").value);
  if (!v) {
    $("ferr").textContent = "Indique um valor válido, por exemplo 54,30.";
    return;
  }
  const old = S.editId && S.compras.find((c) => c.id === S.editId);
  const c = {
    ...(old || {}),
    id: S.editId || newId(),
    data: $("fdata").value || today,
    valor: v,
    loja: $("floja").value.trim().slice(0, 60),
    nota: $("fnota").value.trim().slice(0, 80),
    criado: old ? old.criado : Date.now(),
  };
  $("fsub").disabled = true;
  try {
    await putCompra(c);
    const ym = c.data.slice(0, 7);
    resetForm();
    if (ym !== S.ym) {
      S.ym = ym;
      ui.render();
    }
  } catch (err) {
    $("ferr").textContent = "Não foi possível guardar.";
  }
  $("fsub").disabled = false;
});
$("fcan").onclick = resetForm;

$("list").addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.e) {
    const c = S.compras.find((x) => x.id === b.dataset.e);
    if (!c) return;
    S.editId = c.id;
    $("form").hidden = false;
    $("fval").value = (c.valor / 100).toFixed(2).replace(".", ",");
    $("floja").value = c.loja;
    $("fdata").value = c.data;
    $("fnota").value = c.nota;
    $("ftitle").textContent = "Editar compra";
    $("fsub").textContent = "Guardar alterações";
    $("fcan").hidden = false;
    $("form").scrollIntoView({ behavior: "smooth", block: "center" });
  }
  if (b.dataset.x) {
    const c = S.compras.find((x) => x.id === b.dataset.x);
    if (!c) return;
    try {
      await delCompra(c.id);
      toast(`Apagada: ${c.loja || "compra"} ${eur(c.valor)}`, () => putCompra(c).catch(werr));
    } catch (err) {
      werr(err);
    }
  }
});

const irParaMes = (ym) => {
  S.ym = ym;
  resetForm();
  ui.render();
};
$("prev").onclick = () => irParaMes(shiftYm(S.ym, -1));
$("next").onclick = () => irParaMes(shiftYm(S.ym, 1));
$("hist").addEventListener("click", (e) => {
  const b = e.target.closest("[data-m]");
  if (b) irParaMes(b.dataset.m);
});

// Copiar as compras do mês em CSV (separador ";" para o Excel em português).
$("csv").onclick = async () => {
  const rows = [
    ["Data", "Loja", "Nota", "Valor (EUR)"],
    ...monthItems(S.ym)
      .slice()
      .reverse()
      .map((c) => [c.data, c.loja, c.nota, (c.valor / 100).toFixed(2).replace(".", ",")]),
  ];
  const txt = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\n");
  try {
    await navigator.clipboard.writeText(txt);
    $("csv").textContent = "Copiado ✓";
  } catch (e) {
    $("csv").textContent = "Não foi possível copiar";
  }
  setTimeout(() => {
    $("csv").innerHTML = ic("copy") + "Copiar CSV";
  }, 2000);
};
