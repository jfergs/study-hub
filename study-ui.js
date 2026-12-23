const StudyUI = (() => {
  // Optional art sets. Turn one on once its files are in art/.
  const StudyArtManifest = { awards: true };
  const roomArt = (roomId, tier) => Progression.art.room(roomId === "supreme-court" ? roomId : Progression.item(roomId)?.theme, tier || 1);
  const powerIcons = { fifty: "focus-brew", hint: "memory-tonic", retry: "stamina-tea", swap: "espresso-elixir", book: "open-book" };
  // Sprite keys ("look/<style>-<n>[-<level>]", "pet/<id>", "furniture/<id>") name art; Progression.art has the paths.
  const spritePath = key => {
    const [kind, id] = key.split("/");
    if (kind === "look") {
      const [, look, variant, level] = id.match(/^(.+?)-([123])(?:-([234]))?$/);
      return Progression.art.character(look, variant, Number(level || 1));
    }
    return kind === "pet" ? Progression.art.pet(id) : Progression.art.furniture(id);
  };
  // Upgraded outfits have their own art: <style>-<character>-<level>.png.
  const lookKey = (id, variant, level = 1) => "look/" + id + "-" + variant + (level > 1 ? "-" + level : "");
  const myLook = (id, variant) => lookKey(id, variant, current ? Progression.lookLevel(current, id) : 1);
  const thumb = entry => entry.slot === "look" ? spritePath(myLook(entry.id, Progression.design(current).variant)) :
    entry.slot === "pet" ? (entry.id === "no-pet" ? "" : spritePath("pet/" + entry.id)) : roomArt(entry.id, Progression.roomTier(current, entry.id));
  const images = new Map();
  // Layered characters: a hairless body plus a hair layer, lined up on the head. art/layers.json holds,
  // for every body and hairstyle, the head's center x, top y and width in that image's pixels.
  let layers = null;
  fetch("art/layers.json").then(response => response.ok ? response.json() : null).then(data => { layers = data; }).catch(() => {});
  const composites = new Map();
  // view is "" for the front, "-back" for the back view, or "-<pose>" for an activity pose. Back views and
  // poses exist only as hairless bodies (art/characters/<style>/back/ and poses/); hair is always layered on,
  // the character's own hairstyle unless another is picked. Back hair is art/hair/back/<id>.png; poses use the
  // front hair. The sleeping body lies with its head on the left: its anchor is measured on the body turned
  // upright (a quarter turn clockwise), so the hair goes on upright and the result turns back.
  function character(look, variant, level, hair, onload, view = "") {
    const lv = level > 1 ? "-" + level : "";
    const front = () => image(spritePath(lookKey(look, variant, level)), onload);
    if (!view && !hair) return front();
    if (!layers || !Progression.layeredLooks.has(look)) return front();
    const hairBase = hair || `${look}-${variant}`;
    const hairId = hairBase + (view === "-back" ? "-back" : "");
    const bodyName = `${look}-${variant}${lv}-body${view}`;
    const bodyAnchor = layers.bodies?.[bodyName];
    const hairAnchor = layers.hair?.[hairId];
    if (!bodyAnchor || !hairAnchor) return front();
    const key = bodyName + "+" + hairId;
    if (composites.has(key)) {
      const ready = composites.get(key);
      if (!(ready.complete && ready.naturalWidth) && onload) ready.addEventListener("load", onload, { once: true });
      return ready;
    }
    const result = new Image();
    composites.set(key, result);
    if (onload) result.addEventListener("load", onload, { once: true });
    const body = image(Progression.art.character(look, variant, level, view ? view.slice(1) : "body"));
    const strands = image(Progression.art.hair(hairBase, view === "-back"));
    const sleeping = view === "-sleep";
    const build = () => {
      if (!(body.complete && body.naturalWidth && strands.complete && strands.naturalWidth)) return;
      const [bx, btop, bw] = bodyAnchor;
      const [hx, htop, hw] = hairAnchor;
      const k = bw / hw;
      const W = sleeping ? body.naturalHeight : body.naturalWidth, H = sleeping ? body.naturalWidth : body.naturalHeight;
      const hairX = bx - hx * k, hairY = btop - htop * k, hairW = strands.naturalWidth * k, hairH = strands.naturalHeight * k;
      const left = Math.min(0, hairX), top = Math.min(0, hairY);
      const right = Math.max(W, hairX + hairW), bottom = Math.max(H, hairY + hairH);
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(right - left);
      canvas.height = Math.ceil(bottom - top);
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      if (sleeping) {   // turn the lying body upright: a quarter turn clockwise
        ctx.save(); ctx.translate(-left + W, -top); ctx.rotate(Math.PI / 2); ctx.drawImage(body, 0, 0); ctx.restore();
      } else ctx.drawImage(body, -left, -top);
      ctx.drawImage(strands, hairX - left, hairY - top, hairW, hairH);
      if (sleeping) {   // and lay it back down, head on the left
        const flat = document.createElement("canvas");
        flat.width = canvas.height; flat.height = canvas.width;
        const f = flat.getContext("2d");
        f.imageSmoothingEnabled = false;
        f.translate(0, canvas.width); f.rotate(-Math.PI / 2); f.drawImage(canvas, 0, 0);
        result.src = flat.toDataURL();
      } else result.src = canvas.toDataURL();
    };
    body.addEventListener("load", build, { once: true });
    strands.addEventListener("load", build, { once: true });
    build();
    // Until the layers load, show the character with their own hair.
    return result.complete && result.naturalWidth ? result : front();
  }
  const myCharacter = (look, variant, onload) =>
    character(look, variant, Progression.lookLevel(current, look), Progression.design(current).hair, onload);

  function image(path, onload) {
    let picture = images.get(path);
    if (!picture) {
      picture = new Image();
      picture.decoding = "async";
      picture.src = path;
      images.set(path, picture);
    }
    if (onload && !(picture.complete && picture.naturalWidth)) picture.addEventListener("load", onload, { once: true });
    return picture;
  }
  const coin = (size = 18) => `<img class="coin" src="art/icons/coin.png" alt="" width="${size}" height="${size}">`;
  const roomVisits = new Map();
  let closeup = false;
  let database;
  let current = Progression.fresh();
  const now = () => new Date().toISOString();

  function open() {
    return database ||= new Promise((resolve, reject) => {
      const request = indexedDB.open("study-hub", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("profile");
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Close other Study Hub windows and reload."));
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
    });
  }

  // Test mode keeps its own profile so real progress is never touched.
  const testMode = () => { try { return localStorage.getItem("study-hub:mode") === "test"; } catch { return false; } };
  const profileKey = () => testMode() ? "tester" : "learner";
  async function update(change = () => {}) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("profile", "readwrite");
      const store = transaction.objectStore("profile");
      const key = profileKey();
      const request = store.get(key);
      let data;
      let result;
      let failure;
      transaction.onabort = () => reject(failure || transaction.error || new Error("Save interrupted."));
      transaction.oncomplete = () => {
        current = data;
        renderHud();
        resolve(result);
      };
      request.onsuccess = () => {
        try {
          data = Progression.upgrade(request.result || (key === "tester" ? Progression.testProfile(now()) : Progression.fresh()), now());
          for (const g of guides) {
            if (data.modules[g.id]) continue;
            try {
              data.modules[g.id] = Progression.migrate(localStorage.getItem("progress:" + g.id), g.questions);
            } catch {
              data.modules[g.id] = Progression.emptyModule();
              data.modules[g.id].legacyWarning = true;
            }
          }
          result = change(data);
          store.put(data, key);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
    });
  }

  function renderTestBadge() {
    let badge = document.querySelector("#test-badge");
    if (!testMode()) { badge?.remove(); document.body.classList.remove("test-mode"); return; }
    document.body.classList.add("test-mode");
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "test-badge";
      badge.innerHTML = `<span>TEST MODE · everything unlocked</span><button type="button">Exit</button>`;
      badge.querySelector("button").onclick = () => {
        try { localStorage.removeItem("study-hub:mode"); } catch {}
        location.hash = "#profile";
        location.reload();
      };
      document.body.append(badge);
    }
  }
  function renderHud() {
    renderTestBadge();
    const player = Progression.player(current);
    document.querySelector("#credit-total").textContent = Progression.balance(current);
    document.querySelector("#hud-level").textContent = "LVL " + player.level;
    document.querySelector("#hud-xp").style.width = Math.round(player.into / player.needed * 100) + "%";
    const canvas = document.querySelector("#hud-portrait");
    const equipped = Progression.design(current);
    const look = myCharacter(equipped.look, equipped.variant, () => StudioArt.portrait(canvas, myCharacter(equipped.look, equipped.variant)));
    StudioArt.portrait(canvas, look);
  }

  function warning(error) {
    const message = document.querySelector("#save-status");
    if (message) message.textContent = error ? "Could not save. " + error.message : "Saved locally.";
  }

  async function refresh() {
    try { await update(); }
    catch (error) { warning(error); }
  }

  function progress(g) {
    const saved = current.modules[g.id] || Progression.emptyModule();
    return { attempts: saved.history, stats: saved.stats };
  }

  function chapters(g) {
    const plan = g.campaign || [...new Set(g.questions.map(q => q.topic))].map(topic => ({
      title: topic, questionTopics: [topic], lessons: []
    }));
    return plan.map(chapter => ({
      ...chapter,
      questions: g.questions.filter(q => chapter.questionTopics.includes(q.topic)),
      notes: chapter.lessons.map(index => g.topics[index]).filter(Boolean)
    }));
  }

  const modeNames = { adaptive: "Training Grounds", exam: "Exam Simulation",
    boss: "Boss Battle", chapter: "Chapter checkpoint", quest: "Daily Quest" };

  async function practice(g, mode, arg) {
    const plan = chapters(g);
    const chapter = Number(arg);
    const count = { adaptive: 20, boss: 45, chapter: 6, quest: 5 }[mode] || (arg === "60" ? 60 : 30);
    const day = Progression.dayKey();
    const key = mode + "/" + (mode === "chapter" ? chapter : mode === "quest" ? day : count);
    const hash = location.hash;
    try {
      const id = await update(data => {
        const m = data.modules[g.id];
        if (m.active[key]) return m.active[key];
        if (mode === "quest" && m.quests?.[day]) throw new Error("Today’s quest is complete. Come back tomorrow for a new one.");
        if (mode === "chapter" && (!plan[chapter] || chapter > 0 && !m.chapters?.[chapter - 1])) {
          throw new Error("Pass the previous chapter checkpoint to continue.");
        }
        if (mode === "boss" && Object.keys(m.chapters || {}).length < plan.length) {
          throw new Error("Clear every chapter checkpoint to unlock the Boss Battle.");
        }
        const id = crypto.randomUUID();
        const pool = mode === "chapter" ? plan[chapter].questions : mode === "quest" ?
          g.questions.filter(q => m.stats[Progression.concept(q)]?.seen) : g.questions;
        const questions = Progression.select(pool, count, m.stats, ["adaptive", "quest"].includes(mode), shuffle);
        if (!questions.length) throw new Error(mode === "quest" ? "Finish a practice session to unlock a review quest." : "This module has no practice questions.");
        m.sessions[id] = { id, key, mode, questions, answers: {}, assists: {}, position: 0,
          rulesVersion: Progression.rules.version, chapter: mode === "chapter" ? chapter : null,
          chapterCount: plan.length, conceptCount: new Set(g.questions.map(Progression.concept)).size, day };
        m.active[key] = id;
        return id;
      });
      if (hash === location.hash) showQuestion(g, id, hash);
    } catch (error) {
      if (hash === location.hash) app.innerHTML = `${back(g)}<section class="card notice"><h1>${esc(modeNames[mode] || "Practice")} locked</h1>
        <p role="alert">${esc(error.message)}</p><a class="button" href="#campaign/${g.id}">Back to the campaign</a></section>`;
    }
  }

  function showQuestion(g, id, hash) {
    const session = current.modules[g.id].sessions[id];
    if (session.result) return showResults(g, session);
    const i = session.position;
    const q = session.questions[i];
    const answered = Object.keys(session.answers).length;
    const total = session.questions.length;
    const remaining = 3 - Object.keys(session.assists).filter(index => !session.powers?.[index]).length;
    const power = session.powers?.[i];
    const canPower = ["adaptive", "boss", "chapter"].includes(session.mode);
    const picked = session.answers[i] !== undefined;
    const usable = key => !power && !session.assists[i] && (current.powerups?.[key] || 0) > 0 &&
      (key === "retry" ? picked : !picked && (key !== "hint" || q.hint) && (key !== "book" || q.notes));
    const tray = canPower ? `<section class="power-tray" aria-label="Power-ups">
      ${session.mode === "adaptive" ? `<button type="button" id="assist" class="power" ${!remaining || power || session.assists[i] || picked || q.options.length !== 4 ? "disabled" : ""}>
        <img src="art/icons/focus-brew.png" alt=""><span>Free 50/50</span><small>${remaining} left</small></button>` : ""}
      ${Object.entries(Progression.powerups).map(([key, item]) => `<button type="button" class="power" data-power="${key}" ${usable(key) ? "" : "disabled"}>
        <img src="art/icons/${powerIcons[key]}.png" alt=""><span>${esc(item.label)}</span><small>×${current.powerups?.[key] || 0}</small></button>`).join("")}
      <a class="power shop-link" href="#shop/supplies"><img src="art/icons/coins.png" alt=""><span>Shop</span></a>
    </section>` : "";
    const last = i === total - 1;
    app.innerHTML = `${back(g)}<section class="quiz-head">
        <div class="banner">${esc(modeNames[session.mode])}</div>
        <div class="quiz-meta"><span>Question ${i + 1} of ${total}</span><span>${answered} answered</span></div>
        <div class="meter" role="progressbar" aria-label="Answered" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${answered}"><span style="width:${answered / total * 100}%"></span></div>
      </section>
      <fieldset class="question-card">
        <legend class="sr-only">Question ${i + 1}</legend>
        <p class="prompt" id="prompt" tabindex="-1">${esc(q.prompt)}</p>
        <p class="tag">${esc(q.topic)}${q.difficulty ? " · " + esc(q.difficulty) : ""}</p>
        <div class="options">${q.options.map((option, j) => session.assists[i]?.includes(j) ? "" :
          `<label class="option"><input type="radio" name="answer" value="${j}" ${session.answers[i] === j ? "checked" : ""}>
          <span class="letter" aria-hidden="true">${"ABCD"[j]}</span><span>${esc(option)}</span></label>`).join("")}</div>
        ${session.assists[i] && !power ? `<p class="assist-note">50/50 used. This answer will not count toward mastery.</p>` : ""}
        ${power ? `<p class="assist-note">${esc(Progression.powerups[power]?.label || "Power-up")} used. This answer is assisted.
          ${power === "retry" ? (session.assists[i] ? "Choose another answer." : "Your first choice was correct.") : ""}</p>` : ""}
        ${power === "hint" ? `<p class="scroll-note">${esc(q.hint)}</p>` : ""}
        ${power === "book" ? `<p class="scroll-note">${esc(q.notes)}</p>` : ""}
      </fieldset>
      ${tray}
      <div class="quiz-nav">
        <button id="previous" class="secondary" ${i === 0 ? "disabled" : ""}>‹ Previous</button>
        ${last ? "" : `<button id="advance" class="${picked ? "" : "secondary"}">Next ›</button>`}
        <button id="finish" class="${answered === total ? "" : "secondary"}" ${answered !== total ? "disabled" : ""}>Submit answers</button>
      </div>
      <details class="jump"><summary>Jump to a question</summary>
        <label>Question <select id="jump">${session.questions.map((_, j) => `<option value="${j}" ${i === j ? "selected" : ""}>${j + 1}: ${session.answers[j] === undefined ? "Unanswered" : "Answered"}</option>`).join("")}</select></label>
      </details>
      <p id="save-status" class="muted" role="status">Saved on this device.</p>`;

    let busy = false;
    async function act(change, focus) {
      if (busy) return;
      busy = true;
      const controls = [...app.querySelectorAll("input, button, select")].filter(control => !control.disabled);
      controls.forEach(control => { control.disabled = true; });
      try {
        await update(data => {
          const live = data.modules[g.id].sessions[id];
          if (!live) throw new Error("This session is no longer available. Reopen the module.");
          if (!live.result) change(live, data);
        });
        if (hash !== location.hash) return;
        if (current.modules[g.id].sessions[id]?.result) {
          location.hash = "#result/" + g.id + "/" + id;
          return;
        }
        showQuestion(g, id, hash);
        (app.querySelector(focus) || app.querySelector("#prompt") || app).focus();
      } catch (error) {
        if (hash === location.hash) {
          showQuestion(g, id, hash);
          warning(error);
        }
      } finally { busy = false; }
    }
    app.querySelectorAll('input[name="answer"]').forEach(input => {
      input.onchange = () => act(live => {
        const option = Number(input.value);
        if (live.assists[i]?.includes(option)) throw new Error("That option was removed by an assist.");
        live.answers[i] = option;
      }, last ? "#finish" : "input:checked");
    });
    app.querySelector("#previous").onclick = () => act(live => { live.position = i - 1; }, "#prompt");
    const advance = app.querySelector("#advance");
    if (advance) advance.onclick = () => act(live => { live.position = i + 1; }, "#prompt");
    app.querySelector("#jump").onchange = event => {
      const position = Number(event.target.value);
      return act(live => { live.position = position; }, "#prompt");
    };
    app.querySelector("#finish").onclick = () => act((live, data) => Progression.complete(data, g.id, live, now()), "h1");
    const assist = app.querySelector("#assist");
    if (assist) assist.onclick = () => act(live => {
      if (!Progression.assist(live, i, shuffle)) throw new Error("The free 50/50 cannot be used here.");
    }, "#prompt");
    app.querySelectorAll("[data-power]").forEach(button => {
      button.onclick = () => act((live, data) => {
        if (!Progression.usePower(data, live, i, button.dataset.power, g, shuffle)) {
          throw new Error("This power-up cannot be used on the current answer.");
        }
      }, "#prompt");
    });
  }

  function unlockedBetween(before, after) {
    return Progression.cosmetics.filter(item => item.level && item.level > before && item.level <= after);
  }

  function showResults(g, session) {
    const r = session.result;
    const player = Progression.player(current);
    const topics = new Map();
    session.questions.forEach((q, i) => {
      const tally = topics.get(q.topic) || { right: 0, total: 0 };
      tally.total++;
      tally.right += Number(q.answer === session.answers[i]);
      topics.set(q.topic, tally);
    });
    const weak = [...topics].filter(([, s]) => s.right < s.total)
      .sort(([, a], [, b]) => a.right / a.total - b.right / b.total).slice(0, 3).map(([topic]) => topic);
    const levelUp = r.levelAfter > r.levelBefore;
    const unlocks = levelUp ? unlockedBetween(r.levelBefore, r.levelAfter) : [];
    const misses = session.questions.filter((q, i) => session.answers[i] !== q.answer).length;
    const passedChapter = r.mode === "chapter" && !r.assisted && r.correct / r.size >= Progression.rules.pass;
    const next = r.mode === "chapter" ? `<a class="button" href="#campaign/${g.id}">${passedChapter ? "Continue the campaign" : "Back to the campaign"}</a>` :
      `<a class="button" href="#adaptive/${g.id}">Train weak spots</a>`;
    app.innerHTML = `${back(g)}<section class="result-card">
        <div class="banner">${esc(modeNames[r.mode] || "Practice")} complete</div>
        <h1 tabindex="-1" class="score">${r.score}%</h1>
        <p>${r.correct} of ${r.size} correct${r.assisted ? ` · ${r.assisted} assisted` : ""}</p>
        <div class="reward-row">
          <span class="reward">${coin(24)} +${r.points}</span>
          ${r.xp !== undefined ? `<span class="reward xp">+${r.xp} XP</span>` : ""}
        </div>
        ${levelUp ? `<div class="level-up" role="status"><strong>Level up!</strong> You reached Level ${r.levelAfter}.
          ${unlocks.length ? `<span>Unlocked: ${unlocks.map(item => esc(item.label)).join(", ")}. <a href="#shop/looks">Claim in the Shop</a></span>` : ""}</div>` : ""}
        <div class="level-meter"><span>LVL ${player.level} · ${esc(player.title)}</span>
          <span class="meter"><span style="width:${Math.round(player.into / player.needed * 100)}%"></span></span>
          <small>${player.into} / ${player.needed} XP to Level ${player.level + 1}</small></div>
        ${r.mode === "chapter" ? `<p class="${passedChapter ? "good" : "bad"}">${passedChapter ? "Checkpoint cleared! The next chapter is open." : "Score at least 80% without assists to clear this checkpoint."}</p>` : ""}
        ${r.mode === "boss" && r.bonuses?.some(b => b.label === "Boss defeated") ? `<p class="good">Boss defeated!</p>` : ""}
        ${r.bonuses?.length ? `<ul class="bonus-list">${r.bonuses.map(b => `<li><span>${esc(b.label)}</span><span>${b.credits ? coin(16) + " +" + b.credits + " · " : ""}+${b.xp} XP</span></li>`).join("")}</ul>` : ""}
        ${r.badges.length ? `<div class="medals" role="status">${r.badges.map(label => `<span class="medal"><span aria-hidden="true">★</span>${esc(label)}</span>`).join("")}</div>` : ""}
        ${weak.length ? `<p>Review next: ${esc(weak.join(", "))}</p>` : ""}
        <div class="actions">${next}<a class="button secondary" href="#profile">Visit your room</a><a class="button secondary" href="#shop">Shop</a></div>
      </section>
      <details class="review" ${misses ? "open" : ""}><summary>Answer review${misses ? ` · ${misses} to review` : " · all correct"}</summary>
      ${session.questions.map((q, i) => {
        const answer = session.answers[i];
        const s = source(g, q.source);
        const ok = answer === q.answer;
        return `<article class="card question ${ok ? "is-right" : "is-wrong"}"><h3>${ok ? "Correct" : "Review"}: ${esc(q.prompt)}</h3>
          <p>Your answer: ${esc(q.options[answer])}${session.assists[i] || session.powers?.[i] ? " (assisted)" : ""}</p>
          ${ok ? "" : `<p>Best answer: ${esc(q.options[q.answer])}</p>`}<p>${esc(q.explanation)}</p>
          <a class="source" href="${esc(s.url)}" target="_blank" rel="noopener">Verify: ${esc(s.label)}</a></article>`;
      }).join("")}</details>`;
  }

  function sprites(items, furniture, redraw) {
    const map = new Map();
    if (items.pet.id !== "no-pet") {
      const petLv = items.petLevel ?? Progression.petLevel(current, items.pet.id);
      map.set("pet/" + items.pet.id, image(Progression.art.pet(items.pet.id, petLv), redraw));
    }
    // The scene looks the character up by style and character; the art follows the outfit level.
    const outfit = items.outfit ?? Progression.lookLevel(current, items.look.id);
    const hair = items.hair !== undefined ? items.hair : Progression.design(current).hair;
    map.set(lookKey(items.look.id, items.variant), character(items.look.id, items.variant, outfit, hair === "own" ? undefined : hair, redraw));
    if (Progression.poseArt.has(items.look.id)) for (const pose of Progression.poses) {
      map.set(lookKey(items.look.id, items.variant) + ":" + pose, character(items.look.id, items.variant, outfit, hair === "own" ? undefined : hair, redraw, "-" + pose));
    }
    if (Progression.backArt.has(items.look.id)) {
      map.set(lookKey(items.look.id, items.variant) + ":back", character(items.look.id, items.variant, outfit, hair === "own" ? undefined : hair, redraw, "-back"));
    }
    // Upgraded starter pieces use the art for their level.
    for (const [id, piece] of furniture) map.set("furniture/" + id, image(Progression.art.furniture(id, piece.level), redraw));
    return map;
  }

  // Earned badges show up on the room's award shelf. Each badge ID ends in the award's art name.
  const awardKinds = ["first-session", "ten", "unstoppable", "century", "redemption", "campaign", "boss", "perfect", "champion"];
  const awardsEarned = () => [...new Set(Object.keys(current.badges).map(id => id.split("/").pop()))]
    .filter(kind => awardKinds.includes(kind)).map(kind => [kind, awardKinds.indexOf(kind)]);
  function paint(canvas, items, furniture, visit, redraw) {
    const tier = visit.tier || Progression.roomTier(current, items.room.id);
    const background = image(roomArt(items.room.id, tier), redraw);
    const awards = visit.shareAwards ? visit.shareAwards.map(kind => [kind, awardKinds.indexOf(kind)]) : awardsEarned();
    const art = sprites(items, furniture, redraw);
    if (StudyArtManifest.awards) {
      // Each room theme has its own shelf finish; the cottage keeps the original oak.
      const theme = items.room.theme;
      art.set("award/shelf", image(Progression.art.shelf(theme), redraw));
      for (const [award] of awards) art.set("award/" + award, image(Progression.art.award(award), redraw));
    }
    return StudioArt.draw(canvas, items, background, { ...visit, tier, awards, furniture, closeup: visit.closeup, sprites: art });
  }

  const resolve = design => ({ look: Progression.item(design.look), variant: design.variant,
    pet: Progression.item(design.pet), room: Progression.item(design.room) });
  const variantPicker = (lookId, chosen) => `<div class="variant-picker" role="group" aria-label="Choose your character">
    ${Progression.variants.map(key => `<button type="button" class="tile variant" data-variant="${key}" aria-pressed="${key === chosen}" aria-label="Character ${key}">
      <img src="${spritePath(myLook(lookId, key))}" alt=""></button>`).join("")}</div>`;
  async function chooseVariant(variant, rerender) {
    try {
      await update(data => { if (!Progression.setVariant(data, variant)) throw new Error("That character is not available."); });
      await rerender();
      app.querySelector(`[data-variant="${variant}"]`)?.focus();
    } catch (failure) { warning(failure); }
  }

  const achievements = () => [
    ["first-session", "First practice completed", "Finish a practice session."],
    ["unstoppable", "Unstoppable", "Answer ten in a row correctly without assists."],
    ["century", "Big Brain Energy", "Answer 100 questions correctly."],
    ["redemption", "Comeback Kid", "Get a missed concept right on your own."],
    ...guides.flatMap(g => [
      [g.id + "/ten", "Ten concepts mastered", "Master ten concepts without assists."],
      [g.id + "/campaign", "Campaign Graduate", "Clear every chapter checkpoint."],
      [g.id + "/boss", "Boss Slayer", "Win the Boss Battle."],
      [g.id + "/perfect", "Perfect unassisted exam", "Score 100% in Exam Simulation."],
      [g.id + "/champion", "Subject Champion", "Master every concept. Unlocks the Supreme Court room."]
    ])
  ];

  async function profile() {
    const profileHash = location.hash;
    let error;
    try { await update(); } catch (failure) { error = failure; }
    if (location.hash !== profileHash) return;
    const equipped = Progression.design(current);
    const items = resolve(equipped);
    const player = Progression.player(current);
    const points = Progression.balance(current);
    const owned = slot => Progression.cosmetics.filter(item => item.slot === slot &&
      (current.owned.includes(item.id) || !item.price && !item.level && !item.badge));
    const tile = item => `<button type="button" class="tile ${equipped[item.slot] === item.id ? "is-equipped" : ""}" data-equip="${item.id}"
        aria-pressed="${equipped[item.slot] === item.id}">
        ${thumb(item) ? `<img src="${thumb(item)}" alt="" loading="lazy">` : `<span class="tile-empty" aria-hidden="true">—</span>`}
        <span>${esc(item.label)}</span><small>${equipped[item.slot] === item.id ? "Equipped" : "Equip"}</small></button>`;
    const earned = achievements();
    const tier = Progression.roomTier(current, items.room.id);
    const tiers = items.room.tiers || [items.room.label];
    app.innerHTML = `<section class="room-head">
        <div><div class="eyebrow">${esc(items.room.label)}${tiers.length > 1 ? ` · Tier ${tier} of ${tiers.length}` : ""}</div>
          <h1>${esc(tiers[tier - 1])}</h1></div>
        <div class="actions">${tier < tiers.length ? `<a class="button" href="#shop/rooms" data-upgrade-link>Upgrade room</a>` : ""}
          <a class="button secondary" href="#shop/decor">Decorate</a></div>
      </section>
      <section class="player-card">
        <canvas class="portrait" id="player-portrait" width="96" height="96" aria-hidden="true"></canvas>
        <div class="player-meter"><strong>Level ${player.level} · ${esc(player.title)}</strong>
          <span class="meter"><span style="width:${Math.round(player.into / player.needed * 100)}%"></span></span>
          <small>${player.into} / ${player.needed} XP to Level ${player.level + 1}</small></div>
        <div class="player-stats"><span>${coin(20)} ${points}</span><span class="streak">${player.streak}-day streak</span></div>
      </section>
      <div id="studio-preview" class="studio-scene" role="img" aria-label="${esc(items.look.label)} in the ${esc(items.room.label)}">
        <canvas width="720" height="600"></canvas>
        <div id="studio-fallback" class="studio-fallback" hidden>Loading your room…</div>
      </div>
      <div class="room-controls" aria-label="Walk around the room">
        <div class="dpad">
          <button class="secondary" data-walk="-9,0" aria-label="Walk left">◀</button>
          <button class="secondary" data-walk="0,-5" aria-label="Walk back">▲</button>
          <button class="secondary" data-walk="0,5" aria-label="Walk forward">▼</button>
          <button class="secondary" data-walk="9,0" aria-label="Walk right">▶</button>
        </div>
        <button id="room-interact" disabled>Interact</button>
        ${Progression.wildCards[items.look.id] ? `<button id="room-special" class="secondary">${esc(Progression.wildCards[items.look.id].button)}</button>` : ""}
        <button id="avatar-zoom" class="secondary" aria-pressed="${closeup}">Close-up</button>
        ${Progression.roomFurniture(current, items.room.id).length ? `<button id="arrange" class="secondary" aria-pressed="false">Move furniture</button>` : ""}
      </div>
      <div id="arrange-panel" class="arrange-panel" hidden>
        <label>Piece <select id="piece">${Progression.roomFurniture(current, items.room.id).map(([id, entry]) =>
          `<option value="${id}">${esc(entry.label)}</option>`).join("")}</select></label>
        <button id="flip-piece" type="button" class="secondary">Flip</button>
        <span class="muted">Drag furniture in the room, tap a tile, or use the arrows. Pieces turn to face out from the nearest wall.</span>
      </div>
      <p id="room-message" class="muted" role="status">Your character wanders on their own. Tap the floor or use the arrows to take over.</p>
      <section class="share-card">
        <h2>Share your room</h2>
        <p class="muted">Friends open your link to visit your room on their own device. It shares your character, room, furniture and awards, nothing else.</p>
        <div class="actions"><button id="share-room">Share my room</button></div>
        <p id="share-status" role="status"></p>
        <form id="visit-form" class="visit-form">
          <label for="visit-code">Visit a friend: paste their link or code</label>
          <div class="visit-row"><input id="visit-code" autocomplete="off" spellcheck="false" placeholder="Room link or code"><button class="secondary">Visit</button></div>
        </form>
      </section>
      <h2 class="section-title">Your style</h2>
      <div class="tile-grid">${owned("look").map(tile).join("")}
        <a class="tile tile-more" href="#shop/looks"><img src="art/icons/coins.png" alt=""><span>More styles</span><small>Shop</small></a></div>
      ${Progression.hairStyles.length && Progression.layeredLooks.has(items.look.id) ? `<h2 class="section-title">Hair</h2>
        <div class="tile-grid hair-grid" role="group" aria-label="Choose a hairstyle">
          <button type="button" class="tile" data-hair="own" aria-pressed="${!Progression.design(current).hair}"><span class="tier-soon" aria-hidden="true">★</span><span>Original</span></button>
          ${Progression.hairStyles.map(style => `<button type="button" class="tile" data-hair="${style.id}" aria-pressed="${Progression.design(current).hair === style.id}">
            <img src="${Progression.art.hair(style.id)}" alt=""><span>${esc(style.label)}</span></button>`).join("")}</div>` : ""}
      <h2 class="section-title">Pick your ${esc(items.look.label)} character</h2>
      ${variantPicker(items.look.id, items.variant)}
      <h2 class="section-title">Pets</h2>
      <div class="tile-grid">${owned("pet").map(tile).join("")}
        <a class="tile tile-more" href="#shop/pets"><img src="${Progression.art.pet("owl")}" alt=""><span>Adopt a pet</span><small>Shop</small></a></div>
      <h2 class="section-title">Rooms</h2>
      <div class="tile-grid rooms">${owned("room").map(tile).join("")}
        <a class="tile tile-more" href="#shop/rooms"><img src="art/icons/coin-bag.png" alt=""><span>New rooms</span><small>Shop</small></a></div>
      <p id="studio-status" role="status"></p>
      <h2 class="section-title">Achievements</h2>
      <div class="medal-grid">${earned.map(([id, label, description]) => `<div class="medal-card ${current.badges[id] ? "earned" : ""}">
        <span class="medal-icon" aria-hidden="true">${current.badges[id] ? "★" : "☆"}</span><strong>${esc(label)}</strong>
        <small>${current.badges[id] ? "Earned " + esc(Progression.dayKey(current.badges[id].date)) : esc(description)}</small></div>`).join("")}</div>
      <p class="muted">Backups and the parent view are under <a href="#parent">Stats</a>.</p>
      <p id="save-status" role="status">${Object.values(current.modules).some(m => m.legacyWarning) ? "Some older progress could not be read. The original browser record was kept." : ""}</p>`;
    if (error) warning(error);
    const portrait = app.querySelector("#player-portrait");
    const lookImage = myCharacter(items.look.id, items.variant, () => StudioArt.portrait(portrait, myCharacter(items.look.id, items.variant)));
    StudioArt.portrait(portrait, lookImage);

    const scene = app.querySelector("#studio-preview");
    const canvas = scene.querySelector("canvas");
    const interact = app.querySelector("#room-interact");
    const roomMessage = app.querySelector("#room-message");
    const navButtons = [...app.querySelectorAll("[data-walk]")];
    const roomId = items.room.id;
    if (!roomVisits.has(roomId)) roomVisits.set(roomId, { position: { s: .55, t: .55 }, lit: false, watered: false });
    const visit = roomVisits.get(roomId);
    const installed = Progression.roomFurniture(current, roomId);
    const pieceSelect = app.querySelector("#piece");
    let nearby;
    let editing = false;
    const tierNow = Progression.roomTier(current, roomId);
    const frame = () => StudioArt.layout(roomId, image(roomArt(roomId, tierNow)), tierNow, !!items.room.shell);
    // The character lives in the room: it wanders and uses furniture until the player steps in.
    const life = RoomLife.create({ visit, pieces: () => installed, frame, clamp: StudioArt.clamp, toScreen: StudioArt.toScreen,
      onDone: (piece, activity) => {
        roomMessage.textContent = `You ${activity.verb}.`;
        if (activity.notes) {
          const notes = document.createElement("a");
          notes.href = "#study/" + guides[0].id;
          notes.textContent = "Open your study notes";
          roomMessage.append(" ", notes, ".");
        }
      } });
    let label = "";
    let pending = null;
    function drawRoom() {
      if (!scene.isConnected) return;
      // While dragging, draw the piece on the tile under the finger.
      const shown = pending ? installed.map(([id, piece]) => id === pending.id
        ? [id, { ...piece, s: pending.s, t: pending.t, flip: Progression.flippedAt(id, pending.s, pending.t, piece.manual) }] : [id, piece]) : installed;
      const drawn = paint(canvas, items, shown, { ...visit, closeup, editing, selected: editing && pieceSelect?.value,
        grid: editing && Progression.gridFor(current, roomId), ghost: editing && ghost() }, drawRoom);
      canvas.hidden = !drawn;
      scene.querySelector("#studio-fallback").hidden = drawn;
      nearby = editing ? null : life.nearby();
      const next = nearby ? RoomLife.activityFor(nearby[0], nearby[1]).button : "Interact";
      if (next !== label) interact.textContent = label = next;
      interact.disabled = !drawn || editing || !nearby;
    }
    let last = performance.now();
    function tick(now) {
      if (!scene.isConnected) return;
      if (!editing) life.update((now - last) / 1000, now);
      last = now;
      drawRoom();
      requestAnimationFrame(tick);
    }
    const pieceById = id => installed.find(([piece]) => piece === id)?.[1];
    // Furniture sits on floor tiles. While arranging, the selected piece shows which tiles it covers:
    // green when they are free, red when another piece is in the way.
    function ghost() {
      const id = pieceSelect?.value;
      const piece = pieceById(id);
      if (!piece) return null;
      return pending?.id === id ? pending : Progression.freeCell(current, roomId, id, piece.s, piece.t);
    }
    let saving = Promise.resolve();
    function commit(id, spot) {
      const piece = pieceById(id);
      if (!piece) return false;
      const target = Progression.freeCell(current, roomId, id, spot.s, spot.t);
      if (!target.ok) {
        roomMessage.textContent = `That spot is taken. Try another tile for the ${piece.label.toLowerCase()}.`;
        return false;
      }
      Object.assign(piece, { s: target.s, t: target.t, cell: target.cell, flip: Progression.flippedAt(id, target.s, target.t, piece.manual) });
      // Update the in-memory copy now so the next move sees the new position before the save finishes.
      ((current.layout ||= {})[roomId] ||= {})[id] = [Math.round(target.s * 1000) / 1000, Math.round(target.t * 1000) / 1000];
      saving = saving.then(() => update(data => { Progression.moveFurniture(data, roomId, id, target.s, target.t); }))
        .catch(error => { roomMessage.textContent = "Could not save the move. " + error.message; });
      roomMessage.textContent = `Moved the ${piece.label.toLowerCase()}.`;
      return true;
    }
    const walk = target => { if (!closeup) life.goTo(target); };
    // In arrange mode the arrows step one tile along the floor's two directions.
    const tileSteps = { "-9,0": [-1, 0], "9,0": [1, 0], "0,-5": [0, -1], "0,5": [0, 1] };
    const tileArrows = { "-9,0": "↖", "9,0": "↘", "0,-5": "↗", "0,5": "↙" };
    const walkArrows = { "-9,0": "◀", "9,0": "▶", "0,-5": "▲", "0,5": "▼" };
    navButtons.forEach(button => {
      button.onclick = () => {
        const [dx, dy] = button.dataset.walk.split(",").map(Number);
        if (editing) {
          const id = pieceSelect.value;
          const piece = pieceById(id);
          if (!piece) return;
          const n = Progression.gridFor(current, roomId);
          const [di, dj] = tileSteps[button.dataset.walk];
          const here = Progression.freeCell(current, roomId, id, piece.s, piece.t).cell;
          const i = Math.max(0, Math.min(n - here.size, here.i + di));
          const j = Math.max(0, Math.min(n - here.size, here.j + dj));
          if (i === here.i && j === here.j) { roomMessage.textContent = "That's the edge of the room."; return; }
          commit(id, { s: (i + here.size / 2) / n, t: (j + here.size / 2) / n });
          drawRoom();
          return;
        }
        walk(StudioArt.step(frame(), visit.position, dx * 1.4, dy * 1.4));
      };
    });
    const toUnits = event => {
      const bounds = canvas.getBoundingClientRect();
      return [(event.clientX - bounds.left) / bounds.width * StudioArt.UNITS.w, (event.clientY - bounds.top) / bounds.height * StudioArt.UNITS.h];
    };
    let dragging = null;
    canvas.onpointerdown = event => {
      if (!editing) return;
      const [x, y] = toUnits(event);
      const id = StudioArt.hitTest(canvas, x, y);
      if (!id) {
        // Tapping an empty tile moves the selected piece there.
        const spot = StudioArt.toFloor(frame(), x, y);
        if (pieceSelect.value && StudioArt.onFloor(spot)) commit(pieceSelect.value, spot);
        drawRoom();
        return;
      }
      const piece = pieceById(id);
      const [px, py] = StudioArt.toScreen(frame(), piece);
      dragging = { id, dx: px - x, dy: py - y, moved: false };
      pieceSelect.value = id;
      canvas.setPointerCapture(event.pointerId);
      event.preventDefault();
      roomMessage.textContent = `Selected the ${piece.label.toLowerCase()}. Drag it, tap a tile, or use the arrows.`;
      drawRoom();
    };
    canvas.onpointermove = event => {
      if (!dragging) return;
      const [x, y] = toUnits(event);
      const spot = StudioArt.toFloor(frame(), x + dragging.dx, y + dragging.dy);
      pending = { id: dragging.id, ...Progression.freeCell(current, roomId, dragging.id, Math.min(1, Math.max(0, spot.s)), Math.min(1, Math.max(0, spot.t))) };
      dragging.moved = true;
      drawRoom();
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      if (!dragging) return;
      if (dragging.moved && pending) commit(dragging.id, pending);
      pending = null;
      dragging = null;
      drawRoom();
    };
    canvas.onclick = event => {
      if (closeup || editing) return;
      const [x, y] = toUnits(event);
      const spot = StudioArt.toFloor(frame(), x, y);
      if (StudioArt.onFloor(spot)) walk(spot);
    };
    const arrange = app.querySelector("#arrange");
    if (arrange) arrange.onclick = () => {
      editing = !editing;
      arrange.setAttribute("aria-pressed", String(editing));
      arrange.textContent = editing ? "Done moving" : "Move furniture";
      app.querySelector("#arrange-panel").hidden = !editing;
      app.querySelector("#avatar-zoom").disabled = editing;
      navButtons.forEach(button => {
        button.setAttribute("aria-label", button.getAttribute("aria-label").replace(editing ? "Walk" : "Move piece", editing ? "Move piece" : "Walk"));
        button.textContent = (editing ? tileArrows : walkArrows)[button.dataset.walk];
      });
      scene.classList.toggle("is-editing", editing);
      life.pause(editing);
      roomMessage.textContent = editing ? "Drag a piece onto the grid, or pick one and tap a tile. Green means the spot is free." : "Furniture saved. Tap the floor to walk around.";
      drawRoom();
    };
    if (pieceSelect) pieceSelect.onchange = drawRoom;
    const flipButton = app.querySelector("#flip-piece");
    if (flipButton) flipButton.onclick = () => {
      const id = pieceSelect.value;
      const piece = pieceById(id);
      if (!piece) return;
      piece.manual = !piece.manual;
      piece.flip = !piece.flip;
      const spot = [Math.round(piece.s * 1000) / 1000, Math.round(piece.t * 1000) / 1000];
      ((current.layout ||= {})[roomId] ||= {})[id] = piece.manual ? [...spot, 1] : spot;
      const want = piece.manual;
      saving = saving.then(() => update(data => {
        const saved = Progression.roomFurniture(data, roomId).find(([entry]) => entry === id)?.[1];
        if (saved && saved.manual !== want) Progression.flipFurniture(data, roomId, id);
      }))
        .catch(error => { roomMessage.textContent = "Could not save the change. " + error.message; });
      roomMessage.textContent = `Flipped the ${piece.label.toLowerCase()}.`;
      drawRoom();
    };
    interact.onclick = () => { if (nearby) life.use(nearby[0]); };
    const specialButton = app.querySelector("#room-special");
    if (specialButton) specialButton.onclick = () => { if (!editing && !closeup) life.special(Progression.wildCards[items.look.id]); };
    app.querySelector("#avatar-zoom").onclick = event => {
      closeup = !closeup;
      event.currentTarget.setAttribute("aria-pressed", String(closeup));
      navButtons.forEach(button => { button.disabled = closeup; });
      drawRoom();
    };
    navButtons.forEach(button => { button.disabled = closeup; });
    requestAnimationFrame(tick);
    app.querySelectorAll("[data-variant]").forEach(button => { button.onclick = () => chooseVariant(button.dataset.variant, profile); });
    app.querySelectorAll("[data-hair]").forEach(button => {
      button.onclick = async () => {
        try {
          await update(data => { if (!Progression.setHair(data, button.dataset.hair)) throw new Error("That hairstyle is not available."); });
          await profile();
          app.querySelector(`[data-hair="${button.dataset.hair}"]`)?.focus();
        } catch (failure) { warning(failure); }
      };
    });
    app.querySelector("#share-room").onclick = async () => {
      const status = app.querySelector("#share-status");
      try {
        const link = location.origin + location.pathname + "#visit/" + await encodeShare(Progression.shareRoom(current));
        if (navigator.share) {
          try { await navigator.share({ title: "Visit my StudyHub room", url: link }); status.textContent = "Shared."; return; }
          catch (error) { if (error.name === "AbortError") return; }
        }
        await navigator.clipboard.writeText(link);
        status.textContent = "Link copied. Paste it in a message to a friend.";
      } catch {
        status.textContent = "Copy this link: ";
        const field = document.createElement("input");
        field.readOnly = true;
        field.value = location.origin + location.pathname + "#visit/" + await encodeShare(Progression.shareRoom(current));
        status.append(field);
        field.select();
      }
    };
    app.querySelector("#visit-form").onsubmit = event => {
      event.preventDefault();
      const value = app.querySelector("#visit-code").value.trim();
      const code = value.includes("#visit/") ? value.split("#visit/")[1] : value;
      if (code) location.hash = "#visit/" + code.replace(/[^A-Za-z0-9._-]/g, "");
    };
    app.querySelectorAll("[data-equip]").forEach(button => {
      button.onclick = async () => {
        const id = button.dataset.equip;
        try {
          await update(data => { if (!Progression.buy(data, id, now())) throw new Error("That item is not available yet."); });
          await profile();
          const status = app.querySelector("#studio-status");
          if (status) status.textContent = Progression.item(id).label + " equipped.";
          app.querySelector(`[data-equip="${id}"]`)?.focus();
        } catch (failure) {
          const status = app.querySelector("#studio-status");
          if (status) status.textContent = failure.message;
        }
      };
    });
  }

  // Share codes: compact JSON, compressed when the browser can, in URL-safe base64. "1." = compressed, "0." = plain.
  const toBase64Url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const fromBase64Url = text => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  async function encodeShare(share) {
    const bytes = new TextEncoder().encode(JSON.stringify(share));
    if (typeof CompressionStream === "function") return "1." + toBase64Url(await pipe(bytes, new CompressionStream("deflate-raw")));
    return "0." + toBase64Url(bytes);
  }
  async function decodeShare(code) {
    if (!/^[01]\.[A-Za-z0-9_-]{8,4000}$/.test(code)) throw new Error("This room code is not valid.");
    let bytes = fromBase64Url(code.slice(2));
    if (code[0] === "1") {
      if (typeof DecompressionStream !== "function") throw new Error("This browser is too old to open room codes.");
      bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    }
    if (bytes.length > 20000) throw new Error("This room code is not valid.");
    return Progression.readShare(JSON.parse(new TextDecoder().decode(bytes)));
  }

  async function visitRoom(code) {
    const hash = location.hash;
    let room;
    try {
      await update();
      room = await decodeShare(code || "");
    } catch (error) {
      if (location.hash === hash) app.innerHTML = `<section class="card notice"><h1>Can’t open this room</h1>
        <p role="alert">${esc(error.message === "This room code is not valid." || error.message.startsWith("This browser") ? error.message : "This room code is not valid.")}</p>
        <a class="button" href="#profile">Back to my room</a></section>`;
      return;
    }
    if (location.hash !== hash) return;
    const items = { look: room.look, variant: room.variant, pet: room.pet, room: room.room, outfit: room.outfit, petLevel: room.petLevel, hair: room.hair };
    const name = room.room.tiers?.[room.tier - 1] || room.room.label;
    const title = room.level >= 10 ? "Scholar" : room.level >= 4 ? "Knowledge Explorer" : "Apprentice";
    app.innerHTML = `<section class="room-head">
        <div><div class="eyebrow">Visiting a friend · ${esc(room.room.label)}${room.room.tiers?.length > 1 ? ` · Tier ${room.tier}` : ""}</div>
          <h1>${esc(name)}</h1></div>
        <div class="actions"><a class="button secondary" href="#profile">Back to my room</a></div>
      </section>
      <section class="player-card visit-card">
        <canvas class="portrait" id="visit-portrait" width="96" height="96" aria-hidden="true"></canvas>
        <div class="player-meter"><strong>Level ${room.level} · ${esc(title)}</strong>
          <small>${room.awards.length} award${room.awards.length === 1 ? "" : "s"} on the shelf · ${room.pieces.length} piece${room.pieces.length === 1 ? "" : "s"} of furniture</small></div>
      </section>
      <div id="studio-preview" class="studio-scene" role="img" aria-label="A friend’s ${esc(room.look.label)} character in the ${esc(name)}">
        <canvas width="720" height="600"></canvas>
        <div id="studio-fallback" class="studio-fallback" hidden>Loading the room…</div>
      </div>
      <p class="muted">You’re visiting. Tap the floor to say hi and walk their character over. Nothing here changes your own room.</p>`;
    const portrait = app.querySelector("#visit-portrait");
    const visitHair = room.hair === "own" ? undefined : room.hair;
    const lookImage = character(room.look.id, room.variant, room.outfit, visitHair, () => StudioArt.portrait(portrait, character(room.look.id, room.variant, room.outfit, visitHair)));
    StudioArt.portrait(portrait, lookImage);
    const scene = app.querySelector("#studio-preview");
    const canvas = scene.querySelector("canvas");
    const visit = { position: { s: .55, t: .55 }, lit: false, watered: {} };
    const frame = () => StudioArt.layout(room.room.id, image(roomArt(room.room.id, room.tier)), room.tier, !!room.room.shell);
    const life = RoomLife.create({ visit, pieces: () => room.pieces, frame, clamp: StudioArt.clamp, toScreen: StudioArt.toScreen });
    canvas.onclick = event => {
      const bounds = canvas.getBoundingClientRect();
      const spot = StudioArt.toFloor(frame(), (event.clientX - bounds.left) / bounds.width * StudioArt.UNITS.w,
        (event.clientY - bounds.top) / bounds.height * StudioArt.UNITS.h);
      if (StudioArt.onFloor(spot)) life.goTo(spot);
    };
    let last = performance.now();
    function tick(now) {
      if (!scene.isConnected) return;
      life.update((now - last) / 1000, now);
      last = now;
      const drawn = paint(canvas, items, room.pieces, { ...visit, tier: room.tier, shareAwards: room.awards }, () => {});
      canvas.hidden = !drawn;
      scene.querySelector("#studio-fallback").hidden = drawn;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // The explorable world: walk the player's character around a place, talk to townsfolk, use doors, collect items.
  const worldLink = to => to === "campaign" ? "#campaign/" + guides[0].id : to === "quest" ? "#quest/" + guides[0].id :
    to.startsWith("place:") ? "#town/" + to.slice(6) : to;
  async function townView(requested) {
    const hash = location.hash;
    const world = window.STUDY_WORLD;
    const placeId = world.places[requested] ? requested : world.start;
    const place = world.places[placeId];
    const guideId = guides[0].id;
    try { await update(); } catch (error) { warning(error); }
    if (location.hash !== hash) return;
    if (!Progression.worldOpen(current, place.unlock, guideId)) {
      app.innerHTML = `<section class="card notice"><h1>${esc(place.name)} is closed</h1>
        <p>${esc(Object.values(world.places).flatMap(p => p.doors).find(d => d.to === "place:" + placeId)?.locked || "Keep studying to open this part of town.")}</p>
        <a class="button" href="#town">Back to Town Square</a></section>`;
      return;
    }
    if (!current.world?.visited?.[placeId]) await update(data => { Progression.worldMark(data, "visited", placeId, now()); }).catch(() => {});
    const design = Progression.design(current);
    const items = { ...resolve(design), room: { id: "place:" + placeId, place } };
    app.innerHTML = `<section class="room-head">
        <div><div class="eyebrow">Civic Town</div><h1>${esc(place.name)}</h1></div>
        <div class="actions"><a class="button secondary" href="#museum">Collection book</a></div>
      </section>
      <p class="muted">${esc(place.blurb)}</p>
      <div id="studio-preview" class="studio-scene town-scene" role="img" aria-label="${esc(place.name)}">
        <canvas width="720" height="600"></canvas>
        <div id="studio-fallback" class="studio-fallback" hidden>Loading…</div>
      </div>
      <div class="room-controls">
        <div class="dpad">
          <button class="secondary" data-walk="-9,0" aria-label="Walk left">◀</button>
          <button class="secondary" data-walk="0,-5" aria-label="Walk back">▲</button>
          <button class="secondary" data-walk="0,5" aria-label="Walk forward">▼</button>
          <button class="secondary" data-walk="9,0" aria-label="Walk right">▶</button>
        </div>
        <button id="room-interact" disabled>Look around</button>
      </div>
      <section id="town-dialog" class="town-dialog" hidden aria-live="polite"></section>
      <p class="muted">Tap the ground to walk. Walk up to signs, people and sparkles, then press the button.</p>`;
    const scene = app.querySelector("#studio-preview");
    const canvas = scene.querySelector("canvas");
    const interact = app.querySelector("#room-interact");
    const dialog = app.querySelector("#town-dialog");
    // District scenes (place.scene) have drawn ground, house lots, your home and generated neighbors.
    const district = place.scene && window.STUDY_TOWN?.[place.scene];
    const ground = district ? image(`art/town/${place.scene}/ground.png`) : null;
    const frame = () => StudioArt.layout(items.room.id, ground, 3, true, district ? place : null);
    const clamp = district ? p => StudioArt.clampTo(place.walk, p) : StudioArt.clamp;
    const houses = [];   // drawn houses: { extra, rect: [s0, s1, t0, t1] }
    const obstacles = place.obstacles || [];
    const blocked = p => [...houses.map(house => house.rect), ...obstacles].some(([s0, s1, t0, t1]) => p.s > s0 && p.s < s1 && p.t > t0 && p.t < t1);
    const walker = { pieces: () => [], frame, clamp, toScreen: StudioArt.toScreen, pace: district ? .35 : 1, blocked: district ? blocked : null };
    const visit = { position: { ...(place.start || { s: .55, t: .82 }) }, facing: "right", tier: 3 };
    const life = RoomLife.create({ visit, ...walker, autonomous: false });
    const townsfolk = place.people.map(person => {
      const npc = { position: { s: person.s, t: person.t }, facing: "left", pet: null };
      return { person, npc, life: RoomLife.create({ visit: npc, ...walker, home: { s: person.s, t: person.t }, radius: .05 }) };
    });
    const art = sprites(items, [], () => {});
    for (const { person } of townsfolk) art.set(`look/${person.look}-${person.variant}`, image(spritePath(lookKey(person.look, person.variant))));
    const homeDoors = [];
    if (district) {
      const load = path => new Promise((resolve, reject) => {
        const picture = image(path);
        if (picture.complete && picture.naturalWidth) resolve(picture);
        else { picture.addEventListener("load", () => resolve(picture), { once: true }); picture.addEventListener("error", reject, { once: true }); }
      });
      const roomId = Progression.design(current).room;
      const theme = Progression.item(roomId)?.theme;
      const livesHere = district.styles.includes(theme);
      const looks = [...Progression.layeredLooks];
      const seed = TownHouses.deviceSeed();
      // Civic buildings stand on their pads like homes do.
      for (const building of place.buildings || []) {
        const reach = building.size * building.scale * .9;
        const rect = [building.s - reach, building.s + reach, building.t - reach, building.t + reach];
        houses.push({ rect, extra: { kind: "home", id: "building-" + building.id, s: building.s, t: building.t, size: building.size,
          scale: building.scale, flip: !!building.flip, rect, image: image(`art/town/${place.scene}/${building.id}.png`) } });
      }
      (place.lots || []).forEach((lot, index) => {
        if (livesHere && index === place.lots.length - 1) {
          // Your home: its drawn exterior at your room's size, or one built from the kit until that art exists.
          const tier = Progression.roomTier(current, roomId);
          const size = .1, scale = [1, 1.12, 1.24, 1.36][tier - 1] || 1, reach = size * scale * .9;
          const door = { id: "home-door", label: "Your home", to: "#profile", s: lot.s, t: lot.t + reach + .03, sign: "room" };
          homeDoors.push(door);
          const rect = [lot.s - reach, lot.s + reach, lot.t - reach, lot.t + reach];
          if (district.exteriors?.includes(theme)) {
            houses.push({ rect, extra: { kind: "home", id: "home", s: lot.s, t: lot.t, size, scale, rect,
              image: image(`art/town/homes/${theme}-${tier}.png`) } });
          } else {
            TownHouses.house(district, "home/" + theme, load).then(built => addHouse(lot, built, "home")).catch(() => {});
          }
          return;
        }
        TownHouses.house(district, `${seed}/${place.scene}/${lot.id}`, load).then(built => {
          const rect = addHouse(lot, built, lot.id);
          const who = TownHouses.person(district, `${seed}/${lot.id}`, looks);
          const variant = who.level > 1 ? `${who.variant}-${who.level}` : who.variant;
          // Neighbors hang around in front of their own door.
          const spot = { s: (rect[0] + rect[1]) / 2, t: rect[3] + .05 };
          const person = { id: "nb-" + lot.id, name: who.name, look: who.look, variant, lines: who.lines, s: spot.s, t: spot.t };
          art.set(`look/${who.look}-${variant}`, image(spritePath(`look/${who.look}-${variant}`)));
          const npc = { position: clamp(spot), facing: "left", pet: null };
          townsfolk.push({ person, npc, life: RoomLife.create({ visit: npc, ...walker, home: spot, radius: .06 }) });
        }).catch(() => {});
      });
      function addHouse(lot, built, id) {
        const u = place.unit;
        const s0 = lot.s - built.W * u / 2, t0 = lot.t - built.D * u / 2;
        const rect = [s0, s0 + built.W * u, t0, t0 + built.D * u];
        houses.push({ rect, extra: { kind: "house", id: "house-" + id, s: s0, t: t0, unit: u, rect, ...built } });
        if (id === "home") homeDoors[0].t = rect[3] + .03;
        return rect;
      }
    }
    for (const door of place.doors) art.set("sign/" + door.sign, image(`icons/nav-${door.sign}.svg`));
    for (const item of place.items) art.set("icon/" + item.icon, image(`art/icons/${item.icon}.png`));
    art.set("sign/room", image("icons/nav-room.svg"));
    const isOpen = door => Progression.worldOpen(current, door.unlock, guideId);
    let focus = null;
    function targets() {
      return [
        ...place.doors.map(door => ({ kind: "door", id: door.id, s: door.s, t: door.t, entry: door })),
        ...homeDoors.map(door => ({ kind: "door", id: door.id, s: door.s, t: door.t, entry: door })),
        ...townsfolk.map(({ person, npc }) => ({ kind: "npc", id: person.id, s: npc.position.s, t: npc.position.t, entry: person })),
        ...place.items.filter(item => !item.hidden && !current.world?.collected?.[item.id]).map(item => ({ kind: "item", id: item.id, s: item.s, t: item.t, entry: item }))
      ];
    }
    function nearest() {
      let best = null;
      for (const target of targets()) {
        const distance = Math.hypot(target.s - visit.position.s, target.t - visit.position.t);
        if (distance < (district ? .07 : .2) && (!best || distance < best.distance)) best = { ...target, distance };
      }
      return best;
    }
    let label = "";
    function setLabel(text, enabled) {
      if (text !== label) interact.textContent = label = text;
      interact.disabled = !enabled;
    }
    function draw() {
      focus = nearest();
      const extras = [
        ...place.doors.map(door => ({ kind: "sign", id: door.id, s: door.s, t: door.t, label: door.label, icon: door.sign, locked: !isOpen(door) })),
        ...houses.map(house => house.extra),
        ...place.items.filter(item => !item.hidden && !current.world?.collected?.[item.id]).map(item => ({ kind: "item", id: item.id, s: item.s, t: item.t, icon: item.icon })),
        ...townsfolk.map(({ person, npc }) => ({ kind: "npc", id: person.id, name: person.name, look: person.look, variant: person.variant,
          s: npc.position.s, t: npc.position.t, facing: npc.facing, motion: npc.motion, emote: npc.emote }))
      ];
      const drawn = StudioArt.draw(canvas, items, ground, { ...visit, extras, focus: focus?.id, sprites: art });
      canvas.hidden = !drawn;
      scene.querySelector("#studio-fallback").hidden = drawn;
      if (!focus) setLabel("Look around", false);
      else if (focus.kind === "door") setLabel(isOpen(focus.entry) ? `Go to ${focus.entry.label}` : `${focus.entry.label} (locked)`, true);
      else if (focus.kind === "npc") setLabel(`Talk to ${focus.entry.name.split(" ")[0]}`, true);
      else setLabel(`Pick up the ${focus.entry.name.toLowerCase()}`, true);
    }
    let talking = null;
    function say(person, index) {
      talking = { person, index };
      const last = index >= person.lines.length - 1;
      dialog.hidden = false;
      dialog.innerHTML = `<canvas class="portrait" width="72" height="72" aria-hidden="true"></canvas>
        <div><strong>${esc(person.name)}</strong><p>${esc(person.lines[index])}</p>
        <div class="actions">${last && person.quest ? (person.quest.to.startsWith("game:") ? `<button id="dialog-game">${esc(person.quest.label)}</button>`
          : `<a class="button" href="${worldLink(person.quest.to)}">${esc(person.quest.label)}</a>`) : ""}
          <button class="${last && person.quest ? "secondary" : ""}" id="dialog-next">${last ? "Bye!" : "Next"}</button></div></div>`;
      const face = image(spritePath(lookKey(person.look, person.variant)), () => StudioArt.portrait(dialog.querySelector("canvas"), face));
      StudioArt.portrait(dialog.querySelector("canvas"), face);
      const npc = townsfolk.find(entry => entry.person === person)?.npc;
      if (npc) npc.emote = { icon: "exclaim", start: performance.now() };
      const game = dialog.querySelector("#dialog-game");
      if (game) game.onclick = () => { if (npc) npc.emote = null; talking = null; play(person, person.quest.to.slice(5)); };
      dialog.querySelector("#dialog-next").onclick = () => {
        if (last) { dialog.hidden = true; talking = null; if (npc) npc.emote = null; }
        else say(person, index + 1);
      };
      dialog.querySelector("#dialog-next").focus({ preventScroll: true });
      dialog.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    // A townsperson's sorting game: a short round of cards, each answered with one of the game's choices and explained.
    function play(person, gameId) {
      const game = window.STUDY_WORLD.games?.[gameId];
      if (!game) return;
      const deck = [...game.cards].sort(() => Math.random() - .5).slice(0, game.round);
      let index = 0, right = 0;
      const ask = () => {
        const card = deck[index];
        dialog.hidden = false;
        dialog.innerHTML = `<div class="sort-game"><strong>${esc(game.title)}</strong>
          <p class="muted">${esc(game.intro)} · ${index + 1} of ${deck.length}</p>
          <p class="sort-card">${esc(card.text)}</p>
          <div class="sort-choices">${Object.entries(game.choices).map(([id, label]) => `<button class="secondary" data-choice="${id}">${esc(label)}</button>`).join("")}</div>
          <div class="sort-why" hidden></div></div>`;
        dialog.querySelectorAll("[data-choice]").forEach(button => button.onclick = () => {
          const good = button.dataset.choice === card.answer;
          if (good) right++;
          dialog.querySelectorAll("[data-choice]").forEach(other => {
            other.disabled = true;
            if (other.dataset.choice === card.answer) other.classList.add("correct");
          });
          if (!good) button.classList.add("wrong");
          const why = dialog.querySelector(".sort-why");
          why.hidden = false;
          why.innerHTML = `<p class="${good ? "good" : ""}"><b>${good ? "Right!" : "Not quite: " + esc(game.choices[card.answer]) + "."}</b> ${esc(card.why)}</p>
            <div class="actions"><button id="sort-next">${index + 1 < deck.length ? "Next" : "See score"}</button></div>`;
          const next = why.querySelector("#sort-next");
          next.onclick = () => { index++; index < deck.length ? ask() : finish(); };
          next.focus({ preventScroll: true });
        });
        dialog.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      const finish = async () => {
        const passed = right >= game.pass;
        const reward = place.items.find(item => item.id === game.reward) || Object.values(window.STUDY_WORLD.places).flatMap(p => p.items).find(item => item.id === game.reward);
        let earned = false;
        if (passed && reward && !current.world?.collected?.[reward.id]) {
          try { await update(data => { earned = Progression.worldMark(data, "collected", reward.id, now()); }); } catch (error) { warning(error); }
        }
        note(`${right} of ${deck.length} right`, passed ? `Great sorting! ${person.name} says you really know who decides.` :
          `Nice try! Talk to ${person.name} to play again. The townsfolk around the square can help.`,
          earned ? `<p class="good">You earned the ${esc(reward.name)}! +${Progression.collectReward.credits} credits · +${Progression.collectReward.xp} XP · Added to your collection book.</p>` : "");
      };
      ask();
    }
    function note(title, text, extra = "") {
      dialog.hidden = false;
      dialog.innerHTML = `<div><strong>${esc(title)}</strong><p>${esc(text)}</p>${extra}
        <div class="actions"><button id="dialog-next">OK</button></div></div>`;
      dialog.querySelector("#dialog-next").onclick = () => { dialog.hidden = true; };
      dialog.querySelector("#dialog-next").focus({ preventScroll: true });
      dialog.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    interact.onclick = async () => {
      if (!focus) return;
      if (focus.kind === "door") {
        if (!isOpen(focus.entry)) note(focus.entry.label, focus.entry.locked || "This door is locked for now.");
        else location.hash = worldLink(focus.entry.to);
      } else if (focus.kind === "npc") {
        say(focus.entry, 0);
        if (!current.world?.talked?.[focus.entry.id]) await update(data => { Progression.worldMark(data, "talked", focus.entry.id, now()); }).catch(() => {});
      } else {
        const item = focus.entry;
        try {
          await update(data => { Progression.worldMark(data, "collected", item.id, now()); });
          visit.emote = { icon: "sparkle", start: performance.now() };
          setTimeout(() => { visit.emote = null; }, 2500);
          note(`You found the ${item.name}!`, item.fact,
            `<p class="good">+${Progression.collectReward.credits} credits · +${Progression.collectReward.xp} XP · Added to your collection book.</p>`);
        } catch (error) { warning(error); }
      }
    };
    app.querySelectorAll("[data-walk]").forEach(button => {
      button.onclick = () => {
        const [dx, dy] = button.dataset.walk.split(",").map(Number);
        const k = district ? 1.4 / place.zoom : 1.4;
        const [x, y] = StudioArt.toScreen(frame(), visit.position);
        life.goTo(clamp(StudioArt.toFloor(frame(), x + dx * k, y + dy * k)));
      };
    });
    canvas.onclick = event => {
      const bounds = canvas.getBoundingClientRect();
      const rawX = (event.clientX - bounds.left) / bounds.width * StudioArt.UNITS.w;
      const rawY = (event.clientY - bounds.top) / bounds.height * StudioArt.UNITS.h;
      // A tap on the minimap walks there.
      const mapped = StudioArt.minimapAt(canvas, rawX, rawY);
      if (mapped) {
        const spot = StudioArt.toFloor(frame(), mapped[0], mapped[1]);
        if (StudioArt.onFloor(spot)) life.goTo(spot);
        return;
      }
      const [x, y] = StudioArt.unproject(canvas, rawX, rawY);
      // Tapping a sign, person or sparkle walks up to it; tapping the ground walks there.
      const reach = district ? 9 / place.zoom : 9, near = district ? .02 : .08;
      const hit = targets().map(target => {
        const [tx, ty] = StudioArt.toScreen(frame(), target);
        return { target, d: Math.hypot(tx - x, (ty - reach * .66) - y) };
      }).filter(entry => entry.d < reach).sort((a, b) => a.d - b.d)[0];
      if (hit) life.goTo({ s: hit.target.s + near, t: hit.target.t + near });
      else {
        const spot = StudioArt.toFloor(frame(), x, y);
        if (StudioArt.onFloor(spot)) life.goTo(spot);
      }
    };
    let last = performance.now();
    function tick(time) {
      if (!scene.isConnected) return;
      const dt = (time - last) / 1000;
      last = time;
      life.update(dt, time);
      for (const entry of townsfolk) if (talking?.person !== entry.person) entry.life.update(dt, time);
      draw();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  async function museum() {
    try { await update(); } catch (error) { warning(error); }
    const world = window.STUDY_WORLD;
    const all = Object.entries(world.places).flatMap(([placeId, place]) => place.items.map(item => ({ ...item, placeId, place })));
    const found = all.filter(item => current.world?.collected?.[item.id]);
    app.innerHTML = `<a class="breadcrumb" href="#town">‹ Town Square</a><div class="eyebrow">Museum</div><h1>Collection book</h1>
      <p class="muted">${found.length} of ${all.length} found. Explore town to find more. Each one teaches a fact.</p>
      <div class="collection">${all.map(item => current.world?.collected?.[item.id] ?
        `<article class="card collected"><img src="art/icons/${item.icon}.png" alt=""><div><h3>${esc(item.name)}</h3><p>${esc(item.fact)}</p>
          <small class="muted">Found at ${esc(item.place.name)}</small></div></article>` :
        `<article class="card missing"><span class="mystery" aria-hidden="true">?</span><div><h3>Not found yet</h3>
          <p class="muted">Hidden somewhere in ${Progression.worldOpen(current, item.place.unlock, guides[0].id) ? esc(item.place.name) : "a part of town that’s still closed"}.</p></div></article>`).join("")}</div>`;
  }

  async function result(g, id) {
    const hash = location.hash;
    await refresh();
    if (hash !== location.hash) return;
    const session = current.modules[g.id]?.sessions[id];
    if (session?.result) showResults(g, session);
    else app.innerHTML = `${back(g)}<h1>Result unavailable</h1>`;
  }

  const shopTabs = { looks: "Styles", pets: "Pets", rooms: "Rooms", decor: "Décor", supplies: "Supplies" };
  const shopSelection = {};
  // Décor can be browsed by style, so players can mix and match; it starts on the room's own style.
  let decorStyle = null;
  const decorStyles = () => [...new Set(Progression.furnitureFor(Progression.design(current).room).map(id => Progression.furniture[id].theme).filter(Boolean))];
  const styleName = theme => Progression.cosmetics.find(entry => entry.slot === "room" && entry.theme === theme)?.label || theme;
  const shopTier = {};

  function shopEntries(tab) {
    if (tab === "supplies") return Object.entries(Progression.powerups).map(([id, item]) => ({ id, ...item, kind: "power" }));
    if (tab === "decor") {
      const room = Progression.design(current).room;
      const styles = decorStyles();
      const style = styles.includes(decorStyle) ? decorStyle : styles.includes(Progression.item(room)?.theme) ? Progression.item(room).theme : null;
      return Progression.furnitureFor(room).filter(id => !style || Progression.furniture[id].theme === style)
        .map(id => ({ id, ...Progression.furniture[id], use: Progression.furniture[id].kind, kind: "furniture" }));
    }
    const slot = { looks: "look", pets: "pet", rooms: "room" }[tab];
    return Progression.cosmetics.filter(item => item.slot === slot && item.id !== "no-pet").map(item => ({ ...item, kind: "cosmetic" }));
  }

  function shopState(entry, tab) {
    const credits = Progression.balance(current);
    const player = Progression.player(current);
    const equipped = Progression.design(current);
    if (entry.kind === "power") {
      const count = current.powerups?.[entry.id] || 0;
      return { note: `Owned ×${count}`, action: credits >= entry.price ? `Buy · ${entry.price}` : `Need ${entry.price - credits} more`,
        enabled: credits >= entry.price, price: entry.price };
    }
    if (entry.kind === "furniture") {
      const room = equipped.room;
      const installed = Object.hasOwn(current.ledger, `furniture/${room}/${entry.id}`);
      const used = Progression.roomFurniture(current, room).length;
      const tier = Progression.roomTier(current, room);
      const full = used >= Progression.capacity[tier];
      const placedPiece = installed && Progression.roomFurniture(current, room).find(([id]) => id === entry.id)?.[1];
      return installed ? { note: placedPiece?.starter ? `Starter · Lv ${placedPiece.level}` : placedPiece?.level > 1 ? `Lv ${placedPiece.level}` : "Installed",
        action: "Installed", enabled: false, owned: true } :
        full ? { note: `${entry.price}`, price: entry.price, enabled: false,
          action: tier < Progression.maxTier(Progression.item(room)) ? "Room is full · upgrade for more space" : "Room is full" } :
        { note: `${entry.price}`, price: entry.price, action: credits >= entry.price ? `Install · ${entry.price}` : `Need ${entry.price - credits} more`,
          enabled: credits >= entry.price };
    }
    const owned = current.owned.includes(entry.id);
    if (equipped[entry.slot] === entry.id) return { note: "Equipped", action: "Equipped", enabled: false, owned: true };
    if (owned) return { note: "Owned", action: "Equip", enabled: true, owned: true };
    if (entry.badge && !current.badges[entry.badge]) return { note: "Locked", action: "Earn Subject Champion to unlock", enabled: false, locked: true };
    if (entry.level && player.level < entry.level) return { note: `Level ${entry.level}`, action: `Unlocks at Level ${entry.level}`, enabled: false, locked: true };
    if (!entry.price) return { note: "Free", action: "Equip", enabled: true };
    return { note: `${entry.price}`, price: entry.price, action: credits >= entry.price ? `Buy & equip · ${entry.price}` : `Need ${entry.price - credits} more`,
      enabled: credits >= entry.price };
  }

  function entryImage(entry) {
    if (entry.kind === "power") return `art/icons/${powerIcons[entry.id]}.png`;
    if (entry.kind === "furniture") return Progression.art.furniture(entry.id);
    return thumb(entry);
  }

  function tierLadder(room) {
    const tiers = room.tiers || [];
    if (tiers.length < 2) return "";
    const have = Progression.roomTier(current, room.id);
    const showing = shopTier[room.id] || have;
    return `<div class="tier-ladder" role="group" aria-label="Room tiers">${tiers.map((name, i) => {
      const tier = i + 1;
      const rule = Progression.tierRules[tier];
      const soon = tier > Progression.maxTier(room);
      const note = soon ? "Coming soon" : !current.owned.includes(room.id) ? (tier === 1 ? "Tier 1" : `Tier ${tier} · Lv ${rule.level}`) :
        tier <= have ? "Unlocked" : `Lv ${rule.level} · ${rule.price}`;
      if (soon) return `<div class="tile tier is-locked" aria-disabled="true"><span class="tier-soon" aria-hidden="true">?</span><span>${esc(name)}</span><small>${note}</small></div>`;
      return `<button type="button" class="tile tier ${tier <= have && current.owned.includes(room.id) ? "is-owned" : ""}" data-tier="${tier}" aria-pressed="${tier === showing}">
        <img src="${roomArt(room.id, tier)}" alt=""><span>${esc(name)}</span><small>${esc(note)}</small></button>`;
    }).join("")}</div>`;
  }

  function upgradeButton(room) {
    const tiers = room.tiers || [];
    if (!current.owned.includes(room.id) || tiers.length < 2) return "";
    const have = Progression.roomTier(current, room.id);
    if (have >= Progression.maxTier(room)) return `<p class="muted">${have < tiers.length ? `Fully upgraded for now. ${esc(tiers[have])} is coming soon.` : "Fully upgraded."}</p>`;
    const rule = Progression.tierRules[have + 1];
    const player = Progression.player(current);
    const credits = Progression.balance(current);
    const ready = player.level >= rule.level && credits >= rule.price;
    const label = player.level < rule.level ? `Reach Level ${rule.level} to upgrade` :
      credits < rule.price ? `Need ${rule.price - credits} more to upgrade` : `Upgrade to ${tiers[have]} · ${rule.price}`;
    return `<button id="room-upgrade" class="${ready ? "" : "secondary"}" ${ready ? "" : "disabled"}>${ready ? coin(18) + " " : ""}${esc(label)}</button>`;
  }

  // Starter pieces (bed, desk, chair, lamp) level up three times once their upgrade art exists.
  function pieceUpgrade(entry) {
    const room = Progression.design(current).room;
    const piece = Progression.roomFurniture(current, room).find(([id]) => id === entry.id)?.[1];
    if (!piece || !Progression.furniture[entry.id]?.theme) return "";
    const dots = [1, 2, 3, 4].map(level => `<span class="${level <= piece.level ? "on" : ""}" aria-hidden="true"></span>`).join("");
    const head = `<div class="piece-level"><span>Level ${piece.level} of 4</span><span class="level-dots">${dots}</span></div>`;
    if (piece.level >= 4) return head + `<p class="muted">Fully upgraded.</p>`;
    if (!Progression.canLevel(entry.id)) return head + `<p class="muted">Upgrades for this piece are coming soon.</p>`;
    const rule = Progression.furnitureUpgrades[piece.level + 1];
    const player = Progression.player(current);
    const credits = Progression.balance(current);
    const ready = player.level >= rule.level && credits >= rule.price;
    const label = player.level < rule.level ? `Reach Level ${rule.level} to upgrade` :
      credits < rule.price ? `Need ${rule.price - credits} more to upgrade` : `Upgrade to level ${piece.level + 1} · ${rule.price}`;
    return head + `<button id="piece-upgrade" class="${ready ? "" : "secondary"}" ${ready ? "" : "disabled"}>${ready ? coin(18) + " " : ""}${esc(label)}</button>`;
  }

  function outfitUpgrade(entry) {
    if (!current.owned.includes(entry.id)) return "";
    const level = Progression.lookLevel(current, entry.id);
    const dots = [1, 2, 3, 4].map(n => `<span class="${n <= level ? "on" : ""}" aria-hidden="true"></span>`).join("");
    const head = `<div class="piece-level"><span>Outfit level ${level} of 4</span><span class="level-dots">${dots}</span></div>`;
    if (level >= 4) return head + `<p class="muted">Fully upgraded.</p>`;
    if (!Progression.outfitArt.has(entry.id)) return head + `<p class="muted">Outfit upgrades for this style are coming soon.</p>`;
    const rule = Progression.outfitUpgrades[level + 1];
    const player = Progression.player(current);
    const credits = Progression.balance(current);
    const ready = player.level >= rule.level && credits >= rule.price;
    const label = player.level < rule.level ? `Reach Level ${rule.level} to upgrade` :
      credits < rule.price ? `Need ${rule.price - credits} more to upgrade` : `Upgrade outfit to level ${level + 1} · ${rule.price}`;
    return head + `<button id="outfit-upgrade" class="${ready ? "" : "secondary"}" ${ready ? "" : "disabled"}>${ready ? coin(18) + " " : ""}${esc(label)}</button>`;
  }

  function petUpgrade(entry) {
    if (entry.id === "no-pet" || !current.owned.includes(entry.id)) return "";
    const level = Progression.petLevel(current, entry.id);
    const dots = [1, 2, 3, 4].map(n => `<span class="${n <= level ? "on" : ""}" aria-hidden="true"></span>`).join("");
    const head = `<div class="piece-level"><span>Pet level ${level} of 4</span><span class="level-dots">${dots}</span></div>`;
    if (level >= 4) return head + `<p class="muted">Fully upgraded.</p>`;
    if (!Progression.petArt.has(entry.id)) return head + `<p class="muted">Upgrades for this pet are coming soon.</p>`;
    const rule = Progression.petUpgrades[level + 1];
    const player = Progression.player(current);
    const credits = Progression.balance(current);
    const ready = player.level >= rule.level && credits >= rule.price;
    const label = player.level < rule.level ? `Reach Level ${rule.level} to upgrade` :
      credits < rule.price ? `Need ${rule.price - credits} more to upgrade` : `Upgrade pet to level ${level + 1} · ${rule.price}`;
    return head + `<button id="pet-upgrade" class="${ready ? "" : "secondary"}" ${ready ? "" : "disabled"}>${ready ? coin(18) + " " : ""}${esc(label)}</button>`;
  }

  async function shop(requested) {
    const tab = Object.hasOwn(shopTabs, requested) ? requested : "looks";
    const hash = location.hash;
    try { await update(); }
    catch (error) {
      if (location.hash === hash) app.innerHTML = `<h1>Shop unavailable</h1><p role="alert">${esc(error.message)}</p>`;
      return;
    }
    if (location.hash !== hash) return;
    const entries = shopEntries(tab);
    const equipped = Progression.design(current);
    const selectedId = entries.some(entry => entry.id === shopSelection[tab]) ? shopSelection[tab] :
      (entries.find(entry => entry.id === equipped[entries[0]?.slot]) || entries[0]).id;
    const selected = entries.find(entry => entry.id === selectedId);
    const state = shopState(selected, tab);
    const credits = Progression.balance(current);
    const scenic = ["looks", "pets", "rooms", "decor"].includes(tab);
    app.innerHTML = `<section class="shop-head"><h1>Shop</h1><span class="credit-chip big">${coin(22)} ${credits}</span></section>
      <nav class="tabs" aria-label="Shop sections">${Object.entries(shopTabs).map(([key, label]) =>
        `<a href="#shop/${key}" ${key === tab ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
      ${tab === "decor" ? `<p class="muted">Furniture goes in your equipped room: <strong>${esc(Progression.item(equipped.room).label)}</strong>.
        ${Progression.roomFurniture(current, equipped.room).length} of ${Progression.capacity[Progression.roomTier(current, equipped.room)]} spots used. Bigger tiers hold more.</p>
        ${decorStyles().length > 1 ? `<div class="style-picker" role="group" aria-label="Furniture style">${decorStyles().map(theme =>
          `<button type="button" class="chip" data-style="${theme}" aria-pressed="${entries[0] && Progression.furniture[entries[0].id]?.theme === theme}">${esc(styleName(theme))}</button>`).join("")}</div>
          <p class="muted small">Mix and match: furniture from any style fits your room.</p>` : ""}` : ""}
      <section class="shop-preview">
        ${scenic ? `<div class="studio-scene small"><canvas width="720" height="600" aria-hidden="true"></canvas></div>` :
          `<div class="supply-art"><img src="${entryImage(selected)}" alt=""></div>`}
        <div class="shop-detail">
          <div class="eyebrow">${state.owned ? "In your collection" : state.locked ? "Locked" : "Preview"}</div>
          <h2>${esc(selected.label)}</h2>
          ${selected.text ? `<p>${esc(selected.text)}</p>` : ""}
          ${tab === "looks" ? `<p class="muted">Includes 3 characters to choose from.</p>${variantPicker(selected.id, equipped.variant)}` : ""}
          ${selected.action ? `<p class="muted">In your room: ${esc(selected.action.toLowerCase())}.</p>` : ""}
          ${tab === "rooms" ? tierLadder(selected) : ""}
          <button id="shop-action" ${state.enabled ? "" : "disabled"}>${state.price && state.enabled ? coin(18) + " " : ""}${esc(state.action)}</button>
          ${tab === "rooms" ? upgradeButton(selected) : ""}
          ${tab === "decor" ? pieceUpgrade(selected) : ""}
          ${tab === "looks" ? outfitUpgrade(selected) : ""}
          ${tab === "pets" ? petUpgrade(selected) : ""}
          <p id="save-status" role="status"></p>
        </div>
      </section>
      <div class="tile-grid shop-grid ${tab}">${entries.map(entry => {
        const s = shopState(entry, tab);
        const art = entryImage(entry);
        return `<button type="button" class="tile ${s.locked ? "is-locked" : ""} ${s.owned ? "is-owned" : ""}" data-pick="${entry.id}" aria-pressed="${entry.id === selectedId}">
          ${art ? `<img src="${art}" alt="" loading="lazy">` : ""}<span>${esc(entry.label)}</span>
          <small>${s.price && !s.owned ? coin(14) + " " : ""}${esc(s.note)}</small></button>`;
      }).join("")}</div>
      ${tab === "supplies" ? `<p class="muted">Use supplies in Training Grounds, chapter checkpoints, and the Boss Battle. Exam Simulation is always unassisted.</p>` : ""}`;
    if (scenic) {
      const canvas = app.querySelector(".shop-preview canvas");
      const design = { ...equipped };
      if (selected.kind === "cosmetic") design[selected.slot] = selected.id;
      const items = resolve(design);
      let furniture = Progression.roomFurniture(current, design.room);
      if (selected.kind === "furniture" && !furniture.some(([id]) => id === selected.id)) {
        // Preview the piece on the tile it would actually get.
        const trial = JSON.parse(JSON.stringify(current));
        trial.ledger["preview/credits"] = { delta: 100000, xp: 0, date: now() };
        if (Progression.furnish(trial, design.room, selected.id, now())) furniture = Progression.roomFurniture(trial, design.room);
      }
      const position = { s: .6, t: .6 };
      const tier = tab === "rooms" ? shopTier[selected.id] : undefined;
      const redraw = () => { if (canvas.isConnected) paint(canvas, items, furniture, { position, tier }, redraw); };
      redraw();
    }
    app.querySelectorAll("[data-variant]").forEach(button => { button.onclick = () => chooseVariant(button.dataset.variant, () => shop(tab)); });
    app.querySelectorAll("[data-style]").forEach(button => {
      button.onclick = () => { decorStyle = button.dataset.style; delete shopSelection.decor; shop(tab); };
    });
    const outfitButton = app.querySelector("#outfit-upgrade");
    if (outfitButton) outfitButton.onclick = async () => {
      outfitButton.disabled = true;
      try {
        await update(data => { if (!Progression.upgradeOutfit(data, selected.id, now())) throw new Error("This upgrade is not available yet."); });
        await shop(tab);
        const status = document.querySelector("#save-status");
        if (status) status.textContent = `${selected.label} outfit upgraded!`;
      } catch (error) { warning(error); }
    };
    const petButton = app.querySelector("#pet-upgrade");
    if (petButton) petButton.onclick = async () => {
      petButton.disabled = true;
      try {
        await update(data => { if (!Progression.upgradePet(data, selected.id, now())) throw new Error("This upgrade is not available yet."); });
        await shop(tab);
        const status = document.querySelector("#save-status");
        if (status) status.textContent = `${selected.label} upgraded!`;
      } catch (error) { warning(error); }
    };
    const pieceButton = app.querySelector("#piece-upgrade");
    if (pieceButton) pieceButton.onclick = async () => {
      pieceButton.disabled = true;
      try {
        await update(data => { if (!Progression.upgradeFurniture(data, Progression.design(data).room, selected.id, now())) throw new Error("This upgrade is not available yet."); });
        await shop(tab);
        const status = document.querySelector("#save-status");
        if (status) status.textContent = `${selected.label} upgraded! Visit your room to see it.`;
      } catch (error) { warning(error); }
    };
    app.querySelectorAll("[data-tier]").forEach(button => {
      button.onclick = () => {
        shopTier[selected.id] = Number(button.dataset.tier);
        shop(tab).then(() => app.querySelector(`[data-tier="${button.dataset.tier}"]`)?.focus());
      };
    });
    const upgrade = app.querySelector("#room-upgrade");
    if (upgrade) upgrade.onclick = async () => {
      upgrade.disabled = true;
      try {
        await update(data => { if (!Progression.upgradeRoom(data, selected.id, now())) throw new Error("This upgrade is not available yet."); });
        delete shopTier[selected.id];
        await shop(tab);
        const status = document.querySelector("#save-status");
        if (status) status.textContent = `Upgraded to ${selected.tiers[Progression.roomTier(current, selected.id) - 1]}! Visit your room.`;
      } catch (error) { warning(error); }
    };
    app.querySelectorAll("[data-pick]").forEach(button => {
      button.onclick = () => {
        shopSelection[tab] = button.dataset.pick;
        shop(tab).then(() => {
          app.querySelector(`[data-pick="${button.dataset.pick}"]`)?.focus({ preventScroll: true });
          app.querySelector(".shop-preview")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        });
      };
    });
    app.querySelector("#shop-action").onclick = async event => {
      event.currentTarget.disabled = true;
      try {
        await update(data => {
          const ok = selected.kind === "power" ? Progression.purchasePower(data, selected.id, now()) :
            selected.kind === "furniture" ? Progression.furnish(data, Progression.design(data).room, selected.id, now()) :
            Progression.buy(data, selected.id, now());
          if (!ok) throw new Error("You need more Study Credits.");
        });
        await shop(tab);
        const status = document.querySelector("#save-status");
        if (status) status.textContent = selected.kind === "power" ? `Bought ${selected.label}.` :
          selected.kind === "furniture" ? `${selected.label} installed. Visit your room to use it.` : `${selected.label} equipped.`;
      } catch (error) { warning(error); }
    };
  }

  function backups() {
    return `<section class="card lesson"><h2>Backups</h2>
      <p>Safari and the Home Screen app keep separate progress. Export a backup to move progress or recover it later. Keep the file private.</p>
      <div class="actions"><button id="export">Export backup</button><button id="persist" class="secondary">Keep progress on this device</button></div>
      <p><label>Restore from backup <input id="import" type="file" accept=".json,application/json"></label></p>
      <p id="save-status" role="status"></p></section>
      <details class="code-box"><summary>Have a code?</summary>
        <form id="code-form" class="visit-row"><label class="sr-only" for="code-input">Code</label>
          <input id="code-input" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter code"><button class="secondary">Enter</button></form>
        <p id="code-status" role="status"></p></details>`;
  }

  async function sha256(text) {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function bindBackups() {
    const codeForm = app.querySelector("#code-form");
    if (codeForm) codeForm.onsubmit = async event => {
      event.preventDefault();
      const status = app.querySelector("#code-status");
      const code = app.querySelector("#code-input").value.trim().toUpperCase();
      try {
        if (code && await sha256(code) === Progression.testCodeHash) {
          localStorage.setItem("study-hub:mode", "test");
          location.hash = "#profile";
          location.reload();
        } else status.textContent = "That code didn't work.";
      } catch { status.textContent = "Codes need a secure (https) connection."; }
    };
    app.querySelector("#export").onclick = async () => {
      try {
        await update();
        const url = URL.createObjectURL(new Blob([JSON.stringify(current)], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = testMode() ? "study-hub-test-profile.json" : "study-hub-backup.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } catch (failure) { warning(failure); }
    };
    app.querySelector("#persist").onclick = async () => {
      try {
        const granted = await navigator.storage?.persist?.();
        const message = document.querySelector("#save-status");
        if (message) message.textContent = granted ? "Progress will be kept on this device." : "The browser did not allow it. Keep a backup.";
      } catch (failure) { warning(failure); }
    };
    app.querySelector("#import").onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 20_000_000) throw new Error("Backup is too large.");
        const backup = Progression.validateBackup(JSON.parse(await file.text()));
        if (!confirm("Replace this installation’s progress, credits, and avatar with this backup?")) return;
        await update(data => {
          for (const key of Object.keys(data)) delete data[key];
          Object.assign(data, backup);
        });
        location.hash = "#profile";
      } catch (failure) { warning(failure); }
      finally { event.target.value = ""; }
    };
  }

  async function extraView(view, g, arg) {
    const hash = location.hash;
    try { await update(); }
    catch (error) {
      if (location.hash === hash) app.innerHTML = `<h1>Progress unavailable</h1><p role="alert">${esc(error.message)}</p>`;
      return;
    }
    if (location.hash !== hash) return;
    if (view === "parent") {
      const pct = (right, seen) => seen ? Math.round(right / seen * 100) + "%" : "—";
      const player = Progression.player(current);
      app.innerHTML = `<div class="eyebrow">Stats</div><h1>Progress</h1>
        <section class="stats"><article class="card"><strong>${player.level}</strong><span>level</span></article>
        <article class="card"><strong>${player.answered}</strong><span>answers</span></article>
        <article class="card"><strong>${player.answered ? Math.round(100 * player.correct / player.answered) + "%" : "—"}</strong><span>accuracy</span></article>
        <article class="card"><strong>${player.streak}</strong><span>day streak</span></article></section>
        <h2 class="section-title">Parent view</h2>
        <p class="muted">Activity and assessments saved on this installation.</p>${guides.map(guide => {
          const m = current.modules[guide.id];
          const results = Object.values(m.sessions).filter(s => s.result).map(s => s.result)
            .sort((a, b) => a.date.localeCompare(b.date));
          const exam = results.filter(r => r.mode === "exam").at(-1);
          const rows = chapters(guide).map(chapter => {
            const ids = [...new Set(chapter.questions.map(Progression.concept))];
            const stats = ids.map(id => m.stats[id] || {});
            return { title: chapter.title, total: ids.length, mastered: stats.filter(s => s.mastered).length,
              assisted: stats.reduce((n, s) => n + (s.assisted?.seen || 0), 0),
              right: stats.reduce((n, s) => n + (s.assisted?.right || 0), 0) };
          });
          const weak = rows.filter(row => row.mastered < row.total)
            .sort((a, b) => a.mastered / a.total - b.mastered / b.total)[0];
          const days = new Set(results.map(r => Progression.dayKey(r.date))).size;
          return `<section class="card lesson"><h2>${esc(guide.title)}</h2>
            <p><strong>Latest Exam Simulation:</strong> ${exam ? `${exam.score}% (${exam.correct} of ${exam.size}), ${Progression.dayKey(exam.date)}` : "Complete a simulation to get a readiness baseline."}</p>
            <p>${results.length} completed sessions across ${days} active study days.</p>
            <div class="table-scroll"><table><thead><tr><th scope="col">Chapter</th><th scope="col">Unassisted mastery</th><th scope="col">Assisted accuracy</th></tr></thead>
            <tbody>${rows.map(row => `<tr><th scope="row">${esc(row.title)}</th>
            <td>${row.mastered}/${row.total} concepts</td><td>${pct(row.right, row.assisted)} (${row.assisted} answers)</td></tr>`).join("")}</tbody></table></div>
            ${weak ? `<p>Suggested chapter: ${esc(weak.title)}.</p>` : ""}
            <a class="button secondary" href="#campaign/${guide.id}">Open campaign</a></section>`;
        }).join("")}${backups()}`;
      bindBackups();
      return;
    }
    const plan = chapters(g);
    const m = current.modules[g.id];
    const cleared = m.chapters || {};
    const index = Number(arg);
    if (view === "chapter-notes" && plan[index] && (index === 0 || cleared[index - 1])) {
      const chapter = plan[index];
      app.innerHTML = `<a class="breadcrumb" href="#campaign/${g.id}">‹ Campaign</a><div class="eyebrow">Chapter ${index + 1}</div><h1>${esc(chapter.title)}</h1>
        ${chapter.notes.map(topic => {
          const s = source(g, topic.source);
          return `<article class="card lesson"><h2>${esc(topic.title)}</h2><p>${esc(topic.body)}</p>
            <ul>${topic.points.map(point => `<li>${esc(point)}</li>`).join("")}</ul>
            <a class="source" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></article>`;
        }).join("") || `<p><a href="#study/${g.id}">Read the study guide</a></p>`}
        <section class="card notice"><p>Score at least 80% without assists to clear the checkpoint and open the next chapter.</p>
        <a class="button" href="#chapter/${g.id}/${index}">Take the checkpoint</a></section>`;
      return;
    }
    const clearedCount = plan.filter((_, i) => cleared[i]).length;
    const questDone = m.quests?.[Progression.dayKey()];
    const anySeen = Object.values(m.stats).some(s => s.seen);
    const bossOpen = clearedCount >= plan.length;
    const currentChapter = plan.findIndex((_, i) => !cleared[i]);
    app.innerHTML = `${back(g)}<section class="campaign-head">
        <div class="eyebrow">Campaign</div><h1>${esc(g.campaign ? "Constitution & Government" : g.title)}</h1>
        <p>${clearedCount} of ${plan.length} chapters cleared</p>
        <span class="meter"><span style="width:${clearedCount / plan.length * 100}%"></span></span>
      </section>
      <div class="side-quests">
        <a class="quest-card" href="#quest/${g.id}" ${questDone || !anySeen ? 'aria-disabled="true"' : ""}><img src="art/icons/coin-bag.png" alt="">
          <span><strong>Daily Quest</strong><small>${questDone ? "Done for today. Back tomorrow." : anySeen ? `5 review questions · ${Progression.rules.quest.credits} credits` : "Unlocks after your first session"}</small></span></a>
        <a class="quest-card" href="#adaptive/${g.id}"><img src="art/icons/focus-brew.png" alt="">
          <span><strong>Training Grounds</strong><small>20 questions on your weak spots · 3 free 50/50s</small></span></a>
        <a class="quest-card" href="#exam/${g.id}/60"><img src="art/icons/tomes.png" alt="">
          <span><strong>Exam Simulation</strong><small>60 questions, no assists · readiness check</small></span></a>
      </div>
      <h2 class="section-title">Chapter trail</h2>
      <ol class="trail">${plan.map((chapter, i) => {
        const done = !!cleared[i];
        const open = done || i === 0 || cleared[i - 1];
        const state = done ? "cleared" : open ? "current" : "locked";
        return `<li class="node ${state}"><span class="node-badge" aria-hidden="true">${done ? "✓" : i + 1}</span>
          <div><h3>${esc(chapter.title)}</h3>
          <p class="muted">${done ? "Cleared" : open ? `${new Set(chapter.questions.map(Progression.concept)).size} concepts · checkpoint: ${Math.min(6, new Set(chapter.questions.map(Progression.concept)).size)} questions, 80% to clear` : "Clear the chapter before this one to unlock."}</p>
          ${open ? `<div class="actions"><a class="button secondary" href="#chapter-notes/${g.id}/${i}">Study notes</a>
            <a class="button ${i === currentChapter ? "" : "secondary"}" href="#chapter/${g.id}/${i}">${done ? "Replay checkpoint" : "Take checkpoint"}</a></div>` : ""}</div></li>`;
      }).join("")}
        <li class="node boss ${m.boss ? "cleared" : bossOpen ? "current" : "locked"}"><span class="node-badge" aria-hidden="true">${m.boss ? "✓" : "★"}</span>
          <div><h3>Boss Battle</h3><p class="muted">${m.boss ? "Defeated! Replay any time." : bossOpen ? `45 questions across every chapter. Score 80% to win ${Progression.rules.boss.credits} credits.` : `Clear all ${plan.length} chapters to face the boss.`}</p>
          ${bossOpen ? `<div class="actions"><a class="button" href="#boss/${g.id}">${m.boss ? "Replay" : "Start the Boss Battle"}</a></div>` : ""}</div></li>
      </ol>`;
    app.querySelectorAll('[aria-disabled="true"]').forEach(link => { link.onclick = event => event.preventDefault(); });
  }

  return { town: townView, museum, visit: visitRoom, practice, profile, progress, refresh, result, chapters, extraView, shop };
})();
