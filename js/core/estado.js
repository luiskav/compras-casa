// Estado partilhado da aplicação. Todos os módulos leem e alteram estes objetos.
import { today, curYm, addD, monday } from "./util.js";

/** Dados e estado da interface. */
export const S = {
  compras: [], // compras registadas (valor em cêntimos)
  prods: {}, // produtos guardados (os de partida estão em catalogo.js)
  orc: { base: 40000, meses: {}, agregado: 4, refeicoes: 14 }, // orçamento e agregado familiar
  ym: curYm, // mês visível no Orçamento
  editId: null, // compra em edição
  view: "lista", // separador ativo
  q: "", // pesquisa na Lista
  pq: "", // pesquisa na vista Preços
  wk: addD(monday(today), 7), // segunda-feira da semana visível no planeador (começa na próxima)
  plan: { slots: {}, receitas: {}, pessoas: {} }, // plano da semana visível
  plans: {}, // planos de todas as semanas (só no modo local)
};

/** Ligações externas, preenchidas no arranque. */
export const rt = {
  db: null, // base de dados partilhada (runtime do Claude) — null no modo local
  local: false, // true quando os dados ficam no localStorage do navegador
  sample: null, // acesso ao modelo de IA (runtime do Claude) — null se não existir
  canImg: false, // o modelo aceita imagens (leitura de recibos)
  ctl: null, // AbortController do pedido de IA em curso
};

/** Ganchos da interface (evitam importações circulares entre módulos). */
export const ui = {
  render: () => {}, // definido em main.js
  curSlot: null, // refeição aberta na folha inferior
};
