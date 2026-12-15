/* Draws the study room: the illustrated room, bought furniture, the player's look and pet.
   The canvas uses a 120 × 100 unit grid. Positions on the floor are (s, t) pairs:
   in a diorama room s runs from the back corner to the right corner and t to the left corner;
   in a flat room (the Supreme Court) s runs left to right and t back to front. */
const StudioArt = (() => {
  const UNITS = { w: 120, h: 100 };
  const ready = image => image?.complete && image.naturalWidth > 0;
  const flatRooms = new Set(["supreme-court"]);
  // Floor corners as fractions of a diorama image (back, right, left).
  const diorama = { back: [.5, .44], right: [.96, .645], left: [.04, .645] };
  // Redrawn empty rooms (Gemini shells) share one floor outline at every tier.
  const shellFloor = { back: [.5, .505], right: [.955, .73], left: [.045, .73] };
  // Award shelf cubbies as fractions of the shelf sprite: the bottom-center spot where each award stands.
  const shelfSlots = [[.32, .5], [.58, .41], [.85, .33], [.37, .69], [.76, .58], [.31, .9], [.58, .83], [.85, .75], [.58, .2]];
  const limits = { min: .12, max: .9 };

  // Bigger rooms (higher tiers) show more floor, so people and furniture look smaller in them.
  const tierScale = { 1: .3, 2: .26, 3: .22 };
  const hits = new WeakMap();
  function layout(roomId, image, tier = 1, shell = false) {
    const w = ready(image) ? image.naturalWidth : 300;
    const h = ready(image) ? image.naturalHeight : 260;
    if (flatRooms.has(roomId)) {
      const scale = Math.max(UNITS.w / w, UNITS.h / h);
      const box = { x: (UNITS.w - w * scale) / 2, y: (UNITS.h - h * scale) / 2, w: w * scale, h: h * scale };
      return { flat: true, box, o: [12, 66], a: [96, 0], b: [0, 30], figure: 34 };
    }
    const scale = Math.min((UNITS.w - 4) / w, (UNITS.h - 2) / h);
    const box = { x: (UNITS.w - w * scale) / 2, y: (UNITS.h - h * scale) / 2, w: w * scale, h: h * scale };
    const at = ([fx, fy]) => [box.x + fx * box.w, box.y + fy * box.h];
    const floor = shell ? shellFloor : diorama;
    const back = at(floor.back);
    const right = at(floor.right);
    const left = at(floor.left);
    return { flat: false, shell, box, o: back, a: [right[0] - back[0], right[1] - back[1]], b: [left[0] - back[0], left[1] - back[1]],
      figure: box.h * (tierScale[tier] || tierScale[1]) };
  }
  const toScreen = (frame, { s, t }) => [frame.o[0] + s * frame.a[0] + t * frame.b[0], frame.o[1] + s * frame.a[1] + t * frame.b[1]];
  function toFloor(frame, x, y) {
    const [ax, ay] = frame.a;
    const [bx, by] = frame.b;
    const det = ax * by - ay * bx;
    const dx = x - frame.o[0];
    const dy = y - frame.o[1];
    return { s: (dx * by - dy * bx) / det, t: (ax * dy - ay * dx) / det };
  }
  const clamp = ({ s, t }) => ({ s: Math.max(limits.min, Math.min(limits.max, s)), t: Math.max(limits.min, Math.min(limits.max, t)) });
  const onFloor = ({ s, t }) => s >= 0 && s <= 1 && t >= 0 && t <= 1;
  // Size of a standing figure at floor position p: nearer the front looks a little larger.
  const figureHeight = (frame, p) => frame.figure * (.9 + .2 * (frame.flat ? p.t : (p.s + p.t) / 2));

  // Move by a screen direction (dx, dy in units), staying on the walkable floor.
  function step(frame, p, dx, dy) {
    const [x, y] = toScreen(frame, p);
    return clamp(toFloor(frame, x + dx, y + dy));
  }

  // Tiny pixel icons for speech bubbles, 7 × 7: "#" is ink, "o" is the accent colour.
  const icons = {
    heart: [".##.##.", "#oo#oo#", "#ooooo#", "#ooooo#", ".#ooo#.", "..#o#..", "...#..."],
    note: ["..####.", "..#..#.", "..#..#.", "..#..#.", "###.###", "###.###", "......."],
    drop: ["...#...", "..#o#..", "..#o#..", ".#ooo#.", "#ooooo#", "#ooooo#", ".#####."],
    sparkle: ["...#...", "...#...", ".#.#.#.", "#######", ".#.#.#.", "...#...", "...#..."],
    star: ["...#...", "..#o#..", "###o###", "#ooooo#", ".#ooo#.", "#o#.#o#", "#.....#"],
    cup: [".#.#...", "..#.#..", "#####..", "#ooo###", "#ooo#.#", "#ooo###", ".###..."],
    book: ["##...##", "#o#.#o#", "#oo#oo#", "#oo#oo#", "#oo#oo#", "#######", "......."],
    exclaim: ["..###..", "..#o#..", "..#o#..", "..#o#..", "..###..", "..#o#..", "..###.."]
  };
  const accents = { heart: "#e0556a", note: "#3b2414", drop: "#5bb8e6", sparkle: "#e6a93f", star: "#f2c14e",
    cup: "#c98a4b", book: "#f6e7c8", exclaim: "#e69d45" };
  function bubble(ctx, x, y, height, emote, sprites) {
    const age = (performance.now() - emote.start) / 1000;
    const alpha = Math.min(1, age / .25);
    const size = height * .34;
    const float = Math.sin(age * 3) * size * .06;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + size * .45, y - size * .55 + float);
    ctx.fillStyle = "#fffaf0";
    ctx.strokeStyle = "#3b2414";
    ctx.lineWidth = size * .07;
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size * .86, size * .22);
    ctx.moveTo(-size * .18, size * .36);
    ctx.lineTo(-size * .32, size * .56);
    ctx.lineTo(-size * .02, size * .36);
    ctx.fill();
    ctx.stroke();
    if (emote.icon === "zzz") {
      ctx.fillStyle = "#5b3a5a";
      ctx.font = `${size * .5}px "Jersey 15", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("z" + "z".repeat(1 + Math.floor(age * 1.5) % 3), 0, -size * .06);
    } else {
      const rows = icons[emote.icon] || icons.exclaim;
      const cell = size * .09;
      rows.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === ".") return;
        ctx.fillStyle = ch === "#" ? "#3b2414" : accents[emote.icon] || "#e69d45";
        ctx.fillRect((c - 3.5) * cell, (r - 3.5) * cell - size * .06, cell + .05, cell + .05);
      }));
    }
    ctx.restore();
  }

  function draw(canvas, items, background, visit = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const sprites = visit.sprites || new Map();
    const lookImage = sprites.get("look/" + items.look.id + "-" + (items.variant || "1"));
    if (!ready(lookImage)) return false;
    const frame = layout(items.room.id, background, visit.tier, !!items.room.shell);
    const position = clamp(visit.position || { s: .55, t: .55 });
    const [px, py] = toScreen(frame, position);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(canvas.width / UNITS.w, 0, 0, canvas.height / UNITS.h, 0, 0);
    if (visit.closeup) {
      const zoom = 2.2;
      const cx = Math.max(UNITS.w / zoom / 2, Math.min(UNITS.w - UNITS.w / zoom / 2, px));
      const cy = Math.max(UNITS.h / zoom / 2, Math.min(UNITS.h - UNITS.h / zoom / 2, py - figureHeight(frame, position) * .5));
      ctx.translate(UNITS.w / 2, UNITS.h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (ready(background)) ctx.drawImage(background, frame.box.x, frame.box.y, frame.box.w, frame.box.h);

    const shadow = (x, y, w) => {
      ctx.fillStyle = "rgba(32, 21, 41, .3)";
      ctx.beginPath();
      ctx.ellipse(x, y, w / 2, w / 6, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    const sprite = (image, x, y, h, flip = false) => {
      if (!ready(image)) return;
      const w = h * image.naturalWidth / image.naturalHeight;
      ctx.save();
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(image, -w / 2, -h, w, h);
      ctx.restore();
    };

    // Award shelf on the left wall of redrawn rooms. Earned awards stand in their own cubbies.
    const shelf = sprites.get("award/shelf");
    if (frame.shell && ready(shelf)) {
      const [wx, wy] = toScreen(frame, { s: 0, t: .5 });
      const sh = frame.box.h * .2;
      const sw = sh * shelf.naturalWidth / shelf.naturalHeight;
      const sx = wx - sw * .55;
      const sy = wy - frame.box.h * .1 - sh;
      ctx.drawImage(shelf, sx, sy, sw, sh);
      for (const [award, slot] of visit.awards || []) {
        const icon = sprites.get("award/" + award);
        if (!ready(icon) || !shelfSlots[slot]) continue;
        const ih = sh * (slot === 8 ? .17 : .15);
        const iw = ih * icon.naturalWidth / icon.naturalHeight;
        const [fx, fy] = shelfSlots[slot];
        ctx.drawImage(icon, sx + fx * sw - iw / 2, sy + fy * sh - ih, iw, ih);
      }
    }

    const scenery = [];
    const boxes = [];
    for (const [id, item] of visit.furniture || []) {
      const image = sprites.get("furniture/" + id);
      const spot = { s: item.s, t: item.t };
      const [fx, fy] = toScreen(frame, spot);
      if (item.floor && item.iso) {
        const h = figureHeight(frame, spot) * item.h;
        const w = ready(image) ? h * image.naturalWidth / image.naturalHeight : h * 1.7;
        boxes.push({ id, x: fx - w / 2, y: fy - h / 2, w, h, floor: true });
        if (ready(image)) ctx.drawImage(image, fx - w / 2, fy - h / 2, w, h);
        if (visit.editing) {
          ctx.save();
          ctx.strokeStyle = visit.selected === id ? "#ffd68a" : "rgba(255, 255, 255, .7)";
          ctx.lineWidth = visit.selected === id ? .8 : .4;
          ctx.setLineDash([1.2, .8]);
          ctx.strokeRect(fx - w / 2 - .6, fy - h / 2 - .6, w + 1.2, h + 1.2);
          ctx.restore();
        }
        continue;
      }
      if (item.floor) {
        // Map the rug onto the floor plane so it lies flat at the room's angle.
        boxes.push({ id, x: fx - frame.figure * .6, y: fy - frame.figure * .25, w: frame.figure * 1.2, h: frame.figure * .5, floor: true });
        if (ready(image)) {
          const k = .34;
          ctx.save();
          ctx.globalAlpha = .95;
          ctx.transform(frame.a[0] * k, frame.a[1] * k, frame.b[0] * k, frame.b[1] * k, fx, fy);
          ctx.drawImage(image, -.5, -.5, 1, 1);
          ctx.restore();
        }
        continue;
      }
      const h = figureHeight(frame, spot) * item.h;
      const ratio = ready(image) ? image.naturalWidth / image.naturalHeight : .6;
      boxes.push({ id, x: fx - h * ratio / 2, y: fy - h, w: h * ratio, h });
      scenery.push({ y: fy, paint: () => {
        if (item.kind === "lamp" && visit.lit) {
          const glow = ctx.createRadialGradient(fx, fy - h * .85, 1, fx, fy - h * .85, h);
          glow.addColorStop(0, "rgba(255, 214, 140, .45)");
          glow.addColorStop(1, "rgba(255, 214, 140, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(fx - h, fy - h * 1.9, h * 2, h * 2);
        }
        shadow(fx, fy, h * .45);
        sprite(image, fx, fy, h);
        if (visit.editing) {
          ctx.save();
          ctx.strokeStyle = visit.selected === id ? "#ffd68a" : "rgba(255, 255, 255, .7)";
          ctx.lineWidth = visit.selected === id ? .8 : .4;
          ctx.setLineDash([1.2, .8]);
          ctx.strokeRect(fx - h * ratio / 2 - .6, fy - h - .6, h * ratio + 1.2, h + 1.2);
          ctx.restore();
        }
        if ((item.kind === "plant" && visit.watered === true) || (visit.watered && visit.watered[id])) {
          ctx.fillStyle = "#bfe7f2";
          for (const [dx, dy] of [[-.25, -.35], [.15, -.55], [.3, -.2]]) ctx.fillRect(fx + dx * h, fy + dy * h, .7, 1.2);
        }
      } });
    }

    const height = figureHeight(frame, position);
    const motion = visit.motion || { bob: (visit.step || 0) * .025, tilt: 0, squash: 1, lift: 0 };
    const facing = visit.facing === "left";
    scenery.push({ y: py, paint: () => {
      shadow(px, py, height * .45 * (1 - motion.bob));
      if (!ready(lookImage)) return;
      const w = height * lookImage.naturalWidth / lookImage.naturalHeight;
      ctx.save();
      ctx.translate(px, py - motion.bob * height + motion.lift * height * .5);
      ctx.rotate(motion.tilt);
      ctx.scale(facing ? -1 : 1, motion.squash);
      ctx.drawImage(lookImage, -w / 2, -height, w, height);
      ctx.restore();
    } });
    const petImage = items.pet.id !== "no-pet" && sprites.get("pet/" + items.pet.id);
    if (ready(petImage)) {
      const pet = visit.pet;
      const spot = pet ? clamp({ s: pet.s, t: pet.t }) : null;
      const [petX, petY] = spot ? toScreen(frame, spot) : [px + (facing ? 1 : -1) * height * .42, py + height * .06];
      const petH = (spot ? figureHeight(frame, spot) : height) * (items.pet.id === "robot" ? .48 : .42);
      const petFlip = pet ? pet.facing === "right" : !facing;
      scenery.push({ y: petY, paint: () => {
        shadow(petX, petY, petH * .7);
        sprite(petImage, petX, petY - (pet?.hop || 0) * petH, petH, petFlip);
      } });
    }
    scenery.sort((a, b) => a.y - b.y).forEach(entry => entry.paint());
    if (visit.emote) bubble(ctx, px, py - height * (1.02 + motion.lift * -.5) - motion.bob * height, height, visit.emote, sprites);
    // Remember where furniture was drawn so taps can pick it up (front-most first, rugs last).
    hits.set(canvas, { boxes: boxes.sort((a, b) => Number(a.floor || 0) - Number(b.floor || 0) || (b.y + b.h) - (a.y + a.h)), closeup: !!visit.closeup });
    return true;
  }
  function hitTest(canvas, x, y) {
    const record = hits.get(canvas);
    if (!record || record.closeup) return null;
    return record.boxes.find(box => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)?.id || null;
  }

  // Head-and-shoulders crop of a look for portraits.
  function portrait(canvas, image) {
    const ctx = canvas.getContext("2d");
    if (!ctx || !ready(image)) return false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const crop = image.naturalHeight * .42;
    const scale = canvas.height / crop;
    const w = image.naturalWidth * scale;
    ctx.drawImage(image, (canvas.width - w) / 2, canvas.height * .04, w, image.naturalHeight * scale);
    return true;
  }

  return { draw, portrait, layout, hitTest, toScreen, toFloor, step, clamp, onFloor, figureHeight, UNITS };
})();
