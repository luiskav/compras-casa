# Publicação

## Pipelines (GitHub Actions)

| Workflow | Quando corre | O que faz |
|---|---|---|
| `ci.yml` | Cada Pull Request e cada push no `dev` | `npm ci`, ESLint, Prettier, testes. Num push no `dev` com tudo verde, lança o `pages.yml` |
| `pages.yml` | Cada merge no `main`, lançado pelo `ci.yml`, ou à mão | Monta o site: `main` na raiz, `dev` em `/dev/`; publica no GitHub Pages |

Nenhum workflow usa segredos.

## Endereços

- Oficial: `https://luiskav.github.io/compras-casa/`
- Teste: `https://luiskav.github.io/compras-casa/dev/` (faixa amarela "AMBIENTE DE TESTE";
  dados locais separados do oficial)
- Versão publicada: `…/versao.txt` mostra o commit de `main` e de `dev`.

## Configuração inicial (Luis, uma vez)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
   - Em repositório **privado**, o GitHub Pages só existe com GitHub Pro/Team.
     Ver as opções em `docs/ACESSO_ESTAGIARIO.md`.
2. **Settings → Actions → General → Workflow permissions:** "Read repository contents" (o
   `ci.yml` pede `actions: write` só no job que lança a publicação).
3. Criar o branch `dev` (já criado) e fazer o primeiro merge no `main` para publicar.

## Lançar à mão

Actions → "Publicar site" → Run workflow (branch `main`).
