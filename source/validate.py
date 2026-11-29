import re,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lessons6b import L
from vis import V
fail=[]
for c in L:
    d=c["day"]
    if len(c["learn"])<3: fail.append((d,"learn<3"))
    if len(c["play"])<3: fail.append((d,"play<3"))
    if not c["mistake"]: fail.append((d,"no mistake"))
    if not c["src"]: fail.append((d,"no source"))
    if d not in V: fail.append((d,"no visual"))
    w=len(" ".join(c["learn"]+c["play"]).split())
    if (c["type"]=="Full" and w<60) or w<45: fail.append((d,f"thin ({w} words)"))
    txt=" ".join(c["learn"]+c["play"])
    if "see notation" in txt or "see the notation" in txt or "(see notation" in txt:
        if not any(it[1]=="bar" or it[1]=="read" for sec in V.get(d,{}).values() for row in sec for it in row): fail.append((d,"says see notation but no bar"))
    if "diagram" in txt and not any(it[1]=="diag" for sec in V.get(d,{}).values() for row in sec for it in row): fail.append((d,"says diagram but none"))
    if re.search(r"\.\.\.|\? No:|TODO",txt): fail.append((d,"draft text"))
import statistics as s
for a,b in [(1,30),(31,60),(61,90)]:
    seg=[c for c in L if a<=c["day"]<=b]
    print(f"Days {a}-{b}: learn {s.mean(len(c['learn']) for c in seg):.1f}, play {s.mean(len(c['play']) for c in seg):.1f}, visuals {sum(c['day'] in V for c in seg)}/30, words/card {s.mean(len(' '.join(c['learn']+c['play']).split()) for c in seg):.0f}")
print("FAILS:",fail)
