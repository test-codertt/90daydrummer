import sys, json, os, re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import matplotlib; matplotlib.use("Agg")
matplotlib.rcParams["svg.fonttype"]="none"
matplotlib.rcParams["font.family"]="DejaVu Sans"
import matplotlib.pyplot as plt
from nota2 import draw_bar, draw_reading
import diagrams; from diagrams import DIAG, HEIGHT
from lessons6b import L as RAW
from glossary import apply
from vis import V, rh
L,_,_=apply(RAW)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","content")
MM=1/25.4
APPW=92; SP=2.5; DW=175
diagrams.LABEL_SCALE[0]=1.45

def fig(w,h):
    f=plt.figure(figsize=(w*MM,h*MM)); ax=f.add_axes([0,0,1,1]); ax.set_xlim(0,w); ax.set_ylim(h,0); ax.axis("off"); return f,ax

def render(it, name):
    cap,kind,data,o=it
    if kind=="bar":
        h=(9.8+4+(5.9 if data.get("stick") else 3.7))*SP+2
        f,ax=fig(APPW,h)
        w=APPW-2-(19 if data.get("crash_next") else 0)
        # crash label drawn by draw_bar at sp-scaled size; enlarge sp-based text ok
        draw_bar(ax,data,1,9.8*SP+1,w,sp=SP,endrepeat=o.get("endrepeat",False))
    elif kind=="read":
        h=(7+4+3.7)*SP+2; f,ax=fig(APPW,h)
        draw_reading(ax,data,1,7*SP+1,APPW-2,sp=SP)
    else:
        h=HEIGHT[data]+4; f,ax=fig(DW,h)
        DIAG[data](ax,0,2,DW)
    f.savefig(f"{OUT}/vis/{name}.svg",facecolor="white"); plt.close(f)
    return dict(cap=cap,kind=kind,src=f"vis/{name}.svg",aspect=round(h/(APPW if kind!="diag" else DW),4))

def audio(it):
    cap,kind,data,o=it
    if kind=="bar":
        return dict(sub=data.get("sub",2),hits=data.get("hits",{}),accent=data.get("accent",[]),ghost=data.get("ghost",[]),flam=data.get("flam",[]),open=data.get("open",[]),crash_next=bool(data.get("crash_next")))
    if kind=="read":
        t=0; ev=[]
        for d,k in data:
            if k=="n": ev.append(t)
            t+=d
        return dict(beats=ev,length=t)
    return None

cache={}
def build_item(it):
    key=json.dumps([it[1],it[2],it[3]],sort_keys=True,default=str)
    if key not in cache:
        cache[key]=render(it,f"v{len(cache)+1:03d}")
    out=dict(cache[key]); out["cap"]=it[0]
    a=audio(it)
    if a: out["audio"]=a
    return out

lessons=[]
for c in L:
    v=V.get(c["day"],{})
    c2=dict(c); c2["check"]=list(c["check"])
    c2["vis"]={sec:[build_item(it) for row in rows for it in row] for sec,rows in v.items()}
    lessons.append(c2)
rhythms=[build_item((f"Rhythm {n}","bar",rh(n),{"endrepeat":True})) for n in range(1,11)]
json.dump(dict(lessons=lessons,rhythms=rhythms),open(f"{OUT}/lessons.json","w"),ensure_ascii=False,separators=(",",":"))
print(len(cache),"svgs", sum(os.path.getsize(f"{OUT}/vis/"+f) for f in os.listdir(OUT+"/vis"))//1024,"KB", os.path.getsize(OUT+"/lessons.json")//1024,"KB json")
