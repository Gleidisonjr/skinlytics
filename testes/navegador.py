"""Abre o painel no Chrome e falha se houver erro de JavaScript.

    python testes/navegador.py

Precisa de `pip install playwright` e do Google Chrome. Imagens que a rede bloqueia não contam como erro."""
import argparse
import functools
import http.server
import pathlib
import threading

from playwright.sync_api import TimeoutError, sync_playwright

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
PAGINAS = {"": "document.querySelector('#preco')?.textContent.trim()"}


class Servidor(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def confere(chrome):
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Servidor, directory=SITE))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    raiz, erros = f"http://127.0.0.1:{servidor.server_port}/", []
    with sync_playwright() as pw:
        navegador = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox"])
        for largura, altura in ((1440, 900), (390, 844)):
            for caminho, pronto in PAGINAS.items():
                p = navegador.new_page(viewport={"width": largura, "height": altura})
                p.on("pageerror", lambda e: erros.append(str(e)))
                p.on("console", lambda m: erros.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
                p.on("response", lambda r: erros.append(f"{r.status} {r.url}") if r.url.startswith(raiz) and r.status >= 400 else None)
                p.goto(raiz + caminho)
                try:
                    p.wait_for_function(pronto, timeout=30000)
                except TimeoutError:
                    erros.append(f"/{caminho} em {largura}px não terminou de carregar")
                    p.close()
                    continue
                p.wait_for_timeout(1500)
                print(f"/{caminho} em {largura}px: aberta")
                p.close()
        navegador.close()
    servidor.shutdown()
    return erros


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("--chrome", default="/usr/bin/google-chrome")
    a = a.parse_args()
    if erros := confere(a.chrome):
        raise SystemExit("Erros:\n- " + "\n- ".join(erros))
    print("Nenhum erro de JavaScript")
