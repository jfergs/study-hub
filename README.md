# Study Hub

An installable, offline-friendly PWA for reusable study guides, flashcards, and practice exams. It uses no accounts, analytics, or server-side storage. Progress and active sessions are saved in IndexedDB. Existing exam summaries and question statistics are imported from the old browser record on first use.

## Add a guide

Add another object to `content/guides.js`, following the sample structure. Give it a unique `id`, then supply topics, flashcards, and multiple-choice questions.
Give variants of the same underlying question a shared, stable `conceptId`. Keep existing IDs when editing or reordering content. Practice selection uses them to avoid repeat concepts within a session.

## Run locally

Serve the repository root with any static web server. Service workers require HTTPS or localhost. Run `node test.js` and `node progression.test.js` before shipping.

## Progress and backups

The Constitution & Government campaign combines nine source-linked chapters with checkpoints. Pass a checkpoint with at least 80% unassisted to open the next chapter. Training Grounds prioritizes weak concepts and provides three free 50/50 assists per session. Daily Quests draw from previously answered concepts.

The Supply Shop sells assists using earned Study Credits. Boss Battles, chapter checkpoints, and Training Grounds can use eligible inventory. Exam Simulation is always unassisted and provides the readiness baseline in the Parent Dashboard. Assisted answers count toward the session score and are labeled in review. An unassisted correct answer is required for concept mastery. XP and levels are separate from the spendable credit balance.

Campaign chapter definitions, question topics, difficulty ratings, and study notes live in `content/guides.js`. The shared economy, reward caps, and catalog live in `progression.js`. Test the Home Screen install, offline operation, and backup transfer on iPhone before release.

The avatar studio uses three-quarter room illustrations and independent avatar and furniture layers on a 640 × 384 canvas. Keep anchors on the shared 160 × 96 layout grid in `studio-art.js`, and keep item IDs stable so unlocks and backups continue to work.

Equip a room before buying furniture. The ledger records each room-specific purchase once and includes it in backups. Tap the floor or use the direction buttons to walk. When the avatar is close to an installed item, the interaction button lets the player turn on the reading lamp, open the study shelf, or water the herbs.

Open Avatar & room from the top bar to preview and equip a character, an accessory, and a study room. The same screen lets you export a backup, request persistent storage, or restore a backup. Restoring replaces the current installation's progress. Safari and the installed Home Screen app can use separate storage, so use a backup to transfer progress. Keep the backup somewhere private.

## Privacy

Do not commit student names, grades, schedules, school details, or other personal information. GitHub Pages content is public.
