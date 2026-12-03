# Instruções — Onda A0 (horas de vazio a partir de 1 de janeiro de 2027)

**Prazo: publicar em produção até 31 de dezembro de 2026.** Esta entrega junta a Onda A0 às Fases 1 e 2 (URLs por marca e modelo, ver anexo no fim).

## 1. O que muda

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

## 2. GitHub

1. Descompacte o ZIP.
2. No [repositório](https://github.com/Joao14Silva14/Guia-Carregamento), carregue o **conteúdo** da pasta `guia-carregamento-programado` para a raiz (Add file → Upload files).
3. **Atenção à pasta `.github`:** começa por um ponto e o Windows/macOS podem escondê-la. Confirme no GitHub que existe `.github/workflows/rebuild.yml`. Se não aparecer: Add file → Create new file → nome `.github/workflows/rebuild.yml` → cole o conteúdo do ficheiro do ZIP → Commit.
4. Ficheiros alterados nesta onda: `src/hours.js`, `src/Guia.jsx`, `src/seo.js`, `src/main.jsx`, `scripts/prerender.mjs`, `tr/ui_*.py`, `src/i18n/*.json`, `test/seo.test.js`, `README.md`, `INSTRUCOES.md`. Ficheiros novos: `test/hours.test.js` e `.github/workflows/rebuild.yml`.
5. Faça o commit em `main` (ou numa branch e integre em `main` depois de testar). **A tarefa agendada só corre no ramo `main`.**

## 3. Vercel

### 3.1 Deploy Hook (obrigatório)

1. Vercel → projeto → **Settings → Git → Deploy Hooks**.
2. Nome: `horas-vazio`. Branch: `main`. Clique em **Create Hook**.
3. Copie o URL gerado (começa por `https://api.vercel.com/v1/integrations/deploy/...`). **É um segredo:** quem o tiver pode lançar deploys.

### 3.2 Secret no GitHub (obrigatório)

1. GitHub → repositório → **Settings → Secrets and variables → Actions → New repository secret**.
2. Name: `VERCEL_DEPLOY_HOOK`. Secret: o URL do passo anterior. **Add secret**.
3. Teste já: **Actions → Atualizar horas de vazio → Run workflow**. Tem de aparecer um deploy novo no Vercel em menos de 1 minuto. Se o passo falhar com «Falta o secret VERCEL_DEPLOY_HOOK», o nome do secret está diferente.

### 3.3 Publicar antes do proxy da Signed

As Fases 1 e 2 têm canonicals para `goldenergy.pt`, que dá 404 enquanto o proxy não existir. Para publicar a A0 já em `guia-carregamento.vercel.app`:

1. Vercel → **Settings → Environment Variables** → `SITE_ORIGIN` = `https://guia-carregamento.vercel.app`, só no ambiente **Production**.
2. Faça o deploy. Os canonicals, o sitemap e o `robots.txt` passam a apontar para o domínio do Vercel (sem 404).
3. Quando o proxy da Signed estiver pronto: apague `SITE_ORIGIN` e faça um novo deploy. Os canonicals voltam a `goldenergy.pt`.

O guia passa a estar em `guia-carregamento.vercel.app/mobilidade-eletrica/como-carregar/`; a raiz redireciona para lá, por isso os QR codes atuais continuam a funcionar.

### 3.4 Não fazer

- **Nunca** definir `HOURS_DATE` no ambiente Production: as horas ficariam presas a esse dia. O build falha de propósito se isso acontecer.

## 4. Testes

| Teste | Como verificar |
|---|---|
| Hoje (dezembro de 2026) | `/bmw/ix1/` → ecrã do horário: diário 22:00 → 08:00 e o aviso «As horas de vazio vão mudar» com 22:30–08:30 e 00:30–07:30. Na página principal, a pergunta «As horas de vazio mudam em 2027?» |
| Simular 1 de janeiro (pré-visualização) | Numa branch de teste, crie a variável `HOURS_DATE` = `2027-01-10` só em **Preview** e faça o deploy. Confirme: 22:30 → 08:30, nota «Horário atualizado…», ciclo semanal com sábado 00:00–17:00 em vazio e domingo todo o dia. No código-fonte: `<meta name="ge-hours-date" content="2027-01-10">` e a meta description com 22:30–08:30. **Apague a variável no fim.** |
| Salvaguarda no navegador | Num computador de teste, mude a data do sistema para 1 de janeiro de 2027 e abra a página publicada em 2026: depois de carregar, mostra as horas novas. |
| Tarefa agendada | Actions → Run workflow → deploy novo no Vercel. A 1 de janeiro de 2027, confirmar em Actions que correu (o GitHub pode atrasar alguns minutos). |
| Idiomas | `?lang=es`, `en`, `fr`, `de`: aviso e pergunta frequente traduzidos, com as mesmas horas. |
| Desktop 1440 px e mobile 375 px | O aviso cabe no painel do horário sem sobreposições nem deslize horizontal. |

Verificado nesta entrega (sem navegador): 18 testes automáticos aprovados (inclui datas simuladas 31/12/2026, 01/01/2027, 31/03/2027 e 01/04/2027 e a hora de Lisboa em UTC); geração das 420 páginas com o dia 03/12/2026 (aviso em 333 páginas de modelo, nenhuma hora nova fora do aviso e da pergunta) e com o dia 10/01/2027 (zero ocorrências de 22:00/08:00/00:00/07:00, nota em 333 páginas). **A validação visual tem de ser feita na pré-visualização do Vercel.**

## 5. Riscos e ações fora do código

| Risco | Ação |
|---|---|
| Clientes que programaram o carro em 2026 ficam com o carregamento a começar às 22:00 (30 min fora de vazio) | Propor ao Marketing um email/SMS em dezembro a quem tem o tarifário Carregar em Casa, com a ligação para o guia |
| Ciclo semanal: com vazio das 00:30 às 07:30, o período 00:00–00:30 dos dias úteis passa a fora de vazio | Está assim no guia (tabela completa). Confirmar com a Regulação que é esta a leitura correta |
| O GitHub desliga tarefas agendadas em repositórios públicos sem atividade durante 60 dias | O deploy de 1 de janeiro fica coberto se houver commits em dezembro. A salvaguarda no navegador cobre falhas; rever em março se a tarefa continua ativa (Actions) |
| Cache do proxy da Signed | Pedir à Signed que o HTML do guia não fique em cache mais de 1 hora (ou que limpe a cache a 1 de janeiro) |
| Página das wallboxes diz «3,7 kW: cerca de 5 horas» aos 100 km | Pedir ao Marketing para rever (sem perdas: 15 kWh ÷ 3,7 kW ≈ 4 h) antes da Onda C |

## 6. Próximas ondas

- **A:** perguntas frequentes por modelo (P3), «Nesta página» (P4), imagens com `alt`, crédito e dimensões (P6), textos da P8.
- **B:** dados da EV Database (script local `scripts/fetch-evdb.mjs`).
- **C:** custo e tempo por modelo e páginas `/quanto-custa/` e `/quanto-tempo/`.
- **D:** divisão do `engine.js` e logótipos alojados no projeto.

## Anexo — Fases 1 e 2 (URLs por marca e modelo)

Esta entrega aplica a proposta da SIDN: uma página por marca e por modelo, HTML completo gerado no build e o guia servido em `goldenergy.pt/mobilidade-eletrica/como-carregar/`. A experiência guiada (um passo de cada vez) mantém-se; os passos completos ficam também no HTML, num bloco que se abre.

### 1. O que muda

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

### 2. GitHub

1. Descompacte o ZIP.
2. No [repositório](https://github.com/Joao14Silva14/Guia-Carregamento), crie uma branch de revisão, por exemplo `seo/urls-marca-modelo`.
3. Carregue o **conteúdo** da pasta `guia-carregamento-programado` para a raiz (Add file → Upload files). Na raiz ficam `package.json`, `index.html`, `vercel.json` e `vite.config.js`.
4. Confirme que entraram os ficheiros novos: `src/base.js`, `src/hours.js`, `src/data/routes.js`, `test/fixtures/seo-pages.json`, `tr/routes_from_sidn.py` e `docs/sidn-urls-guia-carga.xlsx`.
5. Se existirem no repositório, apague: `src/data/routes.json`, `scripts/seo-pages.json`, `public/robots.txt`, `public/sitemap.xml` e as pastas `es/`, `en/`, `fr/`, `de/` na raiz ou em `public/` (agora tudo é gerado no build).
6. Faça o commit na branch. **Não integre ainda em `main`** — ver secção 3, ponto 4.

### 3. Vercel

1. Settings → Build and Deployment: Framework **Vite**, Root Directory na raiz, Build Command `npm run build`, Output Directory `dist`, Node.js **22.x**. O `vercel.json` já define estes valores; convém que a dashboard esteja alinhada.
2. Abra a pré-visualização da branch. **O guia está em `/mobilidade-eletrica/como-carregar/`**, não na raiz (a raiz redireciona).
3. No log do build tem de aparecer `SEO: 420 páginas HTML, sitemap.xml, robots.txt e 404.html`. Se o build falhar com «expected one H1» ou «step N missing», é uma verificação de qualidade do próprio projeto: envie-me o log.
4. **Atualizado pela Onda A0:** para publicar já em `main`, use a variável `SITE_ORIGIN` da secção 3.3. Texto original: os canonicals apontam para `goldenergy.pt`, que dá 404 enquanto o proxy da Signed não existir. Recomendação: manter na branch de pré-visualização (o Vercel já marca as pré-visualizações com `noindex`) e integrar em `main` quando a Signed estiver pronta para testar o proxy. Os QR codes que apontam para `guia-carregamento.vercel.app` continuam a funcionar graças ao redirect.

### 4. Pedidos à Signed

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

### 5. QR code das wallboxes

Novo destino: `https://goldenergy.pt/mobilidade-eletrica/como-carregar/?utm_source=wallbox&utm_medium=qr&utm_campaign=guia-carregamento`

Imprimir só depois de o proxy estar ativo e testado. Não imprimir mais QR codes com `vercel.app`.

### 6. Testes depois do deploy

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

### 7. Riscos que se mantêm (decisões tomadas)

| Risco | Impacto | Mitigação |
|---|---|---|
| 333 páginas de modelo publicadas de uma vez, muitas com passos iguais dentro da mesma marca | O Google pode tratá-las como conteúdo repetido (*scaled content*) e indexar poucas | Fase 3: dados próprios por modelo (custo, tempo, potência AC). Acompanhar «Páginas» no Search Console e aplicar `noindex` às que não forem indexadas ao fim de 8–12 semanas |
| Titles do Excel longos: 409 de 420 têm mais de 60 caracteres (máx. 93) | O Google corta ou reescreve o title nos resultados | A palavra-chave está no início, por isso o impacto é limitado. Propor à SIDN encurtar «em casa nas horas de vazio» |
| `HowTo` deixou de gerar resultado enriquecido no Google | Sem ganho visual na pesquisa | Mantido porque descreve bem os passos para motores e assistentes de IA; não tem custo |
| Preço por 100 km e horários de 2027 | Informação de preço ou horário desatualizada ou não validada | Preço validado (0,0889 €/kWh + IVA). Horários de 2027 confirmados pela Regulação e datados em `src/hours.js` (Onda A0) |
| Dependência da Signed | Sem proxy, os canonicals apontam para páginas que não existem | Variável `SITE_ORIGIN` até o proxy existir (secção 3.3 da Onda A0) |

### Próxima fase (Fase 3)

Custo e tempo de carregamento por modelo, páginas «quanto custa» e «quanto tempo», `alt` descritivo nas imagens e divisão do `engine.js` (331 KB) para carregar menos código por página.
