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
  const limits = { min: .12, max: .9 };

  function layout(roomId, image) {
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
    const back = at(diorama.back);
    const right = at(diorama.right);
    const left = at(diorama.left);
    return { flat: false, box, o: back, a: [right[0] - back[0], right[1] - back[1]], b: [left[0] - back[0], left[1] - back[1]], figure: box.h * .27 };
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

  function draw(canvas, items, background, visit = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const sprites = visit.sprites || new Map();
    const lookImage = sprites.get("look/" + items.look.id + "-" + (items.variant || "1"));
    if (!ready(lookImage)) return false;
    const frame = layout(items.room.id, background);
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

    const scenery = [];
    for (const [id, item] of visit.furniture || []) {
      const image = sprites.get("furniture/" + id);
      const spot = { s: item.s, t: item.t };
      const [fx, fy] = toScreen(frame, spot);
      if (item.floor) {
        // Map the rug onto the floor plane so it lies flat at the room's angle.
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
      scenery.push({ y: fy, paint: () => {
        if (id === "lamp" && visit.lit) {
          const glow = ctx.createRadialGradient(fx, fy - h * .85, 1, fx, fy - h * .85, h);
          glow.addColorStop(0, "rgba(255, 214, 140, .45)");
          glow.addColorStop(1, "rgba(255, 214, 140, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(fx - h, fy - h * 1.9, h * 2, h * 2);
        }
        shadow(fx, fy, h * .45);
        sprite(image, fx, fy, h);
        if (id === "planter" && visit.watered) {
          ctx.fillStyle = "#bfe7f2";
          for (const [dx, dy] of [[-.25, -.35], [.15, -.55], [.3, -.2]]) ctx.fillRect(fx + dx * h, fy + dy * h, .7, 1.2);
        }
      } });
    }

    const height = figureHeight(frame, position);
    const bob = (visit.step || 0) * .7;
    const facing = visit.facing === "left";
    scenery.push({ y: py, paint: () => {
      shadow(px, py, height * .45);
      sprite(lookImage, px, py - bob, height, facing);
    } });
    const petImage = items.pet.id !== "no-pet" && sprites.get("pet/" + items.pet.id);
    if (ready(petImage)) {
      const side = facing ? 1 : -1;
      const petX = px + side * height * .42;
      const petY = py + height * .06;
      const petH = height * (items.pet.id === "robot" ? .48 : .42);
      scenery.push({ y: petY, paint: () => {
        shadow(petX, petY, petH * .7);
        sprite(petImage, petX, petY - (bob ? .3 : 0), petH, !facing);
      } });
    }
    scenery.sort((a, b) => a.y - b.y).forEach(entry => entry.paint());
    return true;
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

  return { draw, portrait, layout, toScreen, toFloor, step, clamp, onFloor, figureHeight, UNITS };
})();
