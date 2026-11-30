import sys, textwrap
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import FancyBboxPatch
from lessons6b import L as RAW
from glossary import apply
from vis import V
from nota2 import draw_bar, draw_reading
from diagrams import DIAG, HEIGHT
L,_,_=apply(RAW)

LH=4.3; CHARS=112; CW=172; CX=19
def wrap(t,w=CHARS): return textwrap.wrap(t,w) or [""]

def item_h(it, half):
    cap,kind,data,o=it; sp=1.5 if half else 1.7
    if kind=="bar": return 5+(9.8+4+(5.9 if data.get("stick") else 3.7))*sp
    if kind=="read": return 5+(7+4+3.7)*sp
    return 5+HEIGHT[data]
def row_h(row): return max(item_h(it,len(row)>1) for it in row)+2

def draw_item(ax,it,x,y,w,half):
    cap,kind,data,o=it; sp=1.5 if half else 1.7
    ax.text(x,y+1.5,cap,fontsize=7.6,color="#333",va="center",style="italic")
    yy=y+5
    if kind=="bar":
        ww=w-(17 if data.get("crash_next") else 2)
        draw_bar(ax,data,x,yy+9.8*sp,ww,sp=sp,endrepeat=o.get("endrepeat",False))
    elif kind=="read":
        draw_reading(ax,data,x,yy+7*sp,w-2,sp=sp)
    else:
        DIAG[data](ax,x,yy,w)

import json as _json
SECTIONS=_json.load(open(os.path.join(ROOT,"content","sections.json"),encoding="utf-8"))

def day_minutes(day,typ):
    if typ=="Light": return 60
    if typ=="Test": return 45
    w=(day+6)//7
    return [60,75,90,105][w-1] if w<=4 else 120

def plan_line(c):
    # Same plan as the app (app/logic.js dayPlan): theory first, warm-up from Day 3, then practical.
    m=day_minutes(c["day"],c["type"]); th=10 if c["type"]=="Test" else 15; wu=10 if c["day"]>=3 else 0
    parts=[f"Theory {th} min"]+([f"Warm-up {wu} min"] if wu else [])+[f"Practical {m-th-wu} min"]
    return f"Today's plan ({m} min): "+"  ·  ".join(parts)+"  ·  then the check-in."

SHOW_DIAGRAMS=False  # drawn diagrams hidden until proper images replace them (Tim, 30 Nov 2026); notation always shows

def vis_rows(c,part,idxs):
    # Visual rows for a section: items from vis.py rows, kept side by side when they share a row.
    rows=V.get(c["day"],{}).get(part,[]); flat=[(ri,it) for ri,row in enumerate(rows) for it in row]
    out=[]; cur=None; buf=[]
    for i in idxs:
        ri,it=flat[i]
        if it[1]=="diag" and not SHOW_DIAGRAMS: continue
        if cur is not None and ri!=cur: out.append(buf); buf=[]
        cur=ri; buf.append(it)
    if buf: out.append(buf)
    return out

def section_rows(c,part):
    sec=SECTIONS.get(str(c["day"]),{}).get(part)
    if not sec:  # fallback: one section with every step
        sec=[dict(title="",outcome="",steps=list(range(len(c[part]))),vis=list(range(sum(len(r) for r in V.get(c["day"],{}).get(part,[])))))]
    rows=[]
    for x in sec:
        if x["title"]: rows.append(("sub",x["title"]))
        if x.get("outcome"):
            for l in wrap("You'll be able to: "+x["outcome"],CHARS-4): rows.append(("out",l))
        for i in x["steps"]:
            for j,l in enumerate(wrap(c[part][i],CHARS-4)): rows.append(("li",("•  " if j==0 else "    ")+l))
        for r in vis_rows(c,part,x.get("vis",[])): rows.append(("vis",r))
    return rows

def card_rows(c):
    rows=[("h",f"DAY {c['day']}",c["type"])]
    for l in wrap(plan_line(c),130): rows.append(("plan",l))
    rows.append(("sec","THEORY",c["learn_title"]))
    rows+=section_rows(c,"learn")
    q,a=c["check"]
    for l in wrap("Check: "+q): rows.append(("q",l))
    for l in wrap("Answer: "+a): rows.append(("a",l))
    rows.append(("sec","PRACTICAL",c["play_title"]))
    if c["day"]>=3:
        rows.append(("sub","Warm-up"))
        rows.append(("li","•  20 full strokes per hand, then singles (R L R L) at 60 BPM."))
    rows+=section_rows(c,"play")
    for l in wrap("Pass: "+c["pass_"]): rows.append(("pass",l))
    if c["mistake"]:
        for l in wrap("Common mistake: "+c["mistake"]): rows.append(("mis",l))
    rows.append(("fb",))
    if c["src"]:
        for l in wrap("Sources: "+c["src"],130): rows.append(("src",l))
    return rows
def rh(r): return {"h":8,"sec":7.5,"sub":5.6,"fb":19,"vis":row_h(r[1]) if r[0]=="vis" else 0}.get(r[0],LH)
def height(rows): return sum(rh(r) for r in rows)+6
FILL={"Full":"white","Light":"#F2F2F2","Test":"#E6F6EC"}

def draw(ax,c,rows,y):
    h=height(rows)
    ax.add_patch(FancyBboxPatch((15,y),180,h,boxstyle="round,pad=0,rounding_size=1.5",fc=FILL[c["type"]],ec="#BBB",lw=0.7))
    yy=y+5
    for r in rows:
        k=r[0]
        if k=="h":
            ax.text(19,yy+1,r[1],fontsize=12,fontweight="bold",va="center")
            lab={"Full":"","Light":"LIGHT DAY · 60 min, review only","Test":"TEST DAY · 45 min, record it"}[r[2]]
            ax.text(191,yy+1,lab,fontsize=7.5,color="#555",ha="right",va="center")
        elif k=="sec":
            col="#B7791F" if r[1]=="THEORY" else "#2C7A7B"
            ax.text(19,yy+1.5,r[1],fontsize=7.5,fontweight="bold",color=col,va="center")
            ax.text(42,yy+1.5,r[2],fontsize=9.6,fontweight="bold",va="center")
        elif k=="sub":
            ax.text(20,yy+1.6,r[1],fontsize=8.8,fontweight="bold",va="center",color="#222")
        elif k=="fb":
            from matplotlib.patches import Rectangle as _R
            ax.add_patch(FancyBboxPatch((19,yy-1),172,17,boxstyle="round,pad=0,rounding_size=1",fc="#F7F4EC",ec="#D9CFB8",lw=0.6))
            ax.text(22,yy+2.5,"CHECK-IN: HOW DID IT GO?",fontsize=7.3,fontweight="bold",color="#B7791F",va="center")
            ax.text(64,yy+2.5,"Tick one in each row, then follow the rule on the intro page.",fontsize=7,color="#666",va="center")
            qs=[("Difficulty",["Too easy","Just right","Too hard"]),("Instructions",["Clear","Needed more"]),("Time",["Enough","Needed more time"])]
            for qi,(q,opts) in enumerate(qs):
                y2=yy+6.8+qi*4.1
                ax.text(22,y2,q,fontsize=7.8,fontweight="bold",va="center")
                x=48
                for o in opts:
                    ax.add_patch(_R((x,y2-1.5),3,3,fc="white",ec="#555",lw=0.6))
                    ax.text(x+4.5,y2,o,fontsize=7.8,va="center"); x+=34
        elif k=="vis":
            row=r[1]; half=len(row)>1; w=CW/len(row)-(3 if half else 0)
            for i,it in enumerate(row): draw_item(ax,it,CX+i*(CW/len(row)),yy,w,half)
        else:
            st=dict(fontsize=8.4,va="center",color="black")
            if k=="q": st.update(fontweight="bold")
            if k=="a": st.update(color="#444",style="italic")
            if k=="pass": st.update(color="#1E6E4E",fontweight="bold")
            if k=="mis": st.update(color="#9B2C2C")
            if k=="src": st.update(fontsize=6.8,color="#777")
            if k=="out": st.update(color="#8A4B12",style="italic")
            if k=="plan": st.update(fontsize=7.6,color="#555")
            ax.text(21,yy,r[1],**st)
        yy+=rh(r)
    return y+h+4

def newpage():
    fig=plt.figure(figsize=(8.2677,11.6929)); ax=fig.add_axes([0,0,1,1]); ax.set_xlim(0,210); ax.set_ylim(297,0); ax.axis("off"); return fig,ax

def intro(pdf):
    fig,ax=newpage()
    ax.text(15,18,"90 DRUM LESSONS: FULL INSTRUCTIONS",fontsize=20,fontweight="bold",va="center")
    ax.text(15,27,"One card per day: today's plan, theory in sections, a check question, practical sections (drawn out), a pass test.",fontsize=9.5,color="#555",va="center")
    ax.plot([15,195],[32,32],color="black",lw=1)
    secs=[("How a day runs (2 hours from Week 5; up to 60, 75, 90, 105 min in Weeks 1–4)",[
        "1  Theory first, about 15 min: each THEORY section has a heading, what you'll be able to do, the key points and",
        "    pictures. Count or clap what's shown, then answer the Check question.",
        "2  Warm-up, 10 min (from Day 3): 20 full strokes per hand, then singles at 60 BPM (beats per minute).",
        "3  Practical, the rest of the session: each PRACTICAL section, built one limb at a time, until you pass.",
        "4  Check-in, 1 min: tick 'How did it go?' at the bottom of the card.",
        "Each card starts with that day's plan. You can stop after any section and pick up later. Take a 5-minute break every 25–30 minutes."]),
     ("How to read the drawn bars on each card",[
        "Time runs left to right. Height on the 5 lines tells you which drum. x above the lines = hi-hat; x on the top line = ride;",
        "x on a short extra line above = crash; dot in the middle = snare; dot at the bottom = kick; x below the lines = hi-hat foot.",
        "Numbers under the notes are what you say out loud. Blue R = right hand, orange L = left hand.",
        "o above = open hi-hat. > above = accent (louder). (Brackets) = ghost note (very soft). Small note before = flam.",
        "Squiggle or small flag on the middle line = rest (silence). Two dots + thick line at the end = repeat the bar.",
        "Full guide with a worked example: Drum_Starter_Worksheets.pdf, page 1."]),
     ("Rules for every lesson",[
        "Start every new exercise at 60 BPM. Go up 5 BPM only after a pass.",
        "Pass (unless the card says otherwise): 20 times or 2 minutes without stopping, counting aloud, in time with the click.",
        "Count out loud. If you can't say it, you can't play it.",
        "Stop at the first sign of tension or pain. Shake out, restart slower. Sharp or lasting pain: rest a full day.",
        "Failed a lesson? Repeat it the next day, at most twice, then move on and come back to it on Day 86.",
        "Only 30 minutes? Theory 10 + warm-up 5 + practical 15, then the check-in."]),
     ("After every lesson: 'How did it go?'",[
        "Too easy: go up 5 BPM, or start the next day's lesson early.   Just right: carry on to the next day.",
        "Too hard: repeat it tomorrow 10 BPM slower (at most twice), then move on and revisit on Day 86.",
        "Needed more instructions: write down which section, reread Starter Sheet page 1, and watch a free video on that topic.",
        "Needed more time: split it across two days; keep the 5-minute breaks. Tick the same box 3 days in a row? Use the 30-minute day."]),
     ("What you need",[
        "Your kit, a pair of 5A sticks, headphones, your phone (to record, and a cable to play songs through the kit).",
        "Drum_Starter_Worksheets.pdf: the counting chart, notation key and Rhythms 1–10."]),
     ("Where this comes from",[
        "Lesson order and steps follow Drumeo Method Levels 1–3 and its 'How to teach a beginner' series, Hal Leonard Drumset",
        "Method Book 1, Stick Control (Stone), the Roland TD-1 manual, and the RSL and Trinity beginner drum exams.",
        "Each card lists its sources. Song tempos are marked 'check'. Words are explained in brackets the first time they appear."]),
     ("Colours",["White card = full day.  Grey = light review day.  Green = test day."])]
    y=42
    for t,ls in secs:
        ax.text(15,y,t,fontsize=10.5,fontweight="bold",va="center"); y+=6.5
        for l in ls: ax.text(17,y,l,fontsize=8.4,va="center"); y+=4.9
        y+=4.5
    ax.text(105,291,"Intro",fontsize=8,color="#777",ha="center")
    pdf.savefig(fig); plt.close(fig)

pdf=PdfPages(os.path.join(ROOT,"docs","Drum_90_Lessons.pdf"))
intro(pdf)
pn=1; fig,ax=newpage(); y=14; first={}
MAXH=270  # tallest card piece that fits one page

def split_card(c,rows):
    # A card taller than a page continues on the next page under "DAY N (continued)".
    if height(rows)<=MAXH: return [rows]
    parts=[]; cur=[]
    for r in rows:
        if cur and height(cur+[r])>MAXH:
            carry=[]
            while cur and cur[-1][0] in ("sub","sec","out"): carry.insert(0,cur.pop())  # never leave a heading at the bottom
            parts.append(cur); cur=[("h",f"DAY {c['day']} (continued)",c["type"])]+carry
        cur.append(r)
    parts.append(cur)
    return parts

def new_page():
    global pn,fig,ax,y
    ax.text(105,291,f"Lessons · page {pn}",fontsize=8,color="#777",ha="center"); pdf.savefig(fig); plt.close(fig)
    pn+=1; fig,ax=newpage(); y=14

for c in L:
    for k,part in enumerate(split_card(c,card_rows(c))):
        h=height(part)
        assert h<=MAXH+6, (c["day"],h)
        if y+h>286 and y>14: new_page()
        if k==0: first[c["day"]]=pn+1
        y=draw(ax,c,part,y)
ax.text(105,291,f"Lessons · page {pn}",fontsize=8,color="#777",ha="center"); pdf.savefig(fig); plt.close(fig)
pdf.close()
import json; json.dump(L,open(os.path.join(ROOT,"build","lessons_cards.json"),"w"),indent=1,ensure_ascii=False)
print("pages",pn+1); print({d:first[d] for d in (37,62,68,76,80,87,90)})
