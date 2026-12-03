# Gera src/data/routes.js (slugs e nomes SEO) e test/fixtures/seo-pages.json (title, description, H1 do Excel, para o teste)
# a partir do Excel da SIDN (docs/sidn-urls-guia-carga.xlsx). Correr na raiz: python3 tr/routes_from_sidn.py
import json, re, subprocess, sys
import pandas as pd
BASE = 'https://goldenergy.pt/mobilidade-eletrica/como-carregar/'
cat = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
  "const E=await import(process.cwd()+'/src/engine.js');console.log(JSON.stringify(E.BRANDS.map(b=>({n:b.name,f:b.families.map(f=>f.name)}))))"]))
x = pd.read_excel('docs/sidn-urls-guia-carga.xlsx', sheet_name=0, header=1).fillna('')
x['path'] = x.URL.str.replace(BASE, '', regex=False)
ALIAS = {'Lynk&Co': 'Lynk & Co'}
norm = lambda s: re.sub(r'\s*\((comercial|quadriciclo|quadriciclo comercial|pick-up)\)', '', str(s)).lstrip('#').lower()
routes, pages, errors = {}, {}, []
home = x[x['Tipo de página'] == 'Principal'].iloc[0]
pages[''] = dict(type='home', h1=home['H1 (pregunta)'], title=home.Title, desc=home['Meta description'])
for b in cat:
    xb = x[(x['Tipo de página'] == 'Marca') & (x.Marca == ALIAS.get(b['n'], b['n']))]
    xm = x[(x['Tipo de página'] == 'Modelo') & (x.Marca == ALIAS.get(b['n'], b['n']))]
    if len(xb) != 1 or len(xm) != len(b['f']): errors.append(('count', b['n'])); continue
    rb = xb.iloc[0]; bs = rb.path.strip('/')
    seo_b = re.match(r'Como carregar um (.+) em casa\?$', rb['H1 (pregunta)']).group(1)
    fam = []
    for name, (_, rm) in zip(b['f'], xm.iterrows()):
        if norm(name) != norm(rm.Modelo): errors.append(('order', b['n'], name, rm.Modelo))
        bs2, ms = rm.path.strip('/').split('/')
        if bs2 != bs: errors.append(('brand-slug', b['n'], rm.path))
        seo_m = re.match(r'Como carregar o (.+) em casa\?$', rm['H1 (pregunta)']).group(1)
        fam.append([ms, seo_m])
        pages[rm.path] = dict(type='model', h1=rm['H1 (pregunta)'], title=rm.Title, desc=rm['Meta description'])
    routes[b['n']] = {'s': bs, 'n': seo_b, 'f': fam}
    pages[rb.path] = dict(type='brand', h1=rb['H1 (pregunta)'], title=rb.Title, desc=rb['Meta description'])
if errors: sys.exit('Erros: %r' % errors)
open('src/data/routes.js', 'w', encoding='utf-8').write('/* Gerado por tr/routes_from_sidn.py a partir do Excel da SIDN. Não editar à mão. */\nexport default ' + json.dumps(routes, ensure_ascii=False, separators=(',', ':')) + ';\n')
json.dump(pages, open('test/fixtures/seo-pages.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('ok', len(routes), 'marcas,', sum(len(r['f']) for r in routes.values()), 'modelos,', len(pages), 'páginas (custo e tempo ficam para a fase 3)')
