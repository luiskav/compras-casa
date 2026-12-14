// Produtos: validação, pesquisa e preços médios.
import { S } from "./estado.js";
import { CATN, starter } from "./catalogo.js";
import { cap, eur, slug } from "./util.js";

/** Valida um produto vindo do armazenamento; devolve null se for inválido. */
export function cleanProd(id, d) {
  if (!d || !d.nome) return null;
  const precos = (Array.isArray(d.precos) ? d.precos : [])
    .map((p) => ({ v: Math.round(Number(p.v)), d: String(p.d || "").slice(0, 10), loja: String(p.loja || "").slice(0, 60), kg: !!p.kg }))
    .filter((p) => p.v > 0);
  return {
    id,
    nome: cap(d.nome),
    cat: CATN.includes(d.cat) ? d.cat : "Outros",
    precos,
    lista: !!d.lista,
    apanhado: !!d.apanhado,
    u: Number(d.u) || 0,
    qtd: String(d.qtd || "").slice(0, 60),
  };
}

/** Todos os produtos: os de partida, substituídos pelos guardados com o mesmo id. */
export const allProds = () => {
  const o = { ...starter };
  for (const k in S.prods) o[k] = S.prods[k];
  return Object.values(o);
};

export const prodOf = (id) => S.prods[id] || starter[id];

/** Encontra o id de um produto pelo nome, tolerando plurais simples ("Ovo" -> "ovos"). */
export const findId = (nome) => {
  const s = slug(nome);
  for (const c of [s, s.replace(/s$/, ""), s + "s", s.replace(/es$/, ""), s.replace(/-/g, "")]) if (c && prodOf(c)) return c;
  return s;
};

/** Preço médio (cêntimos) das últimas 5 compras do produto. */
export const avg = (p) => {
  const l = p.precos.slice(-5);
  return l.length ? Math.round(l.reduce((s, x) => s + x.v, 0) / l.length) : 0;
};

export const priceTag = (p) => {
  const a = avg(p);
  return a ? `≈ ${eur(a)}${p.precos[p.precos.length - 1].kg ? "/kg" : ""}` : "";
};
