# Arquitetura

A app nasceu como um único ficheiro HTML gerado por IA (`legacy/compras-casa-original.html`,
~960 linhas). Foi dividida em módulos sem mudar o comportamento nem o aspeto: o mesmo cenário de
utilização dá o mesmo resultado e as capturas de ecrã são iguais pixel a pixel.

## Princípios

1. **Sem build.** `index.html` carrega `css/*.css` e `js/main.js` com `<script type="module">`;
   o navegador resolve os `import`.
2. **Estado único e mutável** (`js/core/estado.js`) + **um `render()` global**. Qualquer alteração
   aos dados chama `ui.render()`, que redesenha o cabeçalho e a vista ativa a partir do estado.
   Não há DOM "virtual": cada vista refaz o seu `innerHTML`.
3. **Camadas**: `core` (puro) ← `dados` / `ia` / `ui` ← `vistas` ← `main`. Uma camada só importa
   as que estão à sua esquerda.

```mermaid
flowchart LR
  subgraph core["js/core (puro, testado)"]
    util & catalogo & estado & produtos & compras & quantidades & plano & icones
  end
  dados["js/dados/armazenamento"] --> core
  ia["js/ia/ia"] --> core
  ui["js/ui/folha"] --> core
  ia --> ui
  vistas["js/vistas/*"] --> core & dados & ia & ui
  main["js/main.js"] --> vistas & dados & ia
  main -. "ui.render = render" .-> estado
```

## Módulos

| Módulo | Responsabilidade |
|---|---|
| `core/util.js` | `$`, formatação de euros, escape de HTML, datas (`today`, `curYm`, `addD`, `monday`…), `parseEur`, `slug`, `cap`, `newId` |
| `core/estado.js` | `S` (dados + estado da interface), `rt` (ligações: base de dados, IA, AbortController), `ui` (gancho `render` e refeição aberta) |
| `core/catalogo.js` | Lojas sugeridas, categorias e produtos de partida (`starter`) |
| `core/produtos.js` | Validação (`cleanProd`), `allProds`, `prodOf`, `findId` (tolera plurais), preço médio das últimas 5 compras |
| `core/compras.js` | Validação (`cleanCompra`), orçamento do mês, compras e total por mês |
| `core/quantidades.js` | Quantidades em texto: `stepQ`, `scaleQ`, `sumQ`, `qCompare` |
| `core/plano.js` | Semana (`wdays`, `slotLabel`), validação de receitas e planos, pessoas por refeição, tipos de prato (`TIPOS`, `tipoOf`) |
| `core/icones.js` | Ícones SVG |
| `ambiente.js` | Deteta se a página está no site de teste (`/dev/`), local ou oficial |
| `dados/armazenamento.js` | Guardar/ler produtos, compras, orçamento e planos; arranque (`ligarDados`) |
| `ia/ia.js` | Ligação ao modelo (`ligarIA`), `askAI`, mensagens de erro, parte comum dos prompts de receitas |
| `ui/folha.js` | Folha inferior (`openSheet`, `closeSheet`) e avisos (`toast` com "Anular") |
| `vistas/lista.js` | Separador Lista, folha de quantidade/preços de um produto |
| `vistas/recibo.js` | Fotografar recibo (IA) e registar compra à mão, com revisão linha a linha |
| `vistas/orcamento.js` | Separador Orçamento |
| `vistas/precos.js` | Vista Preços (**sem separador — inacessível**, ver ROADMAP 1.3) |
| `vistas/refeicoes.js` | Separador Refeições: semana, menu de cada refeição, pessoas, passar para a semana seguinte, arrastar |
| `vistas/planear.js` | "Planear a semana por mim" e "Sugerir receitas" (IA) |
| `vistas/ingredientes.js` | Ingredientes do plano → lista de compras (soma e compara quantidades) |
| `vistas/receita.js` | HTML de uma receita, com quantidades escaladas |

## Ciclo de vida

1. `main.js` importa as vistas (cada uma regista os seus eventos ao ser importada).
2. Define `ui.render`, insere os ícones (`data-ic`), mostra a vista da rota (`#lista` por omissão).
3. `ligarIA()` e `ligarDados()` correm em paralelo. Fora do Claude ambos falham em silêncio e a
   app passa a **modo local** (aviso no cabeçalho).
4. Cada ação do utilizador altera `S` através de `js/dados` (`putProd`, `putCompra`, `savePlan`…),
   que guarda e chama `ui.render()`.

## Modos de dados

| Modo | Quando | Onde ficam os dados |
|---|---|---|
| Partilhado | Página aberta dentro do Claude (`window.claude.use("db")`) | Base de dados do Claude, API ao estilo Firestore, partilhada entre quem abre a página |
| Local | Qualquer outro sítio | `localStorage` do navegador (chave `compras-casa-v2`; no site de teste `compras-casa-dev-v2`) |
| Supabase | **A fazer** (ROADMAP Fase 2) | Postgres no Supabase, por casa, com autenticação e RLS |

O novo modo deve implementar as mesmas funções exportadas por `dados/armazenamento.js`
(`putProd`, `delProd`, `putCompra`, `delCompra`, `putOrc`, `loadPlan`, `savePlan`, `readPlan`,
`writePlan`, `putRec`, `ligarDados`), para que as vistas não mudem.

## IA

`ia.js` usa hoje `window.claude.use("sample")`, que só existe dentro do Claude. A Fase 3 do
roadmap substitui-o por uma **Edge Function do Supabase** com a mesma interface
(`json(prompt, { images, signal, onText })`). A chave da API fica só nos segredos do Supabase.

Prompts existentes:

| Onde | Para quê | Resposta (JSON) |
|---|---|---|
| `recibo.js` → `promptRecibo` | Ler um talão a partir de uma fotografia | `{ loja, data, total, itens:[…] }` |
| `planear.js` → `promptPlano` | Preencher as refeições livres da semana | `{ plano:[{ slot, receita }] }` |
| `planear.js` → `runSug` | 6 sugestões de receitas | `{ receitas:[…] }` |
| `ia.js` → `recFormat` | Parte comum: família, orçamento, preferências e formato da receita | — |

Tudo o que vem da IA passa por `cleanRec` / validação antes de ser guardado.

## Limitações conhecidas (ver ROADMAP)

- `today` é calculado ao abrir a página e não muda depois da meia-noite (1.2).
- A vista Preços existe mas não tem separador (1.3).
- Muitos estilos estão escritos dentro do HTML gerado em JavaScript (`style="…"`) (1.6).
- A folha inferior não prende o foco do teclado nem fecha com Esc (1.5).
- Sem cópia de segurança no modo local: limpar o navegador apaga tudo (1.4).
