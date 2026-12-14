// Ícones SVG (traço) usados nos botões, separadores e categorias.

export const ICONS = {
  cart: '<path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
  meal: '<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2 1.5-3 4-3 8h3"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  pencil: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  magic: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
  people:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
  listadd: '<path d="M4 6h11M4 12h11M4 18h6M18 14v7M14.5 17.5h7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M10 20v-6h4v6"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  home: '<path d="M4 11l8-7 8 7M6 9.5V20h12V9.5"/>',
  bag: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  // categorias de produtos (a chave é o nome da categoria)
  "Frutas e legumes": '<path d="M12 7.5c-3-2-7 0-7 4.5s3 9.5 7 7.5c4 2 7-3 7-7.5s-4-6.5-7-4.5z"/><path d="M12 7.5c0-2 1-3.5 3-4.5"/>',
  "Lacticínios e ovos": '<path d="M8 3h8v3l2 3v12H6V9l2-3z"/><path d="M6 9h12"/>',
  Padaria: '<path d="M5 19v-7H4.5a3.5 3.5 0 0 1 0-7h15a3.5 3.5 0 0 1 0 7H19v7z"/>',
  "Talho e peixe": '<path d="M3 12c3-4.5 8-5.5 12-2l5-3v10l-5-3c-4 3.5-9 2.5-12-2z"/>',
  Mercearia: '<rect x="6" y="8" width="12" height="13" rx="2"/><path d="M7 4h10v4H7z"/>',
  Congelados: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',
  Bebidas: '<path d="M10 3h4v4l2 3v11H8V10l2-3z"/>',
  Limpeza: '<path d="M8 10h7v11H8zM9.5 10V7h4l4-2.5M9.5 7H7"/>',
  Higiene: '<path d="M12 3.5s6 6.8 6 10.5a6 6 0 0 1-12 0c0-3.7 6-10.5 6-10.5z"/>',
  Outros: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
};

/** Devolve o SVG do ícone n (ou "" se não existir). */
export const ic = (n) => (ICONS[n] ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>` : "");
