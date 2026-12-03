# Guia de carregamento programado · Goldenergy

Guia em React, Vite e Tailwind para programar o carregamento do carro elétrico nas horas de vazio, na app de cada marca. Percurso por ecrãs: **Carro → Horário → Passos na app → Pronto**.

- Endereço final: `https://goldenergy.pt/mobilidade-eletrica/como-carregar/` (proxy da Signed para o Vercel).
- 422 páginas HTML geradas no build: página principal, 86 marcas, 333 modelos (`/marca/` e `/marca/modelo/`) e as páginas `/quanto-custa/` e `/quanto-tempo/`.
- Custo e tempo de carregamento por modelo (20 % a 80 %), com dados da listagem da EV Database (dez. 2026): 919 versões, 274 dos 333 modelos com bloco. As 422 páginas estão todas no sitemap. Se um modelo não tiver dados, o bloco não aparece (e, sem dados nenhuns, as 2 páginas novas ficariam com `noindex`).
- Português indexado. ES, EN, FR e DE só pelo seletor de idioma (`?lang=es`), sem páginas próprias nem `hreflang`.

> **Última alteração:** interface simplificada (horário e custo em 2 cartões, conteúdo secundário recolhido). Ver `INSTRUCOES.md`.

## Comandos (Node.js 22)

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Abre o guia em `http://localhost:5173/mobilidade-eletrica/como-carregar/` |
| `npm test` | Testa rotas, metadados, titles do Excel da SIDN, navegação, a mudança de horário a 01/01/2027 e as contas de custo e tempo |
| `HOURS_DATE=2027-01-10 npm run build` | Gera o site como se fosse esse dia (só para testes; nunca em produção) |
| `npm run build` | Gera `dist/` com as 422 páginas, `sitemap.xml`, `robots.txt` e `404.html` |
| `node scripts/fetch-evdb.mjs --limit=20` | Recolhe 20 páginas da EV Database (teste). Sem `--limit`: recolha completa, retoma onde parou |
| `node scripts/fetch-evdb.mjs --from-list=docs/ev-database-listagem.txt --date=2026-12-03` | Gera `src/data/ev-specs.js` e `docs/ev-specs-revisao.csv` a partir da listagem (sem internet). É o método atual |
| `node scripts/fetch-evdb.mjs --offline` | Volta a gerar `src/data/ev-specs.js` e `docs/ev-specs-revisao.csv` a partir da cache, sem internet |

## Onde mudar o quê

| Ficheiro | Conteúdo |
|---|---|
| `src/base.js` | Caminho base (`/mobilidade-eletrica/como-carregar/`) e domínio canónico |
| `src/hours.js` | Horas de vazio por ciclo e por data (até 2026 e a partir de 01/01/2027) — fonte única. Nenhum outro ficheiro tem horas escritas (há um teste que confirma) |
| `src/data/routes.js` | Slugs de marcas e modelos. Gerado por `python3 tr/routes_from_sidn.py` a partir de `docs/sidn-urls-guia-carga.xlsx` — não editar à mão |
| `src/seo.js` | Titles, descrições, H1, caminho de navegação (breadcrumbs) e JSON-LD (fórmulas do Excel) |
| `src/navigation.js` | Conversão entre URL e estado do guia |
| `src/offer.js` | Preço do vazio e IVA (usado em «Gaste apenas…» e no custo por modelo) |
| `src/charging.js` | Regras do custo e do tempo (20–80 %, sem perdas, potência efetiva, «Cabe numa noite?») |
| `src/data/ev-specs.js` | Dados dos carros. Gerado por `scripts/fetch-evdb.mjs`: não editar à mão (correções em `docs/ev-specs-manual.csv`) |
| `docs/ev-database-listagem.txt` | Listagem da EV Database (ID, modelo, bateria útil, potência AC, separados por tabulações). Fonte dos dados atuais |
| `docs/evdb-ids-extra.csv` | IDs da EV Database das versões que não os têm no guia |
| `tr/ui_*.py` → `python3 tr/build.py` | Textos da interface nos 5 idiomas (gera `src/i18n/*.json`) |

`.github/workflows/rebuild.yml` volta a publicar o site no dia 1 de cada mês (inclui 1 de janeiro de 2027), através de um Deploy Hook do Vercel.

Publicação, pedidos à Signed e testes: ver `INSTRUCOES.md`.
