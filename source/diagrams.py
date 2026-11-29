"""Simple vector diagrams. Each fn(ax, x0, y0, w) draws below y0 and returns height in mm."""
from matplotlib.patches import Circle, Ellipse, Rectangle, FancyBboxPatch, Polygon, Arc
import math
K="#222"; G="#888"; A="#B7791F"; T="#2C7A7B"

LABEL_SCALE=[1.0]
def lab(ax,x,y,t,**k):
    st=dict(fontsize=7.5,ha="center",va="center",color=K); st.update(k); st["fontsize"]*=LABEL_SCALE[0]; ax.text(x,y,t,**st)

def kit(ax,x0,y0,w):
    h=62; cx=x0+w/2; cy=y0+30
    def pad(x,y,r,name,fc="#F2F2F2",ec=K):
        ax.add_patch(Circle((x,y),r,fc=fc,ec=ec,lw=0.8)); lab(ax,x,y,name,fontsize=7)
    pad(cx-48,cy-6,9,"Crash",fc="#FFF4D6")
    pad(cx+48,cy-6,10,"Ride",fc="#FFF4D6")
    pad(cx-34,cy+8,8,"Hi-hat",fc="#FFF4D6")
    pad(cx-12,cy-14,7.5,"Tom 1"); pad(cx+10,cy-14,7.5,"Tom 2")
    pad(cx+26,cy+9,9,"Floor\ntom")
    pad(cx-14,cy+12,9,"Snare",fc="#FDE2E2")
    ax.add_patch(Rectangle((cx-2,cy-6),4,18,fc="#EEE",ec=G,lw=0.5)); lab(ax,cx,cy-3,"",)
    ax.add_patch(FancyBboxPatch((cx-4,cy+16),8,12,boxstyle="round,pad=0,rounding_size=1",fc="#D6EAF8",ec=K,lw=0.8)); lab(ax,cx+12,cy+24,"Kick pedal\n(right foot)",fontsize=6.5,ha="left")
    ax.add_patch(FancyBboxPatch((cx-30,cy+18),7,11,boxstyle="round,pad=0,rounding_size=1",fc="#D6EAF8",ec=K,lw=0.8)); lab(ax,cx-36,cy+24,"Hi-hat pedal\n(left foot)",fontsize=6.5,ha="right")

    ax.add_patch(FancyBboxPatch((cx+44,cy+14),18,10,boxstyle="round,pad=0,rounding_size=1",fc="#EEE",ec=K,lw=0.6)); lab(ax,cx+53,cy+19,"Module",fontsize=6.5)
    return h+12

def posture(ax,x0,y0,w):
    h=56; bx=x0+40; by=y0+50
    ax.add_patch(Rectangle((bx-10,by-14),20,3,fc="#999",ec=K,lw=0.6)); ax.plot([bx,bx],[by-11,by],color=K,lw=1.2)  # throne
    hip=(bx,by-17); knee=(bx+22,by-14); ankle=(bx+24,by);
    ax.plot([hip[0],knee[0],ankle[0],ankle[0]+8],[hip[1],knee[1],ankle[1],ankle[1]],color=T,lw=2.4,solid_capstyle="round")
    sh=(bx-2,by-45); ax.plot([hip[0],sh[0]],[hip[1],sh[1]],color=T,lw=2.4)
    ax.add_patch(Circle((sh[0]+1,sh[1]-7),5,fc="white",ec=T,lw=2))
    el=(bx+6,by-30); hand=(bx+24,by-31)
    ax.plot([sh[0],el[0],hand[0]],[sh[1],el[1],hand[1]],color=T,lw=2.2)
    ax.plot([hand[0]-2,hand[0]+14],[hand[1]-1,hand[1]+2],color=A,lw=1.4)
    ax.add_patch(Rectangle((bx+33,by-29),18,2.5,fc="#FDE2E2",ec=K,lw=0.6)); ax.plot([bx+42,bx+42],[by-26.5,by],color=G,lw=0.8)
    lab(ax,bx+60,by-28,"Snare: a few inches above your knee.\nForearms about level with the floor.",ha="left",fontsize=7)
    lab(ax,bx-14,by-20,"Hips slightly\nhigher than knees",ha="right",fontsize=7)
    lab(ax,bx+36,by+3,"Ankle just in front of the knee",ha="left",fontsize=7)
    lab(ax,bx-14,by-40,"Sit tall on the\nfront half of\nthe throne",ha="right",fontsize=7)
    return h+6

def stick(ax,x0,y0,w):
    h=24; sx=x0+20; L=140; y=y0+10
    ax.add_patch(Polygon([(sx,y-1.6),(sx+L*0.9,y-1.1),(sx+L,y-0.4),(sx+L,y+0.4),(sx+L*0.9,y+1.1),(sx,y+1.6)],fc="#F3E2C3",ec=K,lw=0.7))
    ax.add_patch(Ellipse((sx+L+1.5,y),4,2.4,fc="#F3E2C3",ec=K,lw=0.7))
    f=sx+L/3
    ax.add_patch(Polygon([(f-2.5,y+6),(f+2.5,y+6),(f,y+2)],fc=A,ec=A))
    lab(ax,f,y+10,"Fulcrum: about 1/3 up from the butt end (10–12 cm).\nPinch here with thumb + index finger.",fontsize=7.2)
    lab(ax,sx,y-5,"Butt end",fontsize=7); lab(ax,sx+L,y-5,"Tip",fontsize=7)
    return h+6

def grip(ax,x0,y0,w):
    h=34;
    for i,(ang,name,on) in enumerate([(0,"German\npalms down",False),(45,"American\nabout 45° (use this)",True),(90,"French\nthumbs up",False)]):
        cx=x0+30+i*55; cy=y0+14
        ax.add_patch(Ellipse((cx,cy),18,10,angle=0,fc="#FFE9B8" if on else "#F2F2F2",ec=K,lw=0.8))
        a=math.radians(ang); ax.plot([cx-10*math.cos(a),cx+10*math.cos(a)],[cy+5*math.sin(a)*-1+0,cy-5*math.sin(a)*-1],color=K,lw=0)
        # palm direction arrow
        dx=7*math.sin(a); dy=7*math.cos(a)
        ax.annotate("",xy=(cx+dx,cy+dy),xytext=(cx,cy),arrowprops=dict(arrowstyle="->",lw=1,color=T))
        lab(ax,cx,cy+15,name,fontsize=7.2,fontweight="bold" if on else "normal")
    lab(ax,x0+w-2,y0+3,"Arrow = way your palm faces",fontsize=6.5,ha="right",color=G)
    return h

def hhpedal(ax,x0,y0,w):
    h=30
    for i,(open_,t) in enumerate([(False,"Foot DOWN = closed: short 'chick'"),(True,"Foot UP = open: long 'tss'")]):
        cx=x0+45+i*85; cy=y0+12
        gap=4 if open_ else 0.6
        ax.add_patch(Ellipse((cx,cy-gap),26,4,fc="#FFF4D6",ec=K,lw=0.8))
        ax.add_patch(Ellipse((cx,cy+1.5),26,4,fc="#FFF4D6",ec=K,lw=0.8))
        ax.plot([cx,cx],[cy+3.5,cy+12],color=G,lw=1)
        lab(ax,cx,cy+17,t,fontsize=7.2)
    return h

def strokes(ax,x0,y0,w):
    h=44; base=y0+34; hi=base-22; lo=base-4
    items=[("Full","high → high",hi,hi,True),("Down","high → low",hi,lo,True),("Tap","low → low",lo,lo,False),("Up","low → high",lo,hi,False)]
    for i,(n,d,s,e,loud) in enumerate(items):
        x=x0+20+i*42
        ax.plot([x0+10,x0+w-10],[base,base],color=G,lw=0.6)
        ax.add_patch(Circle((x,s),1.6,fc=A,ec=A)); ax.annotate("",xy=(x+6,base-0.5),xytext=(x,s),arrowprops=dict(arrowstyle="->",lw=1,color=K))
        ax.annotate("",xy=(x+12,e),xytext=(x+6,base-0.5),arrowprops=dict(arrowstyle="->",lw=1,color=T))
        ax.add_patch(Circle((x+12,e),1.6,fc=T,ec=T))
        lab(ax,x+6,base+4,n,fontsize=8,fontweight="bold"); lab(ax,x+6,base+8.5,d+(" · loud" if loud else " · soft"),fontsize=6.6,color="#444")
    lab(ax,x0+6,hi,"23 cm",fontsize=6.5,ha="left",color=G); lab(ax,x0+6,lo,"3 cm",fontsize=6.5,ha="left",color=G)
    return h+4

def heel(ax,x0,y0,w):
    h=40
    for i,up in enumerate([False,True]):
        cx=x0+30+i*85; cy=y0+24
        # pedal board: low at heel (left), rising to toe (right)
        ax.plot([cx-16,cx+16],[cy+4,cy-4],color="#2B6CB0",lw=3,solid_capstyle="round")
        if not up:
            ax.add_patch(Polygon([(cx-15,cy+1.5),(cx+14,cy-6),(cx+15,cy-9),(cx-14,cy-2)],fc="#F3E2C3",ec=K,lw=0.6))
            t,d="Heel down","Whole foot rests on the pedal.\nThe ankle does the work.\nBest control, quieter."
        else:
            ax.add_patch(Polygon([(cx+2,cy-2),(cx+15,cy-5.5),(cx+15,cy-9),(cx-12,cy-14),(cx-13,cy-10)],fc="#F3E2C3",ec=K,lw=0.6))
            ax.annotate("",xy=(cx-13,cy-14),xytext=(cx-13,cy+1),arrowprops=dict(arrowstyle="->",lw=0.9,color=A))
            t,d="Heel up","Heel lifts; ball of the foot\npresses. Leg weight = power.\nRelax the leg after each hit."
        lab(ax,cx,cy-19,t,fontsize=8,fontweight="bold")
        lab(ax,cx+21,cy-3,d,fontsize=6.8,ha="left")
    return h

def form(ax,x0,y0,w):
    h=22; secs=[("Intro",4,"#EEE"),("Verse",8,"#D6EAF8"),("Chorus",8,"#FFE9B8"),("Verse",8,"#D6EAF8"),("Chorus",8,"#FFE9B8"),("Bridge",4,"#E8DAEF"),("Chorus",8,"#FFE9B8"),("Outro",4,"#EEE")]
    tot=sum(b for _,b,_ in secs); x=x0+5; sc=(w-10)/tot
    for n,b,c in secs:
        ax.add_patch(Rectangle((x,y0+3),b*sc-0.8,10,fc=c,ec=G,lw=0.5)); lab(ax,x+(b*sc-0.8)/2,y0+8,n,fontsize=6.8); lab(ax,x+(b*sc-0.8)/2,y0+16,f"{b} bars",fontsize=6,color=G); x+=b*sc
    return h

def chart(ax,x0,y0,w):
    h=30; rows=[("VERSE","Rhythm 1","/ / / /   / / / /   / / / /   / / / /   (8 bars, fill in bar 8)"),("CHORUS","Rhythm 1 on ride","/ / / /   / / / /   / / / /   / / / /   (8 bars, crash on 1)")]
    for i,(a,b,c) in enumerate(rows):
        y=y0+6+i*9
        ax.text(x0+5,y,a,fontsize=7.5,fontweight="bold",va="center"); ax.text(x0+25,y,b,fontsize=7,va="center",color="#444"); ax.text(x0+55,y,c,fontsize=7,va="center")
    ax.text(x0+5,y0+25,"Play it twice (x2). Each slash = one beat of your groove; 4 slashes = 1 bar.",fontsize=7,va="center",color="#444")
    return h

def endings(ax,x0,y0,w):
    h=20; y=y0+12
    for i,(t,box) in enumerate([("Bars 1–3: groove",False),("1.  groove → go back to the start",True),("2.  fill → carry on",True)]):
        x=x0+5+i*58
        ax.add_patch(Rectangle((x,y-4),54,8,fc="#F7F7F7",ec=G,lw=0.5)); lab(ax,x+27,y,t,fontsize=7)
        if box: ax.plot([x,x,x+40],[y-4,y-8,y-8],color=K,lw=0.7)
    lab(ax,x0+w/2,y0+19,"First time: play ending 1 and repeat. Second time: skip ending 1, play ending 2.",fontsize=7,color="#444")
    return h+4

def twelve8(ax,x0,y0,w):
    h=20
    for i in range(12):
        x=x0+10+i*13; acc=i%3==0
        ax.add_patch(Rectangle((x,y0+3),11,9,fc="#FFE9B8" if acc else "white",ec=G,lw=0.5)); lab(ax,x+5.5,y0+7.5,str(i+1),fontsize=7.5,fontweight="bold" if acc else "normal")
    lab(ax,x0+w/2,y0+17,"Shaded = the 4 main beats. It feels like a shuffle.",fontsize=7,color="#444")
    return h

DIAG=dict(kit=kit,posture=posture,stick=stick,grip=grip,hhpedal=hhpedal,strokes=strokes,heel=heel,form=form,chart=chart,endings=endings,twelve8=twelve8)
HEIGHT=dict(kit=62,posture=56,stick=30,grip=34,hhpedal=30,strokes=48,heel=40,form=22,chart=30,endings=24,twelve8=20)
