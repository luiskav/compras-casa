// Ponto de entrada: liga as vistas, define o render global, as rotas (#lista, #refeicoes, #orcamento)
// e arranca a ligação aos dados e à IA.
import { S, ui } from "./core/estado.js";
import { LOJAS } from "./core/catalogo.js";
import { budget, total } from "./core/compras.js";
import { ic } from "./core/icones.js";
import { allProds } from "./core/produtos.js";
import { $, curYm, esc, eur } from "./core/util.js";
import { AMBIENTE } from "./ambiente.js";
import { ligarDados } from "./dados/armazenamento.js";
import { ligarIA } from "./ia/ia.js";
import { renderList } from "./vistas/lista.js";
import { renderBudget, resetForm } from "./vistas/orcamento.js";
import { renderPrices } from "./vistas/precos.js";
import { renderPlan } from "./vistas/refeicoes.js";
import "./vistas/planear.js";
import "./vistas/ingredientes.js";
import "./vistas/recibo.js";

const VISTAS = ["lista", "refeicoes", "orcamento"];

/** Volta a desenhar o cabeçalho e a vista ativa. Chamado sempre que os dados mudam. */
function render() {
  const rest = budget(curYm) - total(curYm);
  $("chip").innerHTML = rest < 0 ? `Excedido em <b class="num">${eur(-rest)}</b>` : `Restam <b class="num">${eur(rest)}</b> este mês`;
  $("chip").classList.toggle("over", rest < 0);
  $("prodNames").innerHTML = allProds()
    .map((p) => `<option value="${esc(p.nome)}">`)
    .join("");
  if (S.view === "lista") renderList();
  else if (S.view === "refeicoes") renderPlan();
  else if (S.view === "orcamento") renderBudget();
  else renderPrices();
}
ui.render = render;

function route() {
  const h = location.hash.slice(1);
  S.view = VISTAS.includes(h) ? h : "lista";
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "v-" + S.view));
  document.querySelectorAll(".tabs a").forEach((a) => a.classList.toggle("on", a.dataset.v === S.view));
  render();
}
window.addEventListener("hashchange", route);
$("chip").onclick = () => {
  location.hash = "orcamento";
};

$("lojas").innerHTML = LOJAS.map((l) => `<option value="${esc(l)}">`).join("");
document.querySelectorAll("[data-ic]").forEach((el) => el.insertAdjacentHTML("afterbegin", ic(el.dataset.ic)));
if (AMBIENTE === "dev") {
  document.body.classList.add("amb-dev");
  document.title = "[TESTE] " + document.title;
}
resetForm();
route();

ligarIA();
ligarDados();
