# Instruções — Fases 1 e 2 (URLs por marca e modelo)

Esta entrega aplica a proposta da SIDN: uma página por marca e por modelo, HTML completo gerado no build e o guia servido em `goldenergy.pt/mobilidade-eletrica/como-carregar/`. A experiência guiada (um passo de cada vez) mantém-se; os passos completos ficam também no HTML, num bloco que se abre.

## 1. O que muda

### Estrutura de URLs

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

### Estrutura de cada página

- Um único H1 por página, com a pergunta: «Como carregar o BMW iX1 em casa?».
- Migas de pão visíveis + `BreadcrumbList`.
- Resposta direta no topo do modelo (ciclo diário e semanal; no semanal, indica que o horário muda com o dia da semana).
- Todos os passos no HTML (`<ol>`, H3, `id="passo-N"`), num bloco que se abre, mais o botão «Ver passo a passo, com imagens».
- Página de marca: app oficial, botões das lojas e lista de modelos.
- Índice de marcas A–Z na página principal.
- JSON-LD: `WebPage` + `BreadcrumbList` em todas as páginas; `HowTo` nos modelos.
- Ligações entre marcas e modelos em `<a href>` reais, que os motores de pesquisa conseguem seguir.

### Idiomas

- Só o português é indexado. ES, EN, FR e DE funcionam pelo seletor (`?lang=es`), sem `hreflang` e com canonical para a versão PT.
- A página abre sempre em PT. O idioma guardado ou do navegador é aplicado a seguir, sem mudar o URL indexável.

### Técnico

- `sitemap.xml` com as 420 URLs em `/mobilidade-eletrica/como-carregar/sitemap.xml`.
- CSS da interface num ficheiro partilhado (`assets/guia-ui.[hash].css`), guardado em cache entre páginas.
- O pré-carregamento da imagem da casinha só existe na página principal.
- `404.html` estático com `noindex`.
- Horas de vazio numa fonte única: `src/hours.js`.

## 2. GitHub

1. Descompacte o ZIP.
2. No [repositório](https://github.com/Joao14Silva14/Guia-Carregamento), crie uma branch de revisão, por exemplo `seo/urls-marca-modelo`.
3. Carregue o **conteúdo** da pasta `guia-carregamento-programado` para a raiz (Add file → Upload files). Na raiz ficam `package.json`, `index.html`, `vercel.json` e `vite.config.js`.
4. Confirme que entraram os ficheiros novos: `src/base.js`, `src/hours.js`, `src/data/routes.js`, `test/fixtures/seo-pages.json`, `tr/routes_from_sidn.py` e `docs/sidn-urls-guia-carga.xlsx`.
5. Se existirem no repositório, apague: `src/data/routes.json`, `scripts/seo-pages.json`, `public/robots.txt`, `public/sitemap.xml` e as pastas `es/`, `en/`, `fr/`, `de/` na raiz ou em `public/` (agora tudo é gerado no build).
6. Faça o commit na branch. **Não integre ainda em `main`** — ver secção 3, ponto 4.

## 3. Vercel

1. Settings → Build and Deployment: Framework **Vite**, Root Directory na raiz, Build Command `npm run build`, Output Directory `dist`, Node.js **22.x**. O `vercel.json` já define estes valores; convém que a dashboard esteja alinhada.
2. Abra a pré-visualização da branch. **O guia está em `/mobilidade-eletrica/como-carregar/`**, não na raiz (a raiz redireciona).
3. No log do build tem de aparecer `SEO: 420 páginas HTML, sitemap.xml, robots.txt e 404.html`. Se o build falhar com «expected one H1» ou «step N missing», é uma verificação de qualidade do próprio projeto: envie-me o log.
4. **Quando integrar em `main`:** os canonicals apontam para `goldenergy.pt`, que dá 404 enquanto o proxy da Signed não existir. Recomendação: manter na branch de pré-visualização (o Vercel já marca as pré-visualizações com `noindex`) e integrar em `main` quando a Signed estiver pronta para testar o proxy. Os QR codes que apontam para `guia-carregamento.vercel.app` continuam a funcionar graças ao redirect.

## 4. Pedidos à Signed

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

## 5. QR code das wallboxes

Novo destino: `https://goldenergy.pt/mobilidade-eletrica/como-carregar/?utm_source=wallbox&utm_medium=qr&utm_campaign=guia-carregamento`

Imprimir só depois de o proxy estar ativo e testado. Não imprimir mais QR codes com `vercel.app`.

## 6. Testes depois do deploy

| Teste | Como verificar |
|---|---|
| Páginas | Abra a principal, `/bmw/` e `/bmw/ix1/` (dentro do caminho base). Em «Ver código-fonte», o H1 e os passos estão no HTML. |
| Navegação | Escolha marca e modelo: o URL muda. Use Anterior/Seguinte do navegador. Atualize a página: abre no mesmo sítio. |
| Passos | Abra `/bmw/ix1/#passo-2`: abre no passo 2. O percurso guiado é igual ao anterior (um passo de cada vez, ecrã da app ao lado ou por baixo). |
| Idiomas | `?lang=es` abre em espanhol; o canonical continua a ser a versão PT. |
| Ligações antigas | `guia-carregamento.vercel.app/`, `/es/` e `#marca=bmw&modelo=...` levam ao sítio certo. |
| 404 | `/mobilidade-eletrica/como-carregar/marca-inexistente/` devolve o código 404 (não só o texto). |
| Desktop 1440 px e mobile 375 px | Migas, página de marca e índice A–Z sem sobreposições nem deslize horizontal. |
| Dados estruturados | Rich Results Test numa página de modelo: `BreadcrumbList` sem erros. |
| Proxy (com a Signed) | Repetir tudo em goldenergy.pt. Confirmar canonical, código 404, sitemap e eventos no GTM Preview. |

Verificado nesta entrega (sem navegador): 11 testes automáticos aprovados; geração das 420 páginas sem erros (um H1 por página, passos no HTML, JSON-LD); simulação no DOM da hidratação sem avisos, URLs, migas, índice, histórico, ligações antigas, partilha, `#passo-N` e `?lang=es`. **A validação visual tem de ser feita na pré-visualização do Vercel.**

## 7. Riscos que se mantêm (decisões tomadas)

| Risco | Impacto | Mitigação |
|---|---|---|
| 333 páginas de modelo publicadas de uma vez, muitas com passos iguais dentro da mesma marca | O Google pode tratá-las como conteúdo repetido (*scaled content*) e indexar poucas | Fase 3: dados próprios por modelo (custo, tempo, potência AC). Acompanhar «Páginas» no Search Console e aplicar `noindex` às que não forem indexadas ao fim de 8–12 semanas |
| Titles do Excel longos: 409 de 420 têm mais de 60 caracteres (máx. 93) | O Google corta ou reescreve o title nos resultados | A palavra-chave está no início, por isso o impacto é limitado. Propor à SIDN encurtar «em casa nas horas de vazio» |
| `HowTo` deixou de gerar resultado enriquecido no Google | Sem ganho visual na pesquisa | Mantido porque descreve bem os passos para motores e assistentes de IA; não tem custo |
| Preço por 100 km e horários de 2027 | Informação de preço ou horário desatualizada ou não validada | Validar com Pricing/Regulação antes de publicar. A Fase 3 acrescenta datas de entrada em vigor em `src/hours.js` |
| Dependência da Signed | Sem proxy, os canonicals apontam para páginas que não existem | Não integrar em `main` antes do proxy (secção 3) |

## Próxima fase (Fase 3)

Custo e tempo de carregamento por modelo, páginas «quanto custa» e «quanto tempo», datas de entrada em vigor dos horários, `alt` descritivo nas imagens e divisão do `engine.js` (331 KB) para carregar menos código por página.
