# Instruções para assistentes de IA neste repositório

- Ler `CONTRIBUTING.md` e `docs/ARQUITETURA.md` antes de alterar código.
- Sem build, sem frameworks, sem dependências novas no navegador sem acordo na issue.
- Lógica pura em `js/core/` (sem DOM) e com testes em `tests/`. Dados só através de `js/dados/`.
- Interface e documentação em português de Portugal. Dinheiro em cêntimos.
- Nunca escrever chaves, tokens ou dados pessoais no repositório.
- Antes de terminar: `npm run check`, atualizar a documentação afetada e o `CHANGELOG.md`.
- Commits para `dev` só por Pull Request; nunca para `main`.
