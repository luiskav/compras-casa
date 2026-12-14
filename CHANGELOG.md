# Changelog

Formato: secções por versão, da mais recente para a mais antiga. Cada PR acrescenta uma linha em
"Por publicar"; quando o Luis faz merge de `dev` para `main`, essa secção passa a ter número e data.

## Por publicar

## 0.1.0 — 2026-12-14

### Mudado
- O HTML único gerado por IA foi dividido em `index.html`, `css/` (7 ficheiros) e `js/` (módulos ES
  em `core`, `dados`, `ia`, `ui`, `vistas`), sem build. Comportamento e aspeto iguais ao original.
- Lógica pura (datas, euros, quantidades, produtos, compras, plano) separada do DOM e testada.

### Acrescentado
- Site de teste em `/dev/` com faixa amarela e dados locais separados do site oficial.
- ESLint, Prettier e 14 testes unitários (`node --test`).
- CI (GitHub Actions) em cada PR e publicação no GitHub Pages (`main` na raiz, `dev` em `/dev/`).
- Documentação: README, CONTRIBUTING, arquitetura, dados, deploy, acesso de estagiários e roadmap de 150 h.
- Modelos de PR e de issues, CODEOWNERS, devcontainer (Codespaces).
