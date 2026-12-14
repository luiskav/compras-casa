// Folha inferior (bottom sheet) e avisos com "Anular" (toast).
import { rt, ui } from "../core/estado.js";
import { $ } from "../core/util.js";

let sheetAt = 0;

/** Abre a folha inferior com o HTML h. */
export const openSheet = (h) => {
  $("sheet").innerHTML = h;
  $("ov").hidden = false;
  sheetAt = Date.now();
};

/** Fecha a folha e cancela um pedido de IA em curso. */
export const closeSheet = () => {
  ui.curSlot = null;
  $("ov").hidden = true;
  $("sheet").innerHTML = "";
  if (rt.ctl) {
    rt.ctl.abort();
    rt.ctl = null;
  }
};

let undoFn = null,
  toastT = null;

/** Aviso no fundo do ecrã durante 6 s. Se undo for dado, mostra o botão "Anular". */
export function toast(msg, undo) {
  $("tmsg").textContent = msg;
  undoFn = undo || null;
  $("tundo").hidden = !undo;
  $("toast").hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    $("toast").hidden = true;
  }, 6000);
}

$("tundo").onclick = () => {
  $("toast").hidden = true;
  if (undoFn) {
    const f = undoFn;
    undoFn = null;
    f();
  }
};

// Toque fora da folha fecha-a (exceto logo a seguir a abrir, para evitar toques duplos).
$("ov").addEventListener("click", (e) => {
  if (e.target.id === "ov" && Date.now() - sheetAt > 700) closeSheet();
});

// Qualquer botão com data-close fecha a folha.
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]")) closeSheet();
});
