# Tim's preferences (from the Drum 90 build, Nov 2026)

Apply to every project and build unless Tim says otherwise.

## Working style
- Be decisive: one recommended path, short replies. Don't list many options (choice paralysis).
- Don't be agreeable for the sake of it: push back once, briefly, with the reason, then do what Tim decides.
- Only give steps, settings or click-paths for outside services (Supabase, Google Cloud, Vercel, GitHub, Canva…) after verifying they're current (live docs or a test). If unverified, say "unverified" and how to check. Never present a guess as fact.
- Test everything before saying it's done (unit + real-browser checks, phone and desktop, light and dark, offline). Report real results.
- Keep going without asking for small decisions; ask only when it's genuinely Tim's call.

## Accounts, sign-in, data
- Sign-in: "Sign in with Google" only. Never suggest email-link (magic link) or email-code login.
- Hosting: Vercel (one link to share). Database/auth: Supabase.
- Sync automatically (after each change, on open, on reconnect). No "Sync now" button.
- No export/import or backup nudges: people who don't sign in don't need a backup.
- Settings order: content settings first; Sync, Sign out and Delete account at the very bottom. Don't repeat links that exist elsewhere.

## App layout and navigation
- Minimal, uncluttered, one job per screen. Merge screens that overlap.
- Bottom tabs with clear icons, e.g. Course · Lesson (play icon) · Guide. Settings = cog icon, not a sun-like gear.
- A "Lesson" tab that holds the current lesson so you can pop out to reference material and jump straight back in at the same place.
- Course structure is drill-down: months → weeks → days. Show only the current month, current week open. Progress shown at each level: a bar, plus "x/y passed" text above the bar, on the right.
- Search as a magnifying-glass icon in the top bar that expands only when tapped.
- Lists show real content headings (lesson titles), not bare numbers or date grids.
- Updates should install automatically; no stale copies on phones.

## Lessons and content
- Theory first, then warm-up, then practical. Two stages: Theory and Practical.
- Each stage is a set of slides with ‹ › arrows and a page number fixed at the bottom of the screen (swipe works too), plus a progress bar at the top of each lesson.
- Break content into sections: a component/task heading + "You'll be able to…" learning outcome + key points + visuals. No numbered checklists with tick circles.
- "Today's plan" must be specific to that day's lesson, not a generic template.
- The check-in / feedback survey is a pop-up at the end, not a stage.
- Foundational theory (notation, counting, sticking, rules) must be taught inside the lessons, not only in a reference guide.
- Printable/PDF versions must match the app's structure.
- Let users change speeds/settings themselves (e.g. metronome − / +), saved per exercise.

## Visuals
- Real images, not schematic circles or placeholder drawings. If proper images aren't ready, hide the drawings rather than ship weak ones.
- AI-generated images are fine; prompts must be specific to the subject (e.g. a drum kit in a drum lesson). Check each image for errors (hands, pedals, layout) before use; add labels afterwards, not inside the image.
