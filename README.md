# Compras da casa

App web para a casa: **lista de compras** (pensada para usar com uma mão no supermercado),
**orçamento mensal** em forma de talão e **planeador de refeições** com receitas sugeridas por IA.

Feita só com HTML, CSS e JavaScript (módulos ES), **sem build**: o navegador abre os ficheiros
tal como estão no repositório.

| Separador | O que faz |
|---|---|
| **Lista** | Toque num produto: vai para "A comprar" → toque outra vez: "No carrinho". Dedo pressionado: quantidade, preços, categoria. Registar a compra (à mão ou por fotografia do recibo) guarda o valor e os preços de cada produto. |
| **Refeições** | Semana com almoço e jantar. A IA planeia a semana ou sugere receitas; os ingredientes passam para a lista, ajustados às pessoas de cada refeição. |
| **Orçamento** | Quanto resta do mês, previsão, gasto por dia/refeição/pessoa, compras do mês, gasto por loja e últimos 6 meses. |

## Arrancar

Num **Codespace** (botão verde "Code" → Codespaces) tudo fica instalado sozinho. No computador:

```bash
npm ci          # instala as ferramentas de desenvolvimento (só é preciso uma vez)
npm start       # abre a app em http://localhost:8080
```

Fora do Claude a app corre em **modo local**: os dados ficam no `localStorage` do navegador e as
funções de IA (recibos, sugestões, planear a semana) ficam indisponíveis — o ROADMAP (Fases 2 e 3)
trata disso com Supabase.

## Verificar antes de cada Pull Request

```bash
npm run check   # = npm run lint + npm run format:check + npm test
npm run format  # corrige a formatação automaticamente
```

## Estrutura

| Pasta / ficheiro | O que tem |
|---|---|
| `index.html` | Todo o HTML dos três separadores |
| `css/` | Um ficheiro por zona: `base`, `cabecalho`, `lista`, `orcamento`, `precos`, `refeicoes`, `folhas` |
| `js/main.js` | Arranque, `render()` global e rotas (`#lista`, `#refeicoes`, `#orcamento`) |
| `js/core/` | Lógica **pura** (sem DOM, testada): utilitários, catálogo, estado, produtos, compras, quantidades, plano |
| `js/dados/` | Guardar e ler dados (modo local ou partilhado) |
| `js/ia/` | Pedidos ao modelo de IA e prompts comuns |
| `js/ui/` | Folha inferior e avisos com "Anular" |
| `js/vistas/` | Cada ecrã: `lista`, `orcamento`, `precos`, `recibo`, `refeicoes`, `planear`, `ingredientes`, `receita` |
| `tests/` | Testes unitários (`node --test`) |
| `docs/` | Arquitetura, dados, deploy, roadmap, acesso de estagiários |
| `legacy/` | O HTML original gerado por IA (só para consulta; não editar) |

## Fluxo de trabalho

`feature branch` → Pull Request para **`dev`** → CI verde + revisão do Luis → merge →
site de teste em **`/dev/`** → Luis faz o PR `dev` → **`main`** → site oficial.
Detalhes em [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentação

- [CONTRIBUTING.md](CONTRIBUTING.md) — como trabalhar neste repositório (branches, commits, PRs, definição de "feito")
- [docs/ROADMAP.md](docs/ROADMAP.md) — plano de 150 horas, por fases e tarefas
- [docs/ARQUITETURA.md](docs/ARQUITETURA.md) — como o código está organizado e como os módulos falam entre si
- [docs/DADOS.md](docs/DADOS.md) — modelo de dados atual
- [docs/DEPLOY.md](docs/DEPLOY.md) — publicação (GitHub Pages, site de teste)
- [docs/ACESSO_ESTAGIARIO.md](docs/ACESSO_ESTAGIARIO.md) — para o Luis: dar acesso a um estagiário só a este repositório
- [CHANGELOG.md](CHANGELOG.md) — o que mudou em cada versão

## Segredos

Este repositório **não tem nem pode ter** chaves ou tokens: nem no código, nem nos Secrets do
GitHub. A chave da IA, quando existir, fica só nos segredos do Supabase (Fase 3 do roadmap).
A chave pública (`anon`) do Supabase pode estar no código porque o acesso é protegido por RLS.
