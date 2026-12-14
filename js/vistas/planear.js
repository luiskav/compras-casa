// Planeamento com IA: "Planear a semana por mim" e "Sugerir receitas".
import { S, rt } from "../core/estado.js";
import { TEMPOS, TIPOS, cleanRec, freeSlots, pesOf, pesTxt, slotLabel, tipoOf, tipoSvg, agr } from "../core/plano.js";
import { $, esc, newId, slug } from "../core/util.js";
import { putOrc, putRec, savePlan, werr } from "../dados/armazenamento.js";
import { aiErr, askAI, needAI, recFormat } from "../ia/ia.js";
import { closeSheet, openSheet, toast } from "../ui/folha.js";
import { recHtml } from "./receita.js";

// ======================= Planear a semana por mim =======================
$("planAuto").onclick = () => {
  if (!needAI()) return;
  const f = freeSlots();
  if (!f.length) {
    toast("Não há refeições por decidir nesta semana.");
    return;
  }
  // cnt: quantos pratos de cada tipo (guardado das vezes anteriores); peds: pedidos em texto livre
  const cnt = {};
  TIPOS.forEach((t) => {
    const v = Math.round(Number((S.orc.tipos || {})[t.k])) || 0;
    if (v > 0) cnt[t.k] = v;
  });
  const peds = [];
  const sum = () => Object.values(cnt).reduce((s, v) => s + v, 0) + peds.length;
  while (sum() > f.length) {
    const k = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    if (--cnt[k] <= 0) delete cnt[k];
  }
  openSheet(`<div class="sh"><h3>Planear a semana por mim</h3><button class="ghost" data-close>Fechar</button></div>
  <p style="margin:0">Há <b>${f.length}</b> refeições em casa por decidir · <span id="pPesSum"></span> <button type="button" class="link" id="pPesBtn" style="background:none;border:0;color:var(--blue);text-decoration:underline;min-height:44px;padding:0 4px">mudar</button></p>
  <h4 style="margin:14px 0 6px">Tempo para cozinhar</h4>
  <div class="chips" id="pTime">${TEMPOS.map(([v, l]) => `<button type="button" class="pc" style="padding:0 14px" data-tm="${v}">${l}</button>`).join("")}</div>
  <h4 style="margin:16px 0 0">Tipo de comida</h4>
  <p class="small" style="margin:2px 0 0">Escolha quantas quer de cada tipo; as restantes escolho eu, com variedade.</p>
  <div class="tps" id="tps">${TIPOS.map((t) => `<div class="tp" data-tp="${t.k}">${tipoSvg(t.k)}<span class="tn">${t.n}</span><span class="ctr"><button type="button" data-dec="${t.k}" aria-label="Menos ${t.n}">−</button><b class="num" id="tc-${t.k}">0</b><button type="button" data-inc="${t.k}" aria-label="Mais ${t.n}">+</button></span></div>`).join("")}</div>
  <h4 style="margin:16px 0 0">Refeições que me apetecem</h4>
  <p class="small" style="margin:2px 0 6px">Escreva o prato ou os ingredientes que quer usar; cada linha é uma refeição e eu crio a receita. Ex.: "atum no forno", "frango e courgette", "grão que tenho na despensa".</p>
  <form class="add" id="pIngF" style="margin:0"><input class="in" id="pIng" maxlength="120" placeholder="Ex.: atum no forno" aria-label="Ingredientes para uma refeição"><button class="btn">Adicionar</button></form>
  <div id="pIngL" style="display:grid;gap:6px;margin-top:8px"></div>
  <p class="small" id="tSum" style="margin:10px 0 12px"></p>
  <label class="small" style="display:grid;gap:4px">Outras preferências (opcional, ficam guardadas)<textarea class="in" id="pPrefs" rows="2" maxlength="300" style="padding:10px;min-height:64px" placeholder="Ex.: nada de cogumelos, jantares rápidos durante a semana"></textarea></label>
  <div class="acts" style="margin-top:14px"><button class="btn y" id="pGo">Gerar plano</button></div><p class="small" id="pSt"></p>`);
  $("pPrefs").value = S.orc.prefs || "";

  let tmax = TEMPOS.some((t) => t[0] === Number(S.orc.tempoMax)) ? Number(S.orc.tempoMax) : 0;
  const paintT = () =>
    $("pTime")
      .querySelectorAll("[data-tm]")
      .forEach((b) => {
        const on = +b.dataset.tm === tmax;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on);
      });
  paintT();
  $("pTime").onclick = (e) => {
    const b = e.target.closest("[data-tm]");
    if (b) {
      tmax = +b.dataset.tm;
      paintT();
    }
  };
  {
    const c = {};
    f.forEach((k) => {
      const n = pesOf(k);
      c[n] = (c[n] || 0) + 1;
    });
    $("pPesSum").textContent = Object.keys(c)
      .sort((a, b) => b - a)
      .map((n) => `${c[n]} de ${pesTxt(+n)}`)
      .join(", ");
  }
  $("pPesBtn").onclick = () => $("planPes").click();

  const paint = () => {
    const s = sum();
    TIPOS.forEach((t) => {
      const v = cnt[t.k] || 0;
      $("tc-" + t.k).textContent = v;
      $("sheet")
        .querySelector(`[data-tp="${t.k}"]`)
        .classList.toggle("on", v > 0);
      $("sheet").querySelector(`[data-dec="${t.k}"]`).disabled = !v;
      $("sheet").querySelector(`[data-inc="${t.k}"]`).disabled = s >= f.length;
    });
    $("tSum").textContent = s
      ? `${s} de ${f.length} refeições escolhidas${s < f.length ? ` · as restantes ${f.length - s} escolho eu` : ""}`
      : `Sem escolhas: escolho os ${f.length} pratos com variedade (carne, peixe e vegetariano).`;
  };
  const paintP = () => {
    $("pIngL").innerHTML = peds
      .map(
        (x, i) =>
          `<div class="tp on" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(x)}</b></span><button type="button" class="ghost" data-pdel="${i}" aria-label="Retirar">Retirar</button></div>`,
      )
      .join("");
    paint();
  };
  $("pIngF").onsubmit = (e) => {
    e.preventDefault();
    const v = $("pIng").value.trim().slice(0, 120);
    if (!v) return;
    if (sum() >= f.length) {
      toast("Já não há refeições livres para este pedido.");
      return;
    }
    peds.push(v);
    $("pIng").value = "";
    paintP();
  };
  $("pIngL").onclick = (e) => {
    const b = e.target.closest("[data-pdel]");
    if (b) {
      peds.splice(+b.dataset.pdel, 1);
      paintP();
    }
  };
  paint();
  $("tps").addEventListener("click", (e) => {
    const i = e.target.closest("[data-inc]"),
      d = e.target.closest("[data-dec]");
    if (i && sum() < f.length) cnt[i.dataset.inc] = (cnt[i.dataset.inc] || 0) + 1;
    if (d && cnt[d.dataset.dec]) {
      if (--cnt[d.dataset.dec] <= 0) delete cnt[d.dataset.dec];
    }
    paint();
  });

  $("pGo").onclick = async () => {
    const prefs = $("pPrefs").value.trim().slice(0, 300);
    if (
      prefs !== (S.orc.prefs || "") ||
      JSON.stringify(cnt) !== JSON.stringify(S.orc.tipos || {}) ||
      tmax !== (Number(S.orc.tempoMax) || 0)
    )
      putOrc({ ...S.orc, prefs, tipos: { ...cnt }, tempoMax: tmax }).catch(werr);
    const free = freeSlots();
    if (!free.length) {
      closeSheet();
      return;
    }
    const prompt = promptPlano(free, cnt, peds, tmax);
    $("pGo").disabled = true;
    $("pSt").innerHTML = `<span class="spin"></span><span id="pPr">A pensar…</span> Pode demorar um a dois minutos.`;
    try {
      const r = await askAI(prompt, $("pPr"));
      rt.ctl = null;
      let n = 0;
      const got = {};
      for (const it of r && Array.isArray(r.plano) ? r.plano : []) {
        const k = String(it.slot || "");
        const rec = cleanRec(it.receita);
        if (rec && free.includes(k) && !S.plan.slots[k]) {
          const id = newId();
          S.plan.receitas[id] = rec;
          S.plan.slots[k] = id;
          n++;
          const tp = tipoOf(rec);
          got[tp] = (got[tp] || 0) + 1;
        }
      }
      if (!n) throw { code: "invalid_json" };
      await savePlan();
      closeSheet();
      const off = verificarPlano(cnt, got, peds, tmax);
      toast(off.length ? `${n} refeições planeadas. Atenção: ${off.join("; ")}` : `${n} refeições planeadas`);
    } catch (e) {
      if (e && e.code === "cancelled") return;
      $("pGo").disabled = false;
      $("pSt").textContent = aiErr(e);
    }
  };
};

/** Prompt para planear as refeições livres da semana. */
function promptPlano(free, cnt, peds, tmax) {
  const have = Object.values(S.plan.receitas).map((r) => r.nome);
  const F = recFormat(null),
    s = Object.values(cnt).reduce((a, v) => a + v, 0) + peds.length,
    rest = free.length - s;
  const st = s - peds.length;
  const pedTxt = peds.length
    ? ` PRATOS PEDIDOS PELA FAMÍLIA: ${peds.length} dos pratos têm de corresponder exatamente a estes pedidos, um prato por pedido (se o pedido indica ingredientes, esses ingredientes são a base e aparecem na lista de ingredientes; se indica um prato ou forma de cozinhar, segue-a): ${peds.map((x, i) => `(${i + 1}) ${x}`).join("; ")}.`
    : "";
  const dist =
    (st
      ? `DISTRIBUIÇÃO OBRIGATÓRIA DOS PRATOS: exatamente ${TIPOS.filter((t) => cnt[t.k])
          .map((t) => `${cnt[t.k]} de ${t.d}`)
          .join(", ")}.`
      : "") +
    pedTxt +
    (s
      ? `${rest > 0 ? ` As restantes ${rest} refeições são à tua escolha, com variedade.` : ""} Respeita estes números à letra.`
      : `Alterna carne e peixe e inclui pelo menos um prato vegetariano.`);
  return `Planeia as refeições da semana.\n${F.txt}\nEscolhe ${free.length} pratos diferentes. ${dist} ${tmax ? `TEMPO OBRIGATÓRIO: cada receita demora no máximo ${tmax} minutos no total (preparação + confeção) e "tempo" tem de ser ≤ ${tmax}.` : "Jantares de dias úteis até 40 minutos, pratos mais demorados ao fim de semana."} Aproveita ingredientes entre pratos para não desperdiçar.${have.length ? ` Não repitas estes pratos já planeados: ${have.join("; ")}.` : ""}
Em cada receita acrescenta "tipo" com uma destas chaves, conforme a base do prato: ${TIPOS.map((t) => `"${t.k}" = ${t.d}`).join("; ")}; usa "" se nenhuma servir.
Atribui um prato a cada uma destas refeições (usa estas chaves em "slot"): ${free.map((k) => `${k} = ${slotLabel(k)} (${pesTxt(pesOf(k))})`).join("; ")}.
Responde só com JSON: {"plano":[{"slot":"${free[0]}","receita":{"tipo":"peixe",...}}]}`;
}

/** Confere se o plano recebido respeita o que foi pedido; devolve a lista de avisos. */
function verificarPlano(cnt, got, peds, tmax) {
  const off = TIPOS.filter((t) => cnt[t.k] && (got[t.k] || 0) < cnt[t.k]).map((t) => `${t.n}: pedi ${cnt[t.k]}, vieram ${got[t.k] || 0}`);
  for (const x of peds) {
    const words = slug(x)
      .split("-")
      .filter((w) => w.length > 3 && !/^(tenho|despensa|quero|usar|para|com)$/.test(w));
    const ok =
      !words.length ||
      Object.values(S.plan.receitas).some((r) => {
        const t = slug(r.nome + " " + r.ingredientes.map((i) => i.produto).join(" "));
        return words.some((w) => t.includes(w.replace(/s$/, "")));
      });
    if (!ok) off.push(`não encontrei a refeição com "${x}"`);
  }
  if (tmax) {
    const slow = Object.values(S.plan.receitas).filter((x) => x.tempo > tmax).length;
    if (slow) off.push(`${slow} receita${slow > 1 ? "s" : ""} acima de ${tmax} min`);
  }
  return off;
}

// ======================= Sugerir receitas =======================
let sugShown = [],
  sugTarget = null,
  sugSeq = 0;

/** Abre as sugestões. target = refeição a preencher (ou null: cada receita vai para a próxima livre). */
export function openSug(target) {
  if (!needAI()) return;
  sugTarget = target || null;
  sugShown = [];
  openSheet(`<div class="sh"><h3>${target ? "Sugestões para o " + esc(slotLabel(target)) : "Sugerir receitas"}</h3><button class="ghost" data-close>Fechar</button></div>
  <form id="sF" class="add" style="margin:0"><input class="in" id="sQ" maxlength="120" placeholder="O que lhe apetece? Ex.: peixe, sopa, forno, rápido"><button class="btn y">Sugerir</button></form>
  <p class="small" id="sSt">${target ? "" : "Cada receita que adicionar vai para a próxima refeição por decidir."}</p><div class="rcs" id="sR"></div>`);
  $("sF").onsubmit = (e) => {
    e.preventDefault();
    runSug(false);
  };
  runSug(false);
}

async function runSug(more) {
  if (rt.ctl) rt.ctl.abort();
  const my = ++sugSeq;
  if (!more) {
    sugShown = [];
    $("sR").innerHTML = "";
    const m = $("sMore");
    if (m) m.parentNode.remove();
  }
  const q = $("sQ").value.trim(),
    F = recFormat(sugTarget ? pesOf(sugTarget) : agr(), !!q),
    avoid = [...Object.values(S.plan.receitas).map((r) => r.nome), ...sugShown.map((r) => r.nome)];
  const req = q
    ? `PEDIDO OBRIGATÓRIO DO UTILIZADOR: "${q}".
Todas as receitas têm de cumprir este pedido à letra. Se o pedido for um ingrediente ou produto (ex.: "wraps", "peito de frango"), esse ingrediente tem de ser um ingrediente principal de TODAS as receitas e tem de aparecer na lista de ingredientes com esse nome. Se for um tipo de prato ou técnica (ex.: "sopa", "no forno", "rápido"), todas as receitas têm de ser desse tipo. Não sugiras alternativas parecidas que não cumpram o pedido; prefere variar a forma de preparar o mesmo ingrediente.
Em cada receita acrescenta "cumpre_pedido": true ou false, com honestidade.\n`
    : "";
  const prompt = `Sugere receitas para a família escolher.\n${req}${F.txt}\n${S.orc.tempoMax ? `Cada receita demora no máximo ${S.orc.tempoMax} minutos no total.\n` : ""}Sugere 6 receitas diferentes entre si${sugTarget ? `, adequadas para o ${slotLabel(sugTarget)}` : ""}${q ? `, todas a cumprir o pedido "${q}"` : ""}.${avoid.length ? ` Não repitas: ${avoid.join("; ")}.` : ""}
Responde só com JSON: {"receitas":[{...}]}`;
  $("sSt").innerHTML = `<span class="spin"></span><span id="sPr">A pensar…</span>`;
  try {
    const r = await askAI(prompt, $("sPr"));
    if (my !== sugSeq) return;
    rt.ctl = null;
    const raw = r && Array.isArray(r.receitas) ? r.receitas : [];
    const l = raw
      .filter((x) => !q || !x || x.cumpre_pedido !== false)
      .map(cleanRec)
      .filter(Boolean);
    if (!l.length) {
      if (raw.length) {
        $("sSt").textContent = `Não encontrei receitas que cumpram "${q}". Experimente escrever de outra forma.`;
        return;
      }
      throw { code: "invalid_json" };
    }
    const start = sugShown.length;
    sugShown.push(...l);
    $("sSt").textContent = q ? `Receitas com: ${q}` : "";
    $("sR").insertAdjacentHTML(
      "beforeend",
      l
        .map(
          (x, i) =>
            `<div class="rc"><h4>${esc(x.nome)}</h4><p>${x.tempo ? x.tempo + " min · " : ""}${x.ingredientes
              .filter((g) => !g.despensa)
              .map((g) => esc(g.produto))
              .join(
                ", ",
              )}</p><div class="rd" hidden>${recHtml(x)}</div><button class="ghost" data-sv="${start + i}">Ver receita</button><button class="btn" data-sa="${start + i}">Adicionar</button></div>`,
        )
        .join(""),
    );
    if (!$("sMore")) {
      $("sR").insertAdjacentHTML(
        "afterend",
        `<div class="acts" style="margin-top:14px"><button class="ghost" id="sMore">Mais sugestões</button></div>`,
      );
      $("sMore").onclick = () => runSug(true);
    }
  } catch (e) {
    if (my !== sugSeq || (e && e.code === "cancelled")) return;
    $("sSt").textContent = aiErr(e);
  }
}

$("planSug").onclick = () => openSug(null);

// Botões "Adicionar" e "Ver receita" das sugestões.
document.addEventListener("click", async (e) => {
  const sa = e.target.closest("[data-sa]"),
    sv = e.target.closest("[data-sv]");
  if (sa) {
    const r = sugShown[+sa.dataset.sa];
    const tk = sugTarget && !S.plan.slots[sugTarget] ? sugTarget : freeSlots()[0];
    if (!tk) {
      toast("Não há refeições por decidir nesta semana.");
      return;
    }
    sa.disabled = true;
    sa.textContent = "Adicionada";
    await putRec(tk, r);
    toast(`${r.nome}: ${slotLabel(tk)}`);
    if (sugTarget) closeSheet();
    return;
  }
  if (sv) {
    const d = sv.closest(".rc").querySelector(".rd");
    d.hidden = !d.hidden;
    sv.textContent = d.hidden ? "Ver receita" : "Esconder";
  }
});
