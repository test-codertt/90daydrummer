// Drum 90: Guide tab content. Text comes from the lessons PDF intro and the Starter Worksheets.
// `vis` entries name an SVG from content/vis; the app looks up its caption and audio in lessons.json.

export const GUIDE = [
  {
    id: 'read', title: 'How to read the bars', sub: 'The notation key in one page',
    body: [
      ['p', 'Drum notation is a timeline. Time runs left to right. Height on the 5 lines tells you which drum or cymbal to hit. One box between the bar lines is one bar (4 beats). You play it, then loop it.'],
      ['vis', 'vis/v019.svg', 'Worked example: Rhythm 1. Tap to hear it.'],
      ['list', [
        'x above the lines = hi-hat (right hand).',
        'x on the top line = ride. x on a short extra line above the staff = crash.',
        'Dot in the middle (3rd space) = snare (left hand).',
        'Toms sit around the snare: Tom 1 in the top space, Tom 2 on the 4th line, floor tom in the 2nd space.',
        'Dot at the bottom = kick (right foot).',
        'x below the lines = hi-hat foot (left foot).',
        'A line joining notes (a beam) = eighth notes: two per beat, evenly spaced.',
        'Numbers under the notes are what you say out loud. "+" is said "and".',
        'Blue R = right hand, orange L = left hand.',
        'o above = open hi-hat. > above = accent (louder). (Brackets) = ghost note (very soft). Small note before = flam.',
        'Squiggle or small flag on the middle line = rest (silence).',
        'Two dots + thick line at the end = repeat the bar, without stopping.',
      ]],
      ['h', 'The same bar as a grid'],
      ['p', 'Read straight down: notes in the same column are hit at the same time.'],
      ['grid', { count: ['1', '+', '2', '+', '3', '+', '4', '+'], rows: [['Hi-hat', [0, 1, 2, 3, 4, 5, 6, 7], 'H'], ['Snare', [2, 6], 'S'], ['Kick', [0, 4], 'K']] }],
      ['h', 'The idea in four lines'],
      ['list', [
        'Beat = the steady pulse (your metronome click). 4/4 means 4 beats in every bar.',
        "Eighth notes split each beat in two: '1 +'. Almost all rock and pop sits on this pattern.",
        'Hat is the clock, snare on 2 and 4 is the backbeat, kick anchors the low end.',
        'A gap means do not hit.',
      ]],
    ],
  },
  {
    id: 'count', title: 'Counting chart', sub: 'Say it before you play it',
    body: [
      ['p', 'Count out loud. If you can\'t say it, you can\'t play it. Keep the metronome at 60 BPM and say every syllable evenly. The bold number is the beat.'],
      ['count', [
        ['Quarter notes', 1, 'One per beat'],
        ['Eighth notes', 2, 'Two per beat: "1 and"'],
        ['Triplets', 3, 'Three per beat: "1 trip let"'],
        ['Sixteenth notes', 4, 'Four per beat: "1 e and a"'],
      ]],
      ['vis', 'vis/v051.svg', 'Sixteenths, four per beat'],
      ['vis', 'vis/v078.svg', 'Triplets, three per beat'],
    ],
  },
  {
    id: 'sticking', title: 'Sticking', sub: 'R and L patterns for your hands',
    body: [
      ['p', 'R = right hand, L = left hand. Play on the snare or a pad, start at 60 BPM, 2 minutes. Go up 5 BPM only after a clean run.'],
      ['sticks', [['Singles', 'R L R L R L R L'], ['Doubles', 'R R L L R R L L'], ['Paradiddle', 'R L R R L R L L']]],
      ['vis', 'vis/v030.svg', 'Singles'],
      ['vis', 'vis/v028.svg', 'Doubles'],
      ['vis', 'vis/v049.svg', 'Single paradiddle (accent the first note)'],
      ['h', 'How to learn any one-bar pattern'],
      ['steps', [
        'Count it out loud: 1 + 2 + 3 + 4 +',
        'Hi-hat only, eighth notes, closed hat.',
        'Add the kick (bottom). Loop 4 bars.',
        'Add the snare. Loop 4 bars, then 3 times in a row.',
        'Raise the metronome by 5 BPM. Repeat.',
      ]],
    ],
  },
  {
    id: 'rhythms', title: 'Rhythms 1–10', sub: 'Your ten core beats, playable',
    body: [
      ['p', 'Eighth-note hi-hat on top. Kick and snare change. Repeat each bar until it is boring, then speed up. Rhythms 4 and 10: open the hat on the last +, close it on 1.'],
      ['rhythms'],
    ],
  },
  {
    id: 'rules', title: 'Rules', sub: 'Tempo, passing, safety, feedback',
    body: [
      ['h', 'Every lesson'],
      ['list', [
        'Start every new exercise at 60 BPM. Go up 5 BPM only after a pass.',
        'Pass (unless the lesson says otherwise): 20 times or 2 minutes without stopping, counting aloud, in time with the click.',
        "Count out loud. If you can't say it, you can't play it.",
        'Stop at the first sign of tension or pain. Shake out, restart slower. Sharp or lasting pain: rest a full day.',
        'Not passed? Repeat it the next day, at most twice, then move on and come back to it on Day 86.',
      ]],
      ['h', 'After every lesson: How did it go?'],
      ['list', [
        'Too easy: go up 5 BPM, or start the next day\'s lesson early.',
        'Just right: carry on to the next day.',
        'Too hard: repeat it tomorrow 10 BPM slower (at most twice), then move on and revisit on Day 86.',
        'Needed more instructions: note which part, reread "How to read the bars", and watch a free video on that topic.',
        'Needed more time: split it across two days; keep the 5-minute breaks. Same box 3 days in a row? Use the 30-minute day.',
      ]],
      ['h', 'Ears'],
      ['p', 'Keep headphones at a moderate volume. Long loud sessions damage hearing permanently.'],
    ],
  },
  {
    id: 'day', title: 'How a day runs', sub: 'Blocks, breaks and the 30-minute day',
    body: [
      ['p', 'Two hours from Week 5. Weeks 1–4 are shorter: up to 60, 75, 90 and 105 minutes. Light review days are 60 minutes; test days are 45 minutes and you record yourself.'],
      ['blocks'],
      ['p', 'You can stop after any block and pick up later: the app remembers where you were. Take a 5-minute break every 25–30 minutes.'],
      ['h', 'Only 30 minutes?'],
      ['p', 'Theory 10 + warm-up 5 + practical 15, then the quick check-in. Turn it on from your course screen.'],
      ['h', 'What you need'],
      ['list', [
        'Your kit and a pair of 5A sticks.',
        'Headphones.',
        'Your phone, to record yourself and to play songs (a cable to play them through the kit, if it has an input).',
      ]],
    ],
  },
  {
    id: 'sources', title: 'Sources', sub: 'Where the lessons come from',
    body: [
      ['p', "Lesson order and steps follow Drumeo Method Levels 1–3 and its 'How to teach a beginner' series, Hal Leonard Drumset Method Book 1, Stick Control (George Lawrence Stone), the Roland TD-1 manual, and the RSL and Trinity beginner drum exams. Each lesson lists its own sources at the bottom. Anything marked 'check' (such as song tempos) is unverified: check it yourself."],
      ['p', 'Songs are named only: no transcriptions or lyrics are included.'],
      ['sources'],
      ['h', 'Printable versions'],
      ['links', [['docs/Drum_90_Lessons.pdf', 'All 90 lessons (PDF)'], ['docs/Drum_Starter_Worksheets.pdf', 'Starter worksheets (PDF)']]],
    ],
  },
];

// 5-minute setup / grip / safety refresher for anyone who skips Days 1-2.
export const REFRESHER = [
  { title: 'Setup', vis: 'vis/v002.svg', lines: [
    'Throne (the drummer\'s stool): hips slightly higher than knees, ankles just in front of knees.',
    'Kick pedal where your right foot lands naturally; hi-hat pedal where your left foot rests.',
    'Snare a few inches above knee level, flat. With sticks on it, forearms about level with the floor.',
    'Reach every pad without leaning.',
  ] },
  { title: 'Grip', vis: 'vis/v003.svg', lines: [
    'Hold the stick about 1/3 up from the butt end (10–12 cm): pinch it with thumb and index finger (the fulcrum).',
    'Back three fingers rest lightly. No squeezing. Palms turned about 45°, same grip in both hands.',
    'Drop test: let the tip fall on the pad. It should bounce 3+ times.',
  ] },
  { title: 'Safety', vis: null, lines: [
    'Stop at the first sign of tension or pain. Shake out, restart slower.',
    'Take a 5-minute break every 25–30 minutes.',
    'Keep headphone volume moderate. Turn the volume down before switching on.',
  ] },
];
