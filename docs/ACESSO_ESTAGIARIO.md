# Dar acesso a um estagiário (guia para o Luis)

Objetivo: o estagiário vê e altera **só o código deste repositório**, não vê os outros
repositórios privados e **não tem acesso a nenhuma chave**.

## 1. Convidar

1. GitHub → `luiskav/compras-casa` → **Settings → Collaborators → Add people**.
2. Escrever o utilizador GitHub do estagiário → **Add to repository**. Ele recebe um convite por email.
3. No fim do estágio: mesma página → **Remove**.

## 2. O que o estagiário passa a poder (e não poder) fazer

Numa conta pessoal, um colaborador tem sempre permissão de **escrita** neste repositório e só neste.

| Pode | Não pode |
|---|---|
| Ler o código, criar branches, fazer push, abrir e comentar PRs e issues | Ver ou alterar **Settings** (colaboradores, Pages, regras, Secrets) |
| Ver os resultados do CI (Actions) | Ver os teus outros repositórios **privados** (`go-coimbra`, `main`) |
| Usar um Codespace (gasta a quota gratuita dele, não a tua) | Ver o valor de qualquer Secret |

**Atenção — repositórios públicos:** `eventos-coimbra`, `myowncity-dev`, `trivial-coimbra`,
`Tetris`, `lgp-altjuly`, `lgp-Tumo` e `myrepository` são públicos: qualquer pessoa os vê,
estagiário incluído. Isso não expõe chaves (os Secrets do GitHub nunca são visíveis), mas se
houver algum que não deva ser visto, passa-o a privado (Settings → Danger Zone → Change visibility).

## 3. Porque é que este repositório não tem chaves

Quem tem escrita num repositório consegue escrever um workflow num branch que lê os Secrets do
repositório. Por isso a regra é simples: **este repositório não tem Secrets**. O CI e a publicação
funcionam sem eles.

| Chave | Onde fica | O estagiário vê? |
|---|---|---|
| Supabase `anon` (pública) de produção | No código (Fase 2), protegida por RLS | Sim — é pública por natureza |
| Supabase `service_role` de produção | Só no painel do Supabase | **Não** |
| Chave da API do Claude (produção) | Segredos da Edge Function, no Supabase de produção | **Não** |
| Supabase e chave do Claude de **desenvolvimento** | No projeto Supabase gratuito **do estagiário** | Sim — são dele (ver 5) |

O projeto Supabase desta app deve ser **novo e separado** do My Own City. O estagiário **não é
convidado** para a organização Supabase de produção.

## 4. Escolher: público ou privado

O repositório foi criado **privado**. Numa conta GitHub gratuita, um repositório privado não tem
**GitHub Pages** (o site oficial e o de teste) nem **proteção de branches**.

| Opção | Custo | Site (Pages) | Proteger `main`/`dev` | Código visível a todos |
|---|---|---|---|---|
| **A. Tornar público** (como os outros projetos) | 0 € | Sim | Sim | Sim (sem chaves nem dados) |
| **B. Privado + GitHub Pro** | ~4 USD/mês | Sim | Sim | Não |
| **C. Privado, conta gratuita** | 0 € | **Não** | **Não** — o estagiário consegue fazer push direto para `main` | Não |

Para A: Settings → General → Danger Zone → **Change visibility → Public**.
Com C, o fluxo funciona por acordo (CONTRIBUTING.md) e o CI continua a correr nos PRs, mas não há
site publicado nem nada que impeça um push para `main` (se acontecer, reverte-se com `git revert`).

## 5. Regras dos branches (opções A ou B)

Settings → **Rules → Rulesets → New branch ruleset**:

- **Nome:** `protecao-main-dev` · **Enforcement:** Active
- **Target branches:** `main` e `dev`
- **Bypass list:** Repository admin (tu) — para poderes fazer merge do teu próprio PR `dev` → `main`
- Ativar: **Restrict deletions**, **Block force pushes**, **Require a pull request before merging**
  (1 aprovação; "Require review from Code Owners"), **Require status checks to pass** → `verificar`

E em Settings → Pages → **Source: GitHub Actions** (ver `docs/DEPLOY.md`).

## 6. Ambiente do estagiário para as Fases 2 e 3

- Cria a própria conta Supabase gratuita e um projeto `compras-casa-dev`; aplica as migrações da
  pasta `supabase/` (Fase 2). Tu aplicas as mesmas migrações no projeto de produção.
- Para a IA, usa primeiro as respostas guardadas (modo sem rede, tarefa 3.4). Se precisar de
  testar com o Claude a sério: cria no Claude Console uma chave **só para ele**
  (`compras-casa-estagio`) com **limite de gasto mensal baixo**, entrega-a em mão (nunca por
  issue/commit) e **revoga-a no fim do estágio**. Ele guarda-a nos segredos do Supabase dele.

## 7. Fim do estágio

- [ ] Remover o colaborador do repositório
- [ ] Revogar a chave `compras-casa-estagio` no Claude Console
- [ ] Confirmar que nada do estagiário ficou a apontar para o projeto Supabase dele
