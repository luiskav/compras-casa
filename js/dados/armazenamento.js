// Camada de dados: guarda e lê compras, produtos, orçamento e planos.
//
// Dois modos:
//  - partilhado: quando a página corre dentro do Claude (window.claude.use("db")), os dados
//    ficam numa base de dados com API ao estilo Firestore (collection/doc/onSnapshot);
//  - local: em qualquer outro sítio (GitHub Pages, servidor local), os dados ficam no
//    localStorage do navegador.
// O ROADMAP prevê um terceiro modo com Supabase. Mantenham as funções exportadas com a mesma
// assinatura para que as vistas não tenham de mudar.
import { S, rt, ui } from "../core/estado.js";
import { cleanCompra } from "../core/compras.js";
import { cleanProd } from "../core/produtos.js";
import { cleanPlan } from "../core/plano.js";
import { $, newId } from "../core/util.js";
import { AMBIENTE } from "../ambiente.js";

// O site de teste usa outra chave para não misturar dados com o site oficial (mesmo domínio).
const LK = AMBIENTE === "dev" ? "compras-casa-dev-v2" : "compras-casa-v2";

export function saveLocal() {
  if (!rt.local) return;
  try {
    localStorage.setItem(LK, JSON.stringify({ compras: S.compras, prods: S.prods, orc: S.orc, plans: S.plans }));
  } catch (e) {
    /* localStorage cheio ou bloqueado: ignora */
  }
}

export function loadLocal() {
  try {
    const j = JSON.parse(localStorage.getItem(LK) || "null");
    if (!j) return;
    S.compras = (j.compras || []).map((c) => cleanCompra(c.id, c)).filter(Boolean);
    for (const k in j.prods || {}) {
      const p = cleanProd(k, j.prods[k]);
      if (p) S.prods[k] = p;
    }
    if (j.orc) S.orc = { ...S.orc, ...j.orc };
    if (j.plans) S.plans = j.plans;
  } catch (e) {
    /* dados locais corrompidos: começa vazio */
  }
}

/** Fila por chave: as escritas ao mesmo documento acontecem pela ordem em que foram pedidas. */
const filas = {};
export const queued = (key, fn) => (filas[key] = (filas[key] || Promise.resolve()).catch(() => {}).then(fn));

export const status = (t) => {
  $("status").textContent = t;
};

/** Mostra um erro de escrita compreensível. */
export const werr = (e) =>
  status(
    e && e.code === "invalid_argument"
      ? "Não tem permissão para alterar estes dados."
      : e && e.code === "quota_exceeded"
        ? "O espaço de dados está cheio."
        : "Não foi possível guardar. Tente outra vez.",
  );

/** Guarda um produto (atualiza logo a interface; a escrita remota vai para a fila). */
export function putProd(p) {
  S.prods[p.id] = p;
  saveLocal();
  ui.render();
  if (!rt.db) return Promise.resolve();
  const body = {
    nome: p.nome,
    cat: p.cat,
    precos: p.precos.slice(-12),
    lista: p.lista,
    apanhado: p.apanhado,
    u: p.u,
    qtd: p.lista ? p.qtd || "" : "",
  };
  return queued("p/" + p.id, () => rt.db.collection("produtos").doc(p.id).set(body)).catch(werr);
}

/** Apaga um produto guardado. */
export function delProd(id) {
  delete S.prods[id];
  saveLocal();
  ui.render();
  if (rt.db) queued("p/" + id, () => rt.db.collection("produtos").doc(id).delete()).catch(werr);
}

export async function putCompra(c) {
  if (rt.db) {
    const b = { data: c.data, valor: c.valor, loja: c.loja, nota: c.nota, criado: c.criado };
    if (c.itens && c.itens.length) b.itens = c.itens;
    await rt.db.collection("compras").doc(c.id).set(b);
  } else {
    const i = S.compras.findIndex((x) => x.id === c.id);
    if (i >= 0) S.compras[i] = c;
    else S.compras.push(c);
    saveLocal();
    ui.render();
  }
}

export async function delCompra(id) {
  if (rt.db) await rt.db.collection("compras").doc(id).delete();
  else {
    S.compras = S.compras.filter((c) => c.id !== id);
    saveLocal();
    ui.render();
  }
}

export async function putOrc(o) {
  S.orc = o;
  if (rt.db) await rt.db.doc("config/orcamento").set(o);
  else saveLocal();
  ui.render();
}

// ---------- planos semanais ----------
let planUnsub = null;

/** Carrega (e fica a ouvir) o plano da semana S.wk. */
export function loadPlan() {
  if (planUnsub) {
    planUnsub();
    planUnsub = null;
  }
  if (!rt.db) {
    S.plan = cleanPlan(S.plans[S.wk]);
    ui.render();
    return;
  }
  S.plan = { slots: {}, receitas: {}, pessoas: {} };
  ui.render();
  planUnsub = rt.db.doc("planos/" + S.wk).onSnapshot(
    (d) => {
      S.plan = cleanPlan(d.exists ? d.data() : null);
      ui.render();
    },
    () => status("Não foi possível ler o plano da semana."),
  );
}

/** Guarda o plano visível (e apaga as receitas que já não estão em nenhuma refeição). */
export function savePlan() {
  const used = new Set(Object.values(S.plan.slots));
  for (const id in S.plan.receitas) if (!used.has(id)) delete S.plan.receitas[id];
  const wk = S.wk,
    body = JSON.parse(JSON.stringify(S.plan));
  ui.render();
  if (!rt.db) {
    S.plans[wk] = body;
    saveLocal();
    return Promise.resolve();
  }
  return queued("plan/" + wk, () => rt.db.doc("planos/" + wk).set(body)).catch(werr);
}

/** Lê o plano de outra semana (sem mudar a semana visível). */
export async function readPlan(wk) {
  if (!rt.db) return cleanPlan(S.plans[wk]);
  const d = await rt.db.doc("planos/" + wk).get();
  return cleanPlan(d.exists ? d.data() : null);
}

export async function writePlan(wk, p) {
  const body = JSON.parse(JSON.stringify(p));
  if (!rt.db) {
    S.plans[wk] = body;
    saveLocal();
    return;
  }
  return queued("plan/" + wk, () => rt.db.doc("planos/" + wk).set(body));
}

/** Põe a receita r na refeição k da semana visível. */
export function putRec(k, r) {
  const id = newId();
  S.plan.receitas[id] = r;
  S.plan.slots[k] = id;
  return savePlan();
}

// ---------- arranque ----------
/** Liga à base de dados partilhada, ou passa ao modo local se não existir. */
export async function ligarDados() {
  try {
    rt.db = await window.claude?.use?.("db");
  } catch (e) {
    rt.db = null;
  }
  if (!rt.db) {
    rt.local = true;
    loadLocal();
    loadPlan();
    status("Modo local: os dados ficam apenas neste navegador.");
    return;
  }
  const db = rt.db;
  let ok = 0;
  const timer = setTimeout(() => {
    if (ok < 2) status("Ainda não foi possível ligar aos dados guardados…");
  }, 10000);
  const done = (m) => {
    if (!m.fromCache && ++ok === 2) {
      clearTimeout(timer);
      status("");
    }
  };
  db.collection("compras").onSnapshot(
    (s) => {
      S.compras = s.docs.map((d) => cleanCompra(d.id, d.data())).filter(Boolean);
      done(s.metadata);
      ui.render();
    },
    () => {
      clearTimeout(timer);
      status("Não foi possível ler as compras guardadas.");
    },
  );
  db.collection("produtos").onSnapshot(
    (s) => {
      const o = {};
      s.docs.forEach((d) => {
        const p = cleanProd(d.id, d.data());
        if (p) o[d.id] = p;
      });
      S.prods = o;
      done(s.metadata);
      ui.render();
    },
    () => {
      clearTimeout(timer);
      status("Não foi possível ler os produtos guardados.");
    },
  );
  loadPlan();
  db.doc("config/orcamento").onSnapshot(
    (d) => {
      const o = d.exists ? d.data() : null;
      if (o && Number(o.base) > 0)
        S.orc = {
          base: Number(o.base),
          meses: typeof o.meses === "object" && o.meses ? o.meses : {},
          agregado: Number(o.agregado) || 4,
          refeicoes: Number(o.refeicoes) || 14,
          prefs: String(o.prefs || "").slice(0, 300),
          tipos: o.tipos && typeof o.tipos === "object" ? o.tipos : {},
          tempoMax: Number(o.tempoMax) || 0,
        };
      ui.render();
    },
    () => {},
  );
}
