"""Days 61-90 rewritten to the Day 1-30 standard, plus fixes for 59 and 63."""
from lessons6a import L as _L
L=[c for c in _L if c["day"]<=60]
def add(d,t,lt,ls,chk,pt,ps,pas,mis,src): L.append(dict(day=d,type=t,learn_title=lt,learn=ls,check=chk,play_title=pt,play=ps,pass_=pas,mistake=mis,src=src))
def patch(d,**kw):
    for c in L:
        if c["day"]==d: c.update(kw)

patch(59,learn=["Triplets make fills sound rolling and big.",
  "Play 3 notes on each drum: snare, Tom 1, Tom 2, floor tom, then crash + kick on 1.",
  "With singles in triplets, the lead hand switches on each drum: R L R on the snare, L R L on Tom 1, and so on."],
  play=["Practise the fill alone at 50 (see notation for sticking).","Then at 60.",
  "Phrase: 3 bars of Rhythm 1 + the triplet fill + crash. Loop 4 times.","Keep the arms moving smoothly from drum to drum."])
patch(61,learn=["Add kick on 1 and 3 and snare on 2 and 4 under the shuffled hi-hat.",
  "The swing comes from the hi-hat; kick and snare land on the beats.",
  "Count '1 . let 2 . let' while you play so the hi-hat stays shuffled."])

add(62,"Full","12/8 time (preview)",
 ["12/8 means 12 eighth notes in a bar, grouped in 4 groups of 3.",
  "It feels like 4 slow beats, each split into 3, exactly like a shuffle or slow blues.",
  "Count '1 2 3 4 5 6 7 8 9 10 11 12', a little louder on 1, 4, 7 and 10 (see diagram).",
  "The snare usually lands on 4 and 10, the 2nd and 4th main beats."],
 ("How many groups of 3 in a 12/8 bar?","4."),
 "Count 12/8 while you play",
 ["Count 12/8 aloud for 4 bars without playing, accenting 1, 4, 7, 10.",
  "Play the shuffle beat at 60 while counting 12/8 aloud.",
  "Then play all 12 notes on the hi-hat (not shuffled), kick on 1 and 7, snare on 4 and 10. 8 bars."],
 "8 bars with the count right the whole way.",
 "Losing count after 9. Say the numbers slowly.",
 "Drumeo Level 5 (6/8 and 12/8)")

add(63,"Test","TEST 9",
 ["Quiz, answer aloud:",
  "1) What is a triplet? 2) What does a '3' over notes mean? 3) What is a shuffle?",
  "4) How is 12/8 grouped? 5) Triplets or sixteenths: which has more notes per beat?"],
 ("What does a '3' over a group of notes mean?","It's a triplet: 3 notes in one beat."),
 "Play test (record it)",
 ["Triplet singles at 70, 20 bars.",
  "Triplet fill phrase at 70, 4 times.",
  "Shuffle beat at 70 for 2 minutes.",
  "Record it."],
 "All three items at 70.",
 "The shuffle turning straight at the higher tempo.",
 "Hal Leonard Method 1")

add(64,"Full","Song 3",
 ["Song 3: Another One Bites The Dust or Billie Jean, both on the Trinity Grade 1 list. Tempo: check with tap tempo.",
  "Both rely on a very steady, simple groove. The challenge is staying exactly with the band.",
  "Map the song's sections and count the bars before you play.",
  "Listen to the bass guitar: it usually locks with the kick."],
 ("What instrument usually locks with the kick?","The bass guitar."),
 "Learn the groove",
 ["Find the tempo with tap tempo (hold Select, hit a pad in time).",
  "Write the song map (sections and bar counts).",
  "Work out the main groove by ear: snare first, then kick, then cymbal. Play it with the click.",
  "Play one verse and chorus along with the track."],
 "One verse and chorus with the track without stopping.",
 "Drifting ahead of the track. Listen to the bass.",
 "Trinity Rock & Pop Grade 1")

add(66,"Full","Flam fills",
 ["Flams on the toms make a fill sound bigger and wider.",
  "Each note is a flam: low grace note in one hand, loud main note in the other.",
  "Alternate which hand leads so you can move around the kit."],
 ("Which hand plays the grace note in a right-hand flam?","The left (held low)."),
 "Flam fill around the toms",
 ["Alternating flams on the snare at 60, 20 reps, to warm up.",
  "One flam on each drum: snare, Tom 1, Tom 2, floor tom (see notation), then crash + kick on 1.",
  "Phrase: 3 bars of Rhythm 1 + this fill. 4 times."],
 "4 phrases at 60, every flam sounding 'fl-AM'.",
 "Flat flams (both sticks hitting together). Keep one stick low.",
 "Drumeo Level 3 ('What is a flam?')")

add(68,"Full","Reading charts at speed",
 ["Good readers look one bar ahead of what they're playing.",
  "Before you start, scan the chart's road map: repeats, endings, fill cues, section changes.",
  "If you make a mistake, don't stop: find the next bar 1 and rejoin."],
 ("Where should your eyes be while playing?","One bar ahead."),
 "New 32-bar chart",
 ["Write a 32-bar chart with a verse, chorus, repeat sign, 1st and 2nd endings and 2 fill cues (example in the diagram).",
  "Put it away for an hour, then read it cold at 80.",
  "Play through without stopping, even after a mistake.",
  "Play it once more at 90."],
 "Through the whole chart without stopping, twice.",
 "Eyes stuck on the current bar, so you miss the next cue.",
 "RSL sight-reading guidance")

add(69,"Full","Fill playback (ear training)",
 ["In exams you hear a short fill and play it back.",
  "Listen for two things: which drums are hit, and the rhythm (quarters, eighths or sixteenths).",
  "Count while you listen so you know when the fill starts."],
 ("What two things do you listen for?","Which drums are hit, and the rhythm."),
 "Copy fills",
 ["Record yourself playing 3 different one-bar fills (one is in the notation). Label them.",
  "Next block, play the recording back and copy each one without looking at your notes.",
  "Copy 2 fills from songs you like, at 70."],
 "3 fills copied correctly.",
 "Guessing the rhythm. Count it while you listen.",
 "RSL ear tests")

add(70,"Test","TEST 10",
 ["Quiz, answer aloud:",
  "1) What's a ghost note? 2) What's a flam? 3) How do you play softer?",
  "4) Where do your eyes go when reading? 5) What two things do you listen for in a fill?"],
 ("How do you play softer?","Lower the stick height."),
 "Songs 1–3 (record it)",
 ["Warm up properly first.",
  "Play all three songs with the tracks, back to back.",
  "Record it.",
  "Note the weakest song for next week."],
 "All three songs with 2 stops or fewer each.",
 "Stopping after a mistake. Keep the time going.",
 "Trinity Rock & Pop")

add(71,"Full","Exam piece: map it and learn the intro",
 ["Pick one RSL Debut-style piece, e.g. Fortunate Son or Another Brick In The Wall Pt. 2 (both on the RSL Debut list). Tempo: check with tap tempo.",
  "Over the next 4 days you'll learn it one section at a time: intro, verse, chorus, ending.",
  "Map the whole song first: sections and bar counts (see the example diagram).",
  "Learning in small chunks makes each part solid."],
 ("Why learn a song section by section?","Small chunks are easier to get solid."),
 "Learn the intro",
 ["Write the song map.",
  "Work out the intro by ear. Play it with the click, 20 BPM slower than the song.",
  "Bring it up to song tempo in 5 BPM steps.",
  "Play it with the track twice."],
 "The intro with the track, twice in a row.",
 "Starting with the hardest part. Start at the beginning.",
 "RSL Debut syllabus")

add(72,"Full","Exam piece: the verse",
 ["Most verses are a steady groove, a little quieter than the chorus.",
  "Listen for any fill at the end of the verse that leads into the chorus.",
  "Write the verse groove down using the notation you know."],
 ("How loud is a verse, usually?","Softer than the chorus."),
 "Learn the verse",
 ["Work out the verse groove by ear and write it down.",
  "Play it with the click, 20 BPM slow, then up to tempo in 5 BPM steps.",
  "Add the fill into the chorus.",
  "Play intro + verse with the track."],
 "Intro + verse with the track without stopping.",
 "Rushing the fill into the chorus.",
 "RSL Debut")

add(73,"Full","Exam piece: the chorus",
 ["Choruses are usually louder, often on the ride or with crashes on 1.",
  "The change from verse to chorus is where most mistakes happen. Practise the join.",
  "Raise your stick height for the chorus, don't speed up."],
 ("What often changes at the chorus?","It's louder; ride or crashes."),
 "Learn the chorus",
 ["Work out the chorus groove and write it down.",
  "Practise just the last bar of the verse + first 2 bars of the chorus, 10 times.",
  "Play intro + verse + chorus with the track.",
  "Record it."],
 "Three sections back to back with the track.",
 "Forgetting the crash at the start of the chorus.",
 "RSL Debut")

add(74,"Light","Exam piece: the ending",
 ["Endings are often a held crash or a few hits with the band. Count the bars carefully.",
  "Watch for 'stops': bars where the band goes silent and you must keep counting.",
  "Light day: finish the piece, then just play it through."],
 ("How do you avoid an early ending?","Count the bars of the last section."),
 "Whole piece (review day)",
 ["Work out the ending by ear.",
  "Play the whole piece with the track.",
  "Record it. 60 minutes max."],
 "Whole piece with 1 stop or fewer.",
 "Ending too early or too late. Count the bars.",
 "RSL Debut")

add(75,"Full","Grade 1 technical: sixteenths",
 ["RSL Grade 1 technical exercises: singles and doubles in sixteenths (alternating bars) and paradiddles in sixteenths.",
  "All are played at 70 BPM, to a click.",
  "You've learned each one already. Today you put them together as the exam asks.",
  "Smooth changes matter as much as the patterns."],
 ("What tempo does Grade 1 technical need?","70 BPM."),
 "Technical drills",
 ["Warm up with singles in eighths at 70.",
  "Singles/doubles alternating bars in sixteenths at 65, then 70 (see notation). 20 bars.",
  "Paradiddles in sixteenths at 65, then 70. 20 reps.",
  "Run all three back to back once."],
 "All three at 70.",
 "Tension creeping in at 70. Go back to 65 for a few minutes.",
 "RSL Grade 1 syllabus")

add(76,"Full","Grade 1 technical: even hands",
 ["Uneven hands show up most in fast sixteenths.",
  "Coach C-8 Stroke Balance shows whether your left and right are equally loud.",
  "The fix is extra slow practice on the weaker hand."],
 ("Which Coach mode checks left vs right?","C-8 Stroke Balance."),
 "Even hands",
 ["Coach C-8 on singles in sixteenths at 70. Note which hand is weaker.",
  "Weaker hand alone: 20 full strokes, then 20 eighth-note strokes at 60.",
  "Repeat yesterday's technical drills at 70.",
  "Try 75."],
 "C-8 shows even hands; all drills solid at 70.",
 "Only practising with your strong hand.",
 "Roland TD-1 manual (Coach)")

add(77,"Test","TEST 11",
 ["Quiz, answer aloud:",
  "1) Grade 1 technical tempo? 2) Paradiddle sticking? 3) What does C-8 check?",
  "4) How do you find a song's tempo? 5) What goes in a song map?"],
 ("What does Coach C-8 check?","Left vs right hand balance."),
 "Play test (record it)",
 ["Grade 1 technical items at 70.",
  "Exam piece with the track.",
  "Record both.",
  "Self-mark: pass or not for each."],
 "All items pass.",
 "Rushing under test pressure. Breathe out and count.",
 "RSL Grade 1")

add(78,"Full","Musicianship questions",
 ["Exams ask short questions about the music. Practise answering aloud:",
  "Name each drum from its place on the staff. Name each note value and how long it lasts.",
  "What is a rest? What does 4/4 mean?",
  "Name two drum brands (an RSL Grade 1 question), e.g. Roland and Pearl."],
 ("How many beats does a half note last?","2."),
 "Answer aloud, then play",
 ["Answer the questions above aloud without looking.",
  "Point at each line and space on the staff and name its drum.",
  "Rhythms 1–10 back to back at 90, 4 bars each (Rhythm 2 shown).",
  "Play them once more with the ride instead of the hi-hat."],
 "All answers right; Rhythms 1–10 at 90.",
 "Skipping the 'easy' questions.",
 "RSL musicianship section")

add(79,"Full","Song 4: your choice",
 ["Choose a song you love within the Trinity Initial limits: 60–130 BPM, mostly quarter and eighth notes.",
  "Check the tempo first with tap tempo. Too fast? Pick another.",
  "Map it: sections and bar counts."],
 ("What tempo range is allowed?","60–130 BPM."),
 "Map and learn the groove",
 ["Find the tempo with tap tempo.",
  "Write the song map.",
  "Learn the main groove with the click, then with the track."],
 "Main groove with the track for a full verse and chorus.",
 "Choosing a song that's too fast.",
 "Trinity Rock & Pop Initial")

add(80,"Full","Song 4: fills and changes",
 ["Find each fill and what happens at each section change.",
  "If a fill is too hard, swap in one you know that fits the same space.",
  "Practise the joins: last bar of one section + first 2 bars of the next."],
 ("Where do fills usually go?","At the end of a section."),
 "Fills and changes",
 ["Work out each fill, or choose your own (examples in the notation).",
  "Practise each join 10 times.",
  "Play section to section with the track."],
 "All sections joined with the track.",
 "Copying fills that are too fast. Simplify them.",
 "Trinity Rock & Pop Initial")

add(81,"Light","Song 4: run-through",
 ["Run the whole song and record it.",
  "When you watch it back, check: steady tempo, clean changes, crashes on 1.",
  "Light day: no new material."],
 ("What do you check when you watch it back?","Steady tempo, clean changes, crashes on 1."),
 "Run-through (review day)",
 ["Play Song 4 end to end twice.",
  "Record the second time.",
  "Watch it back and note one fix. 60 minutes max."],
 "Whole song with 1 stop or fewer.",
 "Watching only your hands in the video. Listen to the timing too.",
 "Trinity Rock & Pop Initial")

add(82,"Full","Speed ladder: beats",
 ["A speed ladder raises the tempo in small steps: +5 BPM, only after a clean pass.",
  "Faster playing needs lower sticks and a looser grip, not more effort.",
  "Stop when you fail twice at the same tempo. That's today's top speed."],
 ("When can you go faster?","After a clean pass."),
 "Money beat to 100",
 ["Rhythm 1 (see notation) at your best logged tempo.",
  "20 clean bars, then +5 BPM. Repeat.",
  "Stop when you fail twice; log the tempo.",
  "Finish with 2 minutes at 10 BPM below your top speed."],
 "Rhythm 1 at 100 BPM.",
 "Jumping 10+ BPM at once.",
 "Drumeo ('How to play drums': 60→65→70 method)")

add(83,"Full","Speed ladder: fills",
 ["Fills often fall apart first at higher tempos.",
  "Keep the stick heights low and the arms close to the pads.",
  "Same rule: +5 BPM only after a clean pass."],
 ("What do you lower to play faster?","Stick height."),
 "Fills to 90",
 ["Eighth-note tom fill phrase (see notation): +5 BPM per clean pass, up to 90.",
  "Sixteenth fill phrase: +5 BPM per pass, up to 80.",
  "Log your top tempo for each."],
 "Eighth fill at 90; sixteenth fill at 80.",
 "Tensing up as the tempo rises.",
 "Drumeo")

add(84,"Test","TEST 12",
 ["Quiz, answer aloud:",
  "1) The speed-ladder rule? 2) What do you lower to play faster? 3) Name all the note values.",
  "4) Name a song's sections. 5) What does a mock exam include?"],
 ("What's the speed-ladder rule?","+5 BPM only after a clean pass."),
 "Play test (record it)",
 ["Rhythms 1–10 at 100.",
  "Eighth-note fill phrase at 90.",
  "Record it."],
 "Every item at target.",
 "Skipping the warm-up on test days.",
 "RSL")

add(85,"Test","Mock RSL Debut exam",
 ["RSL Debut has: 3 pieces (60% of marks), technical exercises (15%), sight-reading 4 bars at 80 (10%), ear tests (10%), musicianship questions (5%).",
  "Pieces are marked out of 20; 12 or more is a pass.",
  "Run it like the real thing: no restarts."],
 ("What % are the pieces worth?","60%."),
 "Record the whole mock exam",
 ["Technical: singles, doubles, paradiddles in eighths at 70 (see notation), plus a groove-and-fill.",
  "Sight-read a new 4-bar line at 80 with 90 seconds to prepare.",
  "Ear: copy a 2-bar groove and a 1-bar fill.",
  "Play 3 pieces: your exam piece, Song 1 and Song 3."],
 "Self-mark: 12/20 or more on each piece.",
 "Restarting after mistakes. In exams you keep going.",
 "RSL Debut syllabus (2024)")

add(86,"Full","Fix weak spots",
 ["Watch your mock exam video.",
  "List the 3 weakest items, and any lesson you ticked 'too hard' in your feedback boxes.",
  "Fix them slowly: speed comes after accuracy."],
 ("What do you fix first?","The weakest item."),
 "Targeted practice",
 ["Each weak item: drop the tempo by 10 BPM.",
  "Get 20 clean reps, then go back up in 5 BPM steps.",
  "Redo any lesson you failed earlier.",
  "Record the fixed items."],
 "Each weak item re-passed at its target tempo.",
 "Practising what you already do well.",
 "Stick Control (Stone); Hal Leonard practice rules")

add(87,"Test","Mock Trinity Initial exam",
 ["Trinity Initial: 3 songs (80 marks; one is a 'technical focus' song) + session skills (20 marks): improvising or playback.",
  "The pass mark is 60 out of 100.",
  "Trinity allows electronic kits."],
 ("What's the pass mark?","60 out of 100."),
 "Record the mock",
 ["Play 3 songs: Songs 1, 3 and 4.",
  "Session skill: improvise 4 bars at 75 (see the example idea), or copy a groove after hearing it twice.",
  "Record everything.",
  "Self-mark each song out of 25–30."],
 "60+ by self-marking.",
 "Rushing the improvisation. Keep it simple.",
 "Trinity Rock & Pop Initial syllabus")

add(88,"Full","Fix, part 2",
 ["Same method as Day 86, using the Trinity mock.",
  "Focus on whichever song scored lowest.",
  "Check the joins between sections first: that's where most stops happen."],
 ("What do you fix first?","The weakest item."),
 "Targeted practice",
 ["Lowest-scoring song: practise each join 10 times.",
  "Then the whole song with the track.",
  "Weak technical items: 10 BPM slower, 20 reps, then back up."],
 "Lowest song played with 1 stop or fewer.",
 "Only playing the whole song. Fix the joins first.",
 "Hal Leonard practice rules")

add(89,"Full","Endurance",
 ["Real gigs and exams need you relaxed for a long time.",
  "Breathe out steadily; drop your shoulders between songs.",
  "Stop at the first sign of tension or pain."],
 ("What do you do at the first sign of tension?","Stop, shake out, restart slower."),
 "30-minute set",
 ["Warm up properly.",
  "Play all your songs back to back for 30 minutes (Rhythm 1 to fill any gaps).",
  "Rest only 1 minute between songs.",
  "Note any point where you tensed up."],
 "30 minutes, no pain or tension.",
 "Holding your breath during fills.",
 "Stick Control (Stone); HSS musicians' guidance")

add(90,"Test","Final performance",
 ["Watch your Day 7 video, then play today. Note 3 things that improved.",
  "Look at your feedback boxes: which topics were often 'too hard'? Start there next.",
  "Next 90 days: RSL Grade 1 or Drumeo Level 3."],
 ("What comes next?","RSL Grade 1 or Drumeo Level 3."),
 "Record your final set",
 ["Warm up.",
  "Play 3 songs end to end with the tracks.",
  "Record it and compare with Day 7.",
  "Write your plan for the next 90 days."],
 "3 songs with 1 stop or fewer each.",
 "Judging yourself on one mistake. Look at the whole 90 days.",
 "RSL; Drumeo Method")

L.sort(key=lambda c:c["day"])
# carry over 65, 67 from lessons5 (already full depth)
from lessons5 import L as L5
have={c["day"] for c in L}
for c in L5:
    if c["day"] not in have and c["day"]>60: L.append(c)
L.sort(key=lambda c:c["day"])
assert [c["day"] for c in L]==list(range(1,91)), [c["day"] for c in L]

# ---- consistency fixes found by validate.py
EXTRA={
14:dict(learn=["Quiz, answer aloud:","1) What is an eighth note? 2) Count one bar of eighths aloud. 3) What does a fill do?","4) Where does the crash land after a fill? 5) What's the sticking for doubles?"]),
21:dict(learn=["Quiz, answer aloud:","1) Name the four strokes. 2) What does > mean? 3) What is syncopation?","4) Heel up vs heel down: what's the difference? 5) When do drummers play the ride?"]),
23:dict(play=["Pick a song you know well. Listen and write down each section and how many bars it lasts (count 1 2 3 4 per bar).",
  "Learn Rhythm 7 (kick on 1, + of 1, 3 and + of 3) one limb at a time (see notation).","Play Rhythm 7 at 60 for 8 bars, then 65."]),
25:dict(learn=["Before playing anything new: 1) check the time signature, 2) count it aloud, 3) clap it, 4) play it.",
  "In exams you get about 90 seconds to prepare 4 bars, so practise the routine against a timer.",
  "Rests count as much as notes: say the rest's count out loud, just don't hit."]),
26:dict(play=["Say 'pa-ra-did-dle' while playing slowly with no click, 10 reps.","Paradiddles in eighths at 60 (see notation), 20 repetitions without stopping.",
  "Add the accent on the first note of each group: down stroke for the accent, taps for the rest.","If clean, 65."]),
27:dict(learn=["Ear training: working out a beat by listening, without sheet music.","Listen for the snare first (usually 2 and 4), then the kick, then what the cymbal is doing.",
  "Tap the beat on your leg while you listen so you always know where 1 is."]),
30:dict(learn=["Same beat, double the notes. Eighths: 2 per beat. Sixteenths: 4 per beat.","The beat doesn't get faster; you just fit more notes into it.",
  "Switching between them trains you to hold the tempo steady while your hands change speed."]),
61:dict(learn=["Add kick on 1 and 3 and snare on 2 and 4 under the shuffled hi-hat.","The swing comes from the hi-hat; kick and snare land on the main beats.",
  "Count '1 . let 2 . let' while you play so the hi-hat stays shuffled."],
  play=["Hi-hat shuffle alone at 60, 4 bars.","Add snare on 2 and 4, 4 bars.","Add kick on 1 and 3 (see notation). 2 minutes at 60, then 70."]),
79:dict(play=["Find the tempo with tap tempo (hold Select, hit a pad in time with the song).","Write the song map: each section and its bar count.",
  "Learn the main groove with the click, 20 BPM slower than the song.","Play it with the track for a verse and chorus."]),
83:dict(play=["Eighth-note tom fill phrase (see notation): start at your logged best, +5 BPM per clean pass, up to 90.",
  "Sixteenth fill phrase: same method, up to 80.","Stop at 2 fails in a row; log your top tempo for each.","Finish with each fill 10 BPM below your top speed, 4 times."]),
84:dict(play=["Warm up properly.","Rhythms 1–10 at 100, 4 bars each.","Eighth-note fill phrase at 90, 4 times.","Record it and compare with your Day 56 video."]),
86:dict(learn=["Watch your mock exam video from start to finish before practising anything.","List the 3 weakest items, and any lesson you ticked 'too hard' in your feedback boxes.",
  "Fix them slowly: accuracy first, then speed. A clean slow version is the goal before tempo."]),
88:dict(play=["Lowest-scoring song: find the 2 joins between sections where you stopped.","Practise each join 10 times (last bar of one section + first 2 bars of the next).",
  "Then the whole song with the track.","Weak technical items: 10 BPM slower, 20 reps, then back up."]),
}
for c in L:
    if c["day"] in EXTRA: c.update(EXTRA[c["day"]])

# ---- depth top-up so days 61-90 match days 1-60
ADD={  # day: (extra learn lines, extra play lines)
61:(["If the beat starts to sound straight, stop, play the hi-hat shuffle alone for 4 bars, then add the drums back."],
    ["Finish by switching 4 bars straight Rhythm 1, 4 bars shuffle, to feel the difference."]),
66:(["Flams take more time than single notes, so start slower than your normal fill tempo."],
    ["Then try two flams per drum (eighth notes) at 50."]),
67:(["A good test: a listener should be able to tell verse from chorus with their eyes closed."],
    ["Then play just the verse-to-chorus change 10 times, jumping from soft to loud on the 1."]),
69:(["Start with fills you know well; copying is easier when you recognise the pattern."],
    ["Write each copied fill down in notation after you've played it."]),
72:(["If the verse has small variations (an extra kick, an open hi-hat), learn the plain version first, then add them."],
    ["Practise the last bar of the intro into the first bar of the verse 10 times."]),
73:(["If you can't hear the cymbal clearly in the recording, use the ride: it rarely sounds wrong in a chorus."],
    ["Play just the chorus 4 times in a row with the track."]),
74:(["After the ending, keep your sticks still: an exam piece ends when the sound stops."],
    ["Play just the last section into the ending 4 times before the full run."]),
75:(["If one exercise is much weaker, spend twice as long on it."],
    ["Log your top clean tempo for each exercise."]),
76:(["Most right-handed beginners have a weaker left hand. That's normal.",
     "Extra practice on the weaker hand alone is the quickest fix."],
    ["Run Coach C-8 again at the end and compare with your first result."]),
79:(["Avoid songs with lots of fast sixteenth-note fills for now; you can simplify them, but it's easier to pick a song that fits."],[]),
80:(["Simplifying is normal: professionals play simpler fills when they cover songs live."],
    ["Record the whole song and note any join that still breaks."]),
81:(["Then watch for posture: shoulders down, back straight, no leaning to reach the pads."],
    ["Pick the one join that went worst and play it 10 times after the run-through."]),
82:(["Log the top tempo each time; over the weeks you'll see it rise."],[]),
83:(["The crash after a fast fill is often late. Aim to land it exactly with the click."],[]),
86:(["If an item is still failing after 20 slow reps, break it into smaller pieces: just the hands, just the feet, then together."],[]),
88:(["Recording the fixed version helps you trust it in the next run-through."],
    ["Record the whole lowest-scoring song once more at the end."]),
89:(["Shake out your hands and roll your shoulders in the 1-minute rests."],
    ["After the set, play 2 minutes of slow full strokes to cool down."]),
}
for c in L:
    if c["day"] in ADD:
        a,b=ADD[c["day"]]; c["learn"]=c["learn"]+a; c["play"]=c["play"]+b

# Notation symbols taught just in time (30 Nov 2026): every mark in the Guide's notation key is
# introduced in a lesson on (or before) the first day it appears in that day's notation.
# (day, insert-at index in learn[], text). Positions match nota2.POS.
NOTATION = [
    (5, 3, "Letters under the notes are the sticking: R = right hand (blue), L = left hand (orange)."),
    (9, 5, "On the sheet, the hi-hat foot is an x below the bottom line of the staff."),
    (10, 3, "On the sheet, the crash is an x on a short extra line above the staff, higher than the hi-hat x."),
    (11, 3, "On the staff, the toms sit around the snare: Tom 1 in the top space, Tom 2 on the 4th line up, and the floor tom in the 2nd space (below the snare)."),
    (20, 1, "On the sheet, the ride is an x on the top line; the hi-hat x sits just above it."),
]
for c in L:
    for d, i, t in NOTATION:
        if c["day"] == d and t not in c["learn"]:
            c["learn"].insert(i, t)
