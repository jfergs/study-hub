const StudyUI = (() => {
  const roomIllustrations = {
    "secret-library": "art/dark-academia-cutaway.png",
    "study-nook": "art/cottagecore-cutaway.png",
    "cyber-studio": "art/cyberpunk-cutaway.png",
    "pastel-nook": "art/kawaii-pastel-cutaway.png",
    library: "art/library-three-quarter.png",
    observatory: "art/observatory-three-quarter.png",
    "supreme-court": "art/supreme-court-three-quarter.png"
  };
  const roomImages = new Map();
  const characterSheets = {
    outfits: "art/student-outfits.png",
    outfits2: "art/student-outfits-classics.png",
    hair: "art/student-hair.png"
  };
  const characterImages = new Map();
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

  async function update(change = () => {}) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction("profile", "readwrite");
      const store = transaction.objectStore("profile");
      const request = store.get("learner");
      let data;
      let result;
      let failure;
      transaction.onabort = () => reject(failure || transaction.error || new Error("Save interrupted."));
      transaction.oncomplete = () => {
        current = data;
        document.querySelector("#credit-total").textContent = Progression.balance(data);
        resolve(result);
      };
      request.onsuccess = () => {
        try {
          data = request.result || Progression.fresh();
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
          store.put(data, "learner");
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
    });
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
      if (hash === location.hash) app.innerHTML = `${back(g)}<h1>Practice unavailable</h1><p role="alert">${esc(error.message)}</p>`;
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
    const controlsHTML = canPower && !power && !session.assists[i] ? Object.entries(Progression.powerups)
      .filter(([key]) => {
        if (!current.powerups?.[key]) return false;
        const picked = session.answers[i] !== undefined;
        return key === "retry" ? picked : !picked && (key !== "hint" || q.hint) && (key !== "book" || q.notes);
      }).map(([key, item]) => `<button class="secondary" data-power="${key}">${item.label} (${current.powerups[key]})</button>`).join("") : "";
    app.innerHTML = `${back(g)}<h1>${modeNames[session.mode]}</h1>
      <div class="quest-progress card"><label for="question-progress">Question ${i + 1} of ${total} · ${answered} answered</label>
      <progress id="question-progress" max="${total}" value="${answered}"></progress></div>
      <fieldset class="card question"><legend tabindex="-1">${esc(q.prompt)}</legend><p class="tag">${esc(q.topic)}${q.difficulty ? " · " + esc(q.difficulty) : ""}</p>
      ${q.options.map((option, j) => session.assists[i]?.includes(j) ? "" :
        `<label class="option"><input type="radio" name="answer" value="${j}" ${session.answers[i] === j ? "checked" : ""}> <span>${esc(option)}</span></label>`).join("")}
      ${power ? `<p>${Progression.powerups[power]?.label || "Power-up"} used. This answer is assisted.
        ${power === "retry" ? (session.assists[i] ? "Choose another answer." : "Your first choice was correct.") : ""}</p>` : ""}
      ${power === "hint" ? `<p>${esc(q.hint)}</p>` : ""}
      ${power === "book" ? `<p>${esc(q.notes)}</p>` : ""}
      ${session.mode === "adaptive" && !power ? `<p>${session.assists[i] ? "50/50 used. This question will not earn mastery credit." : remaining + " free 50/50 assists available."}</p>
        <button id="assist" type="button" class="secondary" ${!remaining || session.assists[i] || session.answers[i] !== undefined || q.options.length !== 4 ? "disabled" : ""}>50/50</button>` : ""}
      ${canPower ? `<div class="actions">${controlsHTML}<a href="#shop">Supply Shop</a></div>` : ""}
      </fieldset>
      <div class="actions"><button id="previous" ${i === 0 ? "disabled" : ""}>Previous</button>
      <button id="advance" ${i === total - 1 ? "disabled" : ""}>Next</button>
      <label>Jump to question <select id="jump">${session.questions.map((_, j) => `<option value="${j}" ${i === j ? "selected" : ""}>${j + 1}: ${session.answers[j] === undefined ? "Unanswered" : "Answered"}</option>`).join("")}</select></label>
      <button id="finish" ${answered !== total ? "disabled" : ""}>Submit answers</button></div>
      <p id="save-status" role="status">Saved locally.</p>`;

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
        (app.querySelector(focus) || app.querySelector("legend") || app).focus();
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
      }, "input:checked");
    });
    app.querySelector("#previous").onclick = () => act(live => { live.position = i - 1; }, "legend");
    app.querySelector("#advance").onclick = () => act(live => { live.position = i + 1; }, "legend");
    app.querySelector("#jump").onchange = event => {
      const position = Number(event.target.value);
      return act(live => { live.position = position; }, "legend");
    };
    app.querySelector("#finish").onclick = () => act((live, data) => Progression.complete(data, g.id, live, now()), "h1");
    const assist = app.querySelector("#assist");
    if (assist) assist.onclick = () => act(live => Progression.assist(live, i, shuffle), "legend");
    app.querySelectorAll("[data-power]").forEach(button => {
      button.onclick = () => act((live, data) => {
        if (!Progression.usePower(data, live, i, button.dataset.power, g, shuffle)) {
          throw new Error("This power-up cannot be used on the current answer.");
        }
      }, "legend");
    });
  }

  function showResults(g, session) {
    const r = session.result;
    const topics = new Map();
    session.questions.forEach((q, i) => {
      const tally = topics.get(q.topic) || { right: 0, total: 0 };
      tally.total++;
      tally.right += Number(q.answer === session.answers[i]);
      topics.set(q.topic, tally);
    });
    const weak = [...topics].filter(([, s]) => s.right < s.total)
      .sort(([, a], [, b]) => a.right / a.total - b.right / b.total).slice(0, 3).map(([topic]) => topic);
    app.innerHTML = `${back(g)}<section class="card result"><h1 tabindex="-1">${r.score}%</h1>
      <p>${r.correct} of ${r.size} correct · ${r.assisted} assisted · +${r.points} credits</p>
      ${r.mode === "chapter" ? `<p>${!r.assisted && r.correct / r.size >= .8 ? "Checkpoint passed." : "Score at least 80% without assists to advance."}</p><a href="#campaign/${g.id}">Return to campaign</a>` : ""}
      ${r.badges.length ? `<p role="status">Achievements: ${esc(r.badges.join(", "))}</p>` : ""}
      ${weak.length ? `<p>Review next: ${esc(weak.join(", "))}</p>` : ""}</section>
      <h2>Answer review</h2>${session.questions.map((q, i) => {
        const answer = session.answers[i];
        const s = source(g, q.source);
        return `<article class="card question"><h3>${answer === q.answer ? "Correct" : "Review"}: ${esc(q.prompt)}</h3>
          <p>Your answer: ${esc(q.options[answer])}${session.assists[i] || session.powers?.[i] ? " (assisted)" : ""}</p>
          <p>Best answer: ${esc(q.options[q.answer])}</p><p>${esc(q.explanation)}</p>
          <a class="source" href="${esc(s.url)}" target="_blank" rel="noopener">Verify: ${esc(s.label)}</a></article>`;
      }).join("")}<div class="actions"><a class="button" href="#adaptive/${g.id}">Adaptive review</a>
      <a class="button secondary" href="#profile">Rewards</a><a class="button secondary" href="#guide/${g.id}">Module home</a></div>`;
  }

  async function profile(draft = {}, requestedTab) {
    const panels = { wardrobe: "Wardrobe", decor: "Décor", pets: "Pets" };
    const tab = Object.hasOwn(panels, requestedTab) ? requestedTab : "wardrobe";
    const profileHash = location.hash;
    let error;
    try { await update(); } catch (failure) { error = failure; }
    if (location.hash !== profileHash) return;
    const equipped = Progression.design(current);
    const catalog = Progression.cosmetics;
    const slots = { character: "Character", tone: "Skin tone", hair: "Hairstyle", expression: "Expression", clothing: "Clothing",
      accessory: "Headwear", eyewear: "Eyewear", gear: "Bag", prop: "Held item",
      pet: "Pet", background: "Background", room: "Room design" };
    const looks = {
      Cottagecore: { clothing: "farmer", hair: "braids", accessory: "straw-hat", prop: "cocoa", room: "study-nook", pet: "calico" },
      "Dark Academia": { clothing: "tweed", eyewear: "round-glasses", gear: "satchel", background: "stars", room: "secret-library" },
      Hacker: { character: "rocket", clothing: "cyber", hair: "mint-sweep", accessory: "hacker-visor", background: "stars", room: "cyber-studio" },
      "Kawaii Pastel": { clothing: "pastel", hair: "rainbow", expression: "smile-face", room: "pastel-nook", pet: "calico" },
      Scholar: { character: "starter", clothing: "scholar-robe", accessory: "scholar-hood", prop: "scholar-book", background: "stars", room: "secret-library" },
      "Secret Library": { room: "secret-library", background: "stars", pet: "shadow-cat" }
    };
    const points = Progression.balance(current);
    const player = Progression.player(current);
    app.innerHTML = `<h1>Study room</h1>
      <section class="player-strip card" aria-label="Player progress">
        <span class="player-gem" aria-hidden="true">◆</span>
        <div><strong>Level ${player.level} · ${player.title}</strong><label for="studio-xp">${player.xp} XP</label>
          <progress id="studio-xp" max="150" value="${player.xp % 150}"></progress></div>
        <p>${points} Study Credits<br><small>${player.streak}-day streak</small></p>
      </section>
      <div class="look-previews" role="group" aria-label="Complete look previews">
        <label for="look-select">Preview a look</label>
        <select id="look-select"><option value="">Choose a look</option>
          ${Object.keys(looks).map(name => `<option>${name}</option>`).join("")}
        </select>
        <button type="button" class="secondary" id="show-equipped">Show equipped</button>
        <button type="button" id="avatar-zoom" class="secondary" aria-pressed="${closeup}">Avatar close-up</button>
      </div>
      <section class="studio" aria-label="Avatar and room builder">
        <div><div id="studio-preview" class="studio-scene" role="img" data-closeup="${closeup}">
          <canvas width="640" height="384" aria-hidden="true"></canvas>
          <div id="studio-fallback" class="studio-fallback" aria-hidden="true" hidden></div>
        </div>
        <div class="room-navigation" aria-label="Walk around the room">
          <div class="actions"><button class="secondary" data-walk="-8,0">Left</button>
          <button class="secondary" data-walk="0,-6">Up</button>
          <button class="secondary" data-walk="0,6">Down</button>
          <button class="secondary" data-walk="8,0">Right</button>
          <button id="room-interact" disabled>Interact</button></div>
          <p id="room-message" role="status">Tap the floor or use the direction buttons to move.</p>
        </div></div>
        <div class="studio-controls"><div class="studio-tabs" role="group" aria-label="Studio categories">
          ${Object.entries(panels).map(([key, label]) => `<button type="button" data-studio-tab="${key}" aria-pressed="${key === tab}">${label}</button>`).join("")}</div>
          ${Object.entries(slots).map(([slot, label]) => `<div data-studio-panel="${slot === "pet" ? "pets" : ["room", "background"].includes(slot) ? "decor" : "wardrobe"}">
          <label for="studio-${slot}">${label}</label>
          <select id="studio-${slot}" data-slot="${slot}">${catalog.filter(c => (c.slot || "character") === slot)
            .map(c => `<option value="${c.id}" ${c.id === (draft[slot] || equipped[slot]) ? "selected" : ""}>${c.label}</option>`).join("")}</select>
          <button data-equip="${slot}">Equip</button></div>`).join("")}
          <p>Choose any piece to preview it. Equip it to save your choice.</p>
          <p id="studio-status" role="status"></p>
        </div>
      </section>
      <section class="card" id="furniture-shop" data-studio-panel="decor" aria-label="Furniture upgrades"></section>
      <section class="card"><h2>Level ${player.level} · ${player.title}</h2>
      <label for="xp-progress">${player.xp} total XP</label> <progress id="xp-progress" max="150" value="${player.xp % 150}"></progress>
      <p>${player.streak}-day streak · ${player.answered} answers ·
      ${player.answered ? Math.round(100 * player.correct / player.answered) + "% overall accuracy" : "No accuracy data yet"}</p>
      <p><a href="#shop">Supply Shop</a> · <a href="#parent">Parent Dashboard</a></p></section>
      ${Object.entries(current.ledger).some(([id]) => id.startsWith("furniture/")) ? `<details class="card">
        <summary>Furniture purchase history</summary><ul>${Object.entries(current.ledger)
          .filter(([id]) => id.startsWith("furniture/")).reverse().map(([id, entry]) => {
            const [, roomId, itemId] = id.split("/");
            const roomName = catalog.find(item => item.id === roomId)?.label || "Study room";
            const label = Progression.furniture[itemId]?.label || "Furniture";
            return `<li>${esc(label)} · ${esc(roomName)} · ${esc(-entry.delta)} credits</li>`;
          }).join("")}</ul></details>` : ""}
      <h2>Achievements</h2>
      <h3>StudyHub milestones</h3>${achievementList([
        ["first-session", "First practice completed", "Finish a practice session."],
        ["unstoppable", "Unstoppable", "Answer ten questions in a row correctly and without assists."],
        ["century", "Big Brain Energy", "Answer 100 questions correctly."]
      ])}
      ${guides.map(g => `<h3>${esc(g.subject)}</h3>${achievementList([
        [g.id + "/ten", "Ten concepts mastered", "Answer ten distinct concepts correctly without assists."],
        [g.id + "/campaign", "Campaign Graduate", "Pass every chapter checkpoint."],
        [g.id + "/perfect", "Perfect unassisted exam", "Score 100% in Exam Simulation."],
        [g.id + "/champion", "Subject Champion", "Master every concept in this subject."]
      ])}`).join("")}
      ${current.badges.redemption ? `<h3>Hidden achievements</h3><p>${esc(current.badges.redemption.label)}</p>` : ""}
      <h2>Local backup</h2><p>Safari and the Home Screen app can have separate progress. Export a backup to move your progress or recover it later.</p>
      <div class="actions"><button id="export">Export backup</button><button id="persist" class="secondary">Request persistent storage</button></div>
      <p><label>Restore from backup <input id="import" type="file" accept=".json,application/json"></label></p>
      <p id="save-status" role="status">${Object.values(current.modules).some(m => m.legacyWarning) ? "Some older progress could not be read. The original browser record was kept." : "Saved locally."}</p>`;
    if (error) warning(error);
    const selections = [...app.querySelectorAll("[data-slot]")];
    let activeTab = tab;
    function showPanel(next) {
      activeTab = next;
      app.querySelectorAll("[data-studio-panel]").forEach(panel => { panel.hidden = panel.dataset.studioPanel !== next; });
      app.querySelectorAll("[data-studio-tab]").forEach(button =>
        button.setAttribute("aria-pressed", String(button.dataset.studioTab === next)));
    }
    app.querySelectorAll("[data-studio-tab]").forEach(button => {
      button.onclick = () => showPanel(button.dataset.studioTab);
    });
    showPanel(activeTab);
    const scene = app.querySelector("#studio-preview");
    for (const [key, path] of Object.entries(characterSheets)) {
      if (characterImages.has(key)) continue;
      const asset = new Image();
      characterImages.set(key, asset);
      asset.src = path;
    }
    for (const asset of characterImages.values()) {
      if (!asset.complete) asset.addEventListener("load", drawRoom, { once: true });
    }
    const interact = app.querySelector("#room-interact");
    const roomMessage = app.querySelector("#room-message");
    const furnitureShop = app.querySelector("#furniture-shop");
    let activeRoom;
    let visit;
    let nearby;
    let painting;
    let animation;
    const navButtons = [...app.querySelectorAll("[data-walk]")];
    function shop(room) {
      const saved = room === equipped.room;
      const owned = Progression.roomFurniture(current, room);
      furnitureShop.innerHTML = `<h2>Furniture upgrades</h2>
        <p>${saved ? "Upgrades are installed in " + esc(catalog.find(c => c.id === room).label) + "." :
          "Equip this room to buy furniture for it."}</p>
        <div class="actions">${Object.entries(Progression.furniture).map(([id, item]) => {
          const installed = owned.some(([key]) => key === id);
          return `<button type="button" data-furniture="${id}" ${error || !saved || installed || points < item.price ? "disabled" : ""}>
            ${item.label} · ${installed ? "Installed" : item.price + " credits"}</button>`;
        }).join("")}</div><p id="furniture-status" role="status"></p>`;
      furnitureShop.querySelectorAll("[data-furniture]").forEach(button => {
        button.onclick = async () => {
          button.disabled = true;
          const id = button.dataset.furniture;
          try {
            await update(data => {
              if (!Progression.furnish(data, room, id, now())) throw new Error("Furniture is already installed or unavailable.");
            });
            await profile(Object.fromEntries(selections.map(select => [select.dataset.slot, select.value])), activeTab);
            const status = app.querySelector("#furniture-status");
            if (status) status.textContent = Progression.furniture[id].label + " installed.";
          } catch (failure) {
            button.disabled = false;
            const status = app.querySelector("#furniture-status");
            if (status) status.textContent = failure.message;
          }
        };
      });
    }
    function drawRoom() {
      if (!painting || !scene.isConnected) return;
      const installed = Progression.roomFurniture(current, activeRoom);
      const options = { ...visit, furniture: installed, cutaway: Progression.cutawayRooms.has(activeRoom) };
      let drawn = false;
      try {
        drawn = StudioArt.draw(painting.canvas, painting.items, painting.asset, { ...options, characterSheets: characterImages });
      } catch {
        try { drawn = StudioArt.draw(painting.canvas, painting.items, null, options); } catch {}
      }
      const fallback = scene.querySelector("#studio-fallback");
      painting.canvas.hidden = !drawn;
      fallback.hidden = drawn;
      if (!drawn) {
        fallback.innerHTML = `<span>${esc(painting.items.character.symbol || "✦")}</span>
          <p>${esc(painting.items.character.label)} in ${esc(painting.items.room.label)}</p>`;
      }
      nearby = installed.find(([, item]) => Math.hypot(item.x - visit.position.x, item.y - visit.position.y) <= 14);
      interact.disabled = !drawn || closeup || !nearby;
      interact.textContent = nearby ? nearby[1].action : "Interact";
    }
    function walk(x, y) {
      if (closeup || !visit) return;
      const cutaway = Progression.cutawayRooms.has(activeRoom);
      y = Math.max(cutaway ? 66 : 65, Math.min(cutaway ? 88 : 90, y));
      const inset = cutaway ? Math.max(28, 33 + (y - 74) * 2.15) : 29;
      x = Math.max(inset, Math.min(160 - inset, x));
      cancelAnimationFrame(animation);
      const walkingRoom = activeRoom;
      const from = { ...visit.position };
      const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 :
        Math.min(600, Math.hypot(x - from.x, y - from.y) * 14);
      const start = performance.now();
      function step(time) {
        if (!scene.isConnected || walkingRoom !== activeRoom) return;
        const t = duration ? Math.min(1, (time - start) / duration) : 1;
        visit.position = { x: from.x + (x - from.x) * t, y: from.y + (y - from.y) * t };
        visit.step = t < 1 ? Math.abs(Math.sin((time - start) / 48)) : 0;
        drawRoom();
        if (t < 1) animation = requestAnimationFrame(step);
        else roomMessage.textContent = nearby ? `Near the ${nearby[1].label.toLowerCase()}.` : "Walk up to an installed upgrade to use it.";
      }
      animation = requestAnimationFrame(step);
    }
    navButtons.forEach(button => {
      button.onclick = () => {
        const [dx, dy] = button.dataset.walk.split(",").map(Number);
        walk(visit.position.x + dx, visit.position.y + dy);
      };
    });
    scene.querySelector("canvas").onclick = event => {
      if (closeup) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      const y = (event.clientY - bounds.top) / bounds.height * 96;
      if (y >= 60) walk((event.clientX - bounds.left) / bounds.width * 160, y);
    };
    interact.onclick = () => {
      if (!nearby) return;
      const [id] = nearby;
      if (id === "lamp") {
        visit.lit = !visit.lit;
        roomMessage.textContent = visit.lit ? "Reading lamp turned on." : "Reading lamp turned off.";
      } else if (id === "planter") {
        visit.watered = true;
        roomMessage.textContent = "You watered the herbs.";
      } else {
        const guide = guides[0];
        roomMessage.textContent = "The shelf holds your ";
        const notes = document.createElement("a");
        notes.href = "#study/" + guide.id;
        notes.textContent = "study notes";
        roomMessage.append(notes, ".");
      }
      drawRoom();
    };
    function preview() {
      const items = Object.fromEntries(selections.map(select => [
        select.dataset.slot, catalog.find(c => c.id === select.value)
      ]));
      scene.dataset.room = items.room.id;
      scene.dataset.background = items.background.id;
      scene.setAttribute("aria-label", Object.values(items).map(item => item.label).join(", "));
      const canvas = scene.querySelector("canvas");
      const roomId = items.room.id;
      if (activeRoom !== roomId) {
        cancelAnimationFrame(animation);
        activeRoom = roomId;
        if (!roomVisits.has(roomId)) roomVisits.set(roomId, { position: { x: 80, y: 82 }, lit: false, watered: false });
        visit = roomVisits.get(roomId);
        shop(roomId);
      }
      const path = roomIllustrations[roomId];
      if (path && !roomImages.has(roomId)) {
        const asset = new Image();
        roomImages.set(roomId, asset);
        asset.src = path;
      }
      const asset = roomImages.get(roomId);
      painting = { canvas, items, asset };
      drawRoom();
      if (asset && !asset.complete) {
        const label = scene.getAttribute("aria-label");
        asset.addEventListener("load", () => {
          if (canvas.isConnected && scene.getAttribute("aria-label") === label) drawRoom();
        }, { once: true });
      }
      for (const [slot, item] of Object.entries(items)) {
        const button = app.querySelector(`[data-equip="${slot}"]`);
        const owned = !item.price || current.owned.includes(item.id);
        const active = equipped[slot] === item.id;
        const locked = item.badge && !current.badges[item.badge] ? "Earn Subject Champion" :
          item.level > player.level ? `Unlocks at Level ${item.level}` : "";
        button.disabled = !!error || locked || active || !owned && points < item.price;
        button.textContent = locked || (active ? "Equipped" : owned ? "Equip" :
          points < item.price ? `Needs ${item.price - points} more credits` : `Unlock & equip · ${item.price} credits`);
      }
    }
    selections.forEach(select => { select.onchange = preview; });
    app.querySelector("#avatar-zoom").onclick = event => {
      closeup = !closeup;
      scene.dataset.closeup = String(closeup);
      event.currentTarget.setAttribute("aria-pressed", String(closeup));
      navButtons.forEach(button => { button.disabled = closeup; });
      drawRoom();
    };
    navButtons.forEach(button => { button.disabled = closeup; });
    function previewLook(look, message) {
      for (const select of selections) select.value = look[select.dataset.slot];
      preview();
      app.querySelector("#studio-status").textContent = message;
    }
    const lookSelect = app.querySelector("#look-select");
    lookSelect.onchange = () => {
      const name = lookSelect.value;
      if (!Object.hasOwn(looks, name)) return;
      const starter = Progression.design(Progression.fresh());
      previewLook({ ...starter, ...looks[name] }, name + " preview. Choose any piece to mix and match.");
    };
    app.querySelector("#show-equipped").onclick = () => {
      lookSelect.value = "";
      previewLook(equipped, "Showing your equipped pieces.");
    };
    preview();
    app.querySelectorAll("[data-equip]").forEach(button => {
      button.onclick = async () => {
        button.disabled = true;
        const slot = button.dataset.equip;
        const id = selections.find(select => select.dataset.slot === slot).value;
        try {
          await update(data => {
            if (!Progression.buy(data, id, now())) throw new Error("Not enough points.");
          });
          await profile(Object.fromEntries(selections.map(select => [select.dataset.slot, select.value])), activeTab);
          if (location.hash === profileHash) {
            app.querySelector("#studio-" + slot)?.focus();
            app.querySelector("#studio-status").textContent = catalog.find(c => c.id === id).label + " equipped.";
          }
        } catch (failure) {
          button.disabled = false;
          const status = app.querySelector("#studio-status");
          if (status) status.textContent = failure.message;
        }
      };
    });
    app.querySelector("#export").onclick = async () => {
      try {
        await update();
        const url = URL.createObjectURL(new Blob([JSON.stringify(current)], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "study-hub-backup.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } catch (failure) { warning(failure); }
    };
    app.querySelector("#persist").onclick = async () => {
      try {
        const granted = await navigator.storage?.persist?.();
        const message = document.querySelector("#save-status");
        if (message) message.textContent = granted ? "Persistent storage granted." : "Persistent storage is unavailable. Keep a backup.";
      } catch (failure) { warning(failure); }
    };
    app.querySelector("#import").onchange = async event => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 20_000_000) throw new Error("Backup is too large.");
        const backup = Progression.validateBackup(JSON.parse(await file.text()));
        if (!confirm("Replace this installation’s progress, points, and avatar with this backup?")) return;
        await update(data => {
          delete data.design;
          delete data.powerups;
          Object.assign(data, backup);
        });
        await profile();
      } catch (failure) { warning(failure); }
      finally { event.target.value = ""; }
    };
  }
  function achievementList(entries) {
    return `<ul>${entries.map(([id, label, description]) =>
      `<li><strong>${esc(label)}</strong> · ${current.badges[id] ? "Earned" : esc(description)}</li>`).join("")}</ul>`;
  }

  async function result(g, id) {
    const hash = location.hash;
    await refresh();
    if (hash !== location.hash) return;
    const session = current.modules[g.id]?.sessions[id];
    if (session?.result) showResults(g, session);
    else app.innerHTML = `${back(g)}<h1>Result unavailable</h1>`;
  }

  async function extraView(view, g, arg) {
    const hash = location.hash;
    try { await update(); }
    catch (error) {
      if (location.hash === hash) app.innerHTML = `<h1>Progress unavailable</h1><p role="alert">${esc(error.message)}</p>`;
      return;
    }
    if (location.hash !== hash) return;
    if (view === "shop") {
      const credits = Progression.balance(current);
      app.innerHTML = `<h1>Supply Shop</h1><p class="credit-chip shop-credit">${credits} Study Credits</p>
        <nav class="actions shop-categories" aria-label="Shop categories">
          <a class="button" href="#shop" aria-current="page">Power-ups</a>
          <a class="button secondary" href="#profile/wardrobe">Wardrobe</a>
          <a class="button secondary" href="#profile/decor">Décor</a>
          <a class="button secondary" href="#profile/pets">Pets</a>
        </nav>
        <p role="status" id="save-status"></p><section class="grid">${Object.entries(Progression.powerups).map(([id, item]) =>
          `<article class="card"><h2>${item.label}</h2><p>${item.text}</p><p>Owned: ${current.powerups?.[id] || 0}</p>
          <button data-buy="${id}" ${credits < item.price ? "disabled" : ""}>Buy · ${item.price} credits</button></article>`).join("")}</section>
        <p>Open these supplies during eligible practice. Exam Simulation always runs without power-ups.</p>`;
      app.querySelectorAll("[data-buy]").forEach(button => {
        button.onclick = async () => {
          button.disabled = true;
          try {
            await update(data => {
              if (!Progression.purchasePower(data, button.dataset.buy, now())) throw new Error("You need more Study Credits.");
            });
            await extraView("shop");
            if (location.hash === hash) document.querySelector("#save-status").textContent =
              "Purchased " + Progression.powerups[button.dataset.buy].label + ".";
          } catch (error) { button.disabled = false; warning(error); }
        };
      });
      return;
    }
    if (view === "parent") {
      const pct = (right, seen) => seen ? Math.round(right / seen * 100) + "%" : "—";
      app.innerHTML = `<a href="#profile">‹ Player profile</a><h1>Parent Dashboard</h1>
        <p>Activity and assessments saved on this installation.</p>${guides.map(guide => {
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
            <a href="#campaign/${guide.id}">Open campaign</a></section>`;
        }).join("")}`;
      return;
    }
    const plan = chapters(g);
    const cleared = current.modules[g.id].chapters || {};
    const index = Number(arg);
    if (view === "chapter-notes" && plan[index] && (index === 0 || cleared[index - 1])) {
      const chapter = plan[index];
      app.innerHTML = `<a href="#campaign/${g.id}">‹ Campaign</a><h1>${esc(chapter.title)}</h1>
        ${chapter.notes.map(topic => {
          const s = source(g, topic.source);
          return `<article class="card lesson"><h2>${esc(topic.title)}</h2><p>${esc(topic.body)}</p>
            <ul>${topic.points.map(point => `<li>${esc(point)}</li>`).join("")}</ul>
            <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a></article>`;
        }).join("") || `<p><a href="#study/${g.id}">Read the study guide</a></p>`}
        <p>Score at least 80% unassisted to advance.</p><a class="button" href="#chapter/${g.id}/${index}">Take checkpoint</a>`;
      return;
    }
    const questDone = current.modules[g.id].quests?.[Progression.dayKey()];
    app.innerHTML = `${back(g)}<h1>${esc(g.campaign ? "Constitution & Government" : g.title)}</h1>
      <p>${Object.keys(cleared).length} of ${plan.length} chapters passed</p>
      <div class="actions"><a class="button" href="#boss/${g.id}">Boss Battle</a>
      <a class="button secondary" href="#adaptive/${g.id}">Training Grounds</a>
      <a class="button secondary" href="#exam/${g.id}/60">Exam Simulation</a>
      ${questDone ? "<span>Today’s quest is complete</span>" : `<a class="button secondary" href="#quest/${g.id}">Daily Quest</a>`}</div>
      <h2>Chapters</h2><section class="grid">${plan.map((chapter, i) => `<article class="card">
        <h3>${esc(chapter.title)}</h3>${cleared[i] || i === 0 || cleared[i - 1] ?
          `<a href="#chapter-notes/${g.id}/${i}">${cleared[i] ? "Review chapter" : "Study chapter"}</a>` :
          "<p>Pass the preceding checkpoint to unlock.</p>"}</article>`).join("")}</section>`;
  }

  return { practice, profile, progress, refresh, result, chapters, extraView };
})();
