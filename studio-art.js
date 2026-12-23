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
  const tierScale = { 1: .3, 2: .26, 3: .22, 4: .19 };
  const hits = new WeakMap();
  const fades = new Map();   // building id -> current opacity
  // A quarter-size copy of an image's opacity, to tell whether a point is on the building or in its empty corners.
  const masks = new WeakMap();
  function solidAt(image, fx, fy) {
    if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return false;
    let mask = masks.get(image);
    if (!mask) {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(image.naturalWidth / 4));
      c.height = Math.max(1, Math.round(image.naturalHeight / 4));
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(image, 0, 0, c.width, c.height);
      try { mask = { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data }; } catch { mask = { w: 0 }; }
      masks.set(image, mask);
    }
    if (!mask.w) return true;
    const i = (Math.min(mask.h - 1, Math.floor(fy * mask.h)) * mask.w + Math.min(mask.w - 1, Math.floor(fx * mask.w))) * 4 + 3;
    return mask.data[i] > 40;
  }
  // A district scene (place.scene) has its own floor corners and walkable areas, and people are sized
  // to its houses: place.unit is one house unit as a fraction of the floor.
  function layout(roomId, image, tier = 1, shell = false, place = null) {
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
    const floor = place?.floor || (shell ? shellFloor : diorama);
    const back = at(floor.back);
    const right = at(floor.right);
    const left = at(floor.left);
    const a = [right[0] - back[0], right[1] - back[1]];
    if (place?.floor) return { flat: false, shell: false, scene: true, box, o: back, a, b: [left[0] - back[0], left[1] - back[1]],
      figure: 1.75 * a[0] * place.unit, walk: place.walk, zoom: place.zoom || 1 };
    return { flat: false, shell, box, o: back, a, b: [left[0] - back[0], left[1] - back[1]],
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
  // Keep a point inside a scene's walkable areas: a list of [s0, s1, t0, t1] rectangles.
  function clampTo(walk, p) {
    let best = null;
    for (const [s0, s1, t0, t1] of walk) {
      const q = { s: Math.max(s0, Math.min(s1, p.s)), t: Math.max(t0, Math.min(t1, p.t)) };
      const d = Math.hypot(q.s - p.s, q.t - p.t);
      if (!best || d < best.d) best = { q, d };
    }
    return best ? best.q : p;
  }
  const clampFor = frame => frame?.walk ? p => clampTo(frame.walk, p) : clamp;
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

  // Placeholder town scene: a raised plaza with two building walls, drawn from the place's palette.
  function plaza(ctx, frame, palette) {
    const P = (s, t) => toScreen(frame, { s, t });
    const [bx, by] = P(0, 0), [rx, ry] = P(1, 0), [lx, ly] = P(0, 1), [fx, fy] = P(1, 1);
    const wall = frame.box.h * .36;
    const depth = frame.box.h * .04;
    const poly = (points, fill, stroke = "#3b2414") => {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = .35;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };
    poly([[lx, ly], [fx, fy], [fx, fy + depth], [lx, ly + depth]], palette.trim || "#8a5a34");
    poly([[fx, fy], [rx, ry], [rx, ry + depth], [fx, fy + depth]], palette.floorDark || "#b38f66");
    poly([[lx, ly], [bx, by], [bx, by - wall], [lx, ly - wall]], palette.wall || "#e9d6b2");
    poly([[bx, by], [rx, ry], [rx, ry - wall], [bx, by - wall]], palette.wall || "#e9d6b2");
    // Roof trim and windows along both walls.
    poly([[lx, ly - wall], [bx, by - wall], [bx, by - wall - 2.2], [lx, ly - wall - 2.2]], palette.roof || "#9e4f32");
    poly([[bx, by - wall], [rx, ry - wall], [rx, ry - wall - 2.2], [bx, by - wall - 2.2]], palette.roof || "#9e4f32");
    for (const [ax, ay, cx, cy] of [[lx, ly, bx, by], [bx, by, rx, ry]]) {
      for (let i = 1; i < 6; i++) {
        const u = i / 6;
        const x = ax + (cx - ax) * u, y = ay + (cy - ay) * u;
        const w = (cx - ax) / 6 * .32, h = wall * .22;
        const dy = (cy - ay) / 6 * .32;
        poly([[x - w, y - wall * .62 - dy], [x + w, y - wall * .62 + dy], [x + w, y - wall * .62 + dy + h], [x - w, y - wall * .62 - dy + h]], "#9fc3d6");
      }
    }
    poly([[bx, by], [rx, ry], [fx, fy], [lx, ly]], palette.floor || "#c9a77c");
    // Paving: a grid of stones on the floor plane.
    ctx.save();
    ctx.strokeStyle = palette.floorDark || "#b38f66";
    ctx.lineWidth = .3;
    for (let i = 1; i < 10; i++) {
      const u = i / 10;
      const [a1, a2] = P(u, 0), [b1, b2] = P(u, 1), [c1, c2] = P(0, u), [d1, d2] = P(1, u);
      ctx.beginPath(); ctx.moveTo(a1, a2); ctx.lineTo(b1, b2); ctx.moveTo(c1, c2); ctx.lineTo(d1, d2); ctx.stroke();
    }
    ctx.restore();
  }
  function nameTag(ctx, x, y, height, text) {
    const size = height * .16;
    ctx.save();
    ctx.font = `${size}px "Jersey 15", sans-serif`;
    const w = ctx.measureText(text).width + size;
    ctx.fillStyle = "rgba(43, 26, 14, .85)";
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - size * 1.2, w, size * 1.3, size * .3);
    ctx.fill();
    ctx.fillStyle = "#ffe2a6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y - size * .55);
    ctx.restore();
  }
  function signpost(ctx, x, y, height, door, icon, focused) {
    const h = height * .62;
    const bh = height * .3, bw = bh * 3.6;
    const top = y - h - bh * .6;
    ctx.save();
    ctx.fillStyle = "rgba(43, 26, 14, .25)";
    ctx.beginPath();
    ctx.ellipse(x, y, bh * .5, bh * .16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6b4429";
    ctx.fillRect(x - .45, top + bh * .5, .9, y - top - bh * .5);
    ctx.fillStyle = door.locked ? "#c9bba3" : focused ? "#f6c77d" : "#e8c88f";
    ctx.strokeStyle = focused ? "#e69d45" : "#3b2414";
    ctx.lineWidth = focused ? .7 : .4;
    ctx.beginPath();
    ctx.roundRect(x - bw / 2, top, bw, bh, .7);
    ctx.fill();
    ctx.stroke();
    const pad = bh * .12;
    if (door.locked) {
      // A small padlock in place of the icon.
      const lx = x - bw / 2 + pad + bh * .15, ly = top + bh * .4, lw = bh * .5, lh = bh * .4;
      ctx.strokeStyle = "#3b2414";
      ctx.lineWidth = bh * .08;
      ctx.beginPath();
      ctx.arc(lx + lw / 2, ly, lw * .3, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#8a5a34";
      ctx.fillRect(lx, ly, lw, lh);
    } else if (ready(icon)) ctx.drawImage(icon, x - bw / 2 + pad, top + pad, bh - pad * 2, bh - pad * 2);
    ctx.fillStyle = door.locked ? "#6e6252" : "#3b2414";
    ctx.font = `${bh * .5}px "Jersey 15", sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillText(door.label, x - bw / 2 + bh * .95, top + bh * .54, bw - bh * 1.1);
    ctx.restore();
  }
  function collectible(ctx, x, y, height, icon, focused) {
    const t = performance.now() / 1000;
    const size = height * .34;
    const lift = Math.sin(t * 2.4) * size * .12 + size * .35;
    ctx.save();
    ctx.fillStyle = "rgba(255, 226, 140, .35)";
    ctx.beginPath();
    ctx.ellipse(x, y, size * .55, size * .18, 0, 0, Math.PI * 2);
    ctx.fill();
    if (ready(icon)) ctx.drawImage(icon, x - size / 2, y - lift - size, size, size);
    ctx.fillStyle = "#fff6c8";
    for (const [dx, dy, k] of [[-.6, -1.1, 0], [.55, -.8, 1.7], [.1, -1.5, 3.1]]) {
      const pulse = (Math.sin(t * 3 + k) + 1) / 2;
      const r = size * .06 * (.5 + pulse);
      ctx.fillRect(x + dx * size - r / 2, y - lift + dy * size * .6 - r * 1.5, r, r * 3);
      ctx.fillRect(x + dx * size - r * 1.5, y - lift + dy * size * .6 - r / 2, r * 3, r);
    }
    if (focused) {
      ctx.strokeStyle = "#ffd68a";
      ctx.lineWidth = .5;
      ctx.strokeRect(x - size * .6, y - lift - size * 1.1, size * 1.2, size * 1.2);
    }
    ctx.restore();
  }

  // Draws a standing figure with its feet at (0, 0). While walking (stride from -1 to 1), the legs are
  // drawn as two halves that lift and step in turn, so one drawing walks without extra frames.
  const legLine = .82;
  function walker(ctx, image, height, stride) {
    const w = height * image.naturalWidth / image.naturalHeight;
    if (!stride) { ctx.drawImage(image, -w / 2, -height, w, height); return; }
    const nw = image.naturalWidth, nh = image.naturalHeight;
    const cut = Math.round(nh * legLine);
    const top = height * legLine;
    ctx.drawImage(image, 0, 0, nw, cut, -w / 2, -height, w, top);
    const legH = height - top;
    const half = Math.round(nw / 2);
    const lift = height * .045, reach = w * .05;
    const left = Math.max(0, stride), right = Math.max(0, -stride);
    ctx.drawImage(image, 0, cut, half, nh - cut, -w / 2 + stride * reach, -legH - left * lift, w / 2, legH);
    ctx.drawImage(image, half, cut, nw - half, nh - cut, 0 - stride * reach, -legH - right * lift, w / 2, legH);
  }

  function draw(canvas, items, background, visit = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const sprites = visit.sprites || new Map();
    const lookImage = sprites.get("look/" + items.look.id + "-" + (items.variant || "1"));
    if (!ready(lookImage)) return false;
    const place = items.room.place?.scene ? items.room.place : null;
    const frame = layout(items.room.id, background, visit.tier, !!items.room.shell || !!items.room.place, place);
    const position = clampFor(frame)(visit.position || { s: .55, t: .55 });
    const [px, py] = toScreen(frame, position);

    let camera = null;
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
    } else if (frame.scene && frame.zoom > 1) {
      // District scenes are bigger than the screen: the camera follows the player and stays over the ground.
      const zoom = frame.zoom, b = frame.box;
      const halfW = UNITS.w / zoom / 2, halfH = UNITS.h / zoom / 2;
      const cx = Math.max(b.x + halfW, Math.min(b.x + b.w - halfW, px));
      const cy = Math.max(b.y + halfH, Math.min(b.y + b.h - halfH, py - figureHeight(frame, position) * .5));
      ctx.translate(UNITS.w / 2, UNITS.h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
      camera = { zoom, cx, cy };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (frame.scene && place.backdrop) {
      ctx.fillStyle = place.backdrop;
      ctx.fillRect(frame.box.x - 2, frame.box.y - 2, frame.box.w + 4, frame.box.h + 4);
    }
    if (ready(background)) ctx.drawImage(background, frame.box.x, frame.box.y, frame.box.w, frame.box.h);
    else if (items.room.place) plaza(ctx, frame, items.room.place.palette || {});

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

    // While arranging furniture, show the floor tiles and the tiles the selected piece covers.
    if (visit.editing && visit.grid && !frame.flat) {
      const n = visit.grid;
      const at = (s, t) => toScreen(frame, { s, t });
      ctx.save();
      ctx.strokeStyle = "rgba(255, 246, 214, .45)";
      ctx.lineWidth = .25;
      ctx.beginPath();
      for (let k = 0; k <= n; k++) {
        const [x1, y1] = at(k / n, 0), [x2, y2] = at(k / n, 1), [x3, y3] = at(0, k / n), [x4, y4] = at(1, k / n);
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.moveTo(x3, y3); ctx.lineTo(x4, y4);
      }
      ctx.stroke();
      if (visit.ghost) {
        const { i, j, size } = visit.ghost.cell;
        const corners = [at(i / n, j / n), at((i + size) / n, j / n), at((i + size) / n, (j + size) / n), at(i / n, (j + size) / n)];
        ctx.beginPath();
        corners.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = visit.ghost.ok ? "rgba(120, 220, 140, .4)" : "rgba(235, 90, 80, .45)";
        ctx.fill();
        ctx.strokeStyle = visit.ghost.ok ? "#9be7a8" : "#ff8a7a";
        ctx.lineWidth = .6;
        ctx.stroke();
      }
      ctx.restore();
    }

    const scenery = [];
    const boxes = [];
    const placedAt = {};
    for (const [id, item] of visit.furniture || []) {
      const image = sprites.get("furniture/" + id);
      const spot = { s: item.s, t: item.t };
      const [fx, fy] = toScreen(frame, spot);
      if (item.floor && item.iso) {
        const h = figureHeight(frame, spot) * item.h;
        const w = ready(image) ? h * image.naturalWidth / image.naturalHeight : h * 1.7;
        boxes.push({ id, x: fx - w / 2, y: fy - h / 2, w, h, floor: true });
        if (ready(image)) {
          ctx.save();
          ctx.translate(fx, fy);
          if (item.flip) ctx.scale(-1, 1);
          ctx.drawImage(image, -w / 2, -h / 2, w, h);
          ctx.restore();
        }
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
      const ratio = ready(image) ? image.naturalWidth / image.naturalHeight : .6;
      let h = figureHeight(frame, spot) * item.h;
      // Stand the piece on its tiles: the lowest point of an isometric drawing is the front corner of
      // its base, so that corner goes on the front corner of the tiles it covers, and a piece never
      // spills wider than those tiles.
      let baseY = fy;
      if (item.grid && item.cell && !frame.flat) {
        const half = item.cell.size / item.grid / 2;
        const [, frontY] = toScreen(frame, { s: spot.s + half, t: spot.t + half });
        const [lx] = toScreen(frame, { s: spot.s - half, t: spot.t + half });
        const [rx] = toScreen(frame, { s: spot.s + half, t: spot.t - half });
        const tileWidth = Math.abs(rx - lx);
        if (h * ratio > tileWidth * 1.05) h = tileWidth * 1.05 / ratio;
        baseY = frontY - (item.cell.size === 1 ? (frontY - fy) * .35 : (frontY - fy) * .15);
      }
      boxes.push({ id, x: fx - h * ratio / 2, y: baseY - h, w: h * ratio, h });
      placedAt[id] = { x: fx, y: baseY, cy: fy, h, w: h * ratio, flip: !!item.flip };
      scenery.push({ y: baseY, paint: () => {
        if (item.kind === "lamp" && visit.lit) {
          const glow = ctx.createRadialGradient(fx, baseY - h * .85, 1, fx, baseY - h * .85, h);
          glow.addColorStop(0, "rgba(255, 214, 140, .45)");
          glow.addColorStop(1, "rgba(255, 214, 140, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(fx - h, baseY - h * 1.9, h * 2, h * 2);
        }
        shadow(fx, fy, h * .45);
        sprite(image, fx, baseY, h, !!item.flip);
        if (visit.editing) {
          ctx.save();
          ctx.strokeStyle = visit.selected === id ? "#ffd68a" : "rgba(255, 255, 255, .7)";
          ctx.lineWidth = visit.selected === id ? .8 : .4;
          ctx.setLineDash([1.2, .8]);
          ctx.strokeRect(fx - h * ratio / 2 - .6, baseY - h - .6, h * ratio + 1.2, h + 1.2);
          ctx.restore();
        }
        if ((item.kind === "plant" && visit.watered === true) || (visit.watered && visit.watered[id])) {
          ctx.fillStyle = "#bfe7f2";
          for (const [dx, dy] of [[-.25, -.35], [.15, -.55], [.3, -.2]]) ctx.fillRect(fx + dx * h, baseY + dy * h, .7, 1.2);
        }
      } });
    }

    const height = figureHeight(frame, position);
    const motion = visit.motion || { bob: (visit.step || 0) * .025, tilt: 0, squash: 1, lift: 0 };
    const facing = visit.facing === "left";
    // Walking away from the viewer shows the back view, when the character has one.
    const backImage = sprites.get("look/" + items.look.id + "-" + (items.variant || "1") + ":back");
    const figure = visit.away && ready(backImage) ? backImage : lookImage;
    // Activities with drawn poses: asleep on the bed, sitting in the chair, at the desk, cooking, wild card.
    const activity = visit.activity;
    const poseImage = activity && sprites.get("look/" + items.look.id + "-" + (items.variant || "1") + ":" + activity.pose);
    if (ready(poseImage)) {
      const spot = activity.piece && placedAt[activity.piece];
      const t = (performance.now() - (activity.start || 0)) / 1000;
      const pw = poseImage.naturalWidth, ph = poseImage.naturalHeight;
      let x = px, y = py, h = height * (activity.pose === "study" || activity.pose === "read" ? .88 : 1), depth = py;
      let bob = 0, squash = 1, flip = facing;
      if (activity.pose === "sleep" && spot) {
        // Lying down: fit the drawing to the bed and lie on top of it.
        const w = spot.w * .78;
        h = w * ph / pw;
        x = spot.x; y = spot.cy + h * .15; depth = spot.y + .01; flip = spot.flip;
        squash = 1 + Math.sin(t * 1.6) * .025;
      } else if (activity.pose === "read" && spot) {
        x = spot.x; y = spot.cy + spot.h * .05; depth = spot.y + .01; flip = spot.flip;
        bob = Math.sin(t * 1.2) * .006;
      } else if (activity.pose === "study") {
        bob = Math.abs(Math.sin(t * 2.2)) * .008;
      } else if (activity.pose === "cook") {
        bob = Math.abs(Math.sin(t * 3)) * .01;
      } else if (activity.pose === "wild") {
        bob = Math.abs(Math.sin(t * 4)) * .02;
      }
      scenery.push({ y: depth, paint: () => {
        if (activity.pose !== "sleep") shadow(x, y, h * .4);
        const w = h * pw / ph;
        ctx.save();
        ctx.translate(x, y - bob * h);
        ctx.scale(flip ? -1 : 1, squash);
        ctx.drawImage(poseImage, -w / 2, -h, w, h);
        ctx.restore();
        if (activity.pose === "cook" && spot) {
          // Steam rising from the stove.
          ctx.save();
          for (let k = 0; k < 3; k++) {
            const p = (t * .6 + k / 3) % 1;
            ctx.globalAlpha = (1 - p) * .55;
            ctx.fillStyle = "#f4efe6";
            ctx.beginPath();
            ctx.arc(spot.x + Math.sin((t + k) * 2) * 1.2, spot.y - spot.h * (.8 + p * .6), .8 + p * 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } });
    } else scenery.push({ y: py, at: position, paint: () => {
      shadow(px, py, height * .45 * (1 - motion.bob));
      if (!ready(figure)) return;
      ctx.save();
      ctx.translate(px, py - motion.bob * height + motion.lift * height * .5);
      ctx.rotate(motion.tilt);
      ctx.scale(facing ? -1 : 1, motion.squash);
      walker(ctx, figure, height, motion.stride || 0);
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
    // Someone stands in front of a building when they are past its footprint toward the viewer on either floor axis.
    const inFront = (p, rect) => !rect || p.s >= rect[1] || p.t >= rect[3];
    // A house in front of the player turns see-through, so nobody gets lost behind a building.
    // The fade eases in and out, and starts a little before the player is fully behind the building.
    const now = performance.now(), dt = Math.min(.1, (now - (fades.last || now)) / 1000);
    fades.last = now;
    const seeThrough = (id, image, x, y, w, h, rect, paint, flip = false) => {
      // Behind the footprint, and the building's own pixels cover the player's feet, middle or head.
      const fx = flip ? 1 - (px - x) / w : (px - x) / w;
      const behind = !inFront(position, rect) && [.15, .5, .85].some(f => solidAt(image, fx, (py - height * f - y) / h));
      const alpha = fades.get(id) ?? 1;
      const next = alpha + ((behind ? .35 : 1) - alpha) * Math.min(1, dt * 5);
      fades.set(id, next);
      ctx.save();
      ctx.globalAlpha = next;
      paint();
      ctx.restore();
    };
    for (const extra of visit.extras || []) {
      const spot = { s: extra.s, t: extra.t };
      const [ex, ey] = toScreen(frame, spot);
      const eh = figureHeight(frame, spot);
      if (extra.kind === "house" && ready(extra.image)) {
        // A whole house: its back ground corner sits on (s, t); it is sorted by its front corner.
        const k = extra.unit * frame.a[0] / extra.unitPx;
        const [, frontY] = toScreen(frame, { s: extra.s + extra.W * extra.unit, t: extra.t + extra.D * extra.unit });
        const iw = extra.image.naturalWidth * k, ih = extra.image.naturalHeight * k;
        const x0 = ex - extra.origin[0] * k, y0 = ey - extra.origin[1] * k;
        scenery.push({ y: frontY, rect: extra.rect, paint: () => seeThrough(extra.id, extra.image, x0, y0, iw, ih, extra.rect, () => ctx.drawImage(extra.image, x0, y0, iw, ih)) });
      }
      if (extra.kind === "home" && ready(extra.image)) {
        // A drawn home exterior standing on its lot (s, t is the lot's center, size its half-width on the floor).
        const [lx] = toScreen(frame, { s: extra.s - extra.size, t: extra.t + extra.size });
        const [rx] = toScreen(frame, { s: extra.s + extra.size, t: extra.t - extra.size });
        const [fx, fy] = toScreen(frame, { s: extra.s + extra.size, t: extra.t + extra.size });
        const iw = (rx - lx) * extra.scale, ih = iw * extra.image.naturalHeight / extra.image.naturalWidth;
        // A mirrored building (extra.flip) puts its door on the front-right wall.
        const paintHome = () => {
          if (!extra.flip) return ctx.drawImage(extra.image, fx - iw / 2, fy - ih * .97, iw, ih);
          ctx.save(); ctx.translate(fx, 0); ctx.scale(-1, 1);
          ctx.drawImage(extra.image, -iw / 2, fy - ih * .97, iw, ih);
          ctx.restore();
        };
        scenery.push({ y: fy, rect: extra.rect, paint: () => seeThrough(extra.id, extra.image, fx - iw / 2, fy - ih * .97, iw, ih, extra.rect, paintHome, extra.flip) });
      }
      if (extra.kind === "sign") scenery.push({ y: ey, at: spot, paint: () => signpost(ctx, ex, ey, eh, extra, sprites.get("sign/" + extra.icon), visit.focus === extra.id) });
      if (extra.kind === "item") scenery.push({ y: ey, at: spot, paint: () => collectible(ctx, ex, ey, eh, sprites.get("icon/" + extra.icon), visit.focus === extra.id) });
      if (extra.kind === "npc") {
        const image = sprites.get("look/" + extra.look + "-" + extra.variant);
        const m = extra.motion || { bob: 0, tilt: 0, squash: 1, lift: 0 };
        scenery.push({ y: ey, at: spot, paint: () => {
          shadow(ex, ey, eh * .45);
          if (ready(image)) {
            const w = eh * image.naturalWidth / image.naturalHeight;
            ctx.save();
            ctx.translate(ex, ey - m.bob * eh);
            ctx.rotate(m.tilt);
            ctx.scale(extra.facing === "left" ? -1 : 1, m.squash);
            ctx.drawImage(image, -w / 2, -eh, w, eh);
            ctx.restore();
          }
        } });
        if (visit.focus === extra.id) scenery.push({ y: 1e9, paint: () => nameTag(ctx, ex, ey - eh * 1.08 - m.bob * eh, eh, extra.name) });
        if (extra.emote) scenery.push({ y: 1e9, paint: () => bubble(ctx, ex, ey - eh * 1.02, eh, extra.emote, sprites) });
      }
    }
    // Buildings are ordered against people by footprint, everything else by screen height.
    scenery.sort((a, b) => a.rect && b.at ? (inFront(b.at, a.rect) ? -1 : 1) : b.rect && a.at ? (inFront(a.at, b.rect) ? 1 : -1) : a.y - b.y)
      .forEach(entry => entry.paint());
    if (visit.emote) bubble(ctx, px, py - height * (1.02 + motion.lift * -.5) - motion.bob * height, height, visit.emote, sprites);
    // District minimap in the top-right corner: the whole ground, the buildings, people, and the view.
    let minimap = null;
    if (camera && ready(background)) {
      const b = frame.box, mw = 30, mh = mw * b.h / b.w, mx = UNITS.w - mw - 2, my = 2, k = mw / b.w;
      const to = ([x, y]) => [mx + (x - b.x) * k, my + (y - b.y) * k];
      ctx.setTransform(canvas.width / UNITS.w, 0, 0, canvas.height / UNITS.h, 0, 0);
      ctx.save();
      ctx.fillStyle = "rgba(36, 22, 14, .55)";
      ctx.beginPath(); ctx.roundRect(mx - 1, my - 1, mw + 2, mh + 2, 1.5); ctx.fill();
      ctx.drawImage(background, mx, my, mw, mh);
      for (const extra of visit.extras || []) {
        if (!extra.rect) continue;
        const [s0, s1, t0, t1] = extra.rect;
        ctx.fillStyle = extra.kind === "home" || extra.id === "house-home" ? "#f2c14e" : "rgba(255, 250, 240, .85)";
        ctx.beginPath();
        [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].forEach(([s, t], i) => { const [x, y] = to(toScreen(frame, { s, t })); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath(); ctx.fill();
      }
      for (const extra of visit.extras || []) if (extra.kind === "npc") {
        const [x, y] = to(toScreen(frame, extra));
        ctx.fillStyle = "#6fb6e8"; ctx.fillRect(x - .5, y - .5, 1, 1);
      }
      const half = [UNITS.w / camera.zoom / 2 * k, UNITS.h / camera.zoom / 2 * k], [cx, cy] = to([camera.cx, camera.cy]);
      ctx.strokeStyle = "rgba(255, 255, 255, .9)"; ctx.lineWidth = .3;
      ctx.strokeRect(cx - half[0], cy - half[1], half[0] * 2, half[1] * 2);
      const [dx, dy] = to([px, py]);
      ctx.fillStyle = "#e0556a"; ctx.strokeStyle = "#fff"; ctx.lineWidth = .35;
      ctx.beginPath(); ctx.arc(dx, dy, 1.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      minimap = { x: mx, y: my, w: mw, h: mh, k, box: b };
    }
    // Remember where furniture was drawn so taps can pick it up (front-most first, rugs last).
    hits.set(canvas, { boxes: boxes.sort((a, b) => Number(a.floor || 0) - Number(b.floor || 0) || (b.y + b.h) - (a.y + a.h)), closeup: !!visit.closeup, camera, minimap });
    return true;
  }
  function hitTest(canvas, x, y) {
    const record = hits.get(canvas);
    if (!record || record.closeup) return null;
    return record.boxes.find(box => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h)?.id || null;
  }

  // A tap on the minimap, in scene units (or null when the tap is elsewhere).
  function minimapAt(canvas, x, y) {
    const m = hits.get(canvas)?.minimap;
    if (!m || x < m.x || x > m.x + m.w || y < m.y || y > m.y + m.h) return null;
    return [m.box.x + (x - m.x) / m.k, m.box.y + (y - m.y) / m.k];
  }
  // Canvas units of a tap back to scene units, undoing the follow camera.
  function unproject(canvas, x, y) {
    const camera = hits.get(canvas)?.camera;
    if (!camera) return [x, y];
    return [(x - UNITS.w / 2) / camera.zoom + camera.cx, (y - UNITS.h / 2) / camera.zoom + camera.cy];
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

  return { draw, portrait, layout, hitTest, unproject, minimapAt, toScreen, toFloor, step, clamp, clampTo, clampFor, onFloor, figureHeight, UNITS };
})();
