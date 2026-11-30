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

def card_rows(c):
    rows=[("h",f"DAY {c['day']}",c["type"]),("sec","LEARN",c["learn_title"])]
    v=V.get(c["day"],{})
    for r in v.get("learn",[]): rows.append(("vis",r))
    for s in c["learn"]:
        for j,l in enumerate(wrap(s,CHARS-4)): rows.append(("li",("•  " if j==0 else "    ")+l))
    q,a=c["check"]
    for l in wrap("Check: "+q): rows.append(("q",l))
    for l in wrap("Answer: "+a): rows.append(("a",l))
    rows.append(("sec","PLAY",c["play_title"]))
    for r in v.get("play",[]): rows.append(("vis",r))
    import re as _re
    n=0
    for s in c["play"]:
        m=_re.match(r"^(\d)\)\s*(.*)",s)
        if s.rstrip().endswith(":"): pre=""
        elif m: pre=m.group(1)+".  "; s=m.group(2)
        else: n+=1; pre=f"{n}.  "
        if m: n=int(m.group(1))
        for j,l in enumerate(wrap(s,CHARS-5)): rows.append(("li",(pre if j==0 else "     ")+l))
    for l in wrap("Pass: "+c["pass_"]): rows.append(("pass",l))
    if c["mistake"]:
        for l in wrap("Common mistake: "+c["mistake"]): rows.append(("mis",l))
    rows.append(("fb",))
    if c["src"]:
        for l in wrap("Sources: "+c["src"],130): rows.append(("src",l))
    return rows
def rh(r): return {"h":8,"sec":7.5,"fb":19,"vis":row_h(r[1]) if r[0]=="vis" else 0}.get(r[0],LH)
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
            col="#B7791F" if r[1]=="LEARN" else "#2C7A7B"
            ax.text(19,yy+1.5,r[1],fontsize=7.5,fontweight="bold",color=col,va="center")
            ax.text(36,yy+1.5,r[2],fontsize=9.6,fontweight="bold",va="center")
        elif k=="fb":
            from matplotlib.patches import Rectangle as _R
            ax.add_patch(FancyBboxPatch((19,yy-1),172,17,boxstyle="round,pad=0,rounding_size=1",fc="#F7F4EC",ec="#D9CFB8",lw=0.6))
            ax.text(22,yy+2.5,"HOW DID IT GO?",fontsize=7.3,fontweight="bold",color="#B7791F",va="center")
            ax.text(48,yy+2.5,"Tick one in each row, then follow the rule on the intro page.",fontsize=7,color="#666",va="center")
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
            ax.text(21,yy,r[1],**st)
        yy+=rh(r)
    return y+h+4

def newpage():
    fig=plt.figure(figsize=(8.2677,11.6929)); ax=fig.add_axes([0,0,1,1]); ax.set_xlim(0,210); ax.set_ylim(297,0); ax.axis("off"); return fig,ax

def intro(pdf):
    fig,ax=newpage()
    ax.text(15,18,"90 DRUM LESSONS: FULL INSTRUCTIONS",fontsize=20,fontweight="bold",va="center")
    ax.text(15,27,"One card per day: what to learn, how to do it, a check question, what to play (drawn out), a pass test.",fontsize=9.5,color="#555",va="center")
    ax.plot([15,195],[32,32],color="black",lw=1)
    secs=[("How a day runs (2 hours from Week 5; up to 60, 75, 90, 105 min in Weeks 1–4)",[
        "1  Warm-up, 10 min: 20 full strokes per hand, then singles at 60 BPM (beats per minute).",
        "2  Learn, 15 min: read the card's LEARN steps, count or clap it, answer the Check question.",
        "3  Hands, 25 min: today's stroke or hand pattern on the snare pad, 20 times without stopping.",
        "4  Feet, 10 min: kick and hi-hat pedal drills with the metronome.",
        "5  Play, 25 min: the card's PLAY steps, built one limb at a time.",
        "6  Fills and reading, 15 min.    7  Music, 15 min: play along to songs, record yourself.",
        "8  Log, 5 min: tempo reached, passed or not, any tension.",
        "You can stop after any block and pick up later. Take a 5-minute break every 25–30 minutes."]),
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
        "Only 30 minutes? Learn 10 + warm-up 5 + Play 10 + log 5."]),
     ("After every lesson: 'How did it go?'",[
        "Too easy: go up 5 BPM, or start the next day's lesson early.   Just right: carry on to the next day.",
        "Too hard: repeat it tomorrow 10 BPM slower (at most twice), then move on and revisit on Day 86.",
        "Needed more instructions: write down which step, reread Starter Sheet page 1, and watch a free video on that topic.",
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
for c in L:
    rows=card_rows(c); h=height(rows)
    assert h<272, (c["day"],h)
    if y+h>286 and y>14:
        ax.text(105,291,f"Lessons · page {pn}",fontsize=8,color="#777",ha="center"); pdf.savefig(fig); plt.close(fig)
        pn+=1; fig,ax=newpage(); y=14
    first[c["day"]]=pn+1
    y=draw(ax,c,rows,y)
ax.text(105,291,f"Lessons · page {pn}",fontsize=8,color="#777",ha="center"); pdf.savefig(fig); plt.close(fig)
pdf.close()
import json; json.dump(L,open(os.path.join(ROOT,"build","lessons_cards.json"),"w"),indent=1,ensure_ascii=False)
print("pages",pn+1); print({d:first[d] for d in (37,62,68,76,80,87,90)})
