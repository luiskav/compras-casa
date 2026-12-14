// Separador "Lista": produtos a comprar, carrinho, recentes e catálogo por categoria.
import { S } from "../core/estado.js";
import { CATN, starter } from "../core/catalogo.js";
import { ic } from "../core/icones.js";
import { allProds, avg, findId, priceTag, prodOf } from "../core/produtos.js";
import { stepQ } from "../core/quantidades.js";
import { $, cap, esc, eur, slug } from "../core/util.js";
import { delProd, putProd } from "../dados/armazenamento.js";
import { closeSheet, openSheet, toast } from "../ui/folha.js";

/** Botão-mosaico de um produto. cls: "buy" (a comprar), "got" (no carrinho) ou "". */
const tile = (p, cls) =>
  `<button class="tile ${cls}" data-p="${esc(p.id)}">${esc(p.nome)}${p.lista && p.qtd ? `<small class="q">${esc(p.qtd)}</small>` : ""}<small>${esc(priceTag(p))}</small></button>`;

export function renderList() {
  const all = allProds(),
    byName = (a, b) => a.nome.localeCompare(b.nome, "pt");
  const buy = all.filter((p) => p.lista && !p.apanhado).sort((a, b) => CATN.indexOf(a.cat) - CATN.indexOf(b.cat) || byName(a, b));
  const cart = all.filter((p) => p.lista && p.apanhado).sort(byName);
  const sum = (l) => l.reduce((s, p) => s + avg(p), 0),
    known = (l) => l.filter((p) => avg(p)).length;
  const nProd = (n) => `${n} ${n === 1 ? "produto" : "produtos"}`;

  $("buyT").innerHTML = buy.length
    ? buy.map((p) => tile(p, "buy")).join("")
    : `<p class="empty">A lista está vazia. Toque nos produtos abaixo ou escreva acima para adicionar.</p>`;
  $("estBuy").innerHTML = !buy.length
    ? ""
    : known(buy)
      ? `${nProd(buy.length)} · estimativa <span class="num">${eur(sum(buy))}</span>${known(buy) < buy.length ? ` <span class="small">(${known(buy)} com preço)</span>` : ""}`
      : `${nProd(buy.length)} · sem preços ainda`;

  $("cartSec").hidden = !cart.length;
  $("finish").hidden = !cart.length;
  $("cartT").innerHTML = cart.map((p) => tile(p, "got")).join("");
  const nRec = `${cart.length} ${cart.length === 1 ? "recolhido" : "recolhidos"}`;
  $("estCart").innerHTML = !cart.length ? "" : known(cart) ? `${nRec} · <span class="num">${eur(sum(cart))}</span>` : nRec;

  const rec = all
    .filter((p) => !p.lista && p.u)
    .sort((a, b) => b.u - a.u)
    .slice(0, 12);
  $("recentSec").hidden = !rec.length;
  $("recentT").innerHTML = rec.map((p) => tile(p, "")).join("");

  $("cats").innerHTML = CATN.map((c) => {
    const l = all.filter((p) => p.cat === c && !p.lista).sort(byName);
    return l.length
      ? `<details class="cat"><summary>${ic(c)}${esc(c)} <span class="small" style="margin-left:auto;margin-right:12px">${l.length}</span></summary><div class="tiles">${l.map((p) => tile(p, "")).join("")}</div></details>`
      : "";
  }).join("");

  const qq = S.q.trim();
  $("searchSec").hidden = !qq;
  if (qq) {
    const n = slug(qq),
      hits = all
        .filter((p) => slug(p.nome).includes(n))
        .sort(byName)
        .slice(0, 18);
    const exact = hits.some((p) => slug(p.nome) === n);
    $("searchT").innerHTML =
      hits.map((p) => tile(p, p.lista && !p.apanhado ? "buy" : "")).join("") +
      (exact ? "" : `<button class="tile new" data-new="1">+ Adicionar<br>«${esc(cap(qq))}»</button>`);
  }
}

/** Toque num produto: fora da lista -> na lista -> no carrinho -> volta à lista. */
function tapProd(id) {
  const p = prodOf(id);
  if (!p) return;
  const old = { ...p };
  const n = { ...p };
  if (!p.lista) {
    n.lista = true;
    n.apanhado = false;
    n.u = Date.now();
  } else if (!p.apanhado) n.apanhado = true;
  else n.apanhado = false;
  putProd(n);
  if (S.q) {
    S.q = "";
    $("q").value = "";
    renderList();
  }
  if (old.lista && !old.apanhado) toast(`${n.nome} no carrinho`, () => putProd(old));
}

document.addEventListener("click", (e) => {
  const t = e.target.closest(".tile");
  if (!t || !t.closest("#v-lista")) return;
  if (tileLP.fired) {
    tileLP.fired = false;
    e.preventDefault();
    return;
  }
  if (t.dataset.p) tapProd(t.dataset.p);
  else if (t.dataset.new) addNew();
});

// ---- dedo pressionado (long-press) num produto abre a folha de quantidade e preços ----
const tileLP = { t: null, fired: false, x: 0, y: 0 };
const listEl = $("v-lista");
listEl.addEventListener("pointerdown", (e) => {
  const t = e.target.closest(".tile[data-p]");
  if (!t || e.button > 0) return;
  tileLP.fired = false;
  tileLP.x = e.clientX;
  tileLP.y = e.clientY;
  clearTimeout(tileLP.t);
  tileLP.t = setTimeout(() => {
    tileLP.fired = true;
    try {
      navigator.vibrate && navigator.vibrate(20);
    } catch (_) {
      /* sem vibração */
    }
    openQty(t.dataset.p);
  }, 450);
});
listEl.addEventListener("pointermove", (e) => {
  if (tileLP.t && Math.hypot(e.clientX - tileLP.x, e.clientY - tileLP.y) > 10) {
    clearTimeout(tileLP.t);
    tileLP.t = null;
  }
});
["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
  listEl.addEventListener(ev, () => {
    clearTimeout(tileLP.t);
    tileLP.t = null;
  }),
);
listEl.addEventListener("contextmenu", (e) => {
  if (e.target.closest(".tile")) e.preventDefault();
});

/** Folha de um produto: quantidade, preços, categoria, apagar. */
function openQty(id) {
  const p = prodOf(id);
  if (!p) return;
  let precosHtml;
  if (!p.precos.length) {
    precosHtml = `<p class="small" style="margin:0 0 12px">Ainda sem preços: aparecem depois de registar uma compra com este produto.</p>`;
  } else {
    const last = p.precos[p.precos.length - 1],
      kg = last.kg ? "/kg" : "";
    let best = null;
    p.precos.forEach((x) => {
      if (!best || x.v < best.v) best = x;
    });
    precosHtml = `<dl class="rows" style="border:0;margin:0 0 12px;padding:0"><div><dt>Último preço</dt><dd><span class="num">${eur(last.v)}${kg}</span> <span class="small">${esc(last.loja)} · ${esc(last.d.split("-").reverse().join("/"))}</span></dd></div><div><dt>Preço médio</dt><dd class="num">${eur(avg(p))}${kg}</dd></div>${best.loja ? `<div><dt>Mais barato</dt><dd><span class="num">${eur(best.v)}${kg}</span> <span class="small">${esc(best.loja)}</span></dd></div>` : ""}</dl>`;
  }
  openSheet(`<div class="sh"><h3>${esc(p.nome)}</h3><button class="ghost" data-close>Fechar</button></div>
  <p class="small" style="margin:0 0 10px">${p.lista ? (p.apanhado ? "Está no carrinho." : "Está na lista de compras.") : "Não está na lista."}</p>
  ${precosHtml}
  <label class="small" style="display:grid;gap:6px">Quantidade
   <div class="ctr" style="gap:8px"><button type="button" id="qDec" aria-label="Menos">−</button><input class="in num" id="qIn" maxlength="60" style="font-size:20px;text-align:center" placeholder="Ex.: 6, 500 g, 2 pacotes"><button type="button" id="qInc" aria-label="Mais">+</button></div></label>
  <div class="tiles" style="grid-template-columns:repeat(auto-fill,minmax(70px,1fr));margin:12px 0">${["1", "2", "6", "12", "250 g", "500 g", "1 kg", "1 l"].map((x) => `<button type="button" class="tile" style="min-height:48px" data-qs="${x}">${x}</button>`).join("")}</div>
  <div class="acts"><button class="btn y" id="qOk">${p.lista ? "Guardar" : "Pôr na lista"}</button>${p.lista ? `<button class="ghost" id="qRm">Tirar da lista</button>` : ""}</div>
  <details style="margin-top:16px"><summary class="small" style="min-height:44px;display:flex;align-items:center;cursor:pointer">Mais opções</summary>
   <label class="small" style="display:grid;gap:4px;margin:6px 0 12px">Categoria<select class="in" id="qCat">${CATN.map((c) => `<option${c === p.cat ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
   <div class="acts">${p.precos.length ? `<button class="ghost" id="qClr">Limpar preços</button>` : ""}${S.prods[id] && !starter[id] ? `<button class="ghost" id="qDel">Apagar produto</button>` : ""}</div>
  </details>`);
  $("qCat").onchange = () => {
    const cur = prodOf(id);
    putProd({ ...cur, cat: $("qCat").value });
    toast(`${cur.nome} → ${$("qCat").value}`);
  };
  if ($("qClr"))
    $("qClr").onclick = () => {
      const cur = prodOf(id),
        old = { ...cur };
      putProd({ ...cur, precos: [] });
      closeSheet();
      toast(`Preços de ${cur.nome} limpos`, () => putProd(old));
    };
  if ($("qDel"))
    $("qDel").onclick = () => {
      const old = S.prods[id];
      if (!old) return;
      delProd(id);
      closeSheet();
      toast(`${old.nome} apagado`, () => putProd(old));
    };
  $("qIn").value = p.qtd || "";
  $("qDec").onclick = () => {
    $("qIn").value = stepQ($("qIn").value, -1);
  };
  $("qInc").onclick = () => {
    $("qIn").value = stepQ($("qIn").value, 1);
  };
  $("sheet")
    .querySelectorAll("[data-qs]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          $("qIn").value = b.dataset.qs;
        }),
    );
  const save = () => {
    const q = $("qIn").value.trim().slice(0, 60);
    const cur = prodOf(id);
    putProd({ ...cur, lista: true, apanhado: cur.lista ? cur.apanhado : false, u: cur.lista ? cur.u : Date.now(), qtd: q });
    closeSheet();
    toast(q ? `${cur.nome}: ${q}` : `${cur.nome} na lista`);
  };
  $("qOk").onclick = save;
  $("qIn").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
  });
  if ($("qRm"))
    $("qRm").onclick = () => {
      const cur = prodOf(id),
        old = { ...cur };
      putProd({ ...cur, lista: false, apanhado: false, qtd: "" });
      closeSheet();
      toast(`${cur.nome} tirado da lista`, () => putProd(old));
    };
}

/** Adiciona à lista o produto escrito na pesquisa (cria-o se não existir). */
function addNew() {
  const nome = cap(S.q);
  if (!nome) return;
  const id = findId(nome);
  const p = prodOf(id);
  if (p) {
    if (!p.lista || p.apanhado) putProd({ ...p, lista: true, apanhado: false, u: Date.now() });
  } else putProd({ id, nome, cat: "Outros", precos: [], lista: true, apanhado: false, u: Date.now() });
  S.q = "";
  $("q").value = "";
  renderList();
}

$("q").addEventListener("input", (e) => {
  S.q = e.target.value;
  renderList();
});
$("addf").addEventListener("submit", (e) => {
  e.preventDefault();
  addNew();
});
$("finish").onclick = () => finishCart();

/** Tira da lista tudo o que está no carrinho. Devolve quantos produtos eram. */
export function finishCart() {
  const cart = allProds().filter((p) => p.lista && p.apanhado);
  cart.forEach((p) => putProd({ ...p, lista: false, apanhado: false, qtd: "" }));
  return cart.length;
}
