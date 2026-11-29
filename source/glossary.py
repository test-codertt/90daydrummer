import re, copy
G = [
 ("TD-1","your Roland electronic kit"),
 ("module","the kit's control box with the sounds, volume and metronome"),
 ("pad","a rubber or mesh playing surface that stands in for a drum or cymbal"),
 ("throne","the drummer's stool"),
 ("beater","the felt head on the pedal that strikes the kick pad"),
 ("PHONES","the headphone socket on the module"),
 ("5A","a standard medium-weight stick size"),
 ("7A","a lighter, thinner stick size"),
 ("matched grip","both hands hold the sticks the same way"),
 ("rebound","the stick bouncing back up off the pad by itself"),
 ("metronome","a device that clicks a steady beat"),
 ("click","the metronome's beat sound"),
 ("quarter note","a note that lasts one beat"),
 ("eighth note","half a beat; two fit in one beat"),
 ("staff","the 5 lines that drum notes are written on"),
 ("backbeat","the snare on beats 2 and 4"),
 ("flam","two sticks hitting almost together, a soft note just before a loud one"),
 ("Coach","the TD-1's built-in timing and practice games"),
 ("C-1","the Coach 'Time Check' game: it scores how close you are to the click"),
 ("C-3","the Coach 'Change-up' game: the rhythm changes every 2 bars"),
 ("C-4","the Coach 'Auto Up/Down' game: the tempo speeds up and slows down"),
 ("C-5","the Coach 'Quiet Count' game: the click drops out and you keep time alone"),
 ("C-8","the Coach 'Stroke Balance' game: it compares your left and right hands"),
 ("rudiment","a basic hand pattern drummers practise, like a scale on piano"),
 ("money beat","the most common rock beat: hi-hat eighths, kick 1 and 3, snare 2 and 4"),
 ("Rhythm 1","pattern 1 on your Starter Sheet, page 3"),
 ("bow","the flat middle area of a cymbal"),
 ("bell","the raised dome in the centre of the ride"),
 ("beam","the thick line joining notes at the top"),
 ("rim","the outer edge of a drum or pad"),
 ("sticking","which hand plays each note (R or L)"),
 ("play-along","playing your part along with a recording"),
 ("MIX IN","the module's input socket for music from your phone"),
 ("tap tempo","hold Select on the module and hit a pad in time to set the click's speed"),
 ("subdivision","how the beat is split up: eighths, sixteenths or triplets"),
 ("syncopation","notes played between the beats, on the 'and'"),
 ("crescendo","getting gradually louder"),
 ("song chart","a short written map of a song",["chart"]),
 ("chart","a short written map of a song"),
 ("RSL Debut","the beginner drum exam from Rockschool, a UK music exam board",["RSL","Debut"]),
 ("RSL Grade 1","the next Rockschool exam level after Debut",["RSL","Grade 1"]),
 ("RSL","Rockschool, a UK music exam board"),
 ("Trinity Grade 1","the second-level rock & pop drum exam from Trinity College London, a UK music exam board",["Trinity","Grade 1"]),
 ("Trinity Initial","the beginner rock & pop drum exam from Trinity College London",["Trinity","Initial"]),
 ("Trinity","Trinity College London, another music exam board"),
 ("Debut","the first, beginner-level RSL exam grade"),
 ("Grade 1","the exam level after Debut / Initial"),
 ("Initial","Trinity's beginner grade, before Grade 1"),
 ("sight-read","play music you've never seen before, straight from the page"),
 ("groove","a repeating beat pattern"),
 ("ear training","learning to work out what you hear without sheet music"),
 ("crotchet","another name for a quarter note"),
 ("quaver","another name for an eighth note"),
 ("semiquaver","another name for a sixteenth note"),
 ("velocity","how hard you hit, which the module turns into volume"),
 ("pad sensitivity","how strongly the module reacts to soft hits"),
 ("open-close-open","slow, then gradually faster, then gradually slow again"),
]
SKIP_NEAR = re.compile(r"^['’\"]?\s*(\(|\)|:|=|;|\s+is\s|\s+means|\s+lasts|\s+=|\s+\()")
FORCE={"Rhythm 1"}
NOTSENSE={"chart":r"counting chart"}

def apply(L):
    L=copy.deepcopy(L); done=set(); log=[]
    def fields(c):
        yield c,"learn",None
        yield c,"check",0
        yield c,"play",None
        yield c,"pass_",-1
    for c in L:
        for key in ("learn","check","play","pass_","mistake"):
            seq = c[key] if key in ("learn","play") else ([c[key][0]] if key=="check" else [c[key]])
            if key=="mistake" and not c[key]: continue
            for i,s in enumerate(seq):
                for ent in G:
                    term,defn=ent[0],ent[1]; covers=ent[2] if len(ent)>2 else []
                    if term in done: continue
                    m=re.search(r"(?<![\w-])"+re.escape(term)+r"(?!\w)", s, flags=0 if term[0].isupper() or term[0].isdigit() else re.I)
                    if not m: continue
                    if term in NOTSENSE and re.search(NOTSENSE[term], s): continue
                    done.add(term); done.update(covers)
                    after=s[m.end():]; before=s[:m.start()]
                    if term not in FORCE and (SKIP_NEAR.match(after) or "called" in before[-16:]): log.append((c["day"],term,"already defined")); continue
                    s=s[:m.end()]+f" ({defn})"+after
                    log.append((c["day"],term,"added"))
                if key in ("learn","play"): c[key][i]=s
                elif key=="check": c["check"]=(s,c["check"][1])
                else: c[key]=s
    return L, log, [e[0] for e in G if e[0] not in done]
