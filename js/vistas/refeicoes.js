// Separador "Refeições": semana com almoço e jantar, menu de cada refeição, pessoas por refeição,
// passar para a próxima semana e arrastar refeições entre dias.
import { S, ui } from "../core/estado.js";
import { SL, agr, dShort, dayFull, dayName, freeSlots, pesOf, pesTxt, slotLabel, tipoOf, tipoSvg, wdays } from "../core/plano.js";
import { $, addD, esc, newId } from "../core/util.js";
import { loadPlan, readPlan, savePlan, werr, writePlan } from "../dados/armazenamento.js";
import { closeSheet, openSheet, toast } from "../ui/folha.js";
import { openSug } from "./planear.js";
import { recHtml } from "./receita.js";

export function renderPlan() {
  const ds = wdays();
  $("wlabel").textContent = `${dShort(ds[0])} – ${dShort(ds[6])}`;
  const vals = Object.values(S.plan.slots),
    n = vals.filter((v) => v !== "fora").length;
  $("wcount").textContent =
    `${n} refeições planeadas · ${vals.filter((v) => v === "fora").length} fora de casa · ${freeSlots().length} por decidir`;
  const cnt = {};
  ds.forEach((d) =>
    SL.forEach(([t]) => {
      const k = d + "|" + t;
      if (S.plan.slots[k] !== "fora") {
        const n = pesOf(k);
        cnt[n] = (cnt[n] || 0) + 1;
      }
    }),
  );
  $("wpes").textContent = Object.keys(cnt)
    .sort((a, b) => b - a)
    .map((n) => `${cnt[n]} ${cnt[n] > 1 ? "refeições" : "refeição"} de ${n}`)
    .join(" · ");
  $("week").innerHTML = ds
    .map(
      (d) =>
        `<section class="day"><h3>${esc(dayFull(d))}<small>${esc(dShort(d))}</small></h3>${SL.map(([t, L]) => {
          const k = d + "|" + t,
            v = S.plan.slots[k],
            r = v && S.plan.receitas[v],
            pp = v !== "fora" && pesOf(k) !== agr() ? `<span class="pp">${pesTxt(pesOf(k))}</span>` : "<span></span>";
          if (r) {
            const sub = [r.tempo ? r.tempo + " min" : "", r.comprado ? "ingredientes já comprados" : ""].filter(Boolean).join(" · ");
            return `<button class="slot rec" data-slot="${k}"><span class="lab">${L}</span><span class="what"><span class="ti">${tipoSvg(tipoOf(r))}</span>${esc(r.nome)}${sub ? `<small>${sub}</small>` : ""}</span>${pp}</button>`;
          }
          if (v === "fora")
            return `<button class="slot off" data-slot="${k}"><span class="lab">${L}</span><span class="what">Fora de casa</span><span></span></button>`;
          return `<button class="slot empty" data-slot="${k}"><span class="lab">${L}</span><span class="what">Adicionar refeição</span>${pp}</button>`;
        }).join("")}</section>`,
    )
    .join("");
}

$("wprev").onclick = () => {
  S.wk = addD(S.wk, -7);
  loadPlan();
};
$("wnext").onclick = () => {
  S.wk = addD(S.wk, 7);
  loadPlan();
};

// ---- menu de uma refeição ----
document.addEventListener("click", (e) => {
  const pc = e.target.closest("[data-pes]");
  if (pc && ui.curSlot) {
    const n = +pc.dataset.pes;
    if (n === agr()) delete S.plan.pessoas[ui.curSlot];
    else S.plan.pessoas[ui.curSlot] = n;
    savePlan();
    openSlot(ui.curSlot);
    return;
  }
  const sl = e.target.closest("[data-slot]");
  if (sl) openSlot(sl.dataset.slot);
});

const pesRow = (k) =>
  `<div class="prow"><span class="small">Pessoas nesta refeição</span><div class="chips">${[...Array(Math.max(agr(), 6))]
    .map(
      (_, i) =>
        `<button class="pc${pesOf(k) === i + 1 ? " on" : ""}" data-pes="${i + 1}" aria-pressed="${pesOf(k) === i + 1}">${i + 1}</button>`,
    )
    .join("")}</div></div>`;

const capFirst = (s) => s[0].toUpperCase() + s.slice(1);

function openSlot(k) {
  ui.curSlot = k;
  const v = S.plan.slots[k],
    r = v && v !== "fora" && S.plan.receitas[v];
  if (r) {
    // refeição com receita: ver, mudar pessoas, mover, trocar, passar, tirar
    const opts = wdays()
      .flatMap((d) => SL.map(([t]) => d + "|" + t))
      .filter((x) => x !== k)
      .map((x) => {
        const o = S.plan.slots[x];
        const extra = o && o !== "fora" ? " (troca com " + esc(S.plan.receitas[o].nome) + ")" : o === "fora" ? " (fora de casa)" : "";
        return `<option value="${x}">${esc(capFirst(slotLabel(x)))}${extra}</option>`;
      })
      .join("");
    openSheet(
      `<div class="sh"><h3>${esc(r.nome)}</h3><button class="ghost" data-close>Fechar</button></div><p class="small" style="margin:0">${esc(slotLabel(k))}</p>${pesRow(k)}${recHtml(r, pesOf(k))}<label class="small" style="display:grid;gap:4px;margin-bottom:14px">Mudar para outra refeição<select class="in" id="mMv"><option value="">Escolher…</option>${opts}</select></label><div class="acts"><button class="btn" id="mSw">Trocar por outra receita</button><button class="ghost" id="mNx">Passar para a próxima semana</button><button class="ghost" id="mRm">Tirar do plano</button></div>`,
    );
    $("mNx").onclick = () => {
      closeSheet();
      moveNext(k);
    };
    $("mMv").onchange = () => {
      const t = $("mMv").value;
      if (t) {
        swapSlots(k, t);
        closeSheet();
      }
    };
    $("mSw").onclick = () => {
      delete S.plan.slots[k];
      savePlan();
      openSug(k);
    };
    $("mRm").onclick = () => {
      const old = v;
      delete S.plan.slots[k];
      savePlan();
      closeSheet();
      toast("Refeição tirada do plano", () => {
        S.plan.receitas[old] = r;
        S.plan.slots[k] = old;
        savePlan();
      });
    };
    return;
  }
  // refeição vazia ou "fora": sugerir, marcar fora, ou repetir um prato da semana (sobras)
  const others = [
    ...new Map(
      Object.entries(S.plan.slots)
        .filter(([, id]) => id !== "fora")
        .map(([, id]) => [S.plan.receitas[id].nome, id]),
    ).values(),
  ];
  openSheet(`<div class="sh"><h3>${esc(capFirst(slotLabel(k)))}</h3><button class="ghost" data-close>Fechar</button></div>${v === "fora" ? "" : pesRow(k)}<div class="menu">
   <button class="btn y" id="mS">Sugerir receitas para esta refeição</button>
   <button class="ghost" id="mF">${v === "fora" ? "Afinal vou cozinhar" : "Fora de casa (não cozinhar)"}</button>
   ${others.length ? `<p class="small" style="margin:8px 0 0">Ou repetir um prato da semana (sobras):</p>${others.map((id) => `<button class="ghost" data-rep="${esc(id)}">${esc(S.plan.receitas[id].nome)}</button>`).join("")}` : ""}</div>`);
  $("mS").onclick = () => {
    if (v === "fora") {
      delete S.plan.slots[k];
      savePlan();
    }
    openSug(k);
  };
  $("mF").onclick = () => {
    if (v === "fora") delete S.plan.slots[k];
    else S.plan.slots[k] = "fora";
    savePlan();
    closeSheet();
  };
  $("sheet")
    .querySelectorAll("[data-rep]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          S.plan.slots[k] = b.dataset.rep;
          savePlan();
          closeSheet();
        }),
    );
}

// ---- pessoas por refeição (toda a semana) ----
$("planPes").onclick = () => {
  const max = Math.max(agr(), 6);
  const sel = (k) => {
    const v = S.plan.slots[k] === "fora" ? 0 : pesOf(k);
    return `<select class="in" data-pk="${k}" aria-label="${esc(slotLabel(k))}"><option value="0"${v ? "" : " selected"}>Fora</option>${[...Array(max)].map((_, i) => `<option value="${i + 1}"${v === i + 1 ? " selected" : ""}>${pesTxt(i + 1)}</option>`).join("")}</select>`;
  };
  openSheet(`<div class="sh"><h3>Pessoas por refeição</h3><button class="ghost" data-close>Fechar</button></div>
  <p class="small">Escolha quantas pessoas comem em cada refeição. As quantidades das receitas e da lista de compras ajustam-se.</p>
  <div class="pg"><span></span><span class="small">Almoço</span><span class="small">Jantar</span>${wdays()
    .map((d) => `<b>${esc(dayName(d))} <span class="small">${esc(dShort(d))}</span></b>${SL.map(([t]) => sel(d + "|" + t)).join("")}`)
    .join("")}</div>
  <div class="acts" style="margin-top:16px"><button class="ghost" id="pgAll">Todas com ${agr()}</button><button class="btn y" id="pgOk">Guardar</button></div>`);
  $("pgAll").onclick = () =>
    $("sheet")
      .querySelectorAll("[data-pk]")
      .forEach((s) => {
        if (s.value !== "0") s.value = String(agr());
      });
  $("pgOk").onclick = () => {
    $("sheet")
      .querySelectorAll("[data-pk]")
      .forEach((s) => {
        const k = s.dataset.pk,
          n = +s.value;
        if (!n) {
          S.plan.slots[k] = "fora";
          delete S.plan.pessoas[k];
        } else {
          if (S.plan.slots[k] === "fora") delete S.plan.slots[k];
          if (n === agr()) delete S.plan.pessoas[k];
          else S.plan.pessoas[k] = n;
        }
      });
    savePlan();
    closeSheet();
    toast("Pessoas por refeição guardadas");
  };
};

// ---- passar uma refeição para a próxima semana (ingredientes já comprados) ----
async function moveNext(k) {
  const id = S.plan.slots[k],
    r = S.plan.receitas[id];
  if (!r) return;
  const wk = S.wk,
    nwk = addD(wk, 7),
    [d, t] = k.split("|"),
    same = addD(d, 7) + "|" + t,
    pes = S.plan.pessoas[k];
  try {
    const np = await readPlan(nwk);
    const all = [...Array(7)].map((_, i) => addD(nwk, i)).flatMap((x) => SL.map(([tt]) => x + "|" + tt));
    const target = !np.slots[same] ? same : all.find((x) => !np.slots[x]);
    if (!target) {
      toast("A próxima semana já não tem refeições livres.");
      return;
    }
    const nid = newId();
    np.receitas[nid] = { ...r, comprado: true };
    np.slots[target] = nid;
    if (pes) np.pessoas[target] = pes;
    await writePlan(nwk, np);
    delete S.plan.slots[k];
    await savePlan();
    toast(`${r.nome} → ${slotLabel(target)}`, async () => {
      const p2 = await readPlan(nwk);
      if (p2.slots[target] === nid) {
        delete p2.slots[target];
        delete p2.receitas[nid];
        if (pes) delete p2.pessoas[target];
        await writePlan(nwk, p2);
      }
      if (S.wk === wk && !S.plan.slots[k]) {
        S.plan.receitas[id] = r;
        S.plan.slots[k] = id;
        savePlan();
      }
    });
  } catch (e) {
    werr(e);
  }
}

// ---- trocar refeições (menu "Mudar para" ou arrastar) ----
function swapSlots(a, b, quiet) {
  if (!a || !b || a === b) return;
  const va = S.plan.slots[a],
    vb = S.plan.slots[b];
  if (vb === undefined) delete S.plan.slots[a];
  else S.plan.slots[a] = vb;
  if (va === undefined) delete S.plan.slots[b];
  else S.plan.slots[b] = va;
  savePlan();
  if (!quiet) {
    const r = S.plan.receitas[va];
    toast(`${r ? r.nome : "Refeição"} → ${slotLabel(b)}`, () => swapSlots(b, a, true));
  }
}

// Arrastar: com rato basta mover 6 px; com o dedo é preciso pressionar 380 ms.
let drag = null,
  noClick = false;
const slotAt = (x, y) => {
  const el = document.elementFromPoint(x, y);
  return el && el.closest && el.closest("#week [data-slot]");
};
function dragStart() {
  const d = drag;
  d.on = true;
  document.body.classList.add("dragmode");
  d.src.classList.add("dragging");
  const r = d.src.getBoundingClientRect();
  const g = document.createElement("div");
  g.className = "ghost-drag";
  g.style.width = Math.min(r.width, 300) + "px";
  g.textContent = (S.plan.receitas[S.plan.slots[d.k]] || {}).nome || "";
  document.body.appendChild(g);
  d.g = g;
  dragMove(d.x, d.y);
  try {
    navigator.vibrate && navigator.vibrate(25);
  } catch (e) {
    /* sem vibração */
  }
  // desliza a página quando o dedo chega perto do topo ou do fundo
  d.t = setInterval(() => {
    if (d.y < 80) scrollBy(0, -14);
    else if (d.y > innerHeight - 80) scrollBy(0, 14);
    dragMove(d.x, d.y);
  }, 30);
}
function dragMove(x, y) {
  const d = drag;
  if (!d || !d.on) return;
  d.x = x;
  d.y = y;
  d.g.style.left = x - 30 + "px";
  d.g.style.top = y - (d.touch ? 78 : 28) + "px";
  const t = slotAt(x, y),
    k = t && t.dataset.slot !== d.k ? t.dataset.slot : null;
  if (k !== d.over) {
    document.querySelectorAll("#week .drop").forEach((e) => e.classList.remove("drop"));
    d.over = k;
    if (k) {
      const e = document.querySelector(`#week [data-slot="${k}"]`);
      e && e.classList.add("drop");
    }
  }
}
function dragEnd(ok) {
  const d = drag;
  drag = null;
  if (!d) return;
  clearTimeout(d.lp);
  if (!d.on) return;
  clearInterval(d.t);
  d.g.remove();
  document.body.classList.remove("dragmode");
  document.querySelectorAll("#week .drop,#week .dragging").forEach((e) => e.classList.remove("drop", "dragging"));
  noClick = true;
  setTimeout(() => {
    noClick = false;
  }, 50);
  if (ok && d.over) swapSlots(d.k, d.over);
}
$("week").addEventListener("pointerdown", (e) => {
  const s = e.target.closest(".slot.rec");
  if (!s || e.button > 0) return;
  drag = {
    k: s.dataset.slot,
    src: s,
    x: e.clientX,
    y: e.clientY,
    x0: e.clientX,
    y0: e.clientY,
    on: false,
    touch: e.pointerType !== "mouse",
    over: null,
  };
  if (drag.touch)
    drag.lp = setTimeout(() => {
      if (drag && !drag.on) dragStart();
    }, 380);
});
document.addEventListener("pointermove", (e) => {
  const d = drag;
  if (!d) return;
  if (!d.on) {
    const m = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
    if (d.touch) {
      if (m > 10) {
        clearTimeout(d.lp);
        drag = null;
      }
    } else if (m > 6) {
      d.x = e.clientX;
      d.y = e.clientY;
      dragStart();
    }
    return;
  }
  dragMove(e.clientX, e.clientY);
});
document.addEventListener("pointerup", () => dragEnd(true));
document.addEventListener("pointercancel", () => dragEnd(false));
document.addEventListener(
  "touchmove",
  (e) => {
    if (drag && drag.on) e.preventDefault();
  },
  { passive: false },
);
$("week").addEventListener("contextmenu", (e) => {
  if (e.target.closest(".slot")) e.preventDefault();
});
// depois de arrastar, o "click" que o navegador envia não deve abrir o menu
$("week").addEventListener(
  "click",
  (e) => {
    if (noClick) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
