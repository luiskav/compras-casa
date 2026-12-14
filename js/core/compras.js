// Compras registadas e orçamento mensal.
import { S } from "./estado.js";

/** Valida uma compra vinda do armazenamento; devolve null se for inválida. */
export function cleanCompra(id, d) {
  if (!d || typeof d.data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.data)) return null;
  const v = Math.round(Number(d.valor));
  if (!isFinite(v) || v <= 0) return null;
  return {
    id,
    data: d.data,
    valor: v,
    loja: String(d.loja || "").slice(0, 60),
    nota: String(d.nota || "").slice(0, 80),
    criado: Number(d.criado) || 0,
    itens: Array.isArray(d.itens) ? d.itens.slice(0, 80) : [],
  };
}

/** Orçamento (cêntimos) do mês ym: o valor próprio do mês ou o valor base. */
export const budget = (ym) => {
  const v = S.orc.meses && S.orc.meses[ym];
  return Number(v ?? S.orc.base) || 0;
};

/** Compras do mês ym, da mais recente para a mais antiga. */
export const monthItems = (ym) =>
  S.compras.filter((c) => c.data.startsWith(ym)).sort((a, b) => b.data.localeCompare(a.data) || b.criado - a.criado);

export const total = (ym) => monthItems(ym).reduce((s, c) => s + c.valor, 0);
