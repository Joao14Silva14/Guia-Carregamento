# Instruções — Interface simplificada (versão mais recente)

**Resumo:** menos texto à vista e uma informação por bloco. O conteúdo continua todo na página (e no HTML, para o SEO), mas o que é secundário fica recolhido.

## O que muda

| Ecrã | Antes | Agora |
|---|---|---|
| Horário do modelo | Painel do vazio, aviso de 2027, horário completo, 4 passos e custo, tudo empilhado | **Dois cartões:** «A que horas carregar o carro?» e «Quanto custa e quanto demora?». Ficam lado a lado no desktop (≥ 1024 px) e um por baixo do outro no mobile |
| Cartão do horário | Texto longo sobre ciclos | Pergunta «Como é o horário na fatura?», com 2 botões (Igual todos os dias / Muda ao fim de semana). Mostra 2 mosaicos: 🌙 carregar à noite e ☀️ evitar durante o dia. O horário completo só aparece no ciclo semanal. O aviso de 2027 é curto e refere apenas o ciclo escolhido |
| Cartão do custo | Texto e tabela abertos | 2 números grandes (custo de 20 % a 80 % e tempo numa wallbox de 7,4 kW) e a indicação «Cabe numa noite de vazio». A tabela por versão fica em «Ver detalhe por versão» |
| Resposta do modelo | 2 frases (modelo + horas) | 1 frase. As horas já estão no cartão |
| Ecrã dos passos | Barra de progresso repetida | Só uma barra (no topo). «Antes de começar, app e dicas» continua recolhido |
| Página inicial | Ligações e perguntas frequentes misturadas com a pesquisa | A pesquisa e as marcas ficam em primeiro lugar, seguidas do custo aos 100 km e da imagem. No fim, discretos e recolhidos, aparecem as ligações, as perguntas frequentes e o índice de marcas |
| `/quanto-custa/` e `/quanto-tempo/` | Explicações antes da tabela | Começam pela resposta direta e pela tabela. As explicações e as perguntas frequentes ficam recolhidas |

## Publicar

1. **GitHub:** carregue o conteúdo da pasta `guia-carregamento-programado` para a raiz do repositório. Pode usar uma branch, por exemplo `interface-simples`, para ver a pré-visualização antes de integrar em `main`. Os ficheiros alterados são `src/Guia.jsx`, `src/i18n/*.json`, `tr/ui_*.py` e estes dois documentos.
2. **Vercel:** não há nada a mudar. O deploy corre sozinho e o log tem de mostrar `SEO: 422 páginas HTML…`.

## Testes depois do deploy (1440 px e 375 px)

| Teste | Resultado esperado |
|---|---|
| `/tesla/model-3/` (ecrã do horário) | Os 2 cartões lado a lado no desktop e empilhados no mobile, sem elementos sobrepostos nem deslize horizontal |
| Botão «Muda ao fim de semana» | As horas mudam (ex.: 00:00–07:00), aparece «Ao fim de semana, há mais horas de vazio.» e «Ver o horário completo» |
| `/bmw/ix1/` | 4,28 € · 5 h 15 min; tabela só ao abrir «Ver detalhe por versão» |
| Um modelo sem dados (ex.: Citroën Ami) | Só o cartão do horário, centrado (máx. 760 px) |
| «Ver os passos na app» | Ecrã dos passos com uma única barra de progresso |
| `/quanto-custa/` | Resposta e tabela primeiro; explicações recolhidas |
| `?lang=es`, `en`, `fr`, `de` | Os textos novos traduzidos |

---

# Instruções — Ondas B e C (custo e tempo de carregamento, já com dados)

**Resumo:** o guia passa a mostrar, em cada modelo, quanto custa e quanto tempo demora carregar de 20 % a 80 % em casa, e ganha duas páginas novas: `/quanto-custa/` e `/quanto-tempo/`.

**Os dados já estão incluídos.** Vêm da listagem da EV Database recebida a 3 de dezembro de 2026 (1555 carros, guardada em `docs/ev-database-listagem.txt`):

- 919 carros usados no guia;
- **274 dos 333 modelos** com custo e tempo;
- os 59 modelos sem dados são quase todos quadriciclos, comerciais e modelos antigos que não constam da listagem. Nesses, o bloco não aparece.

**Ao publicar esta versão, o bloco aparece logo nos modelos e as duas páginas novas ficam indexáveis e entram no sitemap (422 URLs).** Antes de publicar, convém rever os pontos da secção 4 (cerca de 30 minutos).

## 1. O que muda

### 1.1 No modelo (ex.: `/bmw/ix1/`, ecrã do horário)

- Bloco **«Quanto custa e quanto tempo demora carregar o BMW iX1?»**, a seguir aos passos completos. Fechado por defeito; abre com a âncora `#custo-tempo`.
- Resumo numa linha, por exemplo no iX1: «Carregar de 20 % a 80 %: 4,28 € · 5 h 15 min numa wallbox de 7,4 kW» e «Cabe numa noite de vazio».
- Tabela por versão: bateria útil, custo de 20 % a 80 % e tempo numa tomada de 3,7 kW, numa wallbox de 7,4 kW e numa wallbox de 11 kW. Abaixo de 640 px, a tabela passa a cartões (sem deslize horizontal).
- Nos modelos antigos, cada linha tem o nome da versão na EV Database (ex.: «Renault Zoe ZE50 R135»).
- «i» com a explicação do cálculo e a data dos dados («Dados do carro: EV Database, consultados em dezembro de 2026»).
- Ligações: «Quanto custa carregar outros carros», «Quanto tempo demoram outros carros» e «Conheça as wallboxes Goldenergy» (https://goldenergy.pt/mobilidade-eletrica/wallbox/).
- **Sem dados para esse modelo, o bloco não aparece** (nunca aparece vazio).

### 1.2 Páginas novas

| Página | URL | Conteúdo |
|---|---|---|
| Quanto custa | `/mobilidade-eletrica/como-carregar/quanto-custa/` | H1 «Quanto custa carregar um carro elétrico em casa?», resposta direta (entre 0,95 € e 9,25 € de 20 % a 80 %), «Do que depende» e a tabela dos 274 modelos, com filtro por marca |
| Quanto tempo | `/mobilidade-eletrica/como-carregar/quanto-tempo/` | H1 «Quanto tempo demora a carregar um carro elétrico em casa?», resposta direta, «Do que depende» e a mesma tabela, com «Cabe numa noite?» |

- Caminho de navegação (breadcrumbs): «… › Quanto custa» / «… › Quanto tempo demora».
- Na página principal, a seguir a «Gaste apenas…», aparecem as ligações «Quanto custa carregar cada modelo» e «Quanto tempo demora cada modelo».
- Total: **422 páginas** (420 + 2), todas no sitemap.
- 5 idiomas traduzidos. Só o PT é indexado, como nas Fases 1 e 2.

### 1.3 Regras do cálculo

| Regra | Valor |
|---|---|
| Preço | 0,0889 €/kWh (vazio, tarifário Carregar em Casa) + IVA de 23 % = **0,1093 €/kWh** (`src/offer.js`). As contas usam o valor arredondado que aparece no site, para baterem certo com o exemplo do «i» |
| Energia | 60 % da bateria útil (de 20 % a 80 %) |
| Perdas | Não contam, nem no custo nem no tempo (está dito no «i») |
| Potência | A mais baixa entre a do carro e a do ponto (3,7 / 7,4 / 11 kW). Carro monofásico numa wallbox trifásica: 3,7 kW |
| Potência do carro | A **de série** da listagem. Quando há opção («7 kW / 11 kW»), usa-se a primeira (a de série) |
| Fases | Deduzidas da potência de série: até 7,4 kW = monofásico; 11 kW ou mais = trifásico |
| Tempos | **Todos são estimativas**, porque a listagem não traz a tabela de carregamento em casa da EV Database. O site diz isso numa nota, sem asteriscos em cada valor |
| Arredondamentos | Custo ao cêntimo; tempo aos 5 minutos |
| «Cabe numa noite?» | Até 7 h: «Cabe numa noite de vazio» · 7 h a 10 h: «Cabe numa noite no ciclo diário» · mais de 10 h: «Precisa de mais de uma noite» |

Conta de controlo (bateria útil de 60 kWh): 36 kWh × 0,1093 €/kWh = **3,93 €**; numa wallbox de 7,4 kW, 36 ÷ 7,4 ≈ 4 h 52 min, que arredonda para **4 h 50 min**.

## 2. Ficheiros

| Tipo | Ficheiros |
|---|---|
| Novos | `scripts/fetch-evdb.mjs`, `scripts/evdb-parse.mjs`, `src/charging.js`, `src/data/ev-specs.js` (dados), `docs/ev-database-listagem.txt` (listagem original), `docs/ev-specs-revisao.csv`, `docs/evdb-ids-extra.csv`, `docs/ev-specs-manual.csv`, `test/charging.test.js`, `test/fixtures/ev-specs.sample.js` (dados **fictícios**, só para os testes) |
| Alterados | `src/Guia.jsx`, `src/navigation.js`, `src/seo.js`, `src/offer.js`, `scripts/prerender.mjs`, `tr/ui_*.py`, `src/i18n/*.json`, `test/seo.test.js`, `test/navigation.test.js`, `.gitignore`, `README.md`, `INSTRUCOES.md` |
| Gerados pelo script (não editar à mão) | `src/data/ev-specs.js` e `docs/ev-specs-revisao.csv` |
| Nunca no GitHub | `.cache/` e `evdb-exemplo.html` (já estão no `.gitignore`) |

**`docs/evdb-ids-extra.csv`:** 65 versões antigas do guia não tinham ID. Liguei-as a 264 linhas da listagem pelo nome. Exemplos: «ZOE (2013–2024)» ficou com 9 versões da EV Database (Q210 a ZE50 R135) e «Model 3 (2019–2023)» com as versões anteriores ao Highland. Linhas repetidas, com o mesmo nome e os mesmos valores, ficaram só uma vez. Cada linha tem na nota o nome da listagem, para confirmar.

## 3. Publicar

### 3.1 GitHub

1. Descompacte o ZIP.
2. No [repositório](https://github.com/Joao14Silva14/Guia-Carregamento), carregue o **conteúdo** da pasta `guia-carregamento-programado` para a raiz (Add file → Upload files). Confirme que entraram as pastas `scripts/`, `docs/`, `test/fixtures/` e `src/data/`.
3. **Pasta `.github`:** o Windows pode escondê-la. Se `.github/workflows/rebuild.yml` já existe no repositório (entrega das horas de 2027), não precisa de a carregar outra vez.
4. **Recomendado:** commit numa branch (ex.: `custo-tempo`), para rever primeiro a pré-visualização (secção 4). Depois, integre em `main`.

### 3.2 Vercel

Não há nada a mudar nas definições. O deploy corre sozinho depois do commit. No log do build tem de aparecer `SEO: 422 páginas HTML…`. Se o build falhar com «expected one H1», «step N missing» ou «model table missing», é uma verificação de qualidade do próprio projeto: envie-me o log.

### 3.3 Testes depois do deploy

| Teste | Resultado esperado |
|---|---|
| `/bmw/ix1/#custo-tempo` | Bloco aberto: 4,28 € · 5 h 15 min numa wallbox de 7,4 kW, «Cabe numa noite de vazio», tabela com 2 versões e «i» com «dezembro de 2026» |
| `/renault/zoe/` | Intervalo «entre 1,53 € e 3,41 €», com as versões da EV Database na tabela |
| Um modelo sem dados (ex.: Citroën Ami) | Sem bloco |
| `/quanto-custa/` e `/quanto-tempo/` | Tabela com 274 modelos, filtro por marca; **sem** `noindex` no código-fonte |
| `/sitemap.xml` | 422 URLs |
| Página principal | Ligações «Quanto custa carregar cada modelo» e «Quanto tempo demora cada modelo» |
| Mobile 375 px | Tabelas em cartões, sem deslize horizontal |
| `?lang=es`, `en`, `fr`, `de` | Bloco e páginas traduzidos |

## 4. Rever antes de integrar em `main` (cerca de 30 minutos)

Abra `docs/ev-specs-revisao.csv` no Excel e filtre **Prioridade = SIM** (14 modelos com volume de pesquisa no Excel da SIDN, 90 linhas). Na coluna **Alertas**, ignore «fases deduzidas» e «tempo estimado», que aparecem em todas as linhas. Concentre-se em:

| Ponto | O que verificar |
|---|---|
| **«monofásico» (77 linhas)** | Carros que carregam só numa fase: numa wallbox de 11 kW ficam nos 3,7 kW. Confirmar 2 ou 3 na EV Database (ex.: Dacia Spring, Nissan LEAF) |
| **«AC opcional» (185 linhas)** | O carro tem um carregador mais potente como opção. Contou-se a potência de série. Relevante só quando a de série é 7 kW (ex.: Kia e-Niro, Citroën ë-C3): com a opção de 11 kW, o carro carrega mais depressa numa wallbox trifásica |
| **«7 kW» na listagem** | A listagem arredonda: na EV Database, pode ser 6,6, 7,2 ou 7,4 kW. A diferença no tempo é de 5 % a 10 %. Para corrigir um carro, ver o passo abaixo |
| **BMW i3** | O modelo junta o i3 antigo (2013–2022, 18,8 a 37,9 kWh) e o i3 novo (2026, 82,8 e 108,7 kWh). O resumo mostra «entre 1,23 € e 7,13 €». É verdade, mas o intervalo é largo. Se preferir, separar em dois modelos é uma decisão de URLs (falar com a SIDN) |
| **Renault Scenic** | A versão do guia chama-se «Scenic E-Tech 87 kWh 170hp», mas na EV Database o 87 kWh tem 220 cv e o de 170 cv tem 60 kWh. Liguei-a às 4 versões de 2024–2026 (60 e 87 kWh). Convém corrigir o nome da versão no guia para «Scenic E-Tech (2024–2026)» |
| **Tesla Model S e Model X** | Liguei só as versões a partir de 2019 (Long Range, Plaid, etc.). As anteriores (85, 90D, P100D…) ficaram de fora para a tabela não ter mais de 20 linhas. Se fizer falta, acrescentam-se no `evdb-ids-extra.csv` |

**Para corrigir um valor:**

1. Escreva-o em `docs/ev-specs-manual.csv`: uma linha por ID, só nas colunas a mudar, com decimais com vírgula; preencha `fonte`, `revisto_por` e `data`. Estas correções têm prioridade sobre a listagem.
2. Volte a gerar os ficheiros (Node.js 22, na pasta do projeto, sem internet):

```
node scripts/fetch-evdb.mjs --from-list=docs/ev-database-listagem.txt --date=2026-12-03
```

3. Faça commit de `src/data/ev-specs.js` e dos CSV de `docs/`. Se preferir, envie-me as correções e eu gero os ficheiros.

## 5. Atualizar os dados no futuro

- **Com uma listagem nova (recomendado, 1 ou 2 vezes por ano):** guardar o ficheiro em `docs/ev-database-listagem.txt`, com as mesmas 4 colunas separadas por tabulações (ID, modelo, bateria útil, potência AC). Depois, correr o comando da secção 4 com a data nova. A data do «i» muda sozinha.
- **Modelos novos no guia:** só têm dados se o ID estiver na listagem. O script avisa quantas páginas do guia ficaram sem linha.
- **Dados mais precisos (opcional):** `node scripts/fetch-evdb.mjs --limit=20` recolhe as páginas da EV Database uma a uma, com a tabela de carregamento em casa. Os tempos deixam de ser estimativas, mas são cerca de 4 h 30 min para 919 páginas e é **preciso autorização da EV Database**. Opções: `--from-dir=pasta` (páginas guardadas à mão com Ctrl+S), `--only=bmw,renault`, `--ids=3458,1205`, `--delay=30` e `--offline`. Se a primeira página falhar, o script guarda `evdb-exemplo.html`: envie-me esse ficheiro para eu ajustar o leitor.

## 6. Riscos e ações fora do código

| Risco | Ação |
|---|---|
| Termos de uso da EV Database (a listagem foi obtida por um agente de IA) | Manter a atribuição «EV Database», que já está no «i». Confirmar com o Jurídico/Marketing se é preciso autorização para publicar valores derivados |
| Listagem gerada por um agente de IA | Os 658 IDs que o guia já tinha batem certo com os nomes da listagem (só 5 diferenças, todas falsas, ex.: «i3 / i3s» vs «i3 120 Ah»). Os valores não foram comparados um a um com a EV Database: rever os 14 prioritários (secção 4) |
| Tempos estimados e sem perdas | São otimistas. O site diz isso. Para contar com perdas, a regra está num só sítio (`src/charging.js`) |
| Preço 0,0889 €/kWh | Validar com o Marketing antes de integrar em `main`. Se mudar, altera-se só `src/offer.js` |
| Página das wallboxes diz «3,7 kW: cerca de 5 horas» aos 100 km | O guia dá cerca de 4 h (15 kWh ÷ 3,7 kW, sem perdas). Pedir ao Marketing para alinhar, para o site não ter dois números diferentes |
| Peso da página | Os dados acrescentam cerca de 12 KB (comprimidos) ao JavaScript do guia. A página `/quanto-tempo/` tem cerca de 250 KB de HTML (274 modelos na tabela), um valor aceitável para uma página de referência |
| 59 modelos sem dados | Quadriciclos, comerciais e modelos antigos fora da listagem. Ficam sem bloco; podem ser preenchidos com `docs/ev-specs-manual.csv` |

## Anexo A — Onda A0 (horas de vazio a partir de 1 de janeiro de 2027)

**Prazo: publicar em produção até 31 de dezembro de 2026.** Se a entrega das horas de 2027 já foi publicada, nada a fazer. Fica aqui para referência: o Deploy Hook e o secret só se configuram uma vez.

### A0.1. O que muda

| Data (hora de Lisboa) | O que o guia mostra |
|---|---|
| Até 31/12/2026 | Horas atuais (diário 22:00–08:00; semanal 00:00–07:00 nos dias úteis) **e** o aviso «As horas de vazio vão mudar», com as horas novas. Pergunta frequente: «Sim. A partir de 1 de janeiro de 2027, …» |
| 01/01/2027 a 31/03/2027 | Horas novas (diário 22:30–08:30; semanal 00:30–07:30 nos dias úteis, sábado fora de vazio 17:00–24:00, domingo todo em vazio) **e** a nota «Horário atualizado a 1 de janeiro de 2027. Se programou o carro antes, confirme as horas na app.» |
| A partir de 01/04/2027 | Só as horas novas, sem nota |

- As horas mudam em todo o lado ao mesmo tempo: resposta direta, painel do horário, passos do guia, ecrãs das apps, perguntas frequentes, descrição (meta description) e passos do `HowTo`.
- Fonte única: `src/hours.js`. Não há horas escritas noutros ficheiros nem nos textos dos 5 idiomas (há um teste que falha se houver).
- O aviso antigo (transição da ERSE entre julho e dezembro de 2027) foi retirado nos 5 idiomas.

**Como muda sozinho**

1. **No build:** o site é gerado com as horas do dia em Lisboa. A tarefa `.github/workflows/rebuild.yml` pede um novo deploy ao Vercel às 00:05 UTC do dia 1 de cada mês (00:05 em Lisboa a 1 de janeiro de 2027). O deploy de 1 de abril de 2027 retira a nota.
2. **No navegador (salvaguarda):** a página arranca com as horas do HTML e, logo a seguir, confirma a data. Se o deploy de 1 de janeiro atrasar, quem abre a página já vê as horas novas.

### A0.2. GitHub

1. Descompacte o ZIP.
2. No [repositório](https://github.com/Joao14Silva14/Guia-Carregamento), carregue o **conteúdo** da pasta `guia-carregamento-programado` para a raiz (Add file → Upload files).
3. **Atenção à pasta `.github`:** começa por um ponto e o Windows/macOS podem escondê-la. Confirme no GitHub que existe `.github/workflows/rebuild.yml`. Se não aparecer: Add file → Create new file → nome `.github/workflows/rebuild.yml` → cole o conteúdo do ficheiro do ZIP → Commit.
4. Ficheiros alterados nesta onda: `src/hours.js`, `src/Guia.jsx`, `src/seo.js`, `src/main.jsx`, `scripts/prerender.mjs`, `tr/ui_*.py`, `src/i18n/*.json`, `test/seo.test.js`, `README.md`, `INSTRUCOES.md`. Ficheiros novos: `test/hours.test.js` e `.github/workflows/rebuild.yml`.
5. Faça o commit em `main` (ou numa branch e integre em `main` depois de testar). **A tarefa agendada só corre no ramo `main`.**

### A0.3. Vercel

#### A0.3.1 Deploy Hook (obrigatório)

1. Vercel → projeto → **Settings → Git → Deploy Hooks**.
2. Nome: `horas-vazio`. Branch: `main`. Clique em **Create Hook**.
3. Copie o URL gerado (começa por `https://api.vercel.com/v1/integrations/deploy/...`). **É um segredo:** quem o tiver pode lançar deploys.

#### A0.3.2 Secret no GitHub (obrigatório)

1. GitHub → repositório → **Settings → Secrets and variables → Actions → New repository secret**.
2. Name: `VERCEL_DEPLOY_HOOK`. Secret: o URL do passo anterior. **Add secret**.
3. Teste já: **Actions → Atualizar horas de vazio → Run workflow**. Tem de aparecer um deploy novo no Vercel em menos de 1 minuto. Se o passo falhar com «Falta o secret VERCEL_DEPLOY_HOOK», o nome do secret está diferente.

#### A0.3.3 Publicar antes do proxy da Signed

As Fases 1 e 2 têm canonicals para `goldenergy.pt`, que dá 404 enquanto o proxy não existir. Para publicar a A0 já em `guia-carregamento.vercel.app`:

1. Vercel → **Settings → Environment Variables** → `SITE_ORIGIN` = `https://guia-carregamento.vercel.app`, só no ambiente **Production**.
2. Faça o deploy. Os canonicals, o sitemap e o `robots.txt` passam a apontar para o domínio do Vercel (sem 404).
3. Quando o proxy da Signed estiver pronto: apague `SITE_ORIGIN` e faça um novo deploy. Os canonicals voltam a `goldenergy.pt`.

O guia passa a estar em `guia-carregamento.vercel.app/mobilidade-eletrica/como-carregar/`; a raiz redireciona para lá, por isso os QR codes atuais continuam a funcionar.

#### A0.3.4 Não fazer

- **Nunca** definir `HOURS_DATE` no ambiente Production: as horas ficariam presas a esse dia. O build falha de propósito se isso acontecer.

### A0.4. Testes

| Teste | Como verificar |
|---|---|
| Hoje (dezembro de 2026) | `/bmw/ix1/` → ecrã do horário: diário 22:00 → 08:00 e o aviso «As horas de vazio vão mudar» com 22:30–08:30 e 00:30–07:30. Na página principal, a pergunta «As horas de vazio mudam em 2027?» |
| Simular 1 de janeiro (pré-visualização) | Numa branch de teste, crie a variável `HOURS_DATE` = `2027-01-10` só em **Preview** e faça o deploy. Confirme: 22:30 → 08:30, nota «Horário atualizado…», ciclo semanal com sábado 00:00–17:00 em vazio e domingo todo o dia. No código-fonte: `<meta name="ge-hours-date" content="2027-01-10">` e a meta description com 22:30–08:30. **Apague a variável no fim.** |
| Salvaguarda no navegador | Num computador de teste, mude a data do sistema para 1 de janeiro de 2027 e abra a página publicada em 2026: depois de carregar, mostra as horas novas. |
| Tarefa agendada | Actions → Run workflow → deploy novo no Vercel. A 1 de janeiro de 2027, confirmar em Actions que correu (o GitHub pode atrasar alguns minutos). |
| Idiomas | `?lang=es`, `en`, `fr`, `de`: aviso e pergunta frequente traduzidos, com as mesmas horas. |
| Desktop 1440 px e mobile 375 px | O aviso cabe no painel do horário sem sobreposições nem deslize horizontal. |

Verificado nesta entrega (sem navegador): 18 testes automáticos aprovados (inclui datas simuladas 31/12/2026, 01/01/2027, 31/03/2027 e 01/04/2027 e a hora de Lisboa em UTC); geração das 420 páginas com o dia 03/12/2026 (aviso em 333 páginas de modelo, nenhuma hora nova fora do aviso e da pergunta) e com o dia 10/01/2027 (zero ocorrências de 22:00/08:00/00:00/07:00, nota em 333 páginas). **A validação visual tem de ser feita na pré-visualização do Vercel.**

### A0.5. Riscos e ações fora do código

| Risco | Ação |
|---|---|
| Clientes que programaram o carro em 2026 ficam com o carregamento a começar às 22:00 (30 min fora de vazio) | Propor ao Marketing um email/SMS em dezembro a quem tem o tarifário Carregar em Casa, com a ligação para o guia |
| Ciclo semanal: com vazio das 00:30 às 07:30, o período 00:00–00:30 dos dias úteis passa a fora de vazio | Está assim no guia (tabela completa). Confirmar com a Regulação que é esta a leitura correta |
| O GitHub desliga tarefas agendadas em repositórios públicos sem atividade durante 60 dias | O deploy de 1 de janeiro fica coberto se houver commits em dezembro. A salvaguarda no navegador cobre falhas; rever em março se a tarefa continua ativa (Actions) |
| Cache do proxy da Signed | Pedir à Signed que o HTML do guia não fique em cache mais de 1 hora (ou que limpe a cache a 1 de janeiro) |
| Página das wallboxes diz «3,7 kW: cerca de 5 horas» aos 100 km | Pedir ao Marketing para rever (sem perdas: 15 kWh ÷ 3,7 kW ≈ 4 h) antes de publicar os dados da Onda C |

### A0.6. Próximas ondas

- **A:** perguntas frequentes por modelo (P3), «Nesta página» (P4), imagens com `alt`, crédito e dimensões (P6), textos da P8.
- **B e C:** nesta entrega (ver início do documento).
- **D:** divisão do `engine.js` e logótipos alojados no projeto.

## Anexo B — Fases 1 e 2 (URLs por marca e modelo)

Esta entrega aplica a proposta da SIDN: uma página por marca e por modelo, HTML completo gerado no build e o guia servido em `goldenergy.pt/mobilidade-eletrica/como-carregar/`. A experiência guiada (um passo de cada vez) mantém-se; os passos completos ficam também no HTML, num bloco que se abre.

### B.1. O que muda

#### Estrutura de URLs

| Página | Exemplo | Quantidade |
|---|---|---|
| Principal | `/mobilidade-eletrica/como-carregar/` | 1 |
| Marca | `/mobilidade-eletrica/como-carregar/bmw/` | 86 |
| Modelo | `/mobilidade-eletrica/como-carregar/bmw/ix1/` | 333 |

- Os slugs vêm do Excel da SIDN (`docs/sidn-urls-guia-carga.xlsx`).
- Titles e descrições usam as fórmulas do Excel, sem alterações (420/420 verificados nos testes).
- Escolher marca ou modelo no guia atualiza o URL. Os botões Anterior/Seguinte do navegador funcionam.
- O ciclo e o passo continuam no fragmento (`#...`). Cada passo tem âncora própria: `/bmw/ix1/#passo-2`.
- Ligações antigas continuam a funcionar:
  - `guia-carregamento.vercel.app/` → 301 para `/mobilidade-eletrica/como-carregar/`
  - `/es/`, `/en/`, `/fr/`, `/de/` → 301 para `/mobilidade-eletrica/como-carregar/?lang=xx`
  - `#marca=bmw&modelo=...` → abre o URL limpo do modelo

#### Estrutura de cada página

- Um único H1 por página, com a pergunta: «Como carregar o BMW iX1 em casa?».
- Caminho de navegação (breadcrumbs) visível + `BreadcrumbList`.
- Resposta direta no topo do modelo (ciclo diário e semanal; no semanal, indica que o horário muda com o dia da semana).
- Todos os passos no HTML (`<ol>`, H3, `id="passo-N"`), num bloco que se abre, mais o botão «Ver passo a passo, com imagens».
- Página de marca: app oficial, botões das lojas e lista de modelos.
- Índice de marcas A–Z na página principal.
- JSON-LD: `WebPage` + `BreadcrumbList` em todas as páginas; `HowTo` nos modelos.
- Ligações entre marcas e modelos em `<a href>` reais, que os motores de pesquisa conseguem seguir.

#### Idiomas

- Só o português é indexado. ES, EN, FR e DE funcionam pelo seletor (`?lang=es`), sem `hreflang` e com canonical para a versão PT.
- A página abre sempre em PT. O idioma guardado ou do navegador é aplicado a seguir, sem mudar o URL indexável.

#### Técnico

- `sitemap.xml` com as 420 URLs em `/mobilidade-eletrica/como-carregar/sitemap.xml`.
- CSS da interface num ficheiro partilhado (`assets/guia-ui.[hash].css`), guardado em cache entre páginas.
- O pré-carregamento da imagem da casinha só existe na página principal.
- `404.html` estático com `noindex`.
- Horas de vazio numa fonte única: `src/hours.js`.

### B.2. GitHub

1. Descompacte o ZIP.
2. No [repositório](https://github.com/Joao14Silva14/Guia-Carregamento), crie uma branch de revisão, por exemplo `seo/urls-marca-modelo`.
3. Carregue o **conteúdo** da pasta `guia-carregamento-programado` para a raiz (Add file → Upload files). Na raiz ficam `package.json`, `index.html`, `vercel.json` e `vite.config.js`.
4. Confirme que entraram os ficheiros novos: `src/base.js`, `src/hours.js`, `src/data/routes.js`, `test/fixtures/seo-pages.json`, `tr/routes_from_sidn.py` e `docs/sidn-urls-guia-carga.xlsx`.
5. Se existirem no repositório, apague: `src/data/routes.json`, `scripts/seo-pages.json`, `public/robots.txt`, `public/sitemap.xml` e as pastas `es/`, `en/`, `fr/`, `de/` na raiz ou em `public/` (agora tudo é gerado no build).
6. Faça o commit na branch. **Não integre ainda em `main`** — ver secção B.3, ponto 4.

### B.3. Vercel

1. Settings → Build and Deployment: Framework **Vite**, Root Directory na raiz, Build Command `npm run build`, Output Directory `dist`, Node.js **22.x**. O `vercel.json` já define estes valores; convém que a dashboard esteja alinhada.
2. Abra a pré-visualização da branch. **O guia está em `/mobilidade-eletrica/como-carregar/`**, não na raiz (a raiz redireciona).
3. No log do build tem de aparecer `SEO: 420 páginas HTML, sitemap.xml, robots.txt e 404.html`. Se o build falhar com «expected one H1» ou «step N missing», é uma verificação de qualidade do próprio projeto: envie-me o log.
4. **Atualizado pela Onda A0:** para publicar já em `main`, use a variável `SITE_ORIGIN` da secção A0.3.3. Texto original: os canonicals apontam para `goldenergy.pt`, que dá 404 enquanto o proxy da Signed não existir. Recomendação: manter na branch de pré-visualização (o Vercel já marca as pré-visualizações com `noindex`) e integrar em `main` quando a Signed estiver pronta para testar o proxy. Os QR codes que apontam para `guia-carregamento.vercel.app` continuam a funcionar graças ao redirect.

### B.4. Pedidos à Signed

| # | Pedido | Detalhe |
|---|---|---|
| 1 | Proxy `goldenergy.pt/mobilidade-eletrica/como-carregar/` → Vercel | Manter o caminho completo e devolver o código de estado do Vercel (404 incluído). Exemplo abaixo. |
| 2 | Sitemap | Acrescentar `Sitemap: https://goldenergy.pt/mobilidade-eletrica/como-carregar/sitemap.xml` ao `robots.txt` de goldenergy.pt e submeter no Search Console. |
| 3 | `robots.txt` | Vale o de goldenergy.pt. Decidir com Marketing a regra para bots de IA (hoje, no Vercel: `OAI-SearchBot` permitido, `GPTBot` bloqueado). |
| 4 | GTM/GA4 | Carregar o contentor de goldenergy.pt. O guia já envia para o `dataLayer`: `cta_click` (`cta_id`), `guia_feedback` e `guia_feedback_motivo`. |
| 5 | Ligações internas | Da página Carregar em Casa, do menu Mobilidade elétrica, da FAQ e do blog para `/mobilidade-eletrica/como-carregar/`. |

Exemplo de configuração nginx (a validar pela Signed):

```nginx
location ^~ /mobilidade-eletrica/como-carregar/ {
    proxy_pass https://guia-carregamento.vercel.app;   # sem caminho: mantém o URI original
    proxy_set_header Host guia-carregamento.vercel.app;
    proxy_ssl_server_name on;
    proxy_set_header X-Forwarded-Host goldenergy.pt;
    proxy_set_header X-Forwarded-Proto https;
    proxy_redirect https://guia-carregamento.vercel.app/ /;
}
```

No Vercel, confirmar que a proteção contra bots (Firewall / Attack Challenge Mode) não bloqueia os pedidos que chegam pelo proxy.

### B.5. QR code das wallboxes

Novo destino: `https://goldenergy.pt/mobilidade-eletrica/como-carregar/?utm_source=wallbox&utm_medium=qr&utm_campaign=guia-carregamento`

Imprimir só depois de o proxy estar ativo e testado. Não imprimir mais QR codes com `vercel.app`.

### B.6. Testes depois do deploy

| Teste | Como verificar |
|---|---|
| Páginas | Abra a principal, `/bmw/` e `/bmw/ix1/` (dentro do caminho base). Em «Ver código-fonte», o H1 e os passos estão no HTML. |
| Navegação | Escolha marca e modelo: o URL muda. Use Anterior/Seguinte do navegador. Atualize a página: abre no mesmo sítio. |
| Passos | Abra `/bmw/ix1/#passo-2`: abre no passo 2. O percurso guiado é igual ao anterior (um passo de cada vez, ecrã da app ao lado ou por baixo). |
| Idiomas | `?lang=es` abre em espanhol; o canonical continua a ser a versão PT. |
| Ligações antigas | `guia-carregamento.vercel.app/`, `/es/` e `#marca=bmw&modelo=...` levam ao sítio certo. |
| 404 | `/mobilidade-eletrica/como-carregar/marca-inexistente/` devolve o código 404 (não só o texto). |
| Desktop 1440 px e mobile 375 px | Caminho de navegação (breadcrumbs), página de marca e índice A–Z sem sobreposições nem deslize horizontal. |
| Dados estruturados | Rich Results Test numa página de modelo: `BreadcrumbList` sem erros. |
| Proxy (com a Signed) | Repetir tudo em goldenergy.pt. Confirmar canonical, código 404, sitemap e eventos no GTM Preview. |

Verificado nesta entrega (sem navegador): 11 testes automáticos aprovados; geração das 420 páginas sem erros (um H1 por página, passos no HTML, JSON-LD); simulação no DOM da hidratação sem avisos, URLs, caminho de navegação, índice, histórico, ligações antigas, partilha, `#passo-N` e `?lang=es`. **A validação visual tem de ser feita na pré-visualização do Vercel.**

### B.7. Riscos que se mantêm (decisões tomadas)

| Risco | Impacto | Mitigação |
|---|---|---|
| 333 páginas de modelo publicadas de uma vez, muitas com passos iguais dentro da mesma marca | O Google pode tratá-las como conteúdo repetido (*scaled content*) e indexar poucas | Fase 3: dados próprios por modelo (custo, tempo, potência AC). Acompanhar «Páginas» no Search Console e aplicar `noindex` às que não forem indexadas ao fim de 8–12 semanas |
| Titles do Excel longos: 409 de 420 têm mais de 60 caracteres (máx. 93) | O Google corta ou reescreve o title nos resultados | A palavra-chave está no início, por isso o impacto é limitado. Propor à SIDN encurtar «em casa nas horas de vazio» |
| `HowTo` deixou de gerar resultado enriquecido no Google | Sem ganho visual na pesquisa | Mantido porque descreve bem os passos para motores e assistentes de IA; não tem custo |
| Preço por 100 km e horários de 2027 | Informação de preço ou horário desatualizada ou não validada | Preço validado (0,0889 €/kWh + IVA). Horários de 2027 confirmados pela Regulação e datados em `src/hours.js` (Onda A0) |
| Dependência da Signed | Sem proxy, os canonicals apontam para páginas que não existem | Variável `SITE_ORIGIN` até o proxy existir (secção A0.3.3 da Onda A0) |

### Próxima fase (Fase 3)

Custo e tempo de carregamento por modelo, páginas «quanto custa» e «quanto tempo», `alt` descritivo nas imagens e divisão do `engine.js` (331 KB) para carregar menos código por página.
