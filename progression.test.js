const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const P = require("./progression");

const context = { window: {} };
vm.runInNewContext(fs.readFileSync("content/guides.js", "utf8"), context);
const guide = context.window.STUDY_GUIDES[0];
const identity = items => [...items];
const selected = P.select(guide.questions, 60, {}, false, identity);
assert.equal(selected.length, 60);
assert.equal(new Set(selected.map(P.concept)).size, 60);
assert.equal(new Set(P.select(guide.questions, 30, {}, false, identity).map(q => q.topic)).size,
  new Set(selected.map(q => q.topic)).size);

const first = guide.questions.find(q => q.id === "civ-01-1");
const data = P.fresh();
const legacy = P.migrate(JSON.stringify({ stats: {
  "civ-01-1": { seen: 2, right: 1 },
  "civ-01-2": { seen: 1, right: 1 },
  unknown: { seen: 99, right: 99 }
} }), guide.questions);
assert.deepEqual(legacy.stats[P.concept(first)], { seen: 3, right: 2, mastered: false });
data.modules[guide.id] = legacy;
const date = "2026-12-14T15:00:00.000Z";
function session(id, mode) {
  return legacy.sessions[id] = {
    id, key: mode + "/30", mode, questions: [first], answers: {}, assists: {}, position: 0
  };
}
const aided = session("a", "adaptive");
assert.equal(P.assist(aided, 0, identity), true);
assert.equal(P.assist(aided, 0, identity), false);
assert.equal(aided.assists[0].length, 2);
assert(!aided.assists[0].includes(first.answer));
aided.answers[0] = aided.assists[0][0];
assert.throws(() => P.complete(data, guide.id, aided, date));
aided.answers[0] = first.answer;
assert.equal(P.complete(data, guide.id, aided, date).points, 0);
assert.equal(P.complete(data, guide.id, aided, date).score, 100);
assert.equal(legacy.history.length, 1);

const exam = session("b", "exam");
assert.equal(P.assist(exam, 0, identity), false);
exam.answers[0] = first.answer;
assert.equal(P.complete(data, guide.id, exam, date).points, P.rules.masteryPoints);
assert.equal(P.balance(data), P.rules.masteryPoints);
assert.equal(P.buy(data, "owl", date), false);
const repeated = session("c", "exam");
repeated.answers[0] = first.answer;
assert.equal(P.complete(data, guide.id, repeated, date).points, 0);
const nextDay = session("d", "exam");
nextDay.answers[0] = first.answer;
assert.equal(P.complete(data, guide.id, nextDay, "2026-12-15T15:00:00.000Z").points, P.rules.reviewPoints);
for (let day = 16; day <= 18; day++) {
  const review = session("review-" + day, "exam");
  review.answers[0] = first.answer;
  const reward = P.complete(data, guide.id, review, `2026-12-${day}T15:00:00.000Z`).points;
  assert.equal(reward, day < 18 ? P.rules.reviewPoints : 0);
}
const mastery = session("mastery", "exam");
mastery.questions = selected.slice(0, 10);
mastery.questions.forEach((question, i) => { mastery.answers[i] = question.answer; });
assert(P.complete(data, guide.id, mastery, date).badges.includes("Ten concepts mastered"));
const beforePurchase = P.balance(data);
assert.equal(P.buy(data, "owl", date), true);
assert.equal(P.buy(data, "owl", date), true);
assert.equal(data.equipped, "owl");
assert.equal(P.balance(data), beforePurchase - 30);
assert.equal(P.buy(data, "cap", date), true);
assert.equal(P.buy(data, "library", date), true);
assert.deepEqual(P.design(data), {
  character: "owl", accessory: "cap", room: "library",
  hair: "natural", clothing: "plain", pet: "no-pet", background: "daylight", prop: "no-prop",
  eyewear: "no-glasses", gear: "no-bag", expression: "calm-face", tone: "base-tone"
});
assert.equal(P.buy(data, "study-nook", date), true);
assert.equal(P.buy(data, "library", date), true);
assert.equal(P.balance(data), beforePurchase - 90);
assert.equal(P.buy(data, "supreme-court", date), false);
const boss = session("boss", "boss");
assert.equal(P.purchasePower(data, "book", date), true);
assert.equal(P.usePower(data, exam, 0, "book", guide, identity), false);
assert.equal(P.usePower(data, boss, 0, "book", guide, identity), true);
assert.equal(P.usePower(data, boss, 0, "book", guide, identity), false);
boss.answers[0] = first.answer;
assert.equal(P.complete(data, guide.id, boss, date).assisted, 1);
const checkpoint = session("chapter", "chapter");
checkpoint.chapter = 0;
checkpoint.chapterCount = 1;
checkpoint.answers[0] = first.answer;
P.complete(data, guide.id, checkpoint, date);
assert.equal(legacy.chapters[0], date);
assert(data.badges[guide.id + "/campaign"]);
const quest = session("quest", "quest");
quest.day = P.dayKey(date);
quest.answers[0] = first.answer;
P.complete(data, guide.id, quest, date);
assert.equal(legacy.quests[quest.day], true);
assert(P.player(data).xp > 0);
const furnished = P.fresh();
furnished.ledger.seed = { delta: 100, date };
assert(P.furnish(furnished, "study-nook", "lamp", date));
assert.equal(P.balance(furnished), 75);
assert(!P.furnish(furnished, "study-nook", "lamp", date));
assert(!P.furnish(furnished, "library", "planter", date));
assert.deepEqual(P.roomFurniture(P.validateBackup(JSON.parse(JSON.stringify(furnished))), "study-nook")
  .map(([id]) => id), ["lamp"]);
assert.equal(P.roomFurniture(furnished, "library").length, 0);
assert.deepEqual(P.validateBackup(JSON.parse(JSON.stringify(data))), JSON.parse(JSON.stringify(data)));
assert.throws(() => P.validateBackup({ ...data, equipped: "unowned" }));
assert.throws(() => P.validateBackup({ ...data, modules: { invalid: {} } }));
console.log("Progression checks passed: selection, migration, assists, scoring, reward caps, and backup validation.");
