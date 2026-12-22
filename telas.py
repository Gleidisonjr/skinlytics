import subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright
s = subprocess.Popen([sys.executable, "-m", "http.server", "8941", "-d", "site"]); time.sleep(1)
pathlib.Path("telas").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    def abre(w, h, q="", dpr=1):
        g = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dpr)
        g.on("pageerror", lambda e: print("ERRO", e)); g.goto("http://localhost:8941/" + q); g.wait_for_selector("#corpo tr"); g.wait_for_timeout(3500); return g
    for q, n in [("", "padrao"), ("?skin=ak-47-inheritance", "vermelho"), ("?skin=awp-atheris", "roxo"), ("?skin=usp-s-silent-shot", "azul"), ("?skin=butterfly-knife-fade", "faca"), ("?skin=awp-asiimov&d=3", "asiimov")]:
        g = abre(1360, 860, q); print(n, g.evaluate("[document.getElementById('foto').naturalWidth, document.getElementById('nome').innerText]")); g.screenshot(path=f"telas/{n}.png")
    g = abre(1360, 860); g.locator("#skins").scroll_into_view_if_needed(); g.wait_for_timeout(2500); g.screenshot(path="telas/inteira.png", full_page=True)
    g = abre(390, 844); print("celular", g.evaluate("document.documentElement.scrollWidth")); g.locator("#skins").scroll_into_view_if_needed(); g.wait_for_timeout(2000); g.screenshot(path="telas/celular.png", full_page=True)
s.terminate()
