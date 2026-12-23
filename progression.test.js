const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const P = require("./progression");

const context = { window: {} };
vm.runInNewContext(fs.readFileSync("content/guides.js", "utf8"), context);
const guide = context.window.STUDY_GUIDES[0];
const identity = items => [...items];

// Selection keeps one variant per concept and balances topics.
const selected = P.select(guide.questions, 60, {}, false, identity);
assert.equal(selected.length, 60);
assert.equal(new Set(selected.map(P.concept)).size, 60);
assert.equal(new Set(P.select(guide.questions, 30, {}, false, identity).map(q => q.topic)).size,
  new Set(selected.map(q => q.topic)).size);

// Legacy localStorage stats migrate onto concepts.
const first = guide.questions.find(q => q.id === "civ-01-1");
const legacy = P.migrate(JSON.stringify({ stats: {
  "civ-01-1": { seen: 2, right: 1 }, "civ-01-2": { seen: 1, right: 1 }, unknown: { seen: 99, right: 99 }
} }), guide.questions);
assert.deepEqual(legacy.stats[P.concept(first)], { seen: 3, right: 2, mastered: false });

// Level curve: each level needs 40 XP more than the last.
assert.deepEqual([1, 2, 3, 4, 5, 10].map(P.levelStart), [0, 100, 240, 420, 640, 2340]);
assert.equal(P.levelFor(99), 1);
assert.equal(P.levelFor(100), 2);
assert.equal(P.levelFor(2339), 9);

const data = P.fresh();
data.modules[guide.id] = legacy;
const day1 = "2026-12-14T15:00:00.000Z";
let count = 0;
function session(mode, questions = [first], extra = {}) {
  const id = mode + "-" + count++;
  return legacy.sessions[id] = { id, key: mode + "/" + id, mode, questions, answers: {}, assists: {}, position: 0,
    chapterCount: 9, conceptCount: 60, ...extra };
}
const answerAll = (s, wrong = []) => s.questions.forEach((q, i) => { s.answers[i] = wrong.includes(i) ? (q.answer + 1) % 4 : q.answer; });
const sessionEntry = s => data.ledger["session/" + s.id];

// Assisted answers earn a little XP and no credits.
const aided = session("adaptive");
assert.equal(P.assist(aided, 0, identity), true);
assert.equal(P.assist(aided, 0, identity), false);
aided.answers[0] = aided.assists[0][0];
assert.throws(() => P.complete(data, guide.id, aided, day1));
aided.answers[0] = first.answer;
let r = P.complete(data, guide.id, aided, day1);
assert.equal(r.score, 100);
assert.equal(r.points, P.rules.daily.credits);
assert.equal(r.xp, P.rules.assisted.xp + P.rules.session.xp + P.rules.daily.xp);
assert.deepEqual(r.bonuses.map(b => b.label), ["Session complete", "First session today"]);
assert.equal(P.complete(data, guide.id, aided, day1), r, "completing twice returns the saved result");

// First unassisted correct answer masters the concept. The daily bonus is only paid once a day.
const exam = session("exam");
answerAll(exam);
r = P.complete(data, guide.id, exam, day1);
const masteryCredits = P.rules.mastery.credits + (first.difficulty === "advanced" ? 2 : first.difficulty === "intermediate" ? 1 : 0);
assert.equal(r.points, masteryCredits);
assert(r.xp >= P.rules.mastery.xp + P.rules.session.xp);
assert.deepEqual(r.bonuses.map(b => b.label), ["Session complete"]);
assert.equal(legacy.stats[P.concept(first)].mastered, true);

// Reviews earn XP every time but credits only once per concept per day, with no lifetime cap.
const again = session("exam");
answerAll(again);
assert.equal(P.complete(data, guide.id, again, day1).points, 0);
assert.equal(sessionEntry(again).xp, P.rules.review.xp + P.rules.session.xp);
for (let day = 15; day <= 20; day++) {
  const review = session("exam");
  answerAll(review);
  const result = P.complete(data, guide.id, review, `2026-12-${day}T15:00:00.000Z`);
  assert.equal(result.points, P.rules.review.credits + P.rules.daily.credits);
}

// Wrong answers still earn effort XP. A later unassisted correct answer redeems the miss.
const missed = guide.questions.find(q => q.id === "civ-02-1");
const miss = session("exam", [missed]);
answerAll(miss, [0]);
r = P.complete(data, guide.id, miss, "2026-12-21T15:00:00.000Z");
assert.equal(r.correct, 0);
assert.equal(sessionEntry(miss).xp, P.rules.effort.xp + P.rules.session.xp + P.rules.daily.xp);
const redeem = session("exam", [missed]);
answerAll(redeem);
r = P.complete(data, guide.id, redeem, "2026-12-21T16:00:00.000Z");
assert(r.badges.includes("Comeback Kid"));
assert.equal(r.points, P.rules.mastery.credits + (missed.difficulty === "advanced" ? 2 : missed.difficulty === "intermediate" ? 1 : 0) + P.rules.redemption.credits);

// Ten masteries in one session unlock the badge; one big first session lands in the low levels, not near 10.
const fresh = P.fresh();
fresh.modules[guide.id] = P.emptyModule();
const big = fresh.modules[guide.id].sessions.big = { id: "big", key: "adaptive/20", mode: "adaptive",
  questions: selected.slice(0, 20), answers: {}, assists: {}, position: 0, chapterCount: 9, conceptCount: 60 };
answerAll(big);
r = P.complete(fresh, guide.id, big, day1);
assert(r.badges.includes("Ten concepts mastered"));
assert(r.badges.includes("Unstoppable"));
assert.equal(r.levelBefore, 1);
assert(r.levelAfter >= 3 && r.levelAfter <= 5, "first session reaches level " + r.levelAfter);
assert(P.balance(fresh) >= 120 && P.balance(fresh) <= 200, "first session earns " + P.balance(fresh));

// Chapter checkpoints pay once, need 80% unassisted, and the campaign badge needs every chapter.
const checkpoint = session("chapter", selected.slice(20, 25), { chapter: 0 });
answerAll(checkpoint, [0, 1]);
r = P.complete(data, guide.id, checkpoint, day1);
assert(!legacy.chapters?.[0]);
const retake = session("chapter", selected.slice(20, 25), { chapter: 0 });
answerAll(retake, [0]);
r = P.complete(data, guide.id, retake, day1);
assert.equal(legacy.chapters[0], day1);
assert(r.bonuses.some(b => b.label === "Checkpoint cleared"));
const repeat = session("chapter", selected.slice(20, 25), { chapter: 0 });
answerAll(repeat);
assert(!P.complete(data, guide.id, repeat, day1).bonuses.some(b => b.label === "Checkpoint cleared"));
assert(!data.badges[guide.id + "/campaign"]);
const finale = session("chapter", [first], { chapter: 1, chapterCount: 2 });
answerAll(finale);
P.complete(data, guide.id, finale, day1);
assert(data.badges[guide.id + "/campaign"]);

// Boss and quest bonuses are paid once.
const boss = session("boss", selected.slice(30, 40));
answerAll(boss);
r = P.complete(data, guide.id, boss, day1);
assert(r.bonuses.some(b => b.label === "Boss defeated"));
assert(data.badges[guide.id + "/boss"]);
const boss2 = session("boss", selected.slice(30, 40));
answerAll(boss2);
assert(!P.complete(data, guide.id, boss2, day1).bonuses.some(b => b.label === "Boss defeated"));
const quest = session("quest", [first], { day: P.dayKey(day1) });
answerAll(quest);
assert(P.complete(data, guide.id, quest, day1).bonuses.some(b => b.label === "Daily Quest"));
assert.equal(legacy.quests[quest.day], true);

// Shop: looks, pets and rooms. Level-gated and badge-gated items stay locked.
const shopper = P.fresh();
shopper.ledger.seed = { delta: 200, xp: 0, date: day1 };
assert.equal(P.buy(shopper, "skater", day1), true, "starter looks are free");
assert.equal(P.balance(shopper), 200);
assert.equal(P.buy(shopper, "hacker", day1), true);
assert.equal(P.balance(shopper), 100);
assert.equal(shopper.equipped, "hacker");
assert.equal(P.buy(shopper, "hacker", day1), true, "owned items re-equip for free");
assert.equal(P.balance(shopper), 100);
assert.equal(P.buy(shopper, "witchcore", day1), false, "needs level 5");
assert.equal(P.buy(shopper, "supreme-court", day1), false, "needs Subject Champion");
assert.equal(P.buy(shopper, "robot", day1), true);
assert.equal(P.buy(shopper, "room-witchcore", day1), false, "not enough credits");
assert.deepEqual(P.design(shopper), { look: "hacker", variant: "1", pet: "robot", room: "room-cottagecore" });
assert.equal(P.setVariant(shopper, "3"), true);
assert.equal(P.setVariant(shopper, "x"), false);
assert.equal(P.buy(shopper, "skater", day1), true);
assert.deepEqual(P.design(shopper), { look: "skater", variant: "3", pet: "robot", room: "room-cottagecore" }, "the character choice carries across styles");
assert.equal(P.buy(shopper, "hacker", day1), true);
for (const look of P.cosmetics.filter(item => item.slot === "look")) for (const v of P.variants) {
  assert(fs.existsSync(P.art.character(look.id, v)), `missing art for ${look.id}-${v}`);
}
shopper.ledger.xp = { delta: 0, xp: P.levelStart(5), date: day1 };
assert.equal(P.buy(shopper, "witchcore", day1), true);

// Furniture belongs to the equipped room. Redrawn rooms use their theme's set; older rooms use the generic pieces.
shopper.ledger.topup = { delta: 100, xp: 0, date: day1 };
// Redrawn rooms mix and match: any finished style's furniture fits.
assert(P.furnitureFor("room-cottagecore").includes("cottagecore-bed") && P.furnitureFor("room-cottagecore").includes("goth-piano"));
assert(P.furnitureFor("room-cottagecore").every(id => P.furniture[id].theme));
const oldRoom = P.cosmetics.find(entry => entry.slot === "room" && entry.theme && !entry.shell);
if (oldRoom) assert(P.furnitureFor(oldRoom.id).includes("lamp"), "rooms not redrawn yet keep the generic pieces");
assert(!P.furnish(shopper, "room-cottagecore", "lamp", day1), "generic pieces do not fit redrawn rooms");
// Every redrawn room starts with its own bed, desk, chair and lamp, free.
const starterIds = ["cottagecore-bed", "cottagecore-desk", "cottagecore-armchair", "cottagecore-lamp"];
assert.deepEqual(P.roomFurniture(shopper, "room-cottagecore").map(([id]) => id).sort(), [...starterIds].sort());
assert(P.roomFurniture(shopper, "room-cottagecore").every(([, piece]) => piece.starter && piece.level === 1));
assert(!P.furnish(shopper, "room-cottagecore", "cottagecore-lamp", day1), "already in the room");
assert(P.furnish(shopper, "room-cottagecore", "goth-rose", day1), "styles mix and match");
assert(!P.furnish(shopper, "room-light-academia", "planter", day1));
for (const id of P.furnitureFor("room-cottagecore")) assert(fs.existsSync(P.art.furniture(id)), "missing art for " + id);
// Players can move furniture; positions are saved per room and kept on the floor.
const roseSpot = P.roomFurniture(shopper, "room-cottagecore").find(([id]) => id === "goth-rose")[1];
assert.equal(P.moveFurniture(shopper, "room-cottagecore", "goth-rose", .5, .5), true);
// Pieces snap to the floor tiles: a 1 × 1 piece in the 6 × 6 tier-1 room lands on a tile center.
assert.deepEqual(shopper.layout["room-cottagecore"]["goth-rose"], [.583, .583]);
assert.equal(P.roomFurniture(shopper, "room-cottagecore").find(([id]) => id === "goth-rose")[1].t, 7 / 12);
assert(roseSpot);
assert.equal(P.moveFurniture(shopper, "room-cottagecore", "cottagecore-stove", .5, .5), false, "only placed pieces move");
assert.equal(P.moveFurniture(shopper, "room-cottagecore", "goth-rose", 2, .5), false);
assert.throws(() => P.validateBackup({ ...shopper, layout: { "room-cottagecore": { "cottagecore-lamp": [5, 1] } } }));
assert.equal(P.capacity[1] < P.capacity[2] && P.capacity[2] < P.capacity[3], true);
// Grid rules: pieces never overlap, a blocked move is refused, and new pieces spread out.
const decorator = P.fresh();
decorator.ledger.seed = { delta: 1000, xp: 0, date: day1 };
const extras = P.furnitureFor("room-cottagecore").filter(id => id.startsWith("cottagecore-") && !P.starterRole(id)).slice(0, 4);
for (const id of extras) assert(P.furnish(decorator, "room-cottagecore", id, day1), "furnish " + id);
assert.equal(P.furnish(decorator, "room-cottagecore", "goth-rose", day1), false, "tier 1 holds 8 pieces, starters included");
const covered = pieces => pieces.filter(([, p]) => !p.floor).flatMap(([, p]) => {
  const tiles = [];
  for (let i = 0; i < p.cell.size; i++) for (let j = 0; j < p.cell.size; j++) tiles.push(`${p.cell.i + i},${p.cell.j + j}`);
  return tiles;
});
const tiles = covered(P.roomFurniture(decorator, "room-cottagecore"));
assert.equal(new Set(tiles).size, tiles.length, "no two pieces share a tile");
const [deskId, desk] = P.roomFurniture(decorator, "room-cottagecore").find(([id]) => id === "cottagecore-desk");
const [, other] = P.roomFurniture(decorator, "room-cottagecore").find(([id, p]) => id !== deskId && !p.floor);
assert.equal(P.footprint(deskId), 2);
assert.equal(P.moveFurniture(decorator, "room-cottagecore", deskId, other.s, other.t), false, "cannot drop onto another piece");
assert.equal(P.roomFurniture(decorator, "room-cottagecore").find(([id]) => id === deskId)[1].s, desk.s, "a refused move changes nothing");
const quadrants = new Set(P.roomFurniture(decorator, "room-cottagecore").filter(([, p]) => !p.floor).map(([, p]) => `${p.s > .5}${p.t > .5}`));
assert(quadrants.size >= 3, "new furniture spreads around the room");
// Overlapping saves (from before the grid) are pulled apart onto free tiles.
decorator.layout["room-cottagecore"] = Object.fromEntries([...starterIds, ...extras].map(id => [id, [.2, .2]]));
const untangled = covered(P.roomFurniture(decorator, "room-cottagecore"));
assert.equal(new Set(untangled).size, untangled.length);
assert.equal(P.gridFor(decorator, "room-cottagecore"), 6);
// Pieces face out of the room from the nearer wall: a bed (drawn for the left wall) flips when it
// stands by the right wall, an armchair (drawn for the right wall) flips by the left wall.
const facingRoom = P.fresh();
facingRoom.ledger.seed = { delta: 1000, xp: 0, date: day1 };
for (const key of Object.keys(facingRoom.ledger)) if (/cottagecore-(desk|lamp)$/.test(key)) delete facingRoom.ledger[key];
delete facingRoom.layout;
P.furnish(facingRoom, "room-cottagecore", "cottagecore-fern", day1);
const pieceIn = id => P.roomFurniture(facingRoom, "room-cottagecore").find(([piece]) => piece === id)[1];
assert.equal(P.facing("cottagecore-bed"), "R");
assert.equal(P.facing("cottagecore-armchair"), "L");
assert.equal(P.facing("cottagecore-fern"), "any");
assert(P.moveFurniture(facingRoom, "room-cottagecore", "cottagecore-bed", .2, .7));
assert.equal(pieceIn("cottagecore-bed").flip, false, "bed by the left wall keeps its drawing");
assert(P.moveFurniture(facingRoom, "room-cottagecore", "cottagecore-bed", .7, .2));
assert.equal(pieceIn("cottagecore-bed").flip, true, "bed by the right wall is mirrored");
assert(P.moveFurniture(facingRoom, "room-cottagecore", "cottagecore-armchair", .15, .5));
assert.equal(pieceIn("cottagecore-armchair").flip, true);
assert(P.moveFurniture(facingRoom, "room-cottagecore", "cottagecore-fern", .9, .9));
assert.equal(pieceIn("cottagecore-fern").flip, false, "plants never turn on their own");
// The player can flip any piece; the choice survives moves, backups and room sharing.
assert(P.flipFurniture(facingRoom, "room-cottagecore", "cottagecore-bed"));
assert.equal(pieceIn("cottagecore-bed").flip, false);
assert(P.moveFurniture(facingRoom, "room-cottagecore", "cottagecore-bed", .7, .3));
assert.equal(pieceIn("cottagecore-bed").manual, true);
assert.equal(P.validateBackup(JSON.parse(JSON.stringify(facingRoom))).layout["room-cottagecore"]["cottagecore-bed"][2], 1);
assert.throws(() => P.validateBackup({ ...facingRoom, layout: { "room-cottagecore": { "cottagecore-bed": [.5, .5, 7] } } }));
const sharedFlip = P.readShare(JSON.parse(JSON.stringify(P.shareRoom(facingRoom))));
assert.equal(sharedFlip.pieces.find(([id]) => id === "cottagecore-bed")[1].flip, false, "visitors see the player's choice");
assert(P.flipFurniture(facingRoom, "room-cottagecore", "cottagecore-bed"));
assert.equal(pieceIn("cottagecore-bed").manual, false, "flipping twice goes back to automatic");
// Generic pieces bought for the old cottage room are refunded once.
const oldCottage = P.fresh();
oldCottage.ledger.seed = { delta: 100, xp: 0, date: day1 };
oldCottage.ledger["furniture/room-cottagecore/lamp"] = { delta: -25, xp: 0, date: day1 };
P.upgrade(oldCottage);
P.upgrade(oldCottage);
assert.equal(P.balance(oldCottage), 100);

// Room upgrades: tier 2 needs level 3 and 60 credits, tier 3 needs level 7 and 120 credits.
const builder = P.fresh();
builder.ledger.seed = { delta: 500, xp: 0, date: day1 };
assert.equal(P.roomTier(builder, "room-cottagecore"), 1);
assert.equal(P.upgradeRoom(builder, "room-cottagecore", day1), false, "level 1 cannot upgrade");
builder.ledger.xp = { delta: 0, xp: P.levelStart(3), date: day1 };
assert.equal(P.upgradeRoom(builder, "room-gamer", day1), false, "must own the room");
assert.equal(P.upgradeRoom(builder, "room-cottagecore", day1), true);
assert.equal(P.roomTier(builder, "room-cottagecore"), 2);
assert.equal(P.balance(builder), 440);
assert.equal(P.upgradeRoom(builder, "room-cottagecore", day1), false, "tier 3 needs level 7");
builder.ledger.xp.xp = P.levelStart(7);
assert.equal(P.upgradeRoom(builder, "room-cottagecore", day1), true);
assert.equal(P.roomTier(builder, "room-cottagecore"), 3);
assert.equal(P.upgradeRoom(builder, "room-cottagecore", day1), false, "tier 3 is the top");
assert.equal(P.balance(builder), 320);
for (const room of P.cosmetics.filter(item => item.slot === "room" && item.theme)) for (let tier = 1; tier <= 3; tier++) {
  assert(fs.existsSync(P.art.room(room.theme, tier)), `missing art for ${room.id} tier ${tier}`);
}

// Version 2 profiles keep their rooms and furniture under the new room IDs.
const v2 = { version: 2, modules: {}, badges: {}, equipped: "hacker", owned: ["light-academia", "no-pet", "study-nook", "hacker", "library"],
  design: { look: "hacker", variant: "m", pet: "no-pet", room: "library" }, // saved before characters were numbered
  ledger: { seed: { delta: 300, xp: 0, date: day1 }, "item/hacker": { delta: -100, xp: 0, date: day1 }, "item/library": { delta: -50, xp: 0, date: day1 },
    "furniture/library/lamp": { delta: -25, xp: 0, date: day1 } } };
const moved = P.validateBackup(JSON.parse(JSON.stringify(v2)));
assert.equal(moved.version, 3);
assert.deepEqual(P.design(moved), { look: "hacker", variant: "2", pet: "no-pet", room: "room-light-academia" });
assert(moved.owned.includes("room-cottagecore") && moved.owned.includes("room-light-academia"));
// Light Academia now has its own furniture set: the generic lamp bought for it is refunded and the
// room gets its free starter pieces.
assert.deepEqual(P.roomFurniture(moved, "room-light-academia").map(([id]) => id).sort(),
  ["light-academia-armchair", "light-academia-bed", "light-academia-desk", "light-academia-lamp"]);
assert.equal(P.balance(moved), 150);

// Power-ups.
assert.equal(P.purchasePower(shopper, "book", day1), true);
const boss3 = { id: "x", key: "boss/x", mode: "boss", questions: [first], answers: {}, assists: {}, position: 0 };
assert.equal(P.usePower(shopper, { ...boss3, mode: "exam" }, 0, "book", guide, identity), false);
assert.equal(P.usePower(shopper, boss3, 0, "book", guide, identity), true);
assert.equal(P.usePower(shopper, boss3, 0, "book", guide, identity), false);

// Version 1 profiles are refunded for retired avatar pieces and keep their rooms.
const v1 = { version: 1, modules: {}, badges: {}, equipped: "owl",
  owned: ["starter", "owl", "cap", "library", "study-nook", "no-accessory"],
  design: { character: "owl", accessory: "cap", room: "library" },
  ledger: { earned: { delta: 100, date: day1 }, "cosmetic/owl": { delta: -30, date: day1 },
    "cosmetic/cap": { delta: -20, date: day1 }, "cosmetic/library": { delta: -40, date: day1 } } };
const restored = P.validateBackup(JSON.parse(JSON.stringify(v1)));
assert.equal(restored.version, 3);
assert.equal(P.balance(restored), 100 - 40);
assert.deepEqual(P.design(restored), { look: "light-academia", variant: "1", pet: "no-pet", room: "room-light-academia" });
assert.equal(P.player(restored).xp, 500, "refunds give no XP");
const upgraded = P.upgrade(JSON.parse(JSON.stringify(v1)));
assert.equal(P.upgrade(upgraded), upgraded, "upgrading twice is a no-op");

// Backups round-trip and reject tampering.
assert.deepEqual(P.validateBackup(JSON.parse(JSON.stringify(data))), JSON.parse(JSON.stringify(data)));
assert.deepEqual(P.validateBackup(JSON.parse(JSON.stringify(shopper))), JSON.parse(JSON.stringify(shopper)));
assert.throws(() => P.validateBackup({ ...shopper, equipped: "goth" }));
assert.throws(() => P.validateBackup({ ...shopper, design: { look: "hacker", pet: "owl", room: "room-cottagecore" } }));
assert.throws(() => P.validateBackup({ ...shopper, design: { ...shopper.design, variant: "other" } }));
assert.throws(() => P.validateBackup({ ...data, modules: { invalid: {} } }));
// World: unlocks, first-visit marks, and a one-time reward for each collectible.
const explorer = P.fresh();
explorer.modules[guide.id] = P.emptyModule();
assert.equal(P.worldOpen(explorer, null, guide.id), true);
assert.equal(P.worldOpen(explorer, { chapter: 1 }, guide.id), false);
explorer.modules[guide.id].chapters = { 0: day1, 1: day1 };
assert.equal(P.worldOpen(explorer, { chapter: 1 }, guide.id), true);
assert.equal(P.worldOpen(explorer, { level: 3 }, guide.id), false);
assert.equal(P.worldOpen(explorer, { badge: "century" }, guide.id), false);
assert.equal(P.worldMark(explorer, "visited", "town-square", day1), true);
assert.equal(P.worldMark(explorer, "visited", "town-square", day1), false);
assert.equal(P.worldMark(explorer, "collected", "constitution-card", day1), true);
assert.equal(P.worldMark(explorer, "collected", "constitution-card", day1), false);
assert.equal(P.balance(explorer), P.collectReward.credits);
assert.equal(P.worldMark(explorer, "sneaky", "x", day1), false);
assert.equal(P.worldMark(explorer, "visited", "../etc", day1), false);
assert.deepEqual(P.validateBackup(JSON.parse(JSON.stringify(explorer))).world, explorer.world);
assert.throws(() => P.validateBackup({ ...explorer, world: { visited: { "Bad ID": day1 } } }));
assert.throws(() => P.validateBackup({ ...explorer, world: { hacked: {} } }));
const worldContext = { window: {} };
vm.runInNewContext(fs.readFileSync("content/world.js", "utf8"), worldContext);
const world = worldContext.window.STUDY_WORLD;
assert(world.places[world.start], "the start place exists");
const ids = new Set();
for (const [placeId, place] of Object.entries(world.places)) {
  for (const entry of [...place.doors, ...place.people, ...place.items]) {
    assert(/^[a-z0-9-]{1,60}$/.test(entry.id), "bad id " + entry.id);
    assert(!ids.has(entry.id), "duplicate id " + entry.id);
    ids.add(entry.id);
    assert(entry.s >= 0 && entry.s <= 1 && entry.t >= 0 && entry.t <= 1, "off the floor: " + entry.id);
  }
  for (const door of place.doors) if (door.to.startsWith("place:")) assert(world.places[door.to.slice(6)], placeId + " links to a missing place");
  for (const person of place.people) assert(P.item(person.look)?.slot === "look" && P.variants.includes(person.variant), "bad look for " + person.id);
  for (const item of place.items) assert(fs.existsSync(`art/icons/${item.icon}.png`), "missing icon for " + item.id);
}

// District scenes: ground art, lots on the floor, and every part of the neighbor house kit on disk.
vm.runInNewContext(fs.readFileSync("content/town.js", "utf8"), worldContext);
const town = worldContext.window.STUDY_TOWN;
for (const [placeId, place] of Object.entries(world.places)) {
  if (!place.scene) continue;
  const district = town[place.scene];
  assert(district, placeId + " has no district kit");
  assert(fs.existsSync(`art/town/${place.scene}/ground.png`), "missing ground for " + placeId);
  for (const corner of ["back", "right", "left"]) assert(place.floor[corner].every(v => v >= 0 && v <= 1), "bad floor corner " + corner);
  assert((place.lots || []).length >= district.styles.length, placeId + " needs a lot for every home style");
  for (const building of place.buildings || []) assert(fs.existsSync(`art/town/${place.scene}/${building.id}.png`), "missing building " + building.id);
  for (const lot of place.lots || []) assert(/^lot-[a-z0-9-]+$/.test(lot.id) && lot.s > 0 && lot.s < 1 && lot.t > 0 && lot.t < 1, "bad lot " + lot.id);
  for (const style of district.styles) assert(P.item("room-" + style)?.slot === "room", "unknown home style " + style);
  for (const style of district.exteriors) for (let size = 1; size <= 4; size++) assert(fs.existsSync(`art/town/homes/${style}-${size}.png`), `missing ${style} exterior ${size}`);
  if (!district.shells) continue;
  district.shells.forEach((shell, i) => assert(fs.existsSync(`${district.kit}shell-${i + 1}.png`), "missing shell " + (i + 1)));
  for (const n of [...district.doors, ...district.windows, district.awning, district.flowers, district.lantern, district.ring]) assert(fs.existsSync(`${district.kit}part-${n}.png`), "missing part " + n);
  for (const n of district.toppers) assert(fs.existsSync(`${district.kit}topper-${n}.png`), "missing topper " + n);
}

// Room sharing round-trips and rejects anything outside the catalog or the room's limits.
const host = P.fresh();
host.ledger.seed = { delta: 300, xp: P.levelStart(4), date: day1 };
P.buy(host, "skater", day1);
P.setVariant(host, "2");
P.furnish(host, "room-cottagecore", "cottagecore-bed", day1);
P.furnish(host, "room-cottagecore", "cottagecore-lamp", day1);
P.moveFurniture(host, "room-cottagecore", "cottagecore-lamp", .3, .7);
host.badges["first-session"] = { label: "x", date: day1 };
host.badges["us-civics-federalism/boss"] = { label: "x", date: day1 };
const shared = JSON.parse(JSON.stringify(P.shareRoom(host)));
assert.deepEqual(Object.keys(shared).sort(), ["a", "c", "f", "l", "lv", "p", "r", "t", "v"], "only room details are shared");
const visit = P.readShare(shared);
assert.equal(visit.look.id, "skater");
assert.equal(visit.variant, "2");
assert.equal(visit.room.id, "room-cottagecore");
assert.equal(visit.level, 4);
assert.deepEqual(visit.pieces.map(([id]) => id).sort(), ["cottagecore-armchair", "cottagecore-bed", "cottagecore-desk", "cottagecore-lamp"]);
const sharedLamp = visit.pieces.find(([id]) => id === "cottagecore-lamp")[1];
const hostLamp = P.roomFurniture(host, "room-cottagecore").find(([id]) => id === "cottagecore-lamp")[1];
assert.deepEqual([sharedLamp.s, sharedLamp.t], [hostLamp.s, hostLamp.t], "visitors see pieces on the same tiles");
assert.deepEqual(visit.awards, ["first-session", "boss"]);
for (const broken of [{ ...shared, v: 2 }, { ...shared, l: "nobody" }, { ...shared, r: "supreme-court", f: shared.f }, { ...shared, t: 5 },
  { ...shared, f: [["lamp", 50, 50]] }, { ...shared, f: [["cottagecore-bed", 500, 50]] }, { ...shared, f: Array(9).fill(["cottagecore-bed", 1, 1]) },
  { ...shared, f: [["cottagecore-bed", 50, 50, 8]] }, { ...shared, f: [["cottagecore-bed", 50, 50, 9]] },
  { ...shared, a: ["hacked"] }, { ...shared, lv: -1 }, null, "text"]) {
  assert.throws(() => P.readShare(broken), /not valid/);
}

// Every redrawn piece has something to do in the room (rugs excepted), and theme names never trigger a match.
global.matchMedia = () => ({ matches: false });
const RoomLife = new Function(fs.readFileSync("room-life.js", "utf8") + ";return RoomLife")();
assert.equal(RoomLife.activityFor("cottagecore-armchair", P.furniture["cottagecore-armchair"]).button, "Sit and read");
assert.equal(RoomLife.activityFor("cottagecore-bed", P.furniture["cottagecore-bed"]).button, "Take a nap");
assert.equal(RoomLife.activityFor("cottagecore-rug", P.furniture["cottagecore-rug"]), null);
assert.equal(RoomLife.activityFor("lamp", P.furniture.lamp).button, "Toggle lamp");
console.log("Progression checks passed: levels, rewards, bonuses, shop, furniture, v1 upgrade, and backup validation.");

// Every themed piece has art, and every piece except rugs gives the character something to do.
for (const [id, piece] of Object.entries(P.furniture).filter(([, piece]) => piece.theme)) {
  assert(fs.existsSync(P.art.furniture(id)), "missing furniture art " + id);
  if (!piece.floor) assert(RoomLife.activityFor(id, piece), "no activity for " + id);
}

// Every themed room has a matching award shelf.
for (const room of P.cosmetics.filter(entry => entry.slot === "room" && entry.theme && entry.theme !== "cottagecore")) {
  assert(fs.existsSync(P.art.shelf(room.theme)), "missing shelf for " + room.theme);
}

// Buying a redrawn room brings its starter kit; a starter piece bought before kits existed is refunded.
const kitBuyer = P.fresh();
kitBuyer.ledger.seed = { delta: 200, xp: 0, date: day1 };
assert(P.buy(kitBuyer, "room-goth", day1));
assert.deepEqual(P.roomFurniture(kitBuyer, "room-goth").map(([id]) => id).sort(), ["goth-bed", "goth-chaise", "goth-desk", "goth-lamp"]);
assert.equal(P.balance(kitBuyer), 140, "the kit is free");
const oldBuyer = P.fresh();
for (const key of Object.keys(oldBuyer.ledger)) delete oldBuyer.ledger[key];
oldBuyer.ledger.seed = { delta: 100, xp: 0, date: day1 };
oldBuyer.ledger["furniture/room-cottagecore/cottagecore-bed"] = { delta: -40, xp: 0, date: day1 };
P.upgrade(oldBuyer);
P.upgrade(oldBuyer);
assert.equal(P.balance(oldBuyer), 100, "the bed they paid for is refunded once");
assert.equal(P.roomFurniture(oldBuyer, "room-cottagecore").length, 4);
for (const theme of P.cosmetics.filter(entry => entry.slot === "room" && entry.shell).map(entry => entry.theme)) {
  assert.deepEqual(Object.keys(P.startersFor(theme)).sort(), ["bed", "chair", "desk", "lamp"], "full starter kit for " + theme);
}

// Starter pieces upgrade three times (levels 2-4), each needing a player level and credits, once the art exists.
const leveler = P.fresh();
leveler.ledger.seed = { delta: 500, xp: P.levelStart(9), date: day1 };
const hadPieceArt = ["cottagecore-bed", "cottagecore-desk"].filter(id => P.upgradeArt.delete(id)); // test the gate either way
assert.equal(P.upgradeFurniture(leveler, "room-cottagecore", "cottagecore-bed", day1), false, "no upgrade art yet");
P.upgradeArt.add("cottagecore-bed");
P.upgradeArt.add("cottagecore-desk");
assert.equal(P.upgradeFurniture(leveler, "room-cottagecore", "cottagecore-stove", day1), false, "only placed pieces level up");
for (const level of [2, 3, 4]) {
  assert(P.upgradeFurniture(leveler, "room-cottagecore", "cottagecore-bed", day1), "level " + level);
  assert.equal(P.pieceLevel(leveler, "room-cottagecore", "cottagecore-bed"), level);
}
assert.equal(P.upgradeFurniture(leveler, "room-cottagecore", "cottagecore-bed", day1), false, "level 4 is the top");
assert.equal(P.balance(leveler), 500 - 30 - 60 - 100);
const leveledShare = P.readShare(JSON.parse(JSON.stringify(P.shareRoom(leveler))));
assert.equal(leveledShare.pieces.find(([id]) => id === "cottagecore-bed")[1].level, 4, "visitors see upgraded pieces");
const lowLevel = P.fresh();
lowLevel.ledger.seed = { delta: 500, xp: P.levelStart(2), date: day1 };
assert(P.upgradeFurniture(lowLevel, "room-cottagecore", "cottagecore-desk", day1));
assert.equal(P.upgradeFurniture(lowLevel, "room-cottagecore", "cottagecore-desk", day1), false, "level 3 needs player level 5");
P.upgradeArt.delete("cottagecore-bed");
P.upgradeArt.delete("cottagecore-desk");
for (const id of hadPieceArt) P.upgradeArt.add(id);
for (const id of P.upgradeArt) for (const level of [2, 3, 4]) assert(fs.existsSync(P.art.furniture(id, level)), `missing upgrade art ${id}-${level}`);

// Rooms have a fourth size once its art exists, at player level 12.
const mansion = P.fresh();
mansion.ledger.seed = { delta: 1000, xp: P.levelStart(12), date: day1 };
for (const tier of [2, 3]) assert(P.upgradeRoom(mansion, "room-cottagecore", day1), "tier " + tier);
const hadTier4 = P.fourthTierArt.delete("cottagecore");
assert.equal(P.upgradeRoom(mansion, "room-cottagecore", day1), false, "no tier 4 art yet");
P.fourthTierArt.add("cottagecore");
assert(P.upgradeRoom(mansion, "room-cottagecore", day1));
assert.equal(P.roomTier(mansion, "room-cottagecore"), 4);
assert.equal(P.gridFor(mansion, "room-cottagecore"), 12);
P.fourthTierArt.delete("cottagecore");
if (hadTier4) P.fourthTierArt.add("cottagecore");
for (const theme of P.fourthTierArt) assert(fs.existsSync(P.art.room(theme, 4)), "missing tier 4 art for " + theme);
for (const room of P.cosmetics.filter(entry => entry.slot === "room" && entry.theme)) assert.equal(room.tiers.length, 4, "four tier names for " + room.id);
console.log("Starter kits, furniture upgrades, mix and match and tier 4 checks passed.");

const layers = JSON.parse(fs.readFileSync("art/layers.json", "utf8"));
// Outfits upgrade three times per style once the art exists; all three characters share the level.
const dresser = P.fresh();
dresser.ledger.seed = { delta: 500, xp: P.levelStart(10), date: day1 };
const hadOutfitArt = P.outfitArt.delete("light-academia"); // test the gate whether or not the art exists
assert.equal(P.upgradeOutfit(dresser, "light-academia", day1), false, "no outfit art yet");
P.outfitArt.add("light-academia");
assert.equal(P.upgradeOutfit(dresser, "goth", day1), false, "must own the style");
for (const level of [2, 3, 4]) assert(P.upgradeOutfit(dresser, "light-academia", day1), "outfit level " + level);
assert.equal(P.upgradeOutfit(dresser, "light-academia", day1), false);
assert.equal(P.lookLevel(dresser, "light-academia"), 4);
assert.equal(P.balance(dresser), 500 - 40 - 80 - 140);
const dressedShare = JSON.parse(JSON.stringify(P.shareRoom(dresser)));
assert.equal(P.readShare(dressedShare).outfit, 4);
assert.throws(() => P.readShare({ ...dressedShare, ll: 7 }), /not valid/);
P.outfitArt.delete("light-academia");
assert.throws(() => P.readShare(dressedShare), /not valid/, "levels need art on the visitor's device too");
if (hadOutfitArt) P.outfitArt.add("light-academia");
for (const look of P.outfitArt) for (const v of P.variants) for (const level of [2, 3, 4]) {
  assert(fs.existsSync(P.art.character(look, v, level, "body")), `missing outfit body ${look}-${v}-${level}`);
  if (P.layeredLooks.has(look)) assert(layers.bodies[`${look}-${v}-${level}-body`], `missing anchor ${look}-${v}-${level}`);
}
for (const look of P.outfitArt) for (const v of P.variants) for (const level of [2, 3, 4]) {
  assert(fs.existsSync(P.art.character(look, v, level)), `missing outfit art ${look}-${v}-${level}`);
}
console.log("Outfit upgrade checks passed.");

// Pets also have base + 3 upgrades once the art exists.
const petOwner = P.fresh();
petOwner.ledger.seed = { delta: 500, xp: P.levelStart(10), date: day1 };
assert(P.buy(petOwner, "owl", day1));
const hadPetArt = P.petArt.delete("owl");
assert.equal(P.upgradePet(petOwner, "owl", day1), false, "no pet art yet");
P.petArt.add("owl");
for (const level of [2, 3, 4]) assert(P.upgradePet(petOwner, "owl", day1), "pet level " + level);
assert.equal(P.upgradePet(petOwner, "owl", day1), false);
assert.equal(P.readShare(JSON.parse(JSON.stringify(P.shareRoom(petOwner)))).petLevel, 4);
P.petArt.delete("owl");
if (hadPetArt) P.petArt.add("owl");
for (const pet of P.petArt) for (const level of [2, 3, 4]) assert(fs.existsSync(P.art.pet(pet, level)), `missing pet art ${pet}-${level}`);
// Everything that upgrades has 4 levels in total: rooms, outfits, furniture and pets.
for (const rules of [P.tierRules, P.outfitUpgrades, P.furnitureUpgrades, P.petUpgrades]) assert.deepEqual(Object.keys(rules), ["2", "3", "4"]);
console.log("Pet upgrade checks passed.");

// Hair is a free, swappable choice once hairstyles exist; "own" keeps the character's drawn hair.
const stylist = P.fresh();
assert.equal(P.design(stylist).hair, undefined, "no hair key means the character's own hair");
assert.equal(P.setHair(stylist, "made-up"), false);
P.hairStyles.push({ id: "test-bob", label: "Bob" });
assert(P.setHair(stylist, "test-bob"));
assert.equal(P.design(stylist).hair, "test-bob");
assert.equal(P.validateBackup(JSON.parse(JSON.stringify(stylist))).design.hair, "test-bob");
assert.equal(P.readShare(JSON.parse(JSON.stringify(P.shareRoom(stylist)))).hair, "test-bob");
assert(P.setHair(stylist, "own"), "back to the original hair");
assert.throws(() => P.validateBackup({ ...stylist, design: { ...stylist.design, hair: "nope" } }));
P.hairStyles.pop();
for (const style of P.hairStyles) assert(fs.existsSync(P.art.hair(style.id)), "missing hair art " + style.id);
for (const look of P.layeredLooks) for (const v of P.variants) assert(fs.existsSync(P.art.character(look, v, 1, "body")), `missing body ${look}-${v}`);
// Every body and hairstyle has a head anchor (center x, top y, width) so any hair fits any body.
for (const look of P.layeredLooks) for (const v of P.variants) assert.equal(layers.bodies[`${look}-${v}-body`]?.length, 3, `anchor for ${look}-${v}`);
for (const style of P.hairStyles) assert.equal(layers.hair[style.id]?.length, 3, "anchor for hair " + style.id);
assert.equal(new Set(P.hairStyles.map(style => style.label)).size, P.hairStyles.length, "hairstyle names are unique");
console.log("Hair checks passed.");

// Every art file on disk is one the app can name (no strays), and the folders follow Progression.art.
const named = new Set();
for (const look of P.cosmetics.filter(entry => entry.slot === "look")) for (const v of P.variants) for (const level of [1, 2, 3, 4])
  for (const part of ["", "body", "back", ...P.poses]) named.add(P.art.character(look.id, v, level, part));
for (const style of P.hairStyles) { named.add(P.art.hair(style.id)); named.add(P.art.hair(style.id, true)); }
for (const id of Object.keys(P.furniture)) for (const level of [1, 2, 3, 4]) named.add(P.art.furniture(id, level));
for (const room of P.cosmetics.filter(entry => entry.slot === "room")) for (const tier of [1, 2, 3, 4]) named.add(P.art.room(room.theme || room.id, tier));
for (const pet of P.cosmetics.filter(entry => entry.slot === "pet")) for (const level of [1, 2, 3, 4]) named.add(P.art.pet(pet.id, level));
for (const room of P.cosmetics.filter(entry => entry.slot === "room")) named.add(P.art.shelf(room.theme));
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
const strays = ["characters", "hair", "furniture", "rooms", "pets"].flatMap(d => walk("art/" + d)).filter(f => f.endsWith(".png") && !named.has(f));
assert.deepEqual(strays, [], "art files the app cannot reach");
assert.deepEqual(fs.readdirSync("art/awards/shelves").map(f => "art/awards/shelves/" + f).filter(f => !named.has(f)), [], "stray shelves");

// Back views for walking away from the viewer, style by style as the art exists.
// They are hairless bodies (every outfit level) plus back hair layers; the app puts the hair on.
for (const look of P.backArt) for (const v of P.variants) {
  for (const level of ["", "-2", "-3", "-4"]) {
    assert(fs.existsSync(P.art.character(look, v, Number(level.slice(1) || 1), "back")), `missing back view ${look}-${v}${level}`);
    assert.equal(layers.bodies[`${look}-${v}${level}-body-back`]?.length, 3, `anchor for back view ${look}-${v}${level}`);
  }
  assert(fs.existsSync(P.art.hair(`${look}-${v}`, true)) && layers.hair[`${look}-${v}-back`], `missing back hair ${look}-${v}`);
}
console.log("Back view checks passed.");

// Every style has a wild card activity, and pose art (when added) covers all poses and outfit levels.
for (const look of P.cosmetics.filter(entry => entry.slot === "look")) assert(P.wildCards[look.id]?.button, "wild card for " + look.id);
for (const look of P.poseArt) for (const v of P.variants) for (const pose of P.poses) for (const level of ["", "-2", "-3", "-4"]) {
  assert(fs.existsSync(P.art.character(look, v, Number(level.slice(1) || 1), pose)), `missing pose ${look}-${v}${level}-${pose}`);
  assert.equal(layers.bodies[`${look}-${v}${level}-body-${pose}`]?.length, 3, `anchor for pose ${look}-${v}${level}-${pose}`);
}
console.log("Activity pose checks passed.");

// Test mode: everything owned and affordable in its own profile; the code is only stored as a hash.
const tester = P.testProfile(day1);
assert(tester.testMode);
assert(P.cosmetics.every(entry => tester.owned.includes(entry.id)), "everything is owned");
assert(P.player(tester).level >= 20);
assert(P.balance(tester) >= 1000000);
assert(P.buy(tester, "room-regency", day1) && P.buy(tester, "supreme-court", day1), "even badge rooms are available");
assert(P.upgradeRoom(tester, "room-regency", day1) && P.upgradeRoom(tester, "room-regency", day1));
assert.equal(P.roomFurniture(tester, "room-regency").length, 4, "every redrawn room comes with its starter kit");
assert.equal(P.roomFurniture(tester, "supreme-court").length, 0, "the Supreme Court has no furniture");
assert.equal(P.testCodeHash.length, 64);
console.log("Test mode checks passed.");
