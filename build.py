"""Generate a bilingual static demonstration using fictional content."""
from pathlib import Path
from html import escape
import json
import shutil

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "dist"
projects = json.loads((ROOT / "content/projects.json").read_text(encoding="utf-8"))
OUT.mkdir(exist_ok=True)
shutil.copytree(ROOT / "assets", OUT / "assets", dirs_exist_ok=True)

for lang in ("en", "fr"):
    fr = lang == "fr"
    t = lambda en, french: french if fr else en
    prefix = "../" if fr else ""
    target = OUT / "fr" if fr else OUT
    target.mkdir(exist_ok=True)
    cards = []
    for i, project in enumerate(projects):
        title = escape(project["title"][lang])
        desc = escape(project["description"][lang])
        category = escape(project["category"])
        cards.append(f'<article class="card" data-category="{category}"><div class="kicker">{i+1:02} / {category}</div><div class="cover demo-cover"><div><b>{title}</b><small>DEMO / {i+1:02}</small></div></div><h3>{title}</h3><p>{desc}</p></article>')
    page = f"""<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="Acid Editorial fictional portfolio demonstration"><title>Acid Editorial / Demo</title><link rel="alternate" hreflang="{t('fr','en')}" href="{t('fr/','../')}"><link rel="stylesheet" href="{prefix}assets/style.css"><link rel="stylesheet" href="{prefix}assets/demo.css"><script defer src="{prefix}assets/demo.js"></script></head>
<body id="top"><header><div class="wrap bar"><a class="logo" href="#top"><img alt="" src="{prefix}assets/mark.svg">ACID / DEMO</a><a class="lang" href="{t('fr/','../')}">{t('FR','EN')}</a></div></header>
<main><section class="hero wrap demo-hero"><div class="status"><i></i>{t('FICTIONAL CONTENT','CONTENU FICTIF')}</div><h1>ACID<span>EDITORIAL</span></h1><p class="role">{t('Data. Design. Digital experiments.','Data. Design. Expériences numériques.')}</p><p class="lede">{t('A standalone showcase of a bilingual static portfolio.','Une démonstration autonome de portfolio statique bilingue.')}</p></section>
<div class="strip"><div>DATA ✳ DESIGN ✳ DIGITAL ✳ DATA ✳ DESIGN ✳ DIGITAL</div></div>
<section class="wrap block" id="projects"><div class="label">01 / {t('Selected work','Projets')}</div><div class="headline"><h2>{t('Projects','Projets')}</h2></div><div class="filters"><button data-filter="All" aria-pressed="true">{t('All','Tous')}</button><button data-filter="Data" aria-pressed="false">Data</button><button data-filter="Web" aria-pressed="false">Web</button></div><label class="find"><span>⌕</span><input type="search" aria-label="{t('Search','Rechercher')}" placeholder="{t('Search projects','Rechercher')}"></label><p id="count" aria-live="polite"></p><div class="cards">{''.join(cards)}</div></section></main>
<footer class="wrap block"><small>ACID EDITORIAL / {t('DEMONSTRATION ONLY','DÉMONSTRATION UNIQUEMENT')}</small></footer><button class="demo-top" aria-label="{t('Back to top','Retour en haut')}">↑</button></body></html>"""
    (target / "index.html").write_text(page, encoding="utf-8")
print("Generated dist/index.html and dist/fr/index.html")
