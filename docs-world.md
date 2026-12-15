# Civic Town (explore world)

The town lives in `content/world.js` as plain data, so new places need no engine changes.

- **Places** have a name, blurb, optional `unlock`, a `palette` (used until Gemini art exists at `art/places/<id>.png`), and lists of `doors`, `people` and `items`.
- **Positions** are floor points `s` (toward the right wall) and `t` (toward the left wall), from 0 to 1. Keep signs near the walls (`s` or `t` about .1) so they don't cover people.
- **Doors** go to an app screen (`#profile`, `#shop`, `#museum`), `campaign`, `quest`, or another place (`place:<id>`). Add `unlock` and a `locked` hint to gate them.
- **Unlocks**: `{ chapter: n }` (checkpoint n of the first guide cleared), `{ level: n }`, or `{ badge: "id" }`.
- **People** use any look and variant `1`/`2`/`3`. `lines` play in order; a `quest` button appears on the last line.
- **Items** pay 5 credits and 10 XP once, and their `fact` goes into the collection book (Museum). Use an icon from `art/icons/`.
- Progress is saved in `data.world` (`visited`, `talked`, `collected`) and included in backups. `progression.test.js` checks every id, position, link, look and icon.
