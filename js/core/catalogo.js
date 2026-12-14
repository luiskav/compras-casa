// Catálogo inicial: lojas sugeridas, categorias e produtos que já aparecem na primeira utilização.
import { slug } from "./util.js";

export const LOJAS = [
  "Continente",
  "Pingo Doce",
  "Lidl",
  "Aldi",
  "Intermarché",
  "Mercadona",
  "Minipreço",
  "Auchan",
  "E.Leclerc",
  "Mercearia do bairro",
];

/** Categoria -> produtos (separados por vírgula). A ordem das categorias é a ordem na lista de compras. */
export const CATS = {
  "Frutas e legumes": "Bananas,Maçãs,Laranjas,Peras,Limões,Tomate,Alface,Cebolas,Batatas,Cenouras,Alho,Courgette,Brócolos",
  "Lacticínios e ovos": "Leite,Iogurtes,Queijo,Manteiga,Ovos,Natas,Fiambre",
  Padaria: "Pão,Pão de forma,Tostas",
  "Talho e peixe": "Frango,Carne picada,Febras,Peixe fresco,Bacalhau,Salmão",
  Mercearia: "Arroz,Massa,Azeite,Óleo,Açúcar,Farinha,Sal,Café,Cereais,Atum,Feijão,Grão,Polpa de tomate,Bolachas",
  Congelados: "Legumes congelados,Ervilhas,Douradinhos,Gelado",
  Bebidas: "Água,Sumo,Cerveja,Vinho",
  Limpeza: "Detergente da loiça,Detergente da roupa,Lixívia,Papel de cozinha,Sacos do lixo,Esponjas",
  Higiene: "Papel higiénico,Pasta de dentes,Gel de banho,Champô",
  Outros: "",
};

export const CATN = Object.keys(CATS);

/** Produtos de partida, indexados pelo id (slug do nome). */
export const starter = {};
CATN.forEach((c) =>
  CATS[c]
    .split(",")
    .filter(Boolean)
    .forEach((n) => {
      starter[slug(n)] = { id: slug(n), nome: n, cat: c, precos: [], lista: false, apanhado: false, u: 0 };
    }),
);
