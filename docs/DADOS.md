# Modelo de dados (atual)

Valores em dinheiro: **cêntimos** (inteiros). Datas: texto `AAAA-MM-DD`.
Tudo o que é lido passa por uma função `clean*` que descarta ou corrige dados inválidos.

## Produto — coleção `produtos`, id = `slug(nome)` (ex.: `pao-de-forma`)

| Campo | Tipo | Notas |
|---|---|---|
| `nome` | texto | Primeira letra maiúscula, ≤ 50 |
| `cat` | texto | Uma das categorias de `core/catalogo.js`, senão `"Outros"` |
| `precos` | lista | Últimos 12: `{ v: cêntimos, d: data, loja, kg: bool }` (`kg` = preço por kg) |
| `lista` | bool | Está na lista de compras |
| `apanhado` | bool | Está no carrinho |
| `u` | número | Último uso (ms desde 1970) — ordena "Usados recentemente" |
| `qtd` | texto | Quantidade pedida (só quando `lista`), ex.: `"500 g"`, `"6"` |

Os produtos de partida (`starter`) não estão guardados até serem usados.

## Compra — coleção `compras`, id = `newId()`

| Campo | Tipo | Notas |
|---|---|---|
| `data` | data | |
| `valor` | cêntimos | Total pago |
| `loja` | texto | ≤ 60 |
| `nota` | texto | ≤ 80 (ex.: `"Recibo · 12 artigos"`) |
| `criado` | número | ms — desempata compras do mesmo dia |
| `itens` | lista | `{ p: nome do produto, v: preço unitário, q: quantidade }` (opcional) |

## Orçamento — documento `config/orcamento`

| Campo | Tipo | Notas |
|---|---|---|
| `base` | cêntimos | Orçamento por omissão |
| `meses` | objeto | `{ "2026-12": cêntimos }` — valor próprio de cada mês |
| `agregado` | número | Pessoas em casa |
| `refeicoes` | número | Refeições em casa por semana |
| `prefs` | texto | Preferências para a IA (≤ 300) |
| `tipos` | objeto | Último pedido de pratos por tipo, ex.: `{ "peixe": 2 }` |
| `tempoMax` | número | Minutos (0 = sem limite) |

Nota: guardar a configuração escreve o valor em `base` **e** em `meses[mês visível]`.

## Plano semanal — documento `planos/<segunda-feira>` (ex.: `planos/2026-12-21`)

```json
{
  "slots":    { "2026-12-21|a": "<id receita>", "2026-12-21|j": "fora" },
  "receitas": { "<id receita>": { "nome": "…", "tipo": "peixe", "tempo": 35, "doses": 4, "comprado": false,
                                  "ingredientes": [{ "produto": "Bacalhau", "qtd": "400 g", "cat": "Talho e peixe", "despensa": false }],
                                  "passos": ["…"] } },
  "pessoas":  { "2026-12-21|j": 2 }
}
```

- Chave de refeição: `AAAA-MM-DD|a` (almoço) ou `|j` (jantar).
- `pessoas` só guarda as refeições com número diferente do agregado.
- Duas refeições podem apontar para a mesma receita (sobras).
- `comprado: true` = receita passada para esta semana com os ingredientes já comprados (não vai para a lista).

## Modo local

Tudo num só valor do `localStorage`: `{ compras: [...], prods: {...}, orc: {...}, plans: { "<segunda>": plano } }`,
na chave `compras-casa-v2` (site de teste: `compras-casa-dev-v2`).

## Para a Fase 2 (Supabase)

O modelo atual não tem o conceito de **casa** nem de **utilizador**. A tarefa 2.1 desenha as
tabelas (`casas`, `membros`, `produtos`, `compras`, `orcamentos`, `planos`) com `casa_id` em todas,
e a 2.2 as regras RLS para que cada utilizador só veja os dados das casas a que pertence.
