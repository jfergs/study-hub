# Study Hub

An installable, offline-friendly PWA for reusable study guides, flashcards, and practice exams. It uses no accounts, analytics, or server-side storage. Progress and active sessions are saved in IndexedDB. Existing exam summaries and question statistics are imported from the old browser record on first use.

## Add a guide

Add another object to `content/guides.js`, following the sample structure. Give it a unique `id`, then supply topics, flashcards, and multiple-choice questions.
Give variants of the same underlying question a shared, stable `conceptId`. Keep existing IDs when editing or reordering content. Practice selection uses them to avoid repeat concepts within a session.

## Run locally

Serve the repository root with any static web server. Service workers require HTTPS or localhost. Run `node test.js` and `node progression.test.js` before shipping.

## Progress and backups

The Constitution & Government campaign (the Quest tab) is a trail of nine source-linked chapters. Clear a chapter's checkpoint with at least 80% unassisted to open the next one. The Boss Battle unlocks after every chapter is cleared. Training Grounds prioritizes weak concepts and gives three free 50/50s per session. Daily Quests draw from concepts already answered. Exam Simulation is always unassisted and gives the readiness baseline in Stats.

Rewards live in `progression.js` (`rules`). XP and Study Credits are separate:

- Mastering a concept (first unassisted correct answer): 6–8 credits and 20–30 XP, by difficulty.
- Reviewing a mastered concept: 6 XP each time, and 1 credit once per concept per day.
- Assisted answers earn 3 XP, wrong answers 2 XP. Getting a missed concept right on your own adds a Comeback bonus.
- Session bonuses: every session (+15 XP), first session of the day, Daily Quest, each checkpoint cleared (once), and the Boss Battle (once).
- Each level needs 40 XP more than the last (100, 140, 180, …). A strong first session reaches about Level 4; Witchcore, Solarpunk and Regency looks unlock at Levels 5, 8 and 12.

Each style includes three characters to choose from; buying a style unlocks all three, and the chosen character slot carries over when the style changes. The Shop sells looks, pets, rooms, furniture (Décor) and supplies (power-ups). There are 20 room themes plus the Supreme Court (earned with Subject Champion). Each theme has three tiers, and bigger tiers hold more furniture (6, 10 and 16 pieces). Redrawn themes (Cottagecore so far) are empty rooms with their own 12-piece furniture set; players drag pieces to arrange them, and positions are saved. Earned achievements appear on the award shelf in those rooms. The character lives in the room (`room-life.js`): it wanders, idles and uses furniture on its own (napping, studying, reading, watering plants, switching lamps, playing music), shows a small speech bubble for each activity, and the pet follows; tapping the floor or the arrows takes over for a few seconds. All of this is drawn in code, since each character is a single image.

Rooms can be shared without a server. "Share my room" makes a link such as `…/#visit/1.<code>`: the code is the room's details (style, character, pet, room and tier, furniture positions, award kinds and level, and no names, scores or history) as compact JSON, compressed and URL-safe. Opening the link, or pasting it into "Visit a friend" on the Room page, rebuilds the room on that device as a read-only, animated visit. `Progression.readShare` checks every field against the catalog and the room's limits, so edited or broken codes are refused. Each theme has three tiers: buying a theme gives Tier 1, and upgrading to Tier 2 costs 60 credits at Level 3 and Tier 3 costs 120 credits at Level 7. Supplies work in Training Grounds, checkpoints and the Boss Battle. Item IDs are stored in backups, so keep them stable. Older profiles are upgraded automatically: credits are refunded for retired avatar pieces, and rooms and furniture from the previous room set move to the matching new theme.

The study room draws the room, furniture, the player's look and pet on a 120 × 100 unit canvas (`studio-art.js`). Positions are stored as points on the room's floor, so walking, tapping and furniture placement work the same in every room; furniture anchors are in `progression.js`. Art comes from the StudyHub design sheets; see `art/prompts.md`; the folder layout is in `art/README.md`. Fonts: Jersey 15 (SIL Open Font License, `fonts/`).

Stats has the parent view and backups. Safari and the installed Home Screen app can use separate storage, so use a backup to transfer progress. Restoring replaces the current installation's progress. Keep backups private.

Test the Home Screen install, offline operation, and backup transfer on iPhone before release.

## Privacy

Do not commit student names, grades, schedules, school details, or other personal information. GitHub Pages content is public.
