# Roadmap — 150 horas

Plano de trabalho para um estagiário de programação. Cada tarefa tem uma **issue** no GitHub com o mesmo número
(etiqueta da fase e milestone), onde se registam as horas. As estimativas já incluem testes, documentação e as voltas da revisão.

**Regras:** trabalhar pela ordem das fases (dentro de uma fase, respeitar as dependências); uma tarefa = um branch = um PR para `dev`;
cada PR atualiza a documentação indicada e o `CHANGELOG.md` (ver [CONTRIBUTING.md](../CONTRIBUTING.md)). Se uma tarefa passar 50% da estimativa,
avisar na issue para se decidir em conjunto se se corta âmbito.

## Resumo

| Fase | Tarefas | Horas | Acumulado |
|---|---:|---:|---:|
| Fase 0 — Integração e leitura do código | 5 | 14 | 14 |
| Fase 1 — Qualidade e dívida técnica | 6 | 28 | 42 |
| Fase 2 — Dados no Supabase e partilha pela família | 8 | 40 | 82 |
| Fase 3 — IA no servidor | 5 | 24 | 106 |
| Fase 4 — App instalável e publicação | 5 | 16 | 122 |
| Fase 5 — Funcionalidades novas | 5 | 20 | 142 |
| Fase 6 — Documentação final e entrega | 3 | 8 | 150 |
| **Total** | **37** | **150** | |

Fases 0 e 1 (42 h) são para as primeiras ~2 semanas: perceber o código e torná-lo seguro de alterar.
A Fase 2 é a maior e a mais importante — sem ela a app só serve um navegador. A Fase 3 depende da 2.3 (contas).

```mermaid
flowchart LR
  F0[Fase 0<br>Integração] --> F1[Fase 1<br>Qualidade] --> F2[Fase 2<br>Supabase] --> F3[Fase 3<br>IA no servidor] --> F5[Fase 5<br>Funcionalidades]
  F1 --> F4[Fase 4<br>PWA e publicação]
  F2 --> F4
  F4 --> F6[Fase 6<br>Entrega]
  F5 --> F6
```

**O que o Luis tem de preparar:** antes da Fase 2, criar um projeto Supabase de produção **separado** do My Own City;
antes da Fase 3, decidir se cria uma chave do Claude de desenvolvimento com limite baixo (ver [ACESSO_ESTAGIARIO.md](ACESSO_ESTAGIARIO.md)).

## Fase 0 — Integração e leitura do código (14 h)

Pôr o ambiente a funcionar, perceber o que já está feito e praticar o fluxo de trabalho com tarefas pequenas.

### 0.1 Preparar o ambiente de desenvolvimento — 2 h · issue #1

Abrir o repositório num Codespace (ou no computador), instalar com `npm ci`, correr `npm start` e `npm run check`.

**Critérios de aceitação**
- [ ] A app abre em http://localhost:8080 e todas as verificações passam
- [ ] Comentário na issue com o que correu mal na instalação (se algo correu) e como resolveu

**Documentação:** Acrescentar ao README qualquer passo de instalação que faltasse

### 0.2 Ler o código e desenhar o mapa dos módulos — 4 h · issue #2

Ler `docs/ARQUITETURA.md` e todos os ficheiros em `js/`. Seguir no código o que acontece quando se toca num produto e quando se regista uma compra.

**Critérios de aceitação**
- [ ] Diagrama (Mermaid) do percurso 'tocar num produto → guardar → render' acrescentado a `docs/ARQUITETURA.md`
- [ ] Lista de dúvidas na issue, respondidas pelo Luis

**Documentação:** docs/ARQUITETURA.md · **Depende de:** 0.1

### 0.3 Primeiro Pull Request: juntar o nome ao CONTRIBUTORS.md — 1 h · issue #3

Praticar o fluxo completo: branch a partir do `dev`, commit, PR para `dev`, revisão, merge.

**Critérios de aceitação**
- [ ] PR aprovado e integrado no `dev`
- [ ] Nome visível no CONTRIBUTORS.md do site de teste

**Documentação:** CONTRIBUTORS.md · **Depende de:** 0.1

### 0.4 Testar a app como utilizador e abrir issues de erros e melhorias — 3 h · issue #4

Usar a app durante uma ida às compras (ou simulada) no telemóvel: lista, carrinho, registo à mão, orçamento, refeições.

**Critérios de aceitação**
- [ ] Pelo menos 5 issues (etiqueta `bug` ou `melhoria`) com passos para reproduzir e capturas
- [ ] Resumo das 3 coisas mais incómodas na issue desta tarefa

**Depende de:** 0.1

### 0.5 Testes para os ingredientes do plano e para as receitas — 4 h · issue #5

Escrever testes unitários para `ingredientesDoPlano` (soma de quantidades, receitas compradas ignoradas, ordem por categoria) e para `recHtml` (escala das quantidades). Pode ser preciso mover a lógica pura para `js/core/` para a testar sem DOM.

**Critérios de aceitação**
- [ ] Pelo menos 8 casos de teste novos a passar
- [ ] Nenhuma alteração de comportamento na app

**Documentação:** docs/ARQUITETURA.md (se mudar algum módulo de sítio) · **Depende de:** 0.2

## Fase 1 — Qualidade e dívida técnica (28 h)

Tornar o código mais seguro de alterar antes das mudanças grandes: testes de ponta a ponta, erros conhecidos, acessibilidade e cópias de segurança.

### 1.1 Testes de ponta a ponta com Playwright no CI — 8 h · issue #6

Configurar Playwright e escrever testes do fluxo principal no navegador: adicionar produto → carrinho → registar à mão → ver o talão no Orçamento; marcar refeição como 'fora'; pessoas por refeição. Correr no `ci.yml` em largura de telemóvel.

**Critérios de aceitação**
- [ ] `npm run e2e` corre localmente e no CI
- [ ] Pelo menos 6 cenários
- [ ] Capturas de ecrã guardadas como artefacto quando um teste falha

**Documentação:** README.md (comando novo); CONTRIBUTING.md (quando correr); docs/DEPLOY.md · **Depende de:** 0.5

### 1.2 A data de hoje não muda depois da meia-noite — 2 h · issue #7

`today`/`curYm` são calculados uma vez ao abrir a página. Se a app ficar aberta de um dia para o outro, o talão e a data por omissão ficam errados. Recalcular quando a página volta a ficar visível (`visibilitychange`) e redesenhar.

**Critérios de aceitação**
- [ ] Teste que simula a mudança de dia
- [ ] Talão e formulário mostram a data certa depois de reabrir o separador

**Documentação:** docs/ARQUITETURA.md (remover das limitações) · **Depende de:** 1.1

### 1.3 Reativar a vista Preços — 4 h · issue #8

A vista `v-precos` existe mas não tem separador nem rota. Decidir com o Luis onde fica (4.º separador ou botão no Orçamento), ligar a rota `#precos` e garantir que a tabela funciona bem no telemóvel (classe `stack`).

**Critérios de aceitação**
- [ ] Vista acessível e com a mesma aparência das outras
- [ ] Teste e2e que abre a vista e filtra um produto

**Documentação:** README.md (tabela de separadores); docs/ARQUITETURA.md · **Depende de:** 1.1

### 1.4 Cópia de segurança: exportar e importar os dados — 4 h · issue #9

No modo local, limpar o navegador apaga tudo. Acrescentar no Orçamento 'Exportar cópia (JSON)' e 'Importar cópia', com validação (`clean*`) e confirmação antes de substituir.

**Critérios de aceitação**
- [ ] Exportar → limpar dados → importar devolve tudo igual
- [ ] Ficheiro inválido mostra erro e não apaga nada
- [ ] Testes unitários da validação

**Documentação:** docs/DADOS.md (formato do ficheiro); README.md · **Depende de:** 1.1

### 1.5 Acessibilidade: folha inferior, teclado e contraste — 6 h · issue #10

Auditoria com Lighthouse e axe. A folha inferior deve prender o foco, fechar com Esc e devolver o foco ao botão que a abriu; avisos (`toast`) anunciados por leitor de ecrã (`aria-live`); verificar contrastes nos temas claro e escuro.

**Critérios de aceitação**
- [ ] Lighthouse Accessibility ≥ 95 nos três separadores
- [ ] App utilizável só com teclado
- [ ] Relatório antes/depois na issue

**Documentação:** CONTRIBUTING.md (regras de acessibilidade) · **Depende de:** 1.1

### 1.6 Tirar os estilos escritos no JavaScript para o CSS — 4 h · issue #11

Muitos `style="…"` estão dentro do HTML gerado nas vistas. Passá-los para classes nos ficheiros `css/`, sem mudar o aspeto.

**Critérios de aceitação**
- [ ] Nenhum `style=` em `js/vistas/` (exceto larguras/alturas calculadas)
- [ ] Testes e2e com capturas iguais antes e depois

**Documentação:** docs/ARQUITETURA.md · **Depende de:** 1.1

## Fase 2 — Dados no Supabase e partilha pela família (40 h)

Sair do localStorage: dados na nuvem, por casa, com contas de utilizador, em tempo real entre os telemóveis da família.

### 2.1 Desenhar o modelo de dados em SQL — 5 h · issue #12

Criar `supabase/01_schema.sql` com `casas`, `membros`, `produtos`, `compras`, `orcamentos`, `planos` (com `casa_id` em todas), a partir de `docs/DADOS.md`. Desenvolver no projeto Supabase gratuito do próprio estagiário.

**Critérios de aceitação**
- [ ] Script corre de raiz sem erros
- [ ] Diagrama entidade-relação em `docs/DADOS.md`
- [ ] Revisto pelo Luis antes de avançar

**Documentação:** docs/DADOS.md; docs/DEPLOY.md (como aplicar migrações) · **Depende de:** 0.2

### 2.2 Segurança por casa (RLS) e testes SQL — 5 h · issue #13

`supabase/02_rls.sql`: cada utilizador só lê e escreve dados das casas de que é membro. Testes SQL que provam que um utilizador não vê a casa de outro.

**Critérios de aceitação**
- [ ] RLS ativo em todas as tabelas
- [ ] Testes a passar (pgTAP ou script de verificação)
- [ ] Nenhuma tabela acessível sem sessão

**Documentação:** docs/DADOS.md (regras) · **Depende de:** 2.1

### 2.3 Contas: entrar por email (link mágico) — 6 h · issue #14

Ecrã de entrada com `supabase-js` (importado de CDN como módulo ES, sem build), sessão guardada, botão 'Sair'. Sem sessão, a app continua a funcionar em modo local.

**Critérios de aceitação**
- [ ] Entrar, sair e voltar a abrir mantém a sessão
- [ ] URL e chave `anon` em `js/config.js` (nunca a `service_role`)

**Documentação:** README.md; docs/ARQUITETURA.md; docs/ACESSO_ESTAGIARIO.md (se mudar algo) · **Depende de:** 2.2

### 2.4 Adaptador Supabase na camada de dados — 10 h · issue #15

Implementar o modo Supabase com as mesmas funções de `js/dados/armazenamento.js` (ver ARQUITETURA, 'Modos de dados'), escolhido no arranque quando há sessão. As vistas não devem mudar.

**Critérios de aceitação**
- [ ] Todas as funções da app a funcionar com Supabase
- [ ] Testes e2e a correr contra o projeto de desenvolvimento (ou com o modo local, se não houver rede no CI)
- [ ] Erros de rede mostram mensagem e não perdem dados

**Documentação:** docs/ARQUITETURA.md; docs/DADOS.md · **Depende de:** 2.3

### 2.5 Tempo real entre telemóveis — 4 h · issue #16

Com Supabase Realtime, um produto posto no carrinho num telemóvel aparece no outro em segundos.

**Critérios de aceitação**
- [ ] Demonstração com dois navegadores
- [ ] Sem render em ciclo nem pedidos duplicados

**Documentação:** docs/ARQUITETURA.md · **Depende de:** 2.4

### 2.6 Convidar membros para a casa — 5 h · issue #17

Gerar um código/link de convite; quem entra com ele passa a membro da casa. O dono pode remover membros.

**Critérios de aceitação**
- [ ] Fluxo convite → entrar → ver a mesma lista
- [ ] Convite expira (ex.: 7 dias) e só pode ser usado uma vez
- [ ] RLS cobre os convites

**Documentação:** README.md; docs/DADOS.md · **Depende de:** 2.4

### 2.7 Passar os dados locais para a conta — 3 h · issue #18

Na primeira entrada, se houver dados no localStorage, oferecer 'Passar estes dados para a casa'.

**Critérios de aceitação**
- [ ] Nada é duplicado se o utilizador repetir a operação
- [ ] Dados locais só são apagados depois de confirmada a cópia

**Documentação:** docs/DADOS.md · **Depende de:** 2.4

### 2.8 Sem rede no supermercado: fila de alterações — 2 h · issue #19

No supermercado a rede falha. Guardar as alterações numa fila local e enviá-las quando a ligação voltar; indicador 'sem rede' no cabeçalho.

**Critérios de aceitação**
- [ ] Pôr produtos no carrinho sem rede e ver tudo sincronizado depois
- [ ] Teste e2e com modo offline do Playwright

**Documentação:** docs/ARQUITETURA.md · **Depende de:** 2.4

## Fase 3 — IA no servidor (24 h)

Pôr a leitura de recibos e as receitas a funcionar fora do Claude, com a chave da API guardada no servidor e custos controlados.

### 3.1 Edge Function `ia` com a chave no servidor — 8 h · issue #20

Função no Supabase que recebe o prompt (e imagem), chama a API do Claude com a chave guardada nos segredos e devolve JSON. Só utilizadores com sessão; limite de pedidos por casa e por dia.

**Critérios de aceitação**
- [ ] Chave nunca aparece no navegador nem no repositório
- [ ] Pedido sem sessão devolve 401; acima do limite devolve 429
- [ ] Registo de utilização (pedidos e tokens) por casa

**Documentação:** docs/ARQUITETURA.md (secção IA); docs/DEPLOY.md (como publicar a função e definir o segredo) · **Depende de:** 2.3

### 3.2 Ligar a app à Edge Function — 4 h · issue #21

Criar em `js/ia/` um objeto com a mesma interface de `rt.sample` (`json(prompt, {images, signal, onText})`, `limits()`), usado quando não se está dentro do Claude.

**Critérios de aceitação**
- [ ] Recibos, sugestões e 'Planear a semana' funcionam no site
- [ ] Cancelar um pedido interrompe-o
- [ ] Mensagens de erro em português para 401/429/erro do modelo

**Documentação:** docs/ARQUITETURA.md · **Depende de:** 3.1

### 3.3 Reduzir a fotografia do recibo antes de enviar — 3 h · issue #22

Redimensionar e comprimir no navegador (canvas) para ~1600 px e JPEG, para ser mais rápido e barato.

**Critérios de aceitação**
- [ ] Imagem enviada < 500 KB em fotografias normais de telemóvel
- [ ] Leitura com a mesma qualidade nos recibos de teste (3.5)

**Depende de:** 3.2

### 3.4 Modo de teste sem rede para a IA — 4 h · issue #23

Respostas guardadas (`tests/fixtures/ia/*.json`) usadas no CI e em desenvolvimento, para testar recibos e planos sem gastar nem precisar de chave.

**Critérios de aceitação**
- [ ] Testes e2e de 'registar recibo' e 'planear a semana' com respostas guardadas
- [ ] Ativado por parâmetro (ex.: `?ia=teste`) só fora de produção

**Documentação:** CONTRIBUTING.md; README.md · **Depende de:** 3.2

### 3.5 Avaliar a leitura de recibos com recibos reais — 5 h · issue #24

Juntar 10 recibos de lojas diferentes (sem dados pessoais: tapar NIF e cartão), escrever o resultado certo de cada um e um script que mede a precisão (total, número de artigos, preços). Melhorar o prompt com base nos erros.

**Critérios de aceitação**
- [ ] Relatório de precisão antes/depois em `docs/AVALIACAO_RECIBOS.md`
- [ ] Total certo em pelo menos 9 de 10 recibos

**Documentação:** docs/AVALIACAO_RECIBOS.md · **Depende de:** 3.2

## Fase 4 — App instalável e publicação (16 h)

Uma app que se instala no telemóvel, abre depressa e está pronta a ser usada por outras famílias.

### 4.1 PWA: instalar no telemóvel — 6 h · issue #25

`manifest.webmanifest`, ícones, service worker com cache dos ficheiros da app (estratégia simples e documentada) e aviso quando há versão nova.

**Critérios de aceitação**
- [ ] Instalável em Android e iPhone
- [ ] Abre sem rede (modo local)
- [ ] Atualização não deixa o utilizador preso numa versão antiga

**Documentação:** docs/DEPLOY.md; docs/ARQUITETURA.md · **Depende de:** 1.1

### 4.2 Verificar o pipeline de publicação de ponta a ponta — 2 h · issue #26

Confirmar com o Luis que `dev` publica em `/dev/` e `main` na raiz; acrescentar ao CI uma verificação de que o site publicado abre sem erros na consola.

**Critérios de aceitação**
- [ ] Passo a passo testado e corrigido em `docs/DEPLOY.md`
- [ ] CI falha se a página publicada der erro

**Documentação:** docs/DEPLOY.md · **Depende de:** 1.1

### 4.3 Privacidade e termos (RGPD) — 3 h · issue #27

Página de privacidade (que dados se guardam, onde, quanto tempo, como apagar a conta) e opção 'Apagar a minha conta e os dados'. Seguir o modelo do My Own City.

**Critérios de aceitação**
- [ ] Páginas ligadas a partir da app
- [ ] Apagar conta remove tudo no Supabase (testado)

**Documentação:** docs/privacidade.md · **Depende de:** 2.4

### 4.4 Ícone, nome e ecrã de arranque — 3 h · issue #28

Propor 2–3 ícones e um ecrã de arranque coerentes com as cores da app; o Luis escolhe.

**Critérios de aceitação**
- [ ] Ícones em todos os tamanhos do manifest
- [ ] Ecrã de arranque sem saltos de layout

**Documentação:** README.md · **Depende de:** 4.1

### 4.5 Desempenho: Lighthouse ≥ 90 — 2 h · issue #29

Servir as fontes a partir do próprio site, `preload` dos módulos principais, evitar redesenhos desnecessários.

**Critérios de aceitação**
- [ ] Performance ≥ 90 em telemóvel nos três separadores
- [ ] Relatório antes/depois na issue

**Depende de:** 4.1

## Fase 5 — Funcionalidades novas (20 h)

Tirar mais partido dos dados que a app já recolhe.

### 5.1 Histórico de preços com gráfico e aviso de subida — 6 h · issue #30

Na folha de um produto, gráfico dos preços por loja ao longo do tempo (SVG simples, sem biblioteca pesada) e aviso quando o último preço está >15% acima da média.

**Critérios de aceitação**
- [ ] Gráfico legível no telemóvel e com texto alternativo
- [ ] Aviso visível no mosaico do produto
- [ ] Testes da regra de subida

**Documentação:** README.md · **Depende de:** 1.3

### 5.2 Lista pela ordem dos corredores da loja — 4 h · issue #31

Permitir ordenar as categorias por loja (ex.: no Lidl os frescos ficam no fim) e lembrar a ordem de cada loja.

**Critérios de aceitação**
- [ ] Escolher a loja no topo da lista muda a ordem
- [ ] Ordem guardada por casa

**Documentação:** docs/DADOS.md · **Depende de:** 2.4

### 5.3 Básicos da semana num toque — 4 h · issue #32

Guardar um conjunto de produtos habituais (pão, leite, fruta…) e pô-los todos na lista com um botão.

**Critérios de aceitação**
- [ ] Criar, editar e usar os básicos
- [ ] Produtos que já estão na lista não ficam duplicados

**Documentação:** README.md; docs/DADOS.md · **Depende de:** 2.4

### 5.4 Partilhar a lista por WhatsApp — 2 h · issue #33

Botão que gera o texto da lista (por categoria, com quantidades) e usa `navigator.share` ou o link do WhatsApp.

**Critérios de aceitação**
- [ ] Funciona em Android e iPhone
- [ ] Texto legível sem formatação

**Documentação:** README.md · **Depende de:** 1.1

### 5.5 Limites por categoria no orçamento — 4 h · issue #34

Definir limites opcionais por categoria (ex.: Limpeza 30 €) usando os itens dos recibos, com barra de progresso no Orçamento.

**Critérios de aceitação**
- [ ] Limites guardados por mês
- [ ] Compras sem itens contam em 'Sem categoria'
- [ ] Testes do cálculo

**Documentação:** docs/DADOS.md; README.md · **Depende de:** 3.2

## Fase 6 — Documentação final e entrega (8 h)

Deixar o projeto pronto para outra pessoa continuar.

### 6.1 Manual do utilizador com capturas — 4 h · issue #35

`docs/MANUAL.md` em linguagem simples: instalar, entrar, convidar a família, lista, recibos, orçamento, refeições.

**Critérios de aceitação**
- [ ] Revisto por alguém que nunca usou a app
- [ ] Capturas atuais (geradas pelos testes e2e, se possível)

**Documentação:** docs/MANUAL.md · **Depende de:** 4.1

### 6.2 Rever toda a documentação e lançar a versão 1.0.0 — 2 h · issue #36

Atualizar ARQUITETURA, DADOS, DEPLOY e CHANGELOG; criar a tag `v1.0.0` e a Release no GitHub.

**Critérios de aceitação**
- [ ] Nenhuma limitação desatualizada na documentação
- [ ] Release com notas em português

**Documentação:** CHANGELOG.md; docs/* · **Depende de:** 6.1

### 6.3 Demonstração ao Luis e retrospetiva — 2 h · issue #37

Apresentar a app e o código (15 min) e escrever `docs/RETROSPETIVA.md`: o que correu bem, o que correu mal, horas estimadas vs reais, o que fica por fazer.

**Critérios de aceitação**
- [ ] Retrospetiva com a tabela de horas por tarefa
- [ ] Lista de próximos passos sugeridos

**Documentação:** docs/RETROSPETIVA.md · **Depende de:** 6.2

## Registo de horas

As horas ficam em cada issue (tabela no modelo). No fim de cada semana, o estagiário atualiza esta tabela:

| Semana | Tarefas fechadas | Horas reais | Horas estimadas | Notas |
|---|---|---:|---:|---|
| 1 | | | | |
