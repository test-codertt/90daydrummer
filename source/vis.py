"""Visuals per lesson. Each entry: list of rows; each row is a list of 1-2 items (caption, kind, data, opts).
kind: 'bar' (spec), 'read' (notes list), 'diag' (name)."""
from notation import PATTERNS
E8=list(range(8)); E16=list(range(16)); EVEN16=list(range(0,16,2))

def rh(n, ride=False):
    P=PATTERNS[n]; h="ride" if ride else "hh"
    return dict(sub=2,hits={h:E8,"sn":P["s"],"kick":P["k"]},open=[7] if P.get("open") else [])
def B(cap,spec,**o): return (cap,"bar",spec,o)
def R(cap,notes,**o): return (cap,"read",notes,o)
def D(cap,name,**o): return (cap,"diag",name,o)

QBEAT=dict(sub=1,hits=dict(hh=[0,1,2,3],sn=[1,3],kick=[0,2]))
TOMQ=dict(sub=1,hits=dict(sn=[0],t1=[1],t2=[2],ft=[3]),stick="RLRL",crash_next=True)
FILL8=dict(sub=2,hits=dict(sn=[0,1],t1=[2,3],t2=[4,5],ft=[6,7]),stick="RLRLRLRL",crash_next=True)
HALF8=dict(sub=2,hits=dict(hh=[0,1,2,3],sn=[2,4,5,6,7],kick=[0]),stick="....RLRL",crash_next=True)
FILL16=dict(sub=4,hits=dict(sn=[0,1,2,3],t1=[4,5,6,7],t2=[8,9,10,11],ft=[12,13,14,15]),stick="RLRL"*4,crash_next=True)
B4FILL=dict(sub=4,hits=dict(hh=[0,2,4,6,8,10],sn=[4,12,13,14,15],kick=[0,8]),stick="............RLRL",crash_next=True)
PARA8=dict(sub=2,hits=dict(sn=E8),stick="RLRRLRLL",accent=[0,4])
TRIP=dict(sub=3,hits=dict(sn=list(range(12))),stick="RLRLRLRLRLRL")
SHUF_HH=dict(sub=3,hits=dict(hh=[0,2,3,5,6,8,9,11]))
SHUF=dict(sub=3,hits=dict(hh=[0,2,3,5,6,8,9,11],sn=[3,9],kick=[0,6]))
GROOVE16=dict(sub=4,hits=dict(hh=E16,sn=[4,12],kick=[0,8]))
GHOST=dict(sub=4,hits=dict(hh=EVEN16,sn=[3,4,11,12],kick=[0,8]),ghost=[3,11])
GHOST2=dict(sub=4,hits=dict(hh=EVEN16,sn=[4,7,12,15],kick=[0,8]),ghost=[7,15])

V={
1:dict(learn=[[D("Your kit from above (you sit at the bottom, facing up the page)","kit")]],play=[[D("Sitting position, side view","posture")]]),
2:dict(learn=[[D("Where to hold the stick","stick")],[D("Hand position: palms about 45°","grip")]],
       play=[[B("Full strokes, right hand (then the same with L)",dict(sub=1,hits=dict(sn=[0,1,2,3]),stick="RRRR"))]]),
3:dict(play=[[B("One stroke per click, counting aloud",dict(sub=1,hits=dict(sn=[0,1,2,3]),stick="RRRR"))]]),
4:dict(learn=[[R("Quarter notes and a quarter rest (beat 3 is silent)",[(1,"n"),(1,"n"),(1,"r"),(1,"n")])]],
       play=[[B("Singles",dict(sub=1,hits=dict(sn=[0,1,2,3]),stick="RLRL")),B("Kick, heel down",dict(sub=1,hits=dict(kick=[0,1,2,3])))]]),
5:dict(learn=[[B("Height = which drum: hi-hat, snare, kick",dict(sub=1,hits=dict(hh=[0],sn=[1],kick=[2]),rests=False))]],
       play=[[B("1) Hi-hat + kick",dict(sub=1,hits=dict(hh=[0,1,2,3],kick=[0,1,2,3]))),B("2) Hi-hat + snare",dict(sub=1,hits=dict(hh=[0,1,2,3],sn=[0,1,2,3])))],
             [B("3) Kick, snare, kick, snare",dict(sub=1,hits=dict(sn=[1,3],kick=[0,2])))]]),
6:dict(play=[[B("Step 1: hi-hat",dict(sub=1,hits=dict(hh=[0,1,2,3]))),B("Step 2: + kick on 1 and 3",dict(sub=1,hits=dict(hh=[0,1,2,3],kick=[0,2])))],
             [B("Step 3: + snare on 2 and 4 = your first beat",QBEAT,endrepeat=True)]]),
7:dict(play=[[B("Test beat",QBEAT,endrepeat=True)]]),
8:dict(learn=[[R("Eighth notes: two per beat",[(0.5,"n")]*8)]],
       play=[[B("Step 1: hi-hat eighths",dict(sub=2,hits=dict(hh=E8))),B("Step 2: + snare",dict(sub=2,hits=dict(hh=E8,sn=[2,6])))],
             [B("Step 3: + kick = Rhythm 1",rh(1),endrepeat=True)]]),
9:dict(learn=[[D("Hi-hat pedal: down = closed, up = open","hhpedal")]],
       play=[[B("Foot 'chick' every beat (x below the staff)",dict(sub=1,hits=dict(hf=[0,1,2,3]))),B("Kick 1 and 3, foot on 2 and 4",dict(sub=1,hits=dict(kick=[0,2],hf=[1,3])))]]),
10:dict(learn=[[B("Repeat sign: two dots + thick line = play again",rh(1),endrepeat=True)]],
        play=[[B("First bar of each phrase: crash replaces the hi-hat on 1",dict(sub=2,hits=dict(crash=[0],hh=E8[1:],sn=[2,6],kick=[0,4]))),B("Bars 2–4: Rhythm 1",rh(1))]]),
11:dict(play=[[B("Bars 1–3: Rhythm 1",rh(1)),B("Bar 4: snare fill",dict(sub=1,hits=dict(sn=[0,1,2,3]),stick="RLRL",crash_next=True))],
              [B("Then the fill around the toms",TOMQ)],[B("Rhythm 3",rh(3),endrepeat=True)]]),
12:dict(learn=[[B("Doubles in eighths",dict(sub=2,hits=dict(sn=E8),stick="RRLLRRLL"))]],play=[[B("Rhythm 2",rh(2),endrepeat=True)]]),
13:dict(play=[[B("Singles",dict(sub=2,hits=dict(sn=E8),stick="RLRLRLRL")),B("Doubles",dict(sub=2,hits=dict(sn=E8),stick="RRLLRRLL"))]]),
14:dict(play=[[B("Bars 1–3: Rhythm 1",rh(1)),B("Bar 4: tom fill",TOMQ)]]),
15:dict(learn=[[D("Stick heights for the four strokes","strokes")]],
        play=[[B("In series: Full, Down, Tap, Up (loud, loud, soft, soft)",dict(sub=1,hits=dict(sn=[0,1,2,3]),stick="RRRR",accent=[0,1]))]]),
16:dict(play=[[B("Kick alone: 1 and the + of 2",dict(sub=2,hits=dict(kick=[0,3])))],[B("Rhythm 5",rh(5),endrepeat=True)]]),
17:dict(learn=[[B("Accent (>) on the first of every 4",dict(sub=2,hits=dict(sn=E8),stick="RLRLRLRL",accent=[0,4]))]]),
18:dict(learn=[[B("Half-bar fill (beats 3–4)",HALF8)],[B("Full-bar fill, 2 notes per drum",FILL8)]]),
19:dict(learn=[[D("Heel down vs heel up","heel")]],play=[[B("Kick on every beat, heel up",dict(sub=1,hits=dict(kick=[0,1,2,3]))),B("Rhythm 6",rh(6))]]),
20:dict(play=[[B("Rhythm 1 on the ride (x on the top line)",rh(1,ride=True),endrepeat=True)]]),
21:dict(play=[[B("Rhythm 5",rh(5)),B("Rhythm 6",rh(6))]]),
22:dict(learn=[[B("o = open the hi-hat; it closes on the next 1",dict(sub=2,hits=dict(hh=E8),open=[7]))]],play=[[B("Rhythm 4",rh(4),endrepeat=True)]]),
23:dict(learn=[[D("A song's sections","form")]],play=[[B("Rhythm 7",rh(7),endrepeat=True)]]),
24:dict(learn=[[D("Your 32-bar chart","chart")]],play=[[B("Rhythm 8",rh(8),endrepeat=True)]]),
25:dict(play=[[R("Example reading line (2 bars)",[(2,"n"),(1,"n"),(1,"r"),(1,"n"),(1,"r"),(1,"n"),(1,"n")])]]),
26:dict(learn=[[B("Single paradiddle (accent the first note)",PARA8)]]),
27:dict(play=[[B("Rhythm 9",rh(9),endrepeat=True)]]),
28:dict(play=[[B("Paradiddles in eighths",PARA8)]]),
29:dict(learn=[[B("Sixteenths: four per beat",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4))]]),
30:dict(play=[[B("Bar of eighths",dict(sub=2,hits=dict(sn=E8),stick="RLRLRLRL")),B("Bar of sixteenths",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4))],[B("Rhythm 10",rh(10),endrepeat=True)]]),
31:dict(play=[[B("Bar 4: groove, then '4 e + a' on the snare",B4FILL)]]),
32:dict(play=[[B("Full-bar sixteenth fill, 4 per drum",FILL16)]]),
33:dict(play=[[B("Sixteenth hi-hat beat (right hand plays every hi-hat)",GROOVE16,endrepeat=True)]]),
34:dict(play=[[B("Kick on the 'a' of 2",dict(sub=4,hits=dict(hh=EVEN16,sn=[4,12],kick=[0,7,8]))),B("Kick on the 'e' of 3",dict(sub=4,hits=dict(hh=EVEN16,sn=[4,12],kick=[0,8,9])))]]),
36:dict(learn=[[R("Dotted quarter + eighth, twice",[(1.5,"n"),(0.5,"n"),(1.5,"n"),(0.5,"n")])]],play=[[B("Kick on 1 and the + of 2",dict(sub=2,hits=dict(hh=E8,sn=[2,6],kick=[0,3])))]]),
37:dict(play=[[B("Push: crash + kick on the + of 4 (nothing on the next 1)",dict(sub=2,hits=dict(hh=E8[:7],crash=[7],sn=[2,6],kick=[0,4,7])))]]),
38:dict(learn=[[B("Half-time: snare on 3 only",dict(sub=2,hits=dict(hh=E8,sn=[4],kick=[0])),endrepeat=True)]]),
39:dict(learn=[[B("Ghost notes in brackets: very soft",GHOST)]]),
40:dict(learn=[[B("Flams: small grace note just before the main note",dict(sub=1,hits=dict(sn=[0,1,2,3]),flam=[0,1,2,3],stick="RLRL"))]]),
41:dict(play=[[B("Singles getting louder (crescendo) over the bar",dict(sub=2,hits=dict(sn=E8),stick="RLRLRLRL",accent=[6,7]))]]),
43:dict(learn=[[D("1st and 2nd endings","endings")]]),
44:dict(play=[[B("Two-hand sixteenths: right hand to the snare on 2 and 4",dict(sub=4,hits=dict(hh=[i for i in E16 if i not in (4,12)],sn=[4,12],kick=[0,8]),stick="RLRL"*4))]]),
45:dict(play=[[B("Paradiddles in sixteenths",dict(sub=4,hits=dict(sn=E16),stick="RLRRLRLL"*2,accent=[0,4,8,12]))]]),
46:dict(play=[[B("Paradiddle fill: right hand on Tom 1, left on snare",dict(sub=2,hits=dict(t1=[0,2,3,5],sn=[1,4,6,7]),stick="RLRRLRLL",crash_next=True))]]),
47:dict(play=[[B("Open on the + of 2 and the + of 4",dict(sub=2,hits=dict(hh=E8,sn=[2,6],kick=[0,4]),open=[3,7]),endrepeat=True)]]),
50:dict(play=[[B("Four-on-the-floor",dict(sub=2,hits=dict(hh=E8,sn=[2,6],kick=[0,2,4,6])),endrepeat=True)]]),
51:dict(play=[[B("Bar A: singles in 16ths",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4)),B("Bar B: doubles in 16ths",dict(sub=4,hits=dict(sn=E16),stick="RRLL"*4))]]),
52:dict(play=[[B("Crash + kick on 1 and 3",dict(sub=2,hits=dict(crash=[0,4],hh=[1,2,3,5,6,7],sn=[2,6],kick=[0,4])),endrepeat=True)]]),
54:dict(play=[[R("Example: eighths, quarters and rests",[(1,"n"),(0.5,"n"),(0.5,"n"),(1,"r"),(1,"n"),(0.5,"n"),(0.5,"n"),(0.5,"n"),(0.5,"n"),(1,"n"),(1,"r")])]]),
55:dict(play=[[B("Example idea: 3 bars groove…",rh(2)),B("…+ your own 1-bar fill",FILL8)]]),
57:dict(learn=[[B("Triplets: 3 per beat (the lead hand switches each beat)",TRIP)]]),
58:dict(play=[[B("Bar of triplets",TRIP),B("Bar of sixteenths",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4))]]),
59:dict(play=[[B("Triplet fill, 3 per drum",dict(sub=3,hits=dict(sn=[0,1,2],t1=[3,4,5],t2=[6,7,8],ft=[9,10,11]),stick="RLR"+"LRL"+"RLR"+"LRL",crash_next=True))]]),
60:dict(learn=[[B("Shuffle hi-hat: 1st and 3rd note of each triplet",SHUF_HH)]]),
61:dict(play=[[B("Shuffle beat",SHUF,endrepeat=True)]]),
62:dict(learn=[[D("12/8: four groups of three","twelve8")]]),
65:dict(learn=[[B("Ghosts on the 'a' of 2 and the 'a' of 4",GHOST2,endrepeat=True)]]),
66:dict(play=[[B("Flam fill around the toms",dict(sub=1,hits=dict(sn=[0],t1=[1],t2=[2],ft=[3]),flam=[0,1,2,3],stick="RLRL",crash_next=True))]]),
69:dict(play=[[B("Example fill to copy",HALF8)]]),
75:dict(play=[[B("Singles in 16ths",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4)),B("Doubles in 16ths",dict(sub=4,hits=dict(sn=E16),stick="RRLL"*4))],[B("Paradiddles in 16ths",dict(sub=4,hits=dict(sn=E16),stick="RLRRLRLL"*2,accent=[0,4,8,12]))]]),
82:dict(play=[[B("Money beat (Rhythm 1) for the speed ladder",rh(1),endrepeat=True)]]),
}

# ---- added for full coverage (every day has a visual)
SING8=dict(sub=2,hits=dict(sn=E8),stick="RLRLRLRL"); DOUB8=dict(sub=2,hits=dict(sn=E8),stick="RRLLRRLL")
FORM=[[D("Example song map (map your own song's sections)","form")]]
V.update({
35:dict(play=[[B("Sixteenth hi-hat beat",GROOVE16),B("Beat-4 fill bar",B4FILL)]]),
42:dict(play=[[B("Half-time",dict(sub=2,hits=dict(hh=E8,sn=[4],kick=[0]))),B("Push bar",dict(sub=2,hits=dict(hh=E8[:7],crash=[7],sn=[2,6],kick=[0,4,7])))],[B("Ghost-note groove",GHOST)]]),
48:dict(learn=FORM),
49:dict(play=FORM),
53:dict(play=[[B("Start with just kick and snare, then add the cymbal (example bar to fill in by ear)",dict(sub=2,hits=dict(sn=[2,6],kick=[0,4])))]]),
56:dict(play=[[B("Sixteenth hi-hat beat",GROOVE16),B("Paradiddles in sixteenths",dict(sub=4,hits=dict(sn=E16),stick="RLRRLRLL"*2,accent=[0,4,8,12]))]]),
63:dict(play=[[B("Triplet singles",TRIP),B("Shuffle beat",SHUF)]]),
64:dict(learn=FORM),
67:dict(play=[[D("Verse softer, chorus louder","form")]]),
68:dict(learn=[[D("Example chart","chart")],[D("Endings in a chart","endings")]]),
70:dict(play=FORM),
71:dict(learn=FORM),
72:dict(play=[[B("Write your verse groove like this (Rhythm 1 shown)",rh(1)),B("…and the fill into the chorus",HALF8)]]),
73:dict(play=[[B("Chorus example: ride + crash on 1",dict(sub=2,hits=dict(crash=[0],ride=E8[1:],sn=[2,6],kick=[0,4])))]]),
74:dict(play=[[B("A common ending: crash + kick on 1, then silence",dict(sub=1,hits=dict(crash=[0],kick=[0]),rests=True))]]),
76:dict(play=[[B("Singles in 16ths for the C-8 check",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4))]]),
77:dict(play=[[B("Bar A: singles",dict(sub=4,hits=dict(sn=E16),stick="RLRL"*4)),B("Bar B: doubles",dict(sub=4,hits=dict(sn=E16),stick="RRLL"*4))]]),
78:dict(learn=[[B("Where each drum sits on the staff",dict(sub=1,hits=dict(kick=[0],sn=[1],t1=[2],hh=[3]),rests=False)),B("…and the others",dict(sub=1,hits=dict(ft=[0],t2=[1],ride=[2],crash=[3]),rests=False))]],
        play=[[B("Rhythm 2",rh(2))]]),
79:dict(learn=FORM),
80:dict(play=[[B("Easy fill to swap in",FILL8),B("Shorter option",HALF8)]]),
81:dict(play=FORM),
83:dict(play=[[B("Eighth-note fill to 90",FILL8),B("Sixteenth fill to 80",FILL16)]]),
84:dict(play=[[B("Rhythm 1 at 100",rh(1)),B("Eighth fill at 90",FILL8)]]),
85:dict(play=[[B("Singles",SING8),B("Doubles",DOUB8)],[B("Paradiddles",PARA8)]]),
86:dict(play=[[B("Example: drop 10 BPM and rebuild (Rhythm 9 shown)",rh(9))]]),
87:dict(play=[[B("Improvise: 3 bars groove…",rh(2)),B("…+ 1 bar fill",FILL8)]]),
88:dict(play=FORM),
89:dict(play=[[B("Fill gaps between songs with Rhythm 1",rh(1),endrepeat=True)]]),
90:dict(play=FORM),
})
