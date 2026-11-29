"""General drum-bar renderer on a matplotlib axis in mm, y downward.
Single-voice beginner notation: every hit shares one up-stem to the beam.
spec: dict(sub=1|2|3|4, hits={voice:[step,...]}, open=[], accent=[], ghost=[], flam=[],
           stick="RLRL..." (per step, '.' = none), label="", rests=True, crash_next=False)
voices: hh ride crash sn t1 t2 ft kick hf (hi-hat foot)
"""
from matplotlib.patches import Ellipse, Circle, Rectangle, Polygon

POS = dict(kick=0.5, ft=1.5, sn=2.5, t2=3.0, t1=3.5, ride=4.0, hh=4.5, crash=5.0, hf=-0.5)
XHEAD = {"hh","ride","crash","hf"}
CNT = {1:["{b}"], 2:["{b}","+"], 3:["{b}","trip","let"], 4:["{b}","e","+","a"]}

def _x(ax,x,y,s,lw=0.9):
    ax.plot([x-s,x+s],[y-s,y+s],color="k",lw=lw,solid_capstyle="butt")
    ax.plot([x-s,x+s],[y+s,y-s],color="k",lw=lw,solid_capstyle="butt")

def quarter_rest(ax,x,yc,sp):
    pts=[(x-0.3*sp,yc-1.3*sp),(x+0.4*sp,yc-0.5*sp),(x-0.3*sp,yc+0.1*sp),(x+0.4*sp,yc+0.7*sp),(x-0.2*sp,yc+1.2*sp)]
    ax.plot([p[0] for p in pts],[p[1] for p in pts],color="k",lw=1.3)

def flag_rest(ax,x,yc,sp,n=1):
    # eighth (n=1) / sixteenth (n=2) rest: dot + slanted stem
    for i in range(n):
        yy=yc-0.6*sp+i*0.9*sp
        ax.add_patch(Circle((x-0.35*sp+ -0.25*i*sp,yy),0.28*sp,color="k",lw=0))
        ax.plot([x-0.35*sp-0.25*i*sp,x+0.35*sp-0.25*i*sp],[yy,yy-0.15*sp],color="k",lw=0.8)
    ax.plot([x+0.35*sp,x-0.25*sp],[yc-0.75*sp,yc+1.1*sp],color="k",lw=0.9)

def draw_bar(ax, spec, x0, y0, width, sp=1.8, clef=True, timesig=True, endrepeat=False, show_counts=True):
    """y0 = y of the bottom staff line. Returns bottom y used."""
    sub=spec.get("sub",2); n=4*sub
    Y=lambda l: y0-l*sp
    pre=(5.2*sp if clef else 0)+(2.6*sp if timesig else 0)
    xs=x0+pre+1.2*sp; xe=x0+width
    dx=(xe-xs-1.5*sp)/n
    X=lambda i: xs+i*dx+dx*0.35
    for i in range(5): ax.plot([x0,xe],[Y(i),Y(i)],color="k",lw=0.45)
    if clef:
        ax.add_patch(Rectangle((x0+1.0*sp,Y(3)),0.55*sp,2*sp,color="k",lw=0))
        ax.add_patch(Rectangle((x0+2.2*sp,Y(3)),0.55*sp,2*sp,color="k",lw=0))
    if timesig:
        tx=x0+(5.2*sp if clef else 0)+0.9*sp
        ax.text(tx,Y(3),"4",fontsize=sp*5.2,fontweight="bold",ha="center",va="center")
        ax.text(tx,Y(1),"4",fontsize=sp*5.2,fontweight="bold",ha="center",va="center")
    if endrepeat:
        ax.plot([xe-0.6*sp,xe-0.6*sp],[Y(0),Y(4)],color="k",lw=0.6)
        ax.plot([xe,xe],[Y(0),Y(4)],color="k",lw=2.0)
        for l in (1.5,2.5): ax.add_patch(Circle((xe-1.4*sp,Y(l)),0.22*sp,color="k",lw=0))
    else:
        ax.plot([xe,xe],[Y(0),Y(4)],color="k",lw=0.6)
    hits=spec.get("hits",{})
    step_notes={i:[] for i in range(n)}
    for v,lst in hits.items():
        for i in lst: step_notes[i].append(v)
    beam_y=Y(7.4)
    r=0.55*sp
    has=[bool(step_notes[i]) for i in range(n)]
    for i in range(n):
        vs=step_notes[i]
        if not vs:
            if spec.get("rests",True):
                if sub==1: quarter_rest(ax,X(i),Y(2),sp)
                else: flag_rest(ax,X(i),Y(2),sp,1 if sub in (2,3) else 2)
            continue
        low=None
        for v in vs:
            y=Y(POS[v]);
            if v in XHEAD:
                _x(ax,X(i),y,0.5*sp)
                if v=="crash": ax.plot([X(i)-0.9*sp,X(i)+0.9*sp],[Y(5),Y(5)],color="k",lw=0.45)
            else:
                if v=="sn" and i in spec.get("ghost",[]):
                    ax.text(X(i)-1.25*sp,y,"(",fontsize=sp*4.4,ha="center",va="center")
                    ax.text(X(i)+1.25*sp,y,")",fontsize=sp*4.4,ha="center",va="center")
                ax.add_patch(Ellipse((X(i),y),2.5*r,1.9*r,angle=-20,color="k",lw=0))
            if v=="hf":
                pass
            if low is None or y>low: low=y
        sx=X(i)+0.62*sp
        top=beam_y
        ax.plot([sx,sx],[low,top],color="k",lw=0.6)
        if i in spec.get("flam",[]):
            gv=[v for v in vs if v not in XHEAD][0]
            gx=X(i)-1.9*sp; gy=Y(POS[gv])
            ax.add_patch(Ellipse((gx,gy),1.5*r,1.15*r,angle=-20,color="k",lw=0))
            ax.plot([gx+0.38*sp,gx+0.38*sp],[gy,gy-2.6*sp],color="k",lw=0.5)
            ax.plot([gx-0.1*sp,gx+0.9*sp],[gy-0.9*sp,gy-1.9*sp],color="k",lw=0.5)
        if i in spec.get("open",[]):
            ax.add_patch(Circle((X(i)+0.6*sp,Y(9.0)),0.45*sp,fill=False,ec="k",lw=0.7))
        if i in spec.get("accent",[]):
            ax.plot([X(i)-0.1*sp,X(i)+1.2*sp,X(i)-0.1*sp],[Y(8.5),Y(8.85),Y(9.2)],color="k",lw=0.7)
    # beams per beat
    for b in range(4):
        idx=[i for i in range(b*sub,(b+1)*sub) if has[i]]
        if not idx or sub==1: continue
        nb=2 if sub==4 else 1
        if len(idx)==1:
            i=idx[0]; sx=X(i)+0.62*sp
            for k in range(nb):
                ax.plot([sx,sx+1.0*sp],[beam_y+k*0.75*sp,beam_y+k*0.75*sp+1.2*sp],color="k",lw=0.9)
        else:
            for k in range(nb):
                ax.plot([X(idx[0])+0.62*sp,X(idx[-1])+0.62*sp],[beam_y+k*0.75*sp]*2,color="k",lw=1.6)
        if sub==3:
            ax.text((X(b*sub)+X(b*sub+2))/2+0.62*sp,beam_y-1.6*sp,"3",fontsize=sp*3.6,ha="center",va="center",style="italic")
    yb=Y(-1.6)
    if show_counts:
        for i in range(n):
            lab=CNT[sub][i%sub].format(b=i//sub+1)
            ax.text(X(i)+0.2*sp,Y(-2.6),lab,fontsize=sp*3.3 if sub<4 else sp*3.0,ha="center",va="center",
                    fontweight="bold" if i%sub==0 else "normal",color="k" if i%sub==0 else "#555")
        yb=Y(-3.6)
    st=spec.get("stick")
    if st:
        for i,ch in enumerate(st[:n]):
            if ch!=".":
                ax.text(X(i)+0.2*sp,Y(-4.9),ch,fontsize=sp*3.4,ha="center",va="center",fontweight="bold",color="#2B6CB0" if ch=="R" else "#C05621")
        yb=Y(-5.8)
    if spec.get("crash_next"):
        ax.text(xe+1.2*sp,Y(5.3),"→ crash\n+ kick\non next 1",fontsize=sp*2.9,va="center",ha="left",color="#333")
    return yb

def draw_reading(ax, notes, x0, y0, width, sp=1.8):
    """notes: list of (beats, 'n'|'r') on the snare line. Supports 4,2,1.5,1,0.5. Eighths beamed in pairs within a beat."""
    Y=lambda l: y0-l*sp
    for i in range(5): ax.plot([x0,x0+width],[Y(i),Y(i)],color="k",lw=0.45)
    ax.add_patch(Rectangle((x0+1.0*sp,Y(3)),0.55*sp,2*sp,color="k",lw=0)); ax.add_patch(Rectangle((x0+2.2*sp,Y(3)),0.55*sp,2*sp,color="k",lw=0))
    ax.text(x0+6.1*sp,Y(3),"4",fontsize=sp*5.2,fontweight="bold",ha="center",va="center"); ax.text(x0+6.1*sp,Y(1),"4",fontsize=sp*5.2,fontweight="bold",ha="center",va="center")
    total=sum(d for d,_ in notes); bars=int(round(total/4))
    xs=x0+8.5*sp; xe=x0+width; per=(xe-xs)/(total)
    t=0; y=Y(2.5); r=0.55*sp; pend=None
    for k,(d,kind) in enumerate(notes):
        x=xs+t*per+0.9*sp
        if kind=="r":
            if d==4: ax.add_patch(Rectangle((x,Y(3)),1.3*sp,0.5*sp,color="k",lw=0))
            elif d==2: ax.add_patch(Rectangle((x,Y(2)-0.5*sp),1.3*sp,0.5*sp,color="k",lw=0))
            elif d==1: quarter_rest(ax,x,Y(2),sp)
            else: flag_rest(ax,x,Y(2),sp,1)
        else:
            hollow = d>=2
            ax.add_patch(Ellipse((x,y),2.5*r,1.9*r,angle=-20,fc="white" if hollow else "k",ec="k",lw=0.8))
            if d!=4: ax.plot([x+0.62*sp]*2,[y,Y(6.5)],color="k",lw=0.6)
            if d==1.5: ax.add_patch(Circle((x+1.4*sp,y),0.22*sp,color="k",lw=0))
            if d==0.5:
                if pend is not None and abs((t%1)-0.5)<1e-6 and pend[1]==t-0.5:
                    ax.plot([pend[0]+0.62*sp,x+0.62*sp],[Y(6.5)]*2,color="k",lw=1.6); pend=None
                elif abs(t%1)<1e-6 and k+1<len(notes) and notes[k+1]==(0.5,"n"):
                    pend=(x,t)
                else:
                    ax.plot([x+0.62*sp,x+1.6*sp],[Y(6.5),Y(5.3)],color="k",lw=0.9)
        # count label under each beat start
        t+=d
    for b in range(bars*4):
        ax.text(xs+b*per+0.9*sp,Y(-2.6),str(b%4+1),fontsize=sp*3.3,ha="center",va="center",fontweight="bold")
    for b in range(1,bars):
        xx=xs+b*4*per; ax.plot([xx,xx],[Y(0),Y(4)],color="k",lw=0.6)
    ax.plot([xe,xe],[Y(0),Y(4)],color="k",lw=2.0)
    return Y(-3.6)
