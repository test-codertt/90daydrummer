import os as _os
ROOT=_os.path.normpath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),".."))
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import FancyBboxPatch
from notation import *

def page():
    fig = plt.figure(figsize=(8.2677, 11.6929))
    ax = fig.add_axes([0,0,1,1]); ax.set_xlim(0,210); ax.set_ylim(297,0); ax.axis("off")
    return fig, ax

def head(ax, title, sub):
    ax.text(15,18,title,fontsize=22,fontweight="bold",va="center")
    ax.text(15,27,sub,fontsize=9.5,color="#555",va="center")
    ax.plot([15,195],[32,32],color="black",lw=1)

def box(ax,x,y,w,h,fc="#F2F2F2",ec="#999"):
    ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle="round,pad=0,rounding_size=1.2",fc=fc,ec=ec,lw=0.7))

def section(ax,y,txt):
    ax.text(15,y,txt,fontsize=12,fontweight="bold",va="center")

pdf = PdfPages(_os.path.join(ROOT,"docs","Drum_Starter_Worksheets.pdf"))


# ---------- PAGE 0 (start here)
from matplotlib.patches import Circle
fig, ax = page()
head(ax,"START HERE: HOW TO READ THIS SHEET","What drum notation is, why it works, and how to read one bar in 60 seconds.")
ax.text(15,40,"Drum notation is a timeline. Time runs left to right. Height tells you which drum or cymbal to hit.",fontsize=10,va="center")
ax.text(15,47,"One box between the bar lines is one bar (4 beats). You play it, then loop it.",fontsize=10,va="center")

sp=3.2; dx=19.0; x0=22; y0=112
prims,g = bar_full(PATTERNS[2], x0, y0, sp, dx)
to_mpl(ax,prims,fs=9)
X,Y,xe=g["X"],g["Y"],g["xe"]
def badge(x,y,n,tx,ty):
    ax.plot([x,tx],[y,ty],color="#999",lw=0.6)
    ax.add_patch(Circle((x,y),2.6,fc="black",ec="black"))
    ax.text(x,y,str(n),color="white",fontsize=9,ha="center",va="center",fontweight="bold")
badge(X(0),Y(11),2,X(0),Y(5.1))
badge(X(3)+2,Y(11),5,X(3)+2,Y(7.8))
badge(xe,Y(11),7,xe,Y(4.2))
badge(15,Y(2),1,x0-0.5,Y(2))
badge(X(2)-9,Y(-7.5),3,X(2)-0.8,Y(2.2))
badge(X(4)-9,Y(-7.5),4,X(4)-0.8,Y(0.2))
badge(X(6)+6,Y(-7.5),6,X(6)+6,Y(-5.6))
ax.text(15,Y(14),"Worked example: Rhythm 2",fontsize=10,fontweight="bold",va="center")

key=[("1","Five lines = the drum kit. Higher on the lines = higher-pitched drum."),
     ("2","x = hi-hat, played with your right hand (the steady 'tss tss tss')."),
     ("3","Dot on the middle = snare, left hand (the 'clap'). Here it lands on 2 and 4."),
     ("4","Dot on the bottom = kick, right foot (the 'boom'). Here: 1, 3 and the + of 3."),
     ("5","A line joining notes = eighth notes: two per beat, evenly spaced."),
     ("6","Numbers underneath: say these out loud as you play. '+' is said 'and'."),
     ("7","Dots + thick line = repeat. Play the bar again, without stopping.")]
for i,(n,t) in enumerate(key):
    yy=Y(-10.6)+i*7.2
    ax.add_patch(Circle((18,yy),2.4,fc="black",ec="black")); ax.text(18,yy,n,color="white",fontsize=8.5,ha="center",va="center",fontweight="bold")
    ax.text(24,yy,t,fontsize=9.3,va="center")

section(ax,198,"The same bar as a grid (read straight down = hit at the same time)")
cols=["1","+","2","+","3","+","4","+"]; cw=17; gx=55
rows=[("Hi-hat","H",[0,1,2,3,4,5,6,7],"#D6EAF8"),("Snare","S",[2,6],"#FDE2E2"),("Kick","K",[0,4,5],"#FFE9B8")]
for j,c in enumerate(cols): ax.text(gx+j*cw+cw/2,208,c,fontsize=10,fontweight="bold",ha="center",va="center")
for r,(name,L,hits,col) in enumerate(rows):
    yy=213+r*10
    ax.text(15,yy+4,name,fontsize=9.5,fontweight="bold",va="center")
    for j in range(8):
        box(ax,gx+j*cw+1,yy,cw-2,8,fc=col if j in hits else "white",ec="#BBB")
        if j in hits: ax.text(gx+j*cw+cw/2,yy+4,L,fontsize=9,ha="center",va="center",fontweight="bold")

section(ax,252,"The idea in four lines")
theory=["Beat = the steady pulse (your metronome click). 4/4 means 4 beats in every bar.",
        "Eighth notes split each beat in two: '1 +'. Almost all rock and pop sits on this pattern.",
        "Hat is the clock, snare on 2 and 4 is the backbeat, kick anchors the low end. Rhythms 1-10 only move the kick.",
        "This sheet leaves out rests (silence) so each bar stays readable: a gap simply means do not hit."]
for i,t in enumerate(theory):
    ax.text(15,262+i*7,f"•  {t}",fontsize=9.3,va="center")
ax.text(105,291,"Page 1 of 3",fontsize=8,color="#777",ha="center")
pdf.savefig(fig); plt.close(fig)

# ---------- PAGE 1
fig, ax = page()
head(ax,"DRUM STARTER SHEET","Counting, the notation key and your first hand patterns. Original practice sheet, 4/4 time.")

section(ax,44,"1. Counting: say it out loud first")
rows = [("Quarter notes","Ta",[0,4,8,12],["1","2","3","4"]),
        ("Eighth notes","ti-ti",[0,2,4,6,8,10,12,14],["1","+","2","+","3","+","4","+"]),
        ("Sixteenth notes","ti-ka",list(range(16)),["1","e","+","a"]*4)]
y=54
for name,syl,cols,cnt in rows:
    ax.text(15,y+6,name,fontsize=9,va="center",fontweight="bold")
    x0=55; cw=8.6
    for j in range(16):
        on = j in cols
        if on:
            box(ax,x0+j*cw,y,cw-0.8,12,fc="#FFE9B8" if (j%4==0) else "#F2F2F2")
    idx=0
    for j in cols:
        c=cnt[idx]; idx+=1
        ax.text(x0+j*cw+(cw-0.8)/2,y+4,c,fontsize=9.5,ha="center",va="center",fontweight="bold" if c in "1234" else "normal")
        ax.text(x0+j*cw+(cw-0.8)/2,y+9,syl if syl!="ti-ka" else ["ti","ka","ti","ka"][idx-1 if False else (j%4)],fontsize=6.5,ha="center",va="center",color="#555")
    y+=17
ax.text(15,y+1,"Shaded = the beat. Keep the metronome at 60 BPM and say every box evenly.",fontsize=8.5,color="#555",va="center")

section(ax,112,"2. Notation key: what each mark means")
sp=3.2; y0=140
for i in range(5): ax.plot([20,190],[y0-i*sp]*2,color="black",lw=0.6)
Y=lambda l:y0-l*sp
ax.plot([22,22],[Y(0),Y(4)],color="black",lw=2); ax.plot([25,25],[Y(0),Y(4)],color="black",lw=2)
to_mpl(ax,[("x",55,Y(4.5),0.55*sp),("dot",100,Y(2.5),0.62*sp),("dot",145,Y(0.5),0.62*sp)])
for x,t1,t2 in [(55,"HI-HAT","x above the staff\nright hand"),(100,"SNARE","3rd space\nleft hand"),(145,"KICK","bottom space\nright foot")]:
    ax.text(x,Y(-1.8),t1,fontsize=10,fontweight="bold",ha="center",va="center")
    ax.text(x,Y(-4.2),t2,fontsize=8.5,ha="center",va="center",color="#444",linespacing=1.3)
# open/closed legend
ax.text(15,160,"Hi-hat foot:",fontsize=9.5,fontweight="bold",va="center")
to_mpl(ax,[("circ",50,160,1.5)])
ax.text(54,160,"= open (foot up, rings)",fontsize=9.5,va="center")
to_mpl(ax,[("line",108,158.5,111,161.5,1.1),("line",108,161.5,111,158.5,1.1)])
ax.text(114,160,"= closed (foot down)",fontsize=9.5,va="center")

section(ax,176,"3. Sticking: R = right hand, L = left hand")
for r,(name,seq) in enumerate([("Singles","RLRLRLRL"),("Doubles","RRLLRRLL")]):
    yy=186+r*17
    ax.text(15,yy+6,name,fontsize=10,fontweight="bold",va="center")
    for j,ch in enumerate(seq):
        box(ax,55+j*14,yy,12.5,12,fc="#D6EAF8" if ch=="R" else "#FDE2E2")
        ax.text(55+j*14+6.25,yy+6,ch,fontsize=12,fontweight="bold",ha="center",va="center")
ax.text(15,226,"Play on the snare or a pad. Start at 60 BPM, eighth notes, 2 minutes. Add 4 BPM only after a clean run.",fontsize=8.5,color="#555",va="center")

section(ax,242,"4. How to learn any one-bar pattern (page 2)")
steps=["Count it out loud: 1 + 2 + 3 + 4 +","Hi-hat only, eighth notes, closed hat","Add the kick (bottom). Loop 4 bars.","Add the snare. Loop 4 bars, then 3 times in a row.","Raise the metronome by 4 BPM. Repeat."]
for i,t in enumerate(steps):
    ax.text(15,252+i*8,f"{i+1}.",fontsize=10,fontweight="bold",va="center")
    ax.text(23,252+i*8,t,fontsize=10,va="center")
ax.text(105,291,"Page 2 of 3",fontsize=8,color="#777",ha="center")
pdf.savefig(fig); plt.close(fig)

# ---------- PAGE 2
fig, ax = page()
head(ax,"ONE-BAR RHYTHMS","Eighth-note hi-hat on top. Kick and snare change. Repeat each bar until it is boring, then speed up.")
sp=1.9; dx=9.4
for n in range(1,11):
    col=(n-1)%2; row=(n-1)//2
    x0=15+col*92; y0=64+row*47
    prims,g = bar_full(PATTERNS[n], x0, y0, sp, dx)
    ax.text(x0-1,y0-15.5,str(n),fontsize=12,fontweight="bold",va="center")
    to_mpl(ax,prims,fs=7.5)
    if PATTERNS[n].get("open"): ax.text(x0+14,y0-15.5,"open hat on the last +, close on 1",fontsize=7,color="#555",va="center")
ax.text(15,285,"x hi-hat (right hand)  |  snare (left hand)  |  kick (right foot)  |  o open  |  + closed",fontsize=8.5,color="#555",va="center")
ax.text(105,291,"Page 3 of 3",fontsize=8,color="#777",ha="center")
pdf.savefig(fig); plt.close(fig)
pdf.close()
