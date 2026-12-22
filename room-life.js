/* Brings the study room to life: the character wanders, idles, walks with a bounce and uses the furniture,
   and the pet follows along. Positions are floor points (s, t) as in studio-art.js. The player can take over
   at any time; the character goes back to its own routine after a short pause. */
const RoomLife = (() => {
  // What the character does at each kind of furniture, matched against the piece's ID and name.
  const activities = [
    [/flower|basket|rose/, { button: "Smell the flowers", verb: "smelled the flowers", emote: "heart", time: 3 }],
    [/\bbed\b|\bcot\b|hammock/, { button: "Take a nap", verb: "took a short nap", emote: "zzz", pose: "sit", activity: "sleep", time: 7 }],
    [/desk|drafting|typewriter|workbench|writing/, { button: "Study here", verb: "studied at the desk", emote: "book", activity: "study", time: 6 }],
    [/armchair|chair|sofa|couch|chaise|beanbag|lounge|bench/, { button: "Sit and read", verb: "sat down to read", emote: "book", pose: "sit", activity: "read", time: 6 }],
    [/teddy|plush/, { button: "Give a hug", verb: "gave the teddy a hug", emote: "heart", time: 3 }],
    [/fish|raven|cat-tree|cat tree/, { button: "Say hi", verb: "said hi", emote: "heart", time: 3 }],
    [/clock/, { button: "Check the time", verb: "checked the time", emote: "exclaim", time: 2.5 }],
    [/bookshelf|bookcase|shelf|cabinet|\bbooks\b|book stack/, { button: "Browse the shelf", verb: "browsed the shelf", emote: "book", time: 4, notes: true }],
    [/lamp|candelabra|lantern/, { button: "Toggle lamp", verb: "switched the lamp", emote: "sparkle", time: 2, effect: "lamp" }],
    [/fern|plant|tree|planter|bonsai|cactus|palm|mandrake/, { button: "Water the plant", verb: "watered the plant", emote: "drop", time: 3.5, effect: "water" }],
    [/stove|cauldron|kitchen|oven/, { button: "Cook something", verb: "cooked something tasty", emote: "cup", activity: "cook", time: 6 }],
    [/fireplace|hearth/, { button: "Warm up", verb: "warmed up by the fire", emote: "heart", time: 4 }],
    [/piano|guitar|drum|synth|keyboard|harp|jukebox|record|gramophone|boombox|microphone|amplifier/, { button: "Play music", verb: "played some music", emote: "note", time: 5 }],
    [/arcade|pinball|tv|console|game|ramp|hoop|treadmill|weight|dumbbell|ball/, { button: "Play", verb: "played for a bit", emote: "star", time: 5 }],
    [/telescope|globe|crystal|mirror|case|projector|bust|sculpture|easel|wheel|press/, { button: "Take a look", verb: "took a closer look", emote: "sparkle", time: 4 }],
    [/table|tea|cart|fridge|vending/, { button: "Have some tea", verb: "had some tea", emote: "cup", time: 4 }],
    [/chest|crate|trunk|box/, { button: "Rummage", verb: "rummaged around", emote: "sparkle", time: 3 }]
  ];
  function activityFor(id, piece) {
    if (piece.floor) return null;
    // Match the piece's own name, not the theme in its ID ("cottagecore" would otherwise read as a cot).
    const own = piece.theme && id.startsWith(piece.theme + "-") ? id.slice(piece.theme.length + 1) : id;
    const text = `${own} ${piece.label}`.toLowerCase();
    return activities.find(([pattern]) => pattern.test(text))?.[1] || { button: "Take a look", verb: "took a look", emote: "exclaim", time: 3 };
  }

  const CENTER = { s: .55, t: .55 };
  const near = (a, b) => Math.hypot(a.s - b.s, a.t - b.t);
  const random = (min, max) => min + Math.random() * (max - min);

  // Options: autonomous (default true) lets the character roam on its own; home + radius keep it near one spot.
  // pace scales walking speed (district scenes are larger than a room); blocked(p) marks ground nobody may step on
  // (houses): a walker slides along it, or stops when it can't.
  function create({ visit, pieces, frame, clamp, toScreen, onDone, autonomous = true, home = null, radius = .12, pace = 1, blocked = null }) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state = { mode: "idle", timer: random(1, 2.5), target: null, piece: null, last: null, manualUntil: 0,
      phase: 0, glance: random(2, 4), paused: false };
    if (visit.pet !== null) visit.pet ||= { s: Math.min(.9, visit.position.s + .1), t: visit.position.t, facing: "right", phase: 0 };

    // Where to stand to use a piece: in front of it, toward the middle of the room.
    function approach(piece, activity) {
      if (activity?.pose === "sit") return clamp({ s: piece.s + .05, t: piece.t + .05 });
      const ds = CENTER.s - piece.s;
      const dt = CENTER.t - piece.t;
      const length = Math.hypot(ds, dt) || 1;
      return clamp({ s: piece.s + ds / length * .15, t: piece.t + dt / length * .15 });
    }
    // Face the way we're walking: left or right on screen, and away from the viewer when heading
    // toward the back of the room (the back view is used when the character has one).
    function face(target) {
      const [x0, y0] = toScreen(frame(), visit.position);
      const [x1, y1] = toScreen(frame(), target);
      if (Math.abs(x1 - x0) > .4) visit.facing = x1 < x0 ? "left" : "right";
      visit.away = y1 < y0 - .5;
    }
    function goTo(target, { manual = false, piece = null } = {}) {
      state.mode = "walk";
      state.walked = 0;
      state.target = clamp(target);
      state.piece = piece;
      state.manual = manual;
      if (manual) state.manualUntil = performance.now() + 12000;
      visit.emote = null;
      visit.activity = null;
      visit.pose = "stand";
      face(state.target);
    }
    function use(id, manual = false) {
      const piece = pieces().find(([pieceId]) => pieceId === id);
      if (!piece) return;
      const activity = activityFor(id, piece[1]);
      if (!activity) return;
      goTo(approach(piece[1], activity), { manual, piece: [id, piece[1], activity] });
    }
    function startActivity() {
      const [id, piece, activity] = state.piece;
      state.mode = "act";
      state.timer = activity.time * (state.manual ? 1 : random(.9, 1.3));
      face(piece);
      visit.emote = { icon: activity.emote, start: performance.now() };
      visit.pose = activity.pose || "stand";
      visit.activity = activity.activity ? { pose: activity.activity, piece: id, start: performance.now() } : null;
      if (activity.effect === "lamp") visit.lit = !visit.lit;
      if (activity.effect === "water") (visit.watered ||= {})[id] = true;
      if (state.manual) onDone?.(piece, activity);
    }
    // The style's wild card: done on the spot, no furniture needed.
    function special(card, manual = true) {
      if (!card) return;
      state.piece = null;
      state.mode = "act";
      state.manual = manual;
      if (manual) state.manualUntil = performance.now() + 12000;
      state.timer = 6;
      visit.pose = "stand";
      visit.emote = { icon: "sparkle", start: performance.now() };
      visit.activity = { pose: "wild", start: performance.now() };
      onDone?.(null, card);
    }
    function chooseNext() {
      const usable = pieces().filter(([id, piece]) => activityFor(id, piece) && id !== state.last);
      if (usable.length && Math.random() < .7) {
        const [id] = usable[Math.floor(Math.random() * usable.length)];
        state.last = id;
        use(id);
      } else {
        goTo(home ? { s: home.s + random(-radius, radius), t: home.t + random(-radius, radius) }
          : { s: random(.2, .85), t: random(.2, .85) });
      }
    }
    function update(dt, now) {
      if (state.paused) return;
      dt = Math.min(dt, .05);
      state.phase += dt;
      if (state.mode === "walk") {
        const speed = (state.manual ? .55 : .32) * pace;
        const gap = near(visit.position, state.target);
        if (gap < .01) {
          if (!blocked?.(state.target)) visit.position = { ...state.target };
          if (state.piece) startActivity();
          else { state.mode = "idle"; state.timer = random(2, 5); }
        } else {
          const stepSize = Math.min(gap, speed * dt);
          const p = visit.position, ds = (state.target.s - p.s) / gap * stepSize, dt2 = (state.target.t - p.t) / gap * stepSize;
          const tries = [{ s: p.s + ds, t: p.t + dt2 }];
          if (blocked) {
            if (Math.abs(ds) > 1e-6) tries.push({ s: p.s + Math.sign(ds) * stepSize, t: p.t });
            if (Math.abs(dt2) > 1e-6) tries.push({ s: p.s, t: p.t + Math.sign(dt2) * stepSize });
          }
          const next = blocked?.(p) ? tries[0] : tries.find(q => !blocked?.(q));
          state.walked = (state.walked || 0) + dt;
          if (next && state.walked < 12) visit.position = next;
          else { state.mode = "idle"; state.timer = random(1, 3); }
        }
      } else {
        state.timer -= dt;
        if (state.mode === "act" && state.timer <= 0) {
          state.mode = "idle";
          state.timer = random(3, 6);
          visit.pose = "stand";
          visit.activity = null;
          visit.emote = null;
        } else if (state.mode === "idle") {
          state.glance -= dt;
          if (state.glance <= 0) {
            visit.facing = visit.facing === "left" ? "right" : "left";
            state.glance = random(2.5, 5);
          }
          if (autonomous && state.timer <= 0 && now > state.manualUntil) chooseNext();
        }
      }
      animate(dt, now);
      if (visit.pet) follow(dt);
    }
    // Body motion: a bouncy, swaying walk; gentle breathing at rest; slower breathing when napping.
    function animate(dt, now) {
      const pose = { bob: 0, tilt: 0, squash: 1, lift: 0, stride: 0 };
      if (state.mode !== "walk") visit.away = false;
      if (!reduced) {
        if (state.mode === "walk") {
          state.walkPhase = (state.walkPhase || 0) + dt * (state.manual ? 13 : 10);
          // Legs swing in the drawing (stride); the body bobs once per step and sways a little.
          pose.stride = Math.sin(state.walkPhase);
          pose.bob = Math.abs(Math.sin(state.walkPhase)) * .03;
          pose.tilt = Math.sin(state.walkPhase) * .025;
        } else {
          const breath = Math.sin(now / (visit.emote?.icon === "zzz" ? 900 : 550));
          pose.squash = 1 + breath * (visit.emote?.icon === "zzz" ? .02 : .012);
          if (state.mode === "act" && visit.emote?.icon === "book") pose.tilt = Math.sin(now / 700) * .015;
          if (state.mode === "act" && (visit.emote?.icon === "note" || visit.emote?.icon === "star")) pose.bob = Math.abs(Math.sin(now / 180)) * .025;
        }
      }
      if (visit.pose === "sit") { pose.lift = .1; pose.squash *= .9; }
      visit.motion = pose;
    }
    // The pet trails the character, hops when it moves, and pads around a little on its own.
    function follow(dt) {
      const pet = visit.pet;
      const side = visit.facing === "left" ? 1 : -1;
      const home = clamp({ s: visit.position.s + side * .09, t: visit.position.t + .06 });
      const gap = near(pet, home);
      if (gap > .07) {
        const stepSize = Math.min(gap, (gap > .25 ? .5 : .3) * dt);
        const [x0] = toScreen(frame(), pet);
        pet.s += (home.s - pet.s) / gap * stepSize;
        pet.t += (home.t - pet.t) / gap * stepSize;
        const [x1] = toScreen(frame(), pet);
        if (Math.abs(x1 - x0) > .02) pet.facing = x1 < x0 ? "left" : "right";
        pet.phase += dt * 14;
        pet.hop = reduced ? 0 : Math.abs(Math.sin(pet.phase)) * .12;
      } else {
        pet.hop = 0;
      }
    }
    return {
      update, goTo: target => goTo(target, { manual: true }), use: id => use(id, true), special,
      pause: paused => { state.paused = paused; if (paused) { visit.emote = null; visit.pose = "stand"; visit.activity = null; } },
      nearby: () => pieces().find(([id, piece]) => activityFor(id, piece) && near(piece, visit.position) <= .26)
    };
  }
  return { create, activityFor };
})();
