# Como contribuir

## Branches

| Branch | Para quê | Quem escreve |
|---|---|---|
| `main` | Versão oficial, publicada na raiz do site | Só o Luis, por Pull Request vindo do `dev` |
| `dev` | Integração; publicada em `/dev/` (site de teste) | Só por Pull Request revisto pelo Luis |
| `tarefa/<n>-<descricao>` | Uma tarefa do roadmap (ex.: `tarefa/1.2-data-hoje`) | Estagiário |
| `bug/<descricao>` | Correção de um erro | Estagiário |

Nunca fazer push direto para `main` ou `dev`.

## Passo a passo de uma tarefa

1. Escolher a issue seguinte do milestone da fase atual e atribuí-la a si próprio.
2. Criar o branch a partir do `dev` atualizado:
   ```bash
   git switch dev && git pull
   git switch -c tarefa/1.2-data-hoje
   ```
3. Trabalhar em commits pequenos. Mensagens em português, no imperativo, a dizer o porquê
   quando não é óbvio:
   ```
   Atualiza a data de hoje quando a página volta a estar visível

   Se a app ficava aberta de um dia para o outro, o talão mostrava o dia anterior. (#12)
   ```
4. `npm run check` tem de passar. Testar no navegador em largura de telemóvel (≈400 px).
5. Abrir o Pull Request **para `dev`**, preencher o modelo e ligar a issue (`Closes #12`).
6. Responder aos comentários da revisão com novos commits no mesmo branch.
7. Depois do merge, ver o resultado no site de teste (`/dev/`) e registar as horas na issue.

## Definição de "feito"

Uma tarefa só está feita quando:

- cumpre os critérios de aceitação da issue;
- tem testes para a lógica nova (funções em `js/core/` são sempre testadas);
- `npm run check` passa no CI;
- a documentação foi atualizada (`README.md`, `docs/…`) e há uma linha no `CHANGELOG.md`
  (secção "Por publicar");
- foi revista e aprovada pelo Luis;
- as horas estão registadas na issue.

## Regras do código

- **Sem build e sem frameworks.** HTML, CSS e módulos ES que o navegador lê diretamente.
  Uma dependência nova (biblioteca) precisa de acordo do Luis na issue.
- **Lógica pura em `js/core/`**: sem `document`, sem `window`, sem `localStorage`. Assim pode ser
  testada com `node --test`.
- **Uma vista por ficheiro** em `js/vistas/`. As vistas não importam o `main.js`; para pedir um
  redesenho usam `ui.render()` (ver `docs/ARQUITETURA.md`).
- **Dados só através de `js/dados/`.** Nenhuma vista fala diretamente com `localStorage` ou com a
  base de dados.
- **Texto da interface em português de Portugal** (Acordo Ortográfico de 1990), tratamento por
  "você" implícito, como no resto da app.
- Valores em dinheiro guardam-se sempre em **cêntimos** (inteiros).
- Acessibilidade: botões com pelo menos 44×44 px, `aria-label` em botões só com ícone, contraste
  suficiente nos dois temas (claro e escuro).
- Nunca pôr chaves, tokens, emails ou dados pessoais reais no código, nos testes ou nas issues.

## Ferramentas

- `npm start` — servidor local em http://localhost:8080 (sem cache)
- `npm test` — testes unitários
- `npm run lint` — ESLint
- `npm run format` — Prettier (corrige); `npm run format:check` — só verifica

## Ajuda de IA

Pode usar assistentes de IA, mas é responsável por cada linha que entrega: tem de a perceber,
testar e saber explicar na revisão. Indique no PR quando uma parte grande foi gerada por IA.
