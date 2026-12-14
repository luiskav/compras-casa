// Registar uma compra: fotografar o recibo (leitura por IA) ou registar à mão.
// Em ambos os casos, o utilizador revê os artigos e os preços antes de guardar.
import { rt } from "../core/estado.js";
import { CATN } from "../core/catalogo.js";
import { allProds, findId, prodOf } from "../core/produtos.js";
import { $, cap, esc, eur, newId, parseEur, today } from "../core/util.js";
import { putCompra, putProd, werr } from "../dados/armazenamento.js";
import { closeSheet, openSheet, toast } from "../ui/folha.js";

// Botão "Fotografar recibo": escolher câmara ou galeria.
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-receipt]")) return;
  if (!rt.sample || !rt.canImg) {
    toast("A leitura de recibos não está disponível nesta vista. Registe o valor à mão no Orçamento.");
    return;
  }
  openSheet(
    `<div class="sh"><h3>Recibo</h3><button class="ghost" data-close>Fechar</button></div><div class="menu"><button class="btn y" id="rCam">Tirar fotografia</button><button class="ghost" id="rGal">Escolher da galeria</button></div><p class="small">Ponha o talão direito, bem iluminado e inteiro na fotografia.</p>`,
  );
  $("rCam").onclick = () => {
    $("fileCam").value = "";
    $("fileCam").click();
  };
  $("rGal").onclick = () => {
    $("file").value = "";
    $("file").click();
  };
});

["file", "fileCam"].forEach((id) =>
  $(id).addEventListener("change", () => {
    const f = $(id).files[0];
    if (f) readReceipt(f);
  }),
);

/** Prompt enviado ao modelo com a fotografia do talão. */
function promptRecibo() {
  const known = allProds()
    .map((p) => p.nome)
    .slice(0, 400)
    .join("; ");
  return `A imagem é um talão (recibo) de um supermercado português. Extrai os artigos comprados.
Responde só com JSON neste formato:
{"loja":"Continente","data":"2026-12-03","total":54.32,"itens":[{"texto":"LEITE MG UHT 1L","produto":"Leite","categoria":"Lacticínios e ovos","qtd":6,"kg":false,"preco_unit":0.89,"preco_total":5.34}]}
Regras:
- Valores em euros, número com ponto decimal. "data" no formato AAAA-MM-DD ou null. "total" é o total pago.
- Se uma linha de desconto se refere ao artigo anterior, subtrai-a a esse artigo (preco_total e preco_unit).
- Artigos ao peso: "kg": true, "qtd" em kg e "preco_unit" é o preço por kg.
- Ignora linhas de IVA, subtotal, pagamento, cartão, troco, pontos e cupões gerais.
- Depósito/tara de garrafas ou vasilhame: soma o valor ao artigo a que pertence (ex.: à cerveja) e não o listes como artigo separado.
- Bebidas (cerveja, vinho, água, sumos) vão sempre na categoria "Bebidas".
- "produto": nome genérico curto em português de Portugal, sem marca nem tamanho. Se corresponder a um destes produtos conhecidos, usa exactamente esse nome: ${known}
- "categoria": uma de ${CATN.join(", ")}.`;
}

async function readReceipt(f) {
  openSheet(
    `<h3><span class="spin"></span>A ler o recibo…</h3><p class="small">Pode demorar até um minuto.</p><button class="ghost" id="rStop">Cancelar</button>`,
  );
  $("rStop").onclick = closeSheet;
  rt.ctl = new AbortController();
  try {
    const r = await rt.sample.json(promptRecibo(), { images: [f], signal: rt.ctl.signal });
    rt.ctl = null;
    if (!r || !Array.isArray(r.itens)) throw { code: "invalid_json" };
    reviewReceipt(r);
  } catch (e) {
    if (e && e.code === "cancelled") return;
    const m = {
      not_granted: "Não foi dada permissão para usar o Claude nesta página.",
      rate_limited: "Limite de utilização atingido. Tente mais tarde.",
      image_rejected: "Não foi possível usar esta imagem. Tente outra fotografia.",
      invalid_json: "Não consegui ler o recibo. Tente uma fotografia mais nítida e direita.",
    };
    openSheet(
      `<h3>Recibo não lido</h3><p>${esc(m[e && e.code] || "Ocorreu um erro. Tente outra vez.")}</p><button class="ghost" id="rClose">Fechar</button>`,
    );
    $("rClose").onclick = closeSheet;
  }
}

/**
 * Folha de revisão de uma compra. r = { loja, data, total, itens:[{texto, produto, categoria, qtd, kg, preco_unit, preco_total}] }.
 * manual = true quando vem de "Registar à mão" (o total é a soma dos produtos até o utilizador o mudar).
 */
function reviewReceipt(r, manual) {
  const num = (x) => {
    const v = Number(x);
    return isFinite(v) ? v : 0;
  };
  const its = r.itens
    .slice(0, 80)
    .map((i) => ({
      t: String(i.texto || "").slice(0, 60),
      p: cap(i.produto || i.texto),
      c: CATN.includes(i.categoria) ? i.categoria : "Outros",
      q: num(i.qtd) || 1,
      kg: !!i.kg,
      u: Math.round(num(i.preco_unit) * 100),
      tot: Math.round(num(i.preco_total) * 100),
      on: true,
    }))
    .filter((i) => i.p || manual);
  its.forEach((i) => {
    if (!i.u && i.tot) i.u = Math.round(i.tot / i.q);
    if (!i.tot) i.tot = Math.round(i.u * i.q);
  });
  const sumIt = its.reduce((s, i) => s + i.tot, 0);
  const tot = Math.round(num(r.total) * 100) || sumIt;
  const dt = /^\d{4}-\d{2}-\d{2}$/.test(r.data || "") ? r.data : today;
  let totEdited = !manual;
  const fm = (c) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");

  openSheet(`<div class="sh"><h3>${manual ? "Registar compra à mão" : "Confirmar recibo"}</h3><button class="ghost" id="rX">Cancelar</button></div>
  <div class="three"><label class="small">Loja<input class="in" id="rL" list="lojas" value="${esc(String(r.loja || "").slice(0, 60))}"></label><label class="small">Data<input class="in" type="date" id="rD" value="${esc(dt)}"></label><label class="small">Total pago (€)<input class="in num" id="rT" inputmode="decimal" value="${fm(tot)}"></label></div>
  <p class="small" id="rInfo"></p>
  <div class="rw small" style="font-weight:500"><span>Usar</span><span>Produto</span><span>Qtd</span><span>Preço unit. (€)</span></div>
  <div id="rRows"></div>
  <button type="button" class="ghost" id="rAdd" style="margin-top:10px;width:100%">+ Adicionar produto</button>
  <label style="display:flex;gap:10px;align-items:center;margin:16px 0;min-height:44px"><input type="checkbox" id="rClr" checked style="width:22px;height:22px"> Tirar da lista os produtos que estão no carrinho</label>
  <div class="acts"><button class="btn" id="rOk">Guardar compra e preços</button></div>`);

  /** Lê os campos de cada linha para o array its. */
  const read = () =>
    its.forEach((i, k) => {
      const q = (s) => $("sheet").querySelector(`[${s}="${k}"]`);
      if (!q("data-pn")) return;
      i.p = cap(q("data-pn").value);
      i.u = parseEur(q("data-pu").value) || 0;
      const qq = Number(String(q("data-pq").value).replace(",", "."));
      i.q = qq > 0 ? qq : 1;
      i.on = q("data-k").checked;
      i.tot = Math.round(i.u * i.q);
    });
  /** Atualiza a soma e o aviso de diferença para o total pago. */
  const info = () => {
    const s = its.filter((i) => i.on && i.p && i.u > 0).reduce((a, i) => a + Math.round(i.u * i.q), 0);
    if (!totEdited) $("rT").value = fm(s);
    const t = parseEur($("rT").value) || 0;
    $("rInfo").innerHTML = manual
      ? `Soma dos produtos: <b class="num">${eur(s)}</b>. Escreva o preço de cada unidade; os que ficarem sem preço não são guardados.`
      : `${its.length} artigos lidos, soma ${eur(s)}${Math.abs(s - t) > 5 ? ` <b style="color:var(--over)">· diferente do total, verifique</b>` : ""}. Corrija o nome do produto se for preciso: é o nome que fica na lista e no histórico de preços.`;
  };
  const rows = () => {
    $("rRows").innerHTML = its
      .map(
        (i, k) =>
          `<div class="rw"><input type="checkbox" ${i.on ? "checked" : ""} data-k="${k}" aria-label="Usar ${esc(i.p)}"><input class="in" list="prodNames" data-pn="${k}" value="${esc(i.p)}" placeholder="Produto" aria-label="Produto"><input class="in num" inputmode="decimal" data-pq="${k}" value="${esc(String(Math.round(i.q * 1000) / 1000).replace(".", ","))}" aria-label="Quantidade${i.kg ? " em kg" : ""}" style="text-align:center"><input class="in num" inputmode="decimal" data-pu="${k}" value="${fm(i.u)}" placeholder="0,00" aria-label="Preço unitário">${i.t ? `<span class="orig">${esc(i.t)}</span>` : ""}</div>`,
      )
      .join("");
    info();
  };
  rows();
  $("rRows").addEventListener("input", () => {
    read();
    info();
  });
  $("rRows").addEventListener("change", () => {
    read();
    info();
  });
  $("rT").addEventListener("input", () => {
    totEdited = true;
    info();
  });
  $("rAdd").onclick = () => {
    read();
    its.push({ t: "", p: "", c: "Outros", q: 1, kg: false, u: 0, tot: 0, on: true });
    rows();
    const l = $("sheet").querySelector(`[data-pn="${its.length - 1}"]`);
    l && l.focus();
  };
  $("rX").onclick = closeSheet;
  $("rOk").onclick = async () => {
    read();
    const loja = $("rL").value.trim().slice(0, 60),
      data = $("rD").value || today,
      valor = parseEur($("rT").value);
    if (!valor) {
      $("rT").focus();
      toast("Indique o total pago.");
      return;
    }
    $("rOk").disabled = true;
    $("rOk").textContent = "A guardar…";
    const used = its.filter((i) => i.on && i.p && i.u > 0);
    const clr = $("rClr").checked;
    try {
      await putCompra({
        id: newId(),
        data,
        loja,
        valor,
        nota: `${manual ? "À mão" : "Recibo"} · ${used.length} artigos`,
        criado: Date.now(),
        itens: used.map((i) => ({ p: i.p, v: i.u, q: i.q })),
      });
      // junta o preço pago ao histórico de cada produto (cria os que não existem)
      const touched = {};
      for (const i of used) {
        const id = findId(i.p);
        const base = touched[id] || prodOf(id) || { id, nome: i.p, cat: i.c, precos: [], lista: false, apanhado: false, u: 0 };
        touched[id] = { ...base, precos: [...base.precos, { v: i.u, d: data, loja, kg: i.kg }].slice(-12), u: Date.now() };
      }
      if (clr)
        allProds()
          .filter((p) => p.lista && p.apanhado)
          .forEach((p) => {
            touched[p.id] = { ...(touched[p.id] || p), lista: false, apanhado: false, qtd: "" };
          });
      await Promise.all(Object.values(touched).map(putProd));
      closeSheet();
      toast(`Compra de ${eur(valor)} guardada com ${used.length} preços`);
    } catch (e) {
      werr(e);
      $("rOk").disabled = false;
      $("rOk").textContent = "Guardar compra e preços";
    }
  };
}

// "Registar à mão": parte dos produtos no carrinho (ou, se vazio, da lista) com o último preço conhecido.
$("manualBuy").onclick = () => {
  const cart = allProds().filter((p) => p.lista && p.apanhado),
    src = cart.length ? cart : allProds().filter((p) => p.lista);
  reviewReceipt(
    {
      loja: "",
      data: today,
      total: 0,
      itens: (src.length ? src : [{ nome: "" }]).map((p) => {
        const last = p.precos && p.precos[p.precos.length - 1];
        return { produto: p.nome, categoria: p.cat, qtd: 1, kg: !!(last && last.kg), preco_unit: last ? last.v / 100 : 0 };
      }),
    },
    true,
  );
};
