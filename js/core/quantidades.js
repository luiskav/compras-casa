// Quantidades em texto livre ("500 g", "2 latas", "1,5 kg"): somar, escalar e comparar.

/** Aumenta/diminui uma quantidade com um passo adequado à unidade. */
export function stepQ(s, dir) {
  s = String(s || "").trim();
  const m = s.match(/^(\d+(?:[.,]\d+)?)(\s*)(.*)$/);
  if (!m) return dir > 0 ? (s ? "1 " + s : "1") : s;
  let v = parseFloat(m[1].replace(",", ".")),
    st = 1;
  const u = m[3].toLowerCase();
  if (/^(g|ml)\b/.test(u)) st = v >= 500 ? 100 : 50;
  else if (/^(kg|l)\b/.test(u)) st = 0.5;
  v = Math.round((v + dir * st) * 100) / 100;
  if (v <= 0) return s;
  return String(v).replace(".", ",") + m[2] + m[3];
}

/** Multiplica a quantidade s pelo fator f, arredondando conforme a unidade. */
export function scaleQ(s, f) {
  if (!isFinite(f) || Math.abs(f - 1) < 0.01) return s;
  const m = String(s)
    .trim()
    .match(/^(\d+(?:[.,]\d+)?)(\s*)(.*)$/);
  if (!m) return s;
  let v = parseFloat(m[1].replace(",", ".")) * f;
  const u = m[3].toLowerCase();
  if (/^(kg|l)\b/.test(u)) v = Math.round(v * 100) / 100;
  else if (/^(g|ml|cl)\b/.test(u)) v = Math.max(5, Math.round(v / 5) * 5);
  else v = Math.max(1, Math.ceil(v - 0.01));
  return String(v).replace(".", ",") + m[2] + m[3];
}

/** Soma uma lista de quantidades por unidade (kg->g, l/cl->ml). O que não se percebe vai para "other". */
export function qParse(list) {
  const tot = {},
    other = [];
  for (const s of list) {
    const m = String(s || "")
      .trim()
      .toLowerCase()
      .match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|cl|un|unid\.?|unidades?|dentes?|latas?|embalag\w*)?$/);
    if (!m) {
      if (s && !other.includes(s)) other.push(s);
      continue;
    }
    let v = parseFloat(m[1].replace(",", ".")),
      u = (m[2] || "").replace(/^unid.*|^unidades?$/, "").replace(/^un$/, "");
    if (u === "kg") {
      v *= 1000;
      u = "g";
    }
    if (u === "l") {
      v *= 1000;
      u = "ml";
    }
    if (u === "cl") {
      v *= 10;
      u = "ml";
    }
    tot[u] = (tot[u] || 0) + v;
  }
  return { tot, other };
}

const qf = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

export const qFmt = (tot) =>
  Object.entries(tot)
    .filter(([, v]) => v > 0)
    .map(([u, v]) =>
      u === "g"
        ? v >= 1000
          ? qf(v / 1000) + " kg"
          : qf(v) + " g"
        : u === "ml"
          ? v >= 1000
            ? qf(v / 1000) + " l"
            : qf(v) + " ml"
          : qf(v) + (u ? " " + u : ""),
    )
    .join(" + ");

/** ["200 g","300 g","1 lata"] -> "500 g + 1 lata" (máx. 60 caracteres). */
export function sumQ(list) {
  const { tot, other } = qParse(list);
  return [qFmt(tot), ...other].filter(Boolean).join(" + ").slice(0, 60);
}

/**
 * Compara o que as receitas precisam (need, lista) com o que já está na lista (haveTxt).
 * Estados: "semqtd" (na lista sem quantidade), "incerto", "falta" (+ falta) ou "chega".
 */
export function qCompare(need, haveTxt) {
  const N = qParse(need),
    H = qParse([haveTxt]);
  if (!haveTxt) return { state: "semqtd" };
  if (N.other.length || H.other.length || !Object.keys(N.tot).length) return { state: "incerto" };
  const miss = {};
  let comparable = false;
  for (const u in N.tot) {
    if (u in H.tot) comparable = true;
    const m = N.tot[u] - (H.tot[u] || 0);
    if (m > 0.001) miss[u] = m;
  }
  if (!comparable) return { state: "incerto" };
  return Object.keys(miss).length ? { state: "falta", falta: qFmt(miss) } : { state: "chega" };
}
