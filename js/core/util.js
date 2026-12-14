// Funções utilitárias puras (sem estado). Podem ser importadas nos testes (Node).

export const $ = (id) => document.getElementById(id);

const fmt = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
/** Formata cêntimos como euros: 1234 -> "12,34 €". */
export const eur = (c) => fmt.format((c || 0) / 100);

/** Escapa texto para inserir em HTML. */
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const pad = (n) => String(n).padStart(2, "0");

export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Data de arranque da app (nota: não muda se a página ficar aberta depois da meia-noite — ver ROADMAP).
export const now = new Date();
export const today = isoOf(now);
export const curYm = today.slice(0, 7);

/** "2026-12" -> "Dezembro de 2026" (ou "Dez" com short). */
export const ymLabel = (ym, short) => {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-PT", short ? { month: "short" } : { month: "long", year: "numeric" })
    .format(new Date(y, m - 1, 1))
    .replace(".", "")
    .replace(/^./, (c) => c.toUpperCase());
};

/** Avança/recua d meses: shiftYm("2026-12", 1) -> "2027-01". */
export const shiftYm = (ym, d) => {
  const [y, m] = ym.split("-").map(Number);
  const t = new Date(y, m - 1 + d, 1);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}`;
};

/** Lê um valor em euros escrito pelo utilizador e devolve cêntimos (ou null). "54,30" -> 5430. */
export const parseEur = (s) => {
  s = String(s).trim().replace(/\s|€/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const v = Number(s);
  return isFinite(v) && v > 0 ? Math.round(v * 100) : null;
};

/** Identificador a partir de um nome: "Pão de forma" -> "pao-de-forma". */
export const slug = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "x";

/** Primeira letra maiúscula, máximo 50 caracteres. */
export const cap = (s) => {
  s = String(s || "")
    .trim()
    .slice(0, 50);
  return s ? s[0].toUpperCase() + s.slice(1) : "";
};

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---- datas no formato AAAA-MM-DD ----
export const dOf = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addD = (s, n) => {
  const d = dOf(s);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
/** Segunda-feira da semana do dia s. */
export const monday = (s) => {
  const d = dOf(s);
  return addD(s, -((d.getDay() + 6) % 7));
};
