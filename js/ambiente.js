// Ambiente em que a página está a correr. Decide a chave do armazenamento local e a faixa de teste.
//  - "dev":      site de teste, publicado a partir do branch dev em .../dev/
//  - "local":    servidor no computador (npm start)
//  - "producao": site oficial, publicado a partir do branch main
export const AMBIENTE = /\/dev\//.test(location.pathname)
  ? "dev"
  : ["localhost", "127.0.0.1"].includes(location.hostname)
    ? "local"
    : "producao";
