// Acesso ao modelo de IA (leitura de recibos, sugestões e planeamento de receitas).
//
// Hoje só funciona dentro do Claude (window.claude.use("sample")). Fora do Claude, as funções
// de IA ficam escondidas/indisponíveis. O ROADMAP prevê uma função no servidor (Supabase Edge
// Function) que guarda a chave da API — a chave NUNCA pode estar no código do navegador.
import { S, rt } from "../core/estado.js";
import { CATN } from "../core/catalogo.js";
import { budget } from "../core/compras.js";
import { allProds } from "../core/produtos.js";
import { agr, pesTxt } from "../core/plano.js";
import { curYm, eur, ymLabel } from "../core/util.js";
import { toast } from "../ui/folha.js";

/** Liga ao modelo, se existir, e esconde os botões de recibo quando não há leitura de imagens. */
export async function ligarIA() {
  try {
    rt.sample = await window.claude?.use?.("sample");
    const lim = rt.sample ? await rt.sample.limits().catch(() => null) : null;
    rt.canImg = !!(lim && lim.images);
  } catch (e) {
    rt.sample = null;
  }
  document.querySelectorAll("[data-receipt]").forEach((b) => (b.hidden = !(rt.sample && rt.canImg)));
}

export const aiErr = (e) =>
  ({
    not_granted: "Não foi dada permissão para usar o Claude nesta página.",
    rate_limited: "Limite de utilização atingido. Tente mais tarde.",
    invalid_json: "A resposta veio incompleta. Tente outra vez, talvez com menos refeições.",
  })[e && e.code] || "Ocorreu um erro. Tente outra vez.";

export const needAI = () => {
  if (!rt.sample) {
    toast("As sugestões automáticas não estão disponíveis nesta vista.");
    return false;
  }
  return true;
};

/** Pede JSON ao modelo; vai mostrando em el quantas receitas já foram escritas. */
export async function askAI(prompt, el) {
  rt.ctl = new AbortController();
  return rt.sample.json(prompt, {
    signal: rt.ctl.signal,
    onText: ({ text }) => {
      const n = (text.match(/"nome"/g) || []).length;
      if (el) el.textContent = n ? `A escrever… ${n} receita${n > 1 ? "s" : ""}` : "A pensar…";
    },
  });
}

/**
 * Parte comum dos prompts de receitas: família, orçamento, preferências e formato JSON.
 * nq = número de pessoas fixo (ou null para usar o de cada refeição); livre = sem restringir a cozinha portuguesa.
 */
export function recFormat(nq, livre) {
  const pes = agr(),
    ref = Math.max(1, Number(S.orc.refeicoes) || 1);
  const porRef = Math.round(budget(curYm) / ((ref / 7) * 30.4));
  const known = allProds()
    .map((p) => p.nome)
    .slice(0, 400)
    .join("; ");
  return {
    pes,
    txt: `Família de ${pes} pessoas em Portugal; estamos em ${ymLabel(curYm).toLowerCase()}. Orçamento de supermercado de cerca de ${eur(porRef)} por refeição para a família toda. Preferências e restrições da família: ${S.orc.prefs || "nenhuma indicada"}.
Cada receita é cozinha caseira${livre ? "" : " (portuguesa ou do dia a dia)"}, com ingredientes fáceis de encontrar em supermercados portugueses e ${nq ? `quantidades para ${pesTxt(nq)}` : `quantidades para o número de pessoas indicado em cada refeição ("doses" = esse número)`}.
Formato de cada receita:
{"tipo":"bacalhau","nome":"Bacalhau à Brás","tempo":35,"doses":${nq || pes},"ingredientes":[{"produto":"Bacalhau","qtd":"400 g","categoria":"Talho e peixe","despensa":false}],"passos":["Demolhar e desfiar o bacalhau.","..."]}
Regras:
- "produto": nome genérico curto em português de Portugal, sem marca. Se existir nesta lista, usa exactamente o mesmo nome: ${known}
- "categoria": uma de ${CATN.join(", ")}.
- "despensa": true só para básicos que normalmente já há em casa (sal, pimenta, azeite, óleo, alho, louro, especiarias, açúcar, farinha, vinagre).
- "passos": no máximo 6 passos curtos. "tempo" em minutos (preparação + confeção).
- "tipo": a base do prato, uma destas chaves: peixe (sem ser bacalhau), bacalhau, carne (vaca ou porco), frango (frango ou peru), vegetariano (sem carne nem peixe), massas, leguminosas, ovos.`,
  };
}
