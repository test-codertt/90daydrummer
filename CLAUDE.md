# Drum 90: beginner drum course + practice app

Project brief for Claude Code. Read this first in every session.

## What this is
A 90-day course that takes a complete beginner (never played an instrument) to roughly RSL Rockschool Debut / Trinity Initial drum level, plus a daily practice app that delivers it. Built for Tim (Roland TD-1 e-kit, up to 2 h/day), to be shared publicly with people who don't use Claude.

## Status (28 Nov 2026)
- DONE: 90 lessons written, validated and laid out (`docs/Drum_90_Lessons.pdf`); starter worksheets (`docs/Drum_Starter_Worksheets.pdf`); lesson data (`content/lessons.json`); phone-size notation/diagram SVGs (`content/vis/`); generator scripts (`source/`).
- LIVE (29 Nov 2026): repo https://github.com/test-codertt/90daydrummer (public, `main`), GitHub Pages at https://test-codertt.github.io/90daydrummer/ . The PWA (all screens, placement quiz, audio, local save, export/import, offline), 30 unit tests, e2e/screenshot script: 158/158 checks pass against the live site (light/dark, 390/1280, offline).
- ALSO LIVE on Vercel (30 Nov 2026, Tim's request): https://90daydrummer.vercel.app (project `90daydrummer`, Hobby team, auto-deploys every push to `main`). Vercel is now THE link to share; GitHub Pages is a second copy to switch off later (different address = separate on-device progress).
- SYNC ON (30 Nov 2026, Tim pulled v2 forward; Supabase project tnjduoxybuegjkpigrxk, table + grant applied, Google provider on): sign in with Google only (Tim: no email fallback; people without Google don't need the app), then progress merges across devices via Supabase. Code: `app/sync.js` (plain fetch, no library), `app/config.js` (URL + publishable key; empty = sync off), `mergeStates` in `app/logic.js`, `supabase/migrations/…_progress.sql` (table + RLS + delete-my-account), `privacy.html`. Tested: 36 unit tests, `tools/sync-e2e.mjs` 32/32 against a fake Supabase with two devices.
- To switch sync on: Tim sends Supabase Project URL + publishable key; run the migration (Supabase GitHub integration may apply it on push: check, else paste into SQL editor); Tim sets up the Google OAuth client and enables the Google provider, Site URL/redirect URLs = the Vercel address Then put the keys in `app/config.js`, rebuild sw, test against the real project.
- PLAY ALONG (8 Dec 2026, Tim; optional, works with acoustic and electronic kits, no USB/MIDI): "Play along" button next to each "Hear it" → `#/along/vNNN`. The phone mic hears each hit, names the drum and marks it on lanes (on time ≤35 ms / early / late ≤ window / wrong drum / missed / extra), with clean-bar counts and a rushing/dragging tip. First use asks to "Teach the app your kit" (`#/ear`): 2 s quiet room → learns the app's click → 5 hits of each of 8 drums (auto-advance, any can be skipped) → snare on 8 clicks (= this phone's delay; skippable). Learned kit lives in localStorage `drum90.ear.v1` on that device only (not synced). Settings → Play along: set up again / forget. Code: `app/listen-dsp.js` (pure: onset detection, dB band-profile matching incl. two drums at once, Scorer), `app/listen.js` (mic + AudioWorklet `app/mic-worklet.js`), `app/along.js` (screens). Tests: `tests/listen.test.mjs` (synthetic drums from `tests/synth-drums.mjs`), `tools/along-e2e.mjs` (Chromium fake mic). Name: Tim suggested "Coach live together"; built as "Play along" (Tim to confirm). NOT yet tested on a real kit or iPhone: accuracy, iOS mic in the installed app, and whether iPhone keeps the click on the loudspeaker while the mic is on are all unverified until Tim's trial. Known limits: ghost notes right after accents, snare + hi-hat together, toms vs each other, hi-hat foot (not scored).
- Now: build order step 5, Tim's one-week phone trial (now also: try Play along on the real kit). Then 3-5 beta testers.
- Waiting on Tim: review of `content/kit_general.json` (general-kit wording is a draft); confirm the "Interpretations" below; content licence choice.
- Cloud sessions: the "90daydrummer" environment allows test-codertt.github.io so the e2e script can run against the live site.
- After ANY change to app/ or content/: run `node tools/build-sw.mjs` or installed copies won't update.
- An earlier 6-screen design mock-up exists as a Claude design canvas (Drum Tracker, v2). It predates the feedback box, lesson visuals and inline definitions; use it only for look and screen list.

## Working rules from Tim (apply to every session)
- Read and follow `docs/tim-preferences.md` (Tim's design, layout, content and working preferences from this build).
- Only give steps, settings or click-paths for outside services (Supabase, Google Cloud, Vercel, GitHub, etc.) after verifying they are current: check the service's live docs or test it. If it can't be verified, say "unverified" plainly and how to confirm; never present it as fact. (30 Nov 2026: Supabase email templates turned out to be locked without custom SMTP; the earlier instruction was wrong.)
- Never suggest email-link (magic link) sign-in. Default to Google sign-in only, unless Tim asks for something else.

## Decisions already made (don't reopen without Tim)
- **Platform:** progressive web app (PWA), static files, in a public GitHub repo, hosted free on Vercel (GitHub Pages copy to retire). Installs to phone and desktop home screen; works offline. No app store. No Claude account needed to use it.
- **Saving:** progress saved on the device (localStorage). Optional Google account syncs it across devices via Supabase. Sync runs automatically (2.5 s after each change, on opening/returning to the app, on reconnecting), so there is no Sync now button. Settings: Sync across devices, then Sign out + Delete my account, at the very bottom; no PDF/privacy links in Settings (PDFs live in Guide → Sources; Privacy sits by the sign-in). The app must keep working fully without an account. Privacy policy: `privacy.html` (contact = GitHub issues; Tim may want his own contact address).
- **Later options only:** Capacitor for app stores; native/Expo only if MIDI scoring on iPhone is wanted (Web MIDI works on desktop Chrome/Edge, not iPhone Safari: check).
- **Metronome:** default is the kit's own metronome; app shows the BPM to set, with − / + (5 BPM steps, 30–200, saved per exercise via `setTempo`; pass/too-hard rules continue from the chosen tempo). App also plays each bar (tap to hear) with synthesized drum sounds via Web Audio.
- **Kit-agnostic:** add a "your kit" setting. TD-1 users see Coach-mode and button steps; others get general steps.
- **No placement quiz** (removed 30 Nov 2026 by Tim: it only picked a start day). Everyone starts at Day 1 after choosing their kit. Any lesson ahead of Today offers "Start the course from Day N" (`skipTo`): earlier untouched days become "skipped" (never deleted, always openable). Skipping past Day 2 without having done Days 1-2 gives the 5-minute setup/grip/safety refresher once. Two "too hard" ticks in the first week after a skip → suggest moving back a stage.
- **No Export/Import and no backup nudges** (Tim, 30 Nov 2026: if people don't sign in, they don't need a backup). Settings simply offers "Sign in with Google to sync your progress across devices".

## App screens (minimal, uncluttered: 3 tabs, Course · Lesson · Guide)
- **Middle tab "Lesson" (play icon):** holds the lesson you were last in (else today's lesson), reopening at its saved block, so you can hop between lesson and course.
- **Course (home; Today and Plan merged 30 Nov 2026 at Tim's request):** today's lesson card first (Day N, Learn + Play titles, Start / Continue, "Only 30 minutes?", days/tests passed), then the Plan below. `#/today` and `#/plan` both open it.
- **Lesson (30 Nov 2026 redesign, Tim):** two stages, **Theory → Practical**, each a row of slides with ‹ › arrows + page number fixed above the tab bar (swipe works too) and a lesson progress bar at the top. Theory: Today's plan (that day's real stages + minutes, goal) → headed sections (title + "You'll be able to…" outcome + points + visuals) → Quick check. Practical: Warm-up (from Day 3) → headed sections (notation players, − / + tempo) → Finish (pass test, common mistake, sources) → "Finish lesson" opens the **check-in as a pop-up** (3 rows → Passed / Not yet). Slide position saved per stage (`setSlide`). Theory always comes before any warm-up.
- **Sections** live in `content/sections.json`: all 90 days authored (30 Nov 2026), 2–4 sections per stage, each with a title + "You'll be able to…" outcome; steps/visual indexes into lessons.json, every step and visual used exactly once (unit test). Wording only restates the lesson. If a lesson's steps change in `source/`, update its sections too.
- **Drawn diagrams hidden** (Tim, 30 Nov 2026) until proper images arrive: `SHOW_DIAGRAMS` in `app/main.js` and `source/make_cards2.py` (false = only music notation shows). Image prompts: `docs/image-prompts.md`; Canva media for 1–4: MAHcWhTK_JQ, MAHcWvuvOwg, MAHcWraXY-M, MAHcWlU7G8w (low-res previews only reachable from here).
- **Lessons PDF** (`docs/Drum_90_Lessons.pdf`, `source/make_cards2.py`) mirrors the app: plan line, THEORY sections, Check, PRACTICAL (warm-up from Day 3, sections), Pass, Common mistake, Check-in box. Long cards continue on the next page ("DAY N (continued)"); 99 pages. `make_cards2.py` reads `content/sections.json`.
- **Plan (on the Course screen):** magnifying glass in the top bar opens a search box (× closes and clears; all 90 lessons; heading matches first, `searchLessons`) + 3 month cards (theme, x/28 passed, progress bar; "This month" badge) → tap = `#/plan/N` with that month's collapsible week cards (back gesture returns) (theme from `WEEK_THEMES`, progress pads, x/7 passed; current week open) → a row per day with its Learn + Play headings and status. Plus lessons marked too hard, best tempos. Tap any day to open it.
- **Guide:** how to read the bars, counting chart, sticking, Rhythms 1–10 (playable), rules, how a day runs, sources.

## Lesson rules the app must implement
- Start every new exercise at 60 BPM; +5 BPM only after a pass.
- Pass (default): 20 reps or 2 minutes without stopping, counting aloud, on the click.
- "Not yet": repeat next day, max 2 repeats, then move on and flag for Day 86 (weak-spot day).
- Feedback rules: Too easy → +5 BPM or start next day early. Too hard → repeat 10 BPM slower (max twice). Needed more instructions → note the step, point to Guide. Needed more time → split across two days; same box 3 days running → suggest the 30-minute day.
- Day types: Full (Weeks 1–4 capped at 60/75/90/105 min, then 120), Light (60 min, review), Test (45 min, record).

## Data (`content/lessons.json`)
`{lessons:[{day,type,learn_title,learn[],check[q,a],play_title,play[],pass_,mistake,src,vis:{learn[],play[]}}], rhythms:[...]}`.
Each vis item: `{cap,kind:'bar'|'read'|'diag',src:'vis/vNNN.svg',aspect,audio?}`. `audio` for bars = `{sub,hits:{hh,ride,crash,sn,t1,t2,ft,kick,hf:[steps]},accent,ghost,flam,open,crash_next}` (steps = 4*sub per bar); for reading lines = `{beats:[...],length}`.
Definitions are already inlined in brackets at first mention. SVGs are white-background, black ink, sized for ~360–700px width.

## Content generator (`source/`)
Python 3 + matplotlib. `lessons1/2/3/5/6a/6b.py` build the lesson list (6b is final). `vis.py` = visuals per day; `nota2.py` = notation renderer; `diagrams.py` = setup/grip/stroke diagrams; `glossary.py` = inline definitions; `validate.py` = consistency check (must print `FAILS: []`); `make_cards2.py` = lessons PDF; `build_assets.py` = app JSON + SVGs (writes into `content/`). Paths are now repo-relative. Crash label in `nota2.py` was wrapped to 3 lines (was clipped). The lessons PDF was rebuilt on 30 Nov 2026 (sections layout); the Starter Worksheets PDF still says +4 BPM.

## Quality bar (Tim's standard)
- Assume zero prior knowledge. Full instructions for every unit, not headings. Theory + practical daily.
- Define terms inline at first mention. A visual for every concrete step.
- Every unit ends with the feedback check.
- Self-validate consistency before delivering; fix uneven parts first.
- Check facts and cite sources; unverified = "check". No song transcriptions or lyrics (songs are named only).
- Be decisive; short replies; one recommended path.

## How to prove it works before sharing
0. `node tools/sync-e2e.mjs <url>`: two-device sign-in + sync test against a fake Supabase (must stay green).
1. Unit tests for progress logic, repeats/skips, feedback rules, skip-ahead, cross-device merge.
2. `validate.py` passes.
3. Headless browser (Playwright) screenshots of every screen at 390px and 1280px, light and dark, offline mode.
4. Tim uses it for a week on his phone (sound, install, feel).
5. 3–5 beta testers with a short feedback form, then public.

## Interpretations made in the build (Tim to confirm)
- Too hard + Passed: the pass stands, tempo stays the same (no +5). Too hard + Not yet: repeat 10 BPM slower.
- Needed more time + Not yet: tomorrow is "part 2", once per lesson, and doesn't use up a repeat.
- Tempo is tracked per pattern (same bar on different days shares its tempo).
- Starter Worksheets say +4 BPM; lessons say +5. App uses +5 everywhere.

## Build order
1. Create repo (ask Tim for GitHub username and repo name; confirm before making it public).
2. Static PWA: index.html + app JS/CSS + manifest + service worker + content/.
3. Placement quiz, Today, Lesson, Plan, Guide, audio, local save, export/import.
4. Tests + screenshots (above). Fix.
5. Enable GitHub Pages; Tim installs and trials.
6. Licence: MIT for code; Tim to choose for lesson content (CC or all rights reserved). Not legal advice.
