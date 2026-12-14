// Planeador de refeições: semana, receitas, pessoas por refeição e tipos de prato.
import { S } from "./estado.js";
import { CATN } from "./catalogo.js";
import { addD, cap, dOf, slug } from "./util.js";

/** Refeições de cada dia: [chave, nome]. A chave de uma refeição é "AAAA-MM-DD|a" ou "AAAA-MM-DD|j". */
export const SL = [
  ["a", "Almoço"],
  ["j", "Jantar"],
];

export const wdays = () => [...Array(7)].map((_, i) => addD(S.wk, i));
export const dayFull = (s) => new Intl.DateTimeFormat("pt-PT", { weekday: "long" }).format(dOf(s));
export const dayName = (s) => {
  const t = new Intl.DateTimeFormat("pt-PT", { weekday: "long" }).format(dOf(s));
  return t[0].toUpperCase() + t.slice(1).replace("-feira", "");
};
export const dShort = (s) => new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "short" }).format(dOf(s)).replace(".", "");
/** "2026-12-21|j" -> "jantar de segunda 21 dez" */
export const slotLabel = (k) => {
  const [d, t] = k.split("|");
  return `${t === "a" ? "almoço" : "jantar"} de ${dayName(d).toLowerCase()} ${dShort(d)}`;
};

const TIPO_KEYS = ["peixe", "bacalhau", "carne", "frango", "vegetariano", "massas", "leguminosas", "ovos"];

/** Valida uma receita (vinda da IA ou do armazenamento); devolve null se for inválida. */
export function cleanRec(r) {
  if (!r || !r.nome) return null;
  const ing = (Array.isArray(r.ingredientes) ? r.ingredientes : [])
    .slice(0, 25)
    .map((i) => ({
      produto: cap(i && i.produto),
      qtd: String((i && i.qtd) || "").slice(0, 30),
      cat: CATN.includes(i && (i.categoria || i.cat)) ? i.categoria || i.cat : "Outros",
      despensa: !!(i && i.despensa),
    }))
    .filter((i) => i.produto);
  return {
    comprado: !!r.comprado,
    tipo: TIPO_KEYS.includes(r.tipo) ? r.tipo : "",
    nome: String(r.nome).slice(0, 80),
    tempo: Math.round(Number(r.tempo)) || 0,
    doses: Math.round(Number(r.doses)) || 0,
    ingredientes: ing,
    passos: (Array.isArray(r.passos) ? r.passos : []).slice(0, 10).map((p) => String(p).slice(0, 300)),
  };
}

const SLOT_RE = /^\d{4}-\d{2}-\d{2}\|[aj]$/;

/** Valida o plano de uma semana: { slots, receitas, pessoas }. slots[k] é um id de receita ou "fora". */
export function cleanPlan(o) {
  const p = { slots: {}, receitas: {}, pessoas: {} };
  if (!o) return p;
  for (const k in o.pessoas || {}) {
    const n = Math.round(Number(o.pessoas[k]));
    if (SLOT_RE.test(k) && n >= 1 && n <= 12) p.pessoas[k] = n;
  }
  for (const id in o.receitas || {}) {
    const r = cleanRec(o.receitas[id]);
    if (r) p.receitas[id] = r;
  }
  for (const k in o.slots || {}) {
    const v = String(o.slots[k]);
    if (SLOT_RE.test(k) && (v === "fora" || p.receitas[v])) p.slots[k] = v;
  }
  return p;
}

/** Pessoas no agregado familiar. */
export const agr = () => Math.max(1, Number(S.orc.agregado) || 1);
/** Pessoas na refeição k (por omissão, o agregado). */
export const pesOf = (k) => S.plan.pessoas[k] || agr();
export const pesTxt = (n) => n + (n > 1 ? " pessoas" : " pessoa");

/** Refeições da semana visível ainda sem nada decidido. */
export const freeSlots = () =>
  wdays()
    .flatMap((d) => SL.map(([t]) => d + "|" + t))
    .filter((k) => !S.plan.slots[k]);

/** Tipos de prato: chave, nome, descrição para a IA e desenho SVG (64x64). */
export const TIPOS = [
  {
    k: "peixe",
    n: "Peixe",
    d: "peixe (sem ser bacalhau)",
    s: '<ellipse cx="28" cy="32" rx="20" ry="12" fill="#5fa8c9"/><path d="M45 32 60 19 57 32 60 45Z" fill="#3f86a8"/><path d="M21 22Q28 12 37 22Z" fill="#3f86a8"/><path d="M27 26Q31 32 27 38" stroke="#3f86a8" stroke-width="2" fill="none"/><circle cx="16" cy="29" r="3" fill="#fff"/><circle cx="16" cy="29" r="1.5" fill="#1f2214"/>',
  },
  {
    k: "bacalhau",
    n: "Bacalhau",
    d: "bacalhau",
    s: '<path d="M8 14 54 20Q59 32 54 44L8 50Q15 32 8 14Z" fill="#f3ecd4" stroke="#c4b27e" stroke-width="2"/><path d="M19 22 46 25M17 32H50M19 42 46 39" stroke="#c4b27e" stroke-width="2"/>',
  },
  {
    k: "carne",
    n: "Carne",
    d: "carne de vaca ou porco",
    s: '<path d="M14 22Q20 10 38 12 56 14 54 32 52 50 34 52 16 54 12 40 8 30 14 22Z" fill="#c8553d" stroke="#f3d6c6" stroke-width="4"/><circle cx="24" cy="28" r="5" fill="#f3d6c6"/><path d="M32 30Q40 34 44 42" stroke="#a8402c" stroke-width="2" fill="none"/>',
  },
  {
    k: "frango",
    n: "Frango",
    d: "frango ou peru",
    s: '<path d="M29 37 14 52" stroke="#c4b27e" stroke-width="9" stroke-linecap="round"/><path d="M29 37 14 52" stroke="#f6eedf" stroke-width="6" stroke-linecap="round"/><circle cx="10" cy="51" r="5" fill="#f6eedf" stroke="#c4b27e" stroke-width="1.5"/><circle cx="15" cy="56" r="5" fill="#f6eedf" stroke="#c4b27e" stroke-width="1.5"/><path d="M38 7Q57 9 56 28 54 43 38 41 25 39 25 24 27 9 38 7Z" fill="#d9883b"/><path d="M37 15Q47 15 49 25" stroke="#f0b06a" stroke-width="3" fill="none" stroke-linecap="round"/>',
  },
  {
    k: "vegetariano",
    n: "Vegetariano",
    d: "vegetariano (sem carne nem peixe)",
    s: '<rect x="28" y="34" width="8" height="22" rx="3" fill="#8fbf5a"/><circle cx="21" cy="29" r="11" fill="#4f9a3a"/><circle cx="43" cy="29" r="11" fill="#4f9a3a"/><circle cx="32" cy="19" r="12" fill="#62b047"/>',
  },
  {
    k: "massas",
    n: "Massas",
    d: "massa como base do prato",
    s: '<path d="M42 8 31 30M49 11 37 30" stroke="#8b6b3d" stroke-width="2.5" stroke-linecap="round"/><path d="M15 32Q19 20 24 32 28 18 32 32 36 20 40 32 44 18 49 32" stroke="#e8b33a" stroke-width="3.5" fill="none"/><path d="M7 32H57Q55 55 32 55 9 55 7 32Z" fill="#7ab8a6"/>',
  },
  {
    k: "leguminosas",
    n: "Leguminosas",
    d: "leguminosas (feijão, grão, lentilhas) como base",
    s: '<ellipse cx="22" cy="25" rx="11" ry="7.5" transform="rotate(-25 22 25)" fill="#9c4f2a"/><ellipse cx="43" cy="28" rx="11" ry="7.5" transform="rotate(20 43 28)" fill="#c0703a"/><circle cx="31" cy="45" r="9" fill="#ead9a4" stroke="#c4b27e" stroke-width="1.5"/>',
  },
  {
    k: "ovos",
    n: "Ovos",
    d: "ovos como base do prato",
    s: '<path d="M12 30Q10 14 28 14 40 8 50 18 58 28 52 40 48 54 32 52 14 54 12 40 8 36 12 30Z" fill="#fffdf6" stroke="#d8d2bd" stroke-width="2"/><circle cx="32" cy="32" r="9" fill="#f2b630"/><circle cx="29" cy="29" r="2.5" fill="#fbd97a"/>',
  },
];

const TIPO_RX = {
  bacalhau: /bacalhau/,
  peixe:
    /peixe|salmao|pescada|atum|dourada|robalo|sardinha|carapau|polvo|lula|choco|camarao|marisco|cavala|tamboril|perca|solha|linguado|truta|filete/,
  frango: /frango|peru|galinha|aves/,
  carne:
    /carne|vaca|porco|febra|bife|entrecosto|costeleta|lombo|salsicha|chourico|presunto|bacon|vitela|borrego|cabrito|almondega|hamburguer|picad/,
  massas: /massa|esparguete|lasanha|talharim|macarrao|penne|fusilli|noodles|tagliatelle|ravioli/,
  leguminosas: /feijao|grao|lentilha|ervilha|fava/,
  ovos: /ovo|omelete|tortilha/,
};

/** Tipo de uma receita: o indicado pela IA ou, se faltar, adivinhado pelo nome e ingredientes. */
export function tipoOf(r) {
  if (!r) return "";
  if (r.tipo) return r.tipo;
  const n = slug(r.nome),
    all =
      n +
      " " +
      r.ingredientes
        .filter((i) => !i.despensa)
        .map((i) => slug(i.produto))
        .join(" ");
  for (const k of ["bacalhau", "peixe", "frango", "carne", "massas", "leguminosas", "ovos"]) if (TIPO_RX[k].test(n)) return k;
  for (const k of ["bacalhau", "peixe", "frango", "carne"]) if (TIPO_RX[k].test(all)) return k;
  return "vegetariano";
}

export const tipoSvg = (k) => {
  const t = TIPOS.find((x) => x.k === k);
  return t ? `<svg viewBox="0 0 64 64" aria-hidden="true">${t.s}</svg>` : "";
};

/** Opções de tempo máximo de cozinha: [minutos, rótulo] (0 = sem limite). */
export const TEMPOS = [
  [0, "Sem limite"],
  [20, "Rápido · até 20 min"],
  [30, "Até 30 min"],
  [45, "Até 45 min"],
  [60, "Até 1 hora"],
];
