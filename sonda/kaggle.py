import json, urllib.request, zipfile, io, csv, sys, collections, datetime
R="leawind/steam-market-price-dataset-csgo"; A="https://www.kaggle.com/api/v1/datasets/"
def pega(u): return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"skinlytics/3 (github.com/Gleidisonjr/skinlytics)"}),timeout=600)
try:
    m=json.load(pega(A+"view/"+R)); print({k:m.get(k) for k in m if k.lower() in("licensename","lastupdated","totalbytes","titlenullable","currentversionnumber","subtitle","ownername")}); print((m.get("description") or m.get("descriptionNullable") or "")[:1500])
except Exception as e: print("ficha:",e)
d=pega(A+"download/"+R).read(); print("bytes",len(d)); z=zipfile.ZipFile(io.BytesIO(d)); n=z.namelist(); print(len(n),n[:5])
i=next(x for x in n if "item_index" in x); linhas=list(csv.DictReader(io.TextIOWrapper(z.open(i),"utf-8"))); print(len(linhas),linhas[:2]); 
porf={r["file_name"]:r for r in linhas}; tot=0; facas=0; ult=collections.Counter()
for x in n:
    if not x.endswith(".csv") or x==i: continue
    r=list(csv.reader(io.TextIOWrapper(z.open(x),"utf-8"))); tot+=len(r)-1
    if len(r)>1: ult[r[-1][0][:16]]+=1
    if tot and len(r)>3 and facas<3: facas+=1; print(x,r[:4],r[-2:])
print("linhas",tot,"últimos",ult.most_common(5)); print("com estrela",sum("★" in r["item_hash_name"] for r in linhas))
for alvo in ("AK-47 | Redline (Field-Tested)","★ Karambit | Doppler (Factory New)"):
    f=[r["file_name"] for r in linhas if r["item_hash_name"]==alvo]; print(alvo,f)
    x=[y for y in n if f and y.split("/")[-1].startswith(f[0])]
    if x: r=list(csv.reader(io.TextIOWrapper(z.open(x[0]),"utf-8"))); print(len(r),r[1:4],r[-5:])
