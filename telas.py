import subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright
s = subprocess.Popen([sys.executable, "-m", "http.server", "8941", "-d", "site"]); time.sleep(1)
pathlib.Path("telas").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    def abre(w, h, q="", dpr=1):
        g = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dpr)
        g.on("pageerror", lambda e: print("ERRO", e)); g.goto("http://localhost:8941/" + q); g.wait_for_selector("#corpo tr"); g.wait_for_timeout(3500); return g
    g = abre(1500, 788, dpr=.8); g.screenshot(path="telas/previa.png")
    g = abre(1360, 860); g.screenshot(path="telas/painel.png")
    g = abre(1600, 900, "?skin=ak-47-inheritance&d=1", 1.2); g.screenshot(path="telas/1-desgaste.png")
    g = abre(1600, 900, "?skin=butterfly-knife-fade", 1.2); g.screenshot(path="telas/2-faca.png")
    g = abre(1600, 900, dpr=1.2)
    for alvo, n in [("#mercado", "3-mercado"), ("#skins", "4-skins")]:
        g.evaluate(f"document.documentElement.style.scrollBehavior='auto'; scrollTo(0, document.querySelector('{alvo}').offsetTop)"); g.wait_for_timeout(2500); g.screenshot(path=f"telas/{n}.png")
s.terminate()
