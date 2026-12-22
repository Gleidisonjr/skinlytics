import subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright
s = subprocess.Popen([sys.executable, "-m", "http.server", "8941", "-d", "site"]); time.sleep(1)
T = pathlib.Path("telas"); T.mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    def abre(w, h, q="", dpr=1):
        g = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dpr); g.on("pageerror", lambda e: print("ERRO", e))
        g.goto("http://localhost:8941/" + q); g.wait_for_selector(".tijolo"); g.evaluate("document.documentElement.style.scrollBehavior='auto'"); g.wait_for_timeout(3500); return g
    vai = lambda g, alvo, dy=0: (g.evaluate(f"scrollTo(0, document.querySelector('{alvo}').offsetTop + {dy})"), g.wait_for_timeout(2500))
    g = abre(1500, 788, dpr=.8); g.screenshot(path=T / "previa.png")
    g = abre(1440, 900); g.screenshot(path=T / "painel.png")
    for q, n in [("?skin=ak-47-inheritance&d=5", "gasta"), ("?skin=awp-atheris&d=1", "roxo"), ("?skin=butterfly-knife-fade", "faca"), ("?skin=m4a1-s-black-lotus", "rosa"), ("?skin=desert-eagle-mulberry", "longa"), ("?skin=sport-gloves-hedge-maze", "luva")]:
        g = abre(1440, 900, q); g.screenshot(path=T / f"{n}.png")
    g = abre(1440, 900); vai(g, "#caixas", 90); g.click('[data-n="1000"]'); g.wait_for_timeout(2500); g.screenshot(path=T / "caixas.png"); print(g.inner_text("#cx-saiu"))
    g.click('[data-n="1"]'); g.wait_for_timeout(6500); g.screenshot(path=T / "caixa1.png"); print(g.inner_text("#cx-saiu"))
    for a in ["historia", "lancamento", "float-curva", "lojas", "skins"]: vai(g, "#" + a); g.screenshot(path=T / f"{a}.png")
    g = abre(390, 844); print("celular", g.evaluate("document.documentElement.scrollWidth")); g.screenshot(path=T / "cel1.png"); vai(g, "#caixas"); g.screenshot(path=T / "cel2.png"); vai(g, "#skins"); g.screenshot(path=T / "cel3.png"); vai(g, "#fita", -80); g.screenshot(path=T / "cel4.png")
s.terminate()
