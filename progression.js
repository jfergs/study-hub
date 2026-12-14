/* Shared Study Hub session and progression rules. */
const Progression = (() => {
  const cosmetics = [
    { id: "starter", label: "Starter star", symbol: "✦", price: 0 },
    { id: "owl", label: "Study owl", symbol: "🦉", price: 30 },
    { id: "rocket", label: "Rocket", symbol: "🚀", price: 100 },
    { id: "crown", label: "Crown character", symbol: "👑", price: 200 },
    { id: "no-accessory", slot: "accessory", label: "No accessory", symbol: "", price: 0 },
    { id: "cap", slot: "accessory", label: "Graduation cap", symbol: "🎓", price: 20 },
    { id: "sparkles", slot: "accessory", label: "Sparkles", symbol: "✨", price: 45 },
    { id: "study-nook", slot: "room", label: "Sunny study nook", symbol: "🪴", price: 0 },
    { id: "library", slot: "room", label: "Library", symbol: "📚", price: 40 },
    { id: "secret-library", slot: "room", label: "Secret Library", price: 90 },
    { id: "observatory", slot: "room", label: "Observatory", symbol: "🔭", price: 80 },
    { id: "cyber-studio", slot: "room", label: "Cyberpunk Studio", price: 85 },
    { id: "pastel-nook", slot: "room", label: "Kawaii Pastel Nook", price: 65 },
    { id: "supreme-court", slot: "room", label: "Supreme Court", symbol: "⚖️", price: 0, badge: "us-civics-federalism/champion" },
    { id: "plain", slot: "clothing", label: "Classic outfit", symbol: "", price: 0 },
    { id: "artist", slot: "clothing", label: "Artist overalls", symbol: "🎨", price: 45 },
    { id: "goth", slot: "clothing", label: "Goth velvet jacket", price: 45 },
    { id: "cyber", slot: "clothing", label: "Cyberpunk utility jacket", price: 45 },
    { id: "preppy", slot: "clothing", label: "Preppy school cardigan", price: 45 },
    { id: "equestrian", slot: "clothing", label: "Equestrian riding jacket", price: 45 },
    { id: "farmer", slot: "clothing", label: "Farmer field overalls", price: 45 },
    { id: "tweed", slot: "clothing", label: "Dark academia tweed", price: 40 },
    { id: "pastel", slot: "clothing", label: "Pastel bunny hoodie", price: 35 },
    { id: "scholar-robe", slot: "clothing", label: "Scholar’s midnight robe", price: 0, level: 10 },
    { id: "hacker-visor", slot: "accessory", label: "Hacker visor", price: 30 },
    { id: "scholar-hood", slot: "accessory", label: "Scholar’s gem hood", price: 0, level: 10 },
    { id: "no-prop", slot: "prop", label: "No handheld", price: 0 },
    { id: "scholar-book", slot: "prop", label: "Scholar’s floating book", price: 0, level: 10 },
    { id: "cocoa", slot: "prop", label: "Mug of cocoa", price: 15 },
    { id: "no-glasses", slot: "eyewear", label: "No eyewear", price: 0 },
    { id: "round-glasses", slot: "eyewear", label: "Round reading glasses", price: 20 },
    { id: "no-bag", slot: "gear", label: "No bag", price: 0 },
    { id: "satchel", slot: "gear", label: "Leather book satchel", price: 25 },
    { id: "calm-face", slot: "expression", label: "Calm", price: 0 },
    { id: "smile-face", slot: "expression", label: "Bright smile", price: 0 },
    { id: "straw-hat", slot: "accessory", label: "Woven sunhat", price: 25 },
    { id: "natural", slot: "hair", label: "Classic hairstyle", symbol: "", price: 0 },
    { id: "rainbow", slot: "hair", label: "Rainbow fringe", symbol: "🌈", price: 25 },
    { id: "coils", slot: "hair", label: "Rounded coils", price: 0 },
    { id: "braids", slot: "hair", label: "Chestnut twin braids", price: 25 },
    { id: "mint-sweep", slot: "hair", label: "Mint cyber sweep", price: 25 },
    { id: "base-tone", slot: "tone", label: "Character default", price: 0 },
    { id: "fair-tone", slot: "tone", label: "Fair", price: 0 },
    { id: "peach-tone", slot: "tone", label: "Peach", price: 0 },
    { id: "golden-tone", slot: "tone", label: "Golden", price: 0 },
    { id: "warm-brown-tone", slot: "tone", label: "Warm brown", price: 0 },
    { id: "deep-brown-tone", slot: "tone", label: "Deep brown", price: 0 },
    { id: "no-pet", slot: "pet", label: "No pet", symbol: "", price: 0 },
    { id: "shadow-cat", slot: "pet", label: "Shadow cat", symbol: "🐈‍⬛", price: 70 },
    { id: "calico", slot: "pet", label: "Calico study cat", price: 55 },
    { id: "daylight", slot: "background", label: "Daylight", symbol: "", price: 0 },
    { id: "stars", slot: "background", label: "Starry sky", symbol: "🌌", price: 35 }
  ];
  const rules = { version: 1, masteryPoints: 10, reviewPoints: 2, reviewLimit: 3 };
  const defaults = { character: "starter", accessory: "no-accessory", room: "study-nook",
    clothing: "plain", hair: "natural", pet: "no-pet", background: "daylight", prop: "no-prop",
    eyewear: "no-glasses", gear: "no-bag", expression: "calm-face", tone: "base-tone" };
  const fresh = () => ({ version: 1, modules: {}, ledger: {}, owned: Object.values(defaults), equipped: "starter", badges: {} });
  const design = data => ({ ...defaults, character: data.equipped, ...data.design });
  const emptyModule = () => ({ history: [], stats: {}, sessions: {}, active: {} });
  const concept = q => q.conceptId || q.id;
  const balance = data => Object.values(data.ledger).reduce((sum, event) => sum + event.delta, 0);
  const powerups = {
    fifty: { label: "50/50", price: 12, text: "Remove two incorrect choices." },
    hint: { label: "Oracle", price: 8, text: "Reveal a study hint." },
    retry: { label: "Second Chance", price: 10, text: "Check your selection and retry once if incorrect." },
    swap: { label: "Question Swap", price: 15, text: "Replace an unanswered question with another concept on the same topic." },
    book: { label: "Open Book", price: 14, text: "Show relevant study notes." }
  };
  const modes = ["exam", "adaptive", "boss", "chapter", "quest"];
  const furniture = {
    lamp: { label: "Reading lamp", price: 25, x: 28, y: 83, action: "Toggle lamp" },
    shelf: { label: "Study shelf", price: 45, x: 130, y: 82, action: "Open study notes" },
    planter: { label: "Herb planter", price: 20, x: 128, y: 67, action: "Water herbs" }
  };
  function furnish(data, room, id, date) {
    if (!cosmetics.some(item => item.id === room && item.slot === "room") ||
        design(data).room !== room || !Object.hasOwn(furniture, id)) return false;
    const key = `furniture/${room}/${id}`;
    if (data.ledger[key] || balance(data) < furniture[id].price) return false;
    data.ledger[key] = { delta: -furniture[id].price, date, rulesVersion: rules.version };
    return true;
  }
  const cutawayRooms = new Set(["study-nook", "secret-library", "cyber-studio", "pastel-nook"]);
  const cutawayAnchors = { lamp: [53, 77], shelf: [109, 75], planter: [65, 64] };
  const roomFurniture = (data, room) => Object.entries(furniture)
    .filter(([id]) => Object.hasOwn(data.ledger, `furniture/${room}/${id}`))
    .map(([id, item]) => {
      if (!cutawayRooms.has(room)) return [id, item];
      const [x, y] = cutawayAnchors[id];
      return [id, { ...item, x, y }];
    });
  const dayKey = (date = new Date()) => {
    const d = new Date(date);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  };
  function player(data) {
    const xp = Object.values(data.ledger).reduce((sum, event) => sum + (event.xp ?? Math.max(0, event.delta) * 5), 0);
    const level = Math.floor(xp / 150) + 1;
    const stats = Object.values(data.modules).flatMap(m => Object.values(m.stats));
    const days = new Set(Object.values(data.modules).flatMap(m => Object.values(m.sessions)
      .filter(s => s.result).map(s => dayKey(s.result.date))));
    const date = new Date();
    if (!days.has(dayKey(date))) date.setDate(date.getDate() - 1);
    let streak = 0;
    while (days.has(dayKey(date))) { streak++; date.setDate(date.getDate() - 1); }
    return { xp, level, title: level >= 10 ? "Scholar" : level >= 4 ? "Knowledge Explorer" : "Apprentice",
      answered: stats.reduce((sum, s) => sum + s.seen, 0), correct: stats.reduce((sum, s) => sum + s.right, 0), streak };
  }

  function purchasePower(data, id, date) {
    if (!Object.hasOwn(powerups, id) || balance(data) < powerups[id].price) return false;
    const inventory = data.powerups ||= {};
    inventory[id] = (inventory[id] || 0) + 1;
    data.ledger["power/" + Object.keys(data.ledger).length] = { delta: -powerups[id].price, date };
    return true;
  }

  function usePower(data, session, index, id, guide, shuffle) {
    if (session.result || !["boss", "adaptive", "chapter"].includes(session.mode) ||
        !Object.hasOwn(powerups, id) || !data.powerups?.[id]) return false;
    const q = session.questions[index];
    const used = session.powers ||= {};
    if (!q || used[index] || session.assists[index]) return false;
    const answer = session.answers[index];
    if (id === "retry") {
      if (answer === undefined) return false;
      if (answer !== q.answer) {
        session.assists[index] = [answer];
        delete session.answers[index];
      }
    } else {
      if (answer !== undefined) return false;
      if (id === "fifty") {
        if (q.options.length !== 4) return false;
        session.assists[index] = shuffle(q.options.map((_, i) => i).filter(i => i !== q.answer)).slice(0, 2);
      }
      if (id === "swap") {
        const seen = new Set([...session.questions.map(concept), ...(session.swapped || [])]);
        const replacement = shuffle(guide.questions).find(item => item.topic === q.topic && !seen.has(concept(item)));
        if (!replacement) return false;
        (session.swapped ||= []).push(concept(q));
        session.questions[index] = replacement;
      }
      if (id === "hint" && !q.hint || id === "book" && !q.notes) return false;
    }
    used[index] = id;
    data.powerups[id]--;
    return true;
  }

  function select(questions, count, stats, adaptive, shuffle) {
    const variants = new Map();
    for (const q of shuffle(questions)) if (!variants.has(concept(q))) variants.set(concept(q), q);
    const unique = [...variants.values()];
    if (adaptive) {
      const rank = q => {
        const s = stats[concept(q)];
        if (!s) return 1;
        if (s.lastCorrect === false) return 0;
        return s.mastered ? 3 : 2;
      };
      return unique.sort((a, b) => rank(a) - rank(b) ||
        (stats[concept(a)]?.lastSeen || "").localeCompare(stats[concept(b)]?.lastSeen || "")).slice(0, count);
    }
    const topics = new Map();
    for (const q of unique) {
      if (!topics.has(q.topic)) topics.set(q.topic, []);
      topics.get(q.topic).push(q);
    }
    const groups = [...topics.values()];
    const selected = [];
    while (selected.length < count && groups.some(group => group.length)) {
      for (const group of groups) if (group.length && selected.length < count) selected.push(group.pop());
    }
    return shuffle(selected);
  }

  function migrate(raw, questions) {
    const module = emptyModule();
    const known = new Map(questions.map(q => [q.id, concept(q)]));
    const legacy = JSON.parse(raw || "{}");
    module.history = (Array.isArray(legacy?.attempts) ? legacy.attempts : [])
      .filter(a => a && Number.isFinite(a.score) && a.score >= 0 && a.score <= 100)
      .slice(-25).map(a => ({ ...a, mode: a.adaptive ? "adaptive" : "exam", legacy: true }));
    for (const [id, value] of Object.entries(legacy?.stats || {})) {
      if (!known.has(id) || !Number.isSafeInteger(value?.seen) || !Number.isSafeInteger(value?.right) ||
          value.right < 0 || value.seen < value.right) continue;
      const s = module.stats[known.get(id)] ||= { seen: 0, right: 0, mastered: false };
      s.seen += value.seen;
      s.right += value.right;
    }
    return module;
  }

  function assist(session, index, shuffle) {
    const q = session.questions[index];
    if (session.result || session.mode !== "adaptive" || q?.options.length !== 4 ||
        session.answers[index] !== undefined || session.assists[index] || Object.keys(session.assists).length >= 3) return false;
    session.assists[index] = shuffle(q.options.map((_, i) => i).filter(i => i !== q.answer)).slice(0, 2);
    return true;
  }

  function complete(data, moduleId, session, date) {
    if (session.result) return session.result;
    const module = data.modules[moduleId];
    if (!session.questions.length || !session.questions.every((q, i) => Number.isInteger(session.answers[i]) &&
        session.answers[i] >= 0 && session.answers[i] < q.options.length &&
        !session.assists[i]?.includes(session.answers[i]))) throw new Error("Answer every question before submitting.");
    let correct = 0;
    let points = 0;
    let assisted = 0;
    session.questions.forEach((q, index) => {
      const key = concept(q);
      const s = module.stats[key] ||= { seen: 0, right: 0, mastered: false };
      const ok = session.answers[index] === q.answer;
      const helped = !!(session.assists[index] || session.powers?.[index]);
      correct += Number(ok);
      assisted += Number(helped);
      s.seen++;
      s.right += Number(ok);
      const redeemed = s.missed && ok && !helped && !s.redeemed;
      if (!ok) s.missed = true;
      s.lastCorrect = ok && !helped;
      s.lastSeen = date;
      const bucket = helped ? "assisted" : "independent";
      (s[bucket] ||= { seen: 0, right: 0 }).seen++;
      s[bucket].right += Number(ok);
      if (!ok || helped) return;
      const first = !s.mastered;
      s.mastered = true;
      if (!first && !redeemed && ((s.reviews || 0) >= rules.reviewLimit || s.rewardDay === dayKey(date))) return;
      if (!first) s.reviews = (s.reviews || 0) + 1;
      s.rewardDay = dayKey(date);
      if (redeemed) s.redeemed = true;
      const difficulty = q.difficulty === "advanced" ? 3 : q.difficulty === "intermediate" ? 2 : 0;
      const delta = (first ? rules.masteryPoints + difficulty : rules.reviewPoints) + (redeemed ? 3 : 0);
      const id = JSON.stringify([moduleId, first ? "mastery" : session.id, key]);
      if (data.ledger[id]) return;
      data.ledger[id] = { delta, xp: delta * 5, moduleId, conceptId: key, sessionId: session.id, date, rulesVersion: rules.version };
      points += delta;
    });
    const badges = [];
    const unlock = (id, label, condition) => {
      if (!condition || data.badges[id]) return;
      data.badges[id] = { label, date };
      badges.push(label);
    };
    unlock("first-session", "First practice completed", true);
    unlock(moduleId + "/ten", "Ten concepts mastered", Object.values(module.stats).filter(s => s.mastered).length >= 10);
    unlock(moduleId + "/perfect", "Perfect unassisted exam", session.mode === "exam" && correct === session.questions.length);
    unlock("redemption", "Comeback Kid", Object.values(module.stats).some(s => s.redeemed));
    unlock("century", "Big Brain Energy", player(data).correct >= 100);
    let run = 0;
    const streak = session.questions.some((q, i) => {
      run = session.answers[i] === q.answer && !session.assists[i] && !session.powers?.[i] ? run + 1 : 0;
      return run >= 10;
    });
    unlock("unstoppable", "Unstoppable", streak);
    if (session.mode === "chapter" && assisted === 0 && correct / session.questions.length >= .8) {
      (module.chapters ||= {})[session.chapter] = date;
      unlock(moduleId + "/campaign", "Campaign Graduate", Object.keys(module.chapters).length >= session.chapterCount);
    }
    if (session.mode === "quest") (module.quests ||= {})[session.day] = true;
    if (session.conceptCount) unlock(moduleId + "/champion", "Subject Champion",
      Object.values(module.stats).filter(s => s.mastered).length >= session.conceptCount);
    const size = session.questions.length;
    session.result = { date, size, correct, score: Math.round(correct / size * 100), mode: session.mode, assisted, points, badges };
    module.history = [...module.history, session.result].slice(-25);
    delete module.active[session.key];
    return session.result;
  }

  function buy(data, id, date) {
    const item = cosmetics.find(entry => entry.id === id);
    if (!item || item.badge && !data.badges[item.badge] || item.level && player(data).level < item.level) return false;
    if (!data.owned.includes(id)) {
      if (balance(data) < item.price) return false;
      if (item.price) data.ledger["cosmetic/" + id] = { delta: -item.price, date, rulesVersion: rules.version };
      data.owned.push(id);
    }
    if (item.slot) data.design = { ...design(data), [item.slot]: id };
    else {
      data.equipped = id;
      data.design = { ...design(data), character: id };
    }
    return true;
  }

  function validateBackup(data) {
    const record = value => value && typeof value === "object" && !Array.isArray(value) &&
      Object.keys(value).every(key => !["__proto__", "constructor", "prototype"].includes(key));
    const values = (value, check) => record(value) && Object.values(value).every(check);
    const integer = value => Number.isSafeInteger(value) && value >= 0;
    const strings = value => Array.isArray(value) && value.every(entry => typeof entry === "string");
    const summary = value => record(value) && integer(value.score) && value.score <= 100;
    const question = q => record(q) && [q.id, q.prompt, q.topic, q.explanation, q.source, concept(q)]
      .every(value => typeof value === "string") && !["__proto__", "constructor", "prototype"].includes(concept(q)) &&
      strings(q.options) && integer(q.answer) && q.answer < q.options.length;
    const session = s => record(s) && typeof s.id === "string" && typeof s.key === "string" &&
      modes.includes(s.mode) && Array.isArray(s.questions) && s.questions.length > 0 &&
      s.questions.length <= 60 && s.questions.every(question) && integer(s.position) && s.position < s.questions.length &&
      record(s.answers) && Object.entries(s.answers).every(([i, a]) => integer(a) && a < s.questions[i]?.options.length) &&
      record(s.assists) && Object.entries(s.assists).every(([i, removed]) => s.questions[i] &&
        Array.isArray(removed) && [1, 2].includes(removed.length) && new Set(removed).size === removed.length &&
        removed.every(a => integer(a) && a < s.questions[i].options.length && a !== s.questions[i].answer)) &&
      (!s.result || summary(s.result) && strings(s.result.badges) &&
        [s.result.points, s.result.correct, s.result.assisted, s.result.size].every(integer));
    const module = m => record(m) && Array.isArray(m.history) && m.history.every(summary) &&
      values(m.stats, s => record(s) && integer(s.seen) && integer(s.right) && s.right <= s.seen &&
        ["assisted", "independent"].every(key => s[key] === undefined || record(s[key]) &&
          integer(s[key].seen) && integer(s[key].right) && s[key].right <= s[key].seen) &&
        (!s.lastSeen || typeof s.lastSeen === "string")) &&
      values(m.sessions, session) && Object.entries(m.sessions).every(([id, s]) => id === s.id) &&
      record(m.active) && Object.entries(m.active).every(([key, id]) => typeof id === "string" &&
        Object.hasOwn(m.sessions, id) && m.sessions[id].key === key && !m.sessions[id].result);
    const known = id => cosmetics.some(item => item.id === id);
    if (!record(data) || data.version !== 1 || !values(data.modules, module) ||
        !values(data.ledger, e => record(e) && Number.isSafeInteger(e.delta) && (e.xp === undefined || integer(e.xp))) || !integer(balance(data)) ||
        !values(data.badges, b => record(b) && typeof b.label === "string") ||
        !strings(data.owned) || !data.owned.every(known) || !data.owned.includes("starter") ||
        !data.owned.includes(data.equipped) || data.powerups !== undefined &&
        (!record(data.powerups) || Object.entries(data.powerups).some(([id, count]) =>
          !Object.hasOwn(powerups, id) || !integer(count)))) throw new Error("This is not a valid Study Hub backup.");
    if (data.design !== undefined && (!record(data.design) || Object.entries(data.design).some(([slot, id]) => {
      const item = cosmetics.find(entry => entry.id === id);
      return !item || (item.slot || "character") !== slot ||
        (slot === "character" && id !== data.equipped) ||
        ((item.price > 0 || item.level) && !data.owned.includes(id));
    }))) throw new Error("This backup contains an invalid avatar or room.");
    return { version: 1, modules: data.modules, ledger: data.ledger, owned: data.owned, equipped: data.equipped,
      badges: data.badges, ...(data.design ? { design: data.design } : {}),
      ...(data.powerups ? { powerups: data.powerups } : {}) };
  }

  return { fresh, emptyModule, select, concept, migrate, assist, complete, buy, balance, cosmetics, design, furniture, furnish, roomFurniture, cutawayRooms,
    rules, validateBackup, powerups, purchasePower, usePower, player, dayKey, modes };
})();
if (typeof module !== "undefined") module.exports = Progression;
