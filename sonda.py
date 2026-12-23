import urllib.request, urllib.parse, urllib.error, re, time, pathlib
S = pathlib.Path("saida"); S.mkdir(exist_ok=True)
def le(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "skinlytics/3", "Accept-Language": "en"}), timeout=60) as r:
            return r.status, r.geturl(), r.read().decode("utf8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, u, str(dict(e.headers))
c, u, t = le("https://steamcommunity.com/robots.txt"); print("ROBOTS", c); print(t[:1500])
for i, n in enumerate(["AK-47 | Vulcan (Field-Tested)", "AWP | Dragon Lore (Factory New)", "★ Karambit | Doppler (Factory New)", "★ Sport Gloves | Vice (Field-Tested)", "AK-47 | Redline (Field-Tested)"]):
    c, u, t = le("https://steamcommunity.com/market/listings/730/" + urllib.parse.quote(n))
    (S / f"p{i}.html").write_text(t); print(n, c, u, len(t), "line1" in t, len(re.findall("price_median|median|prices", t))); time.sleep(8)
print("=====")
for i in (0, 1):
    t = (S / f"p{i}.html").read_text()
    for k in ["price_median", "median", "Median", "prices", "purchases", "market_hash_name"]:
        ps = [m.start() for m in re.finditer(k, t)]
        print(i, k, len(ps), ps[:3], ps[-1:] )
    p = t.find("price_median"); p = p if p > 0 else t.find("median")
    print("TRECHO", t[max(0, p - 900):p + 700].replace("\n", " "))
    for m in list(re.finditer(r"queryKey", t))[:25]: print("QK", t[m.start():m.start() + 170])
