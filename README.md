# Guia de carregamento programado · Goldenergy

Guia em React, Vite e Tailwind para programar o carregamento do carro elétrico nas horas de vazio, na app de cada marca. Percurso por ecrãs: **Carro → Horário → Passos na app → Pronto**.

- Endereço final: `https://goldenergy.pt/mobilidade-eletrica/como-carregar/` (proxy da Signed para o Vercel).
- 420 páginas HTML geradas no build: página principal, 86 marcas e 333 modelos (`/marca/` e `/marca/modelo/`).
- Português indexado. ES, EN, FR e DE só pelo seletor de idioma (`?lang=es`), sem páginas próprias nem `hreflang`.

## Comandos (Node.js 22)

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências |
| `npm run dev` | Abre o guia em `http://localhost:5173/mobilidade-eletrica/como-carregar/` |
| `npm test` | Testa rotas, metadados, titles do Excel da SIDN e navegação |
| `npm run build` | Gera `dist/` com as 420 páginas, `sitemap.xml`, `robots.txt` e `404.html` |

## Onde mudar o quê

| Ficheiro | Conteúdo |
|---|---|
| `src/base.js` | Caminho base (`/mobilidade-eletrica/como-carregar/`) e domínio canónico |
| `src/hours.js` | Horas de vazio por ciclo — fonte única |
| `src/data/routes.js` | Slugs de marcas e modelos. Gerado por `python3 tr/routes_from_sidn.py` a partir de `docs/sidn-urls-guia-carga.xlsx` — não editar à mão |
| `src/seo.js` | Titles, descrições, H1, migas e JSON-LD (fórmulas do Excel) |
| `src/navigation.js` | Conversão entre URL e estado do guia |
| `tr/ui_*.py` → `python3 tr/build.py` | Textos da interface nos 5 idiomas (gera `src/i18n/*.json`) |

Publicação, pedidos à Signed e testes: ver `INSTRUCOES.md`.
