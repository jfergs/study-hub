/* Generated neighbors for the outside world: houses put together from a district's parts kit, and the people
   who live in them. Everything comes from a seed, so a neighbor looks the same every time it is built. */
const TownHouses = (() => {
  // Small seeded random numbers (mulberry32) from a string.
  function rng(text) {
    let h = 1779033703 ^ text.length;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 3432918353), h = h << 13 | h >>> 19;
    let a = h >>> 0;
    const next = () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    return { next, pick: list => list[Math.floor(next() * list.length)], chance: p => next() < p, range: (lo, hi) => lo + next() * (hi - lo) };
  }

  // Rotate the hue of the siding inside the wall polygons (roofs, trim and parts keep their colours).
  function recolor(ctx, w, h, walls, shift) {
    const mask = document.createElement("canvas");
    mask.width = w; mask.height = h;
    const m = mask.getContext("2d");
    m.fillStyle = "#000";
    for (const poly of walls) {
      m.beginPath();
      poly.forEach(([x, y], i) => (i ? m.lineTo(x, y) : m.moveTo(x, y)));
      m.closePath();
      m.fill();
    }
    const inside = m.getImageData(0, 0, w, h).data;
    const image = ctx.getImageData(0, 0, w, h);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      if (inside[i + 3] < 128 || d[i + 3] < 128) continue;
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min;
      if (max === 0 || c / max < .24) continue;   // greys and whites (trim) stay
      let hue = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
      hue = (hue * 60 + shift + 360) % 360 / 60;
      const x = c * (1 - Math.abs(hue % 2 - 1)), o = max - c;
      const [rr, gg, bb] = hue < 1 ? [c, x, 0] : hue < 2 ? [x, c, 0] : hue < 3 ? [0, c, x] : hue < 4 ? [0, x, c] : hue < 5 ? [x, 0, c] : [c, 0, x];
      d[i] = (rr + o) * 255; d[i + 1] = (gg + o) * 255; d[i + 2] = (bb + o) * 255;
    }
    ctx.putImageData(image, 0, 0);
  }

  // Build one neighbor's house. load(path) resolves to a loaded Image. Returns a canvas (with naturalWidth and
  // naturalHeight set, so it draws like an image) and where its back ground corner and house unit are.
  async function house(district, seed, load) {
    const R = rng(seed);
    const kit = district.kit;
    const shell = R.pick(district.shells);
    const shellIndex = district.shells.indexOf(shell) + 1;
    const part = n => load(`${kit}part-${n}.png`);
    const U = shell.unit, { W, D, H } = shell;
    const pad = Math.round(U * 1.8);
    const base = await load(`${kit}shell-${shellIndex}.png`);
    const canvas = document.createElement("canvas");
    canvas.width = base.naturalWidth + pad * 2;
    canvas.height = base.naturalHeight + pad * 2;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const ox = shell.origin[0] + pad, oy = shell.origin[1] + pad;
    const P = (x, y, z) => [ox + (x - y) * U, oy + (x + y) * U * .5 - z * U];
    ctx.drawImage(base, pad, pad);
    if (R.chance(.65)) {
      const walls = [[P(0, D, 0), P(W, D, 0), P(W, D, H), P(0, D, H)], [P(W, 0, 0), P(W, D, 0), P(W, D, H), P(W, 0, H)]];
      if (shell.gable) walls.push([P(W, D, H), P(W, 0, H), P(W, D / 2, H + shell.gable)]);
      // Pull each polygon in a little so the corner posts and eaves keep their colour.
      const shrink = poly => {
        const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
        return poly.map(([x, y]) => [x + Math.sign(cx - x) * 5, y + Math.sign(cy - y) * 5]);
      };
      recolor(ctx, canvas.width, canvas.height, walls.map(shrink), R.range(30, 330));
    }
    // A flat part on a wall: left wall (y = D) runs along x; right wall (x = W) runs along y, drawn front to back
    // so the part reads left to right. Width spans [u0, u1] house units; height keeps the part's shape.
    function place(img, face, u0, u1, z0) {
      const k = (u1 - u0) * U / img.naturalWidth;
      const [x, y] = face === "l" ? P(u0, D, z0) : P(W, u1, z0);
      const slope = face === "l" ? .5 : -.5;
      ctx.save();
      ctx.setTransform(k, k * slope, 0, k, x, y - k * img.naturalHeight);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
    const doorImg = await part(R.pick(district.doors));
    const dw = 1.1 * (doorImg.naturalWidth / doorImg.naturalHeight > .7 ? 1.25 : 1);
    const du0 = (W - dw) / 2;
    const used = [[du0 - .1, du0 + dw + .1]];   // ground-floor spans taken on the left wall
    const style = R.pick(district.windows), upper = R.pick([style, district.windows[4], district.windows[1]]);
    const ring = R.chance(.35);
    let ringDone = false;
    for (const [face, center, z] of shell.windows) {
      const span = face === "l" ? W : D;
      if (ring && !ringDone && face === "r") {
        ringDone = true;
        const img = await part(district.ring);
        place(img, "r", center - .4, center + .4, z + .05);
        continue;
      }
      if (R.chance(.12)) continue;
      const img = await part(z < 2 ? style : upper);
      const ww = .9 * Math.min(1.6, Math.max(.7, img.naturalWidth / img.naturalHeight));
      const u0 = Math.max(.2, Math.min(span - .2 - ww, center - ww / 2));
      if (face === "l" && z < 2) {
        if (used.some(([a, b]) => u0 < b && u0 + ww > a)) continue;
        used.push([u0, u0 + ww]);
      }
      place(img, face, u0, u0 + ww, z);
      if (z < 2 && R.chance(.35)) place(await part(district.flowers), face, u0 - .05, u0 + ww + .05, z - .45);
    }
    place(doorImg, "l", du0, du0 + dw, 0);
    const doorH = doorImg.naturalHeight * dw / doorImg.naturalWidth;
    if (R.chance(.5)) place(await part(district.awning), "l", du0 - .2, du0 + dw + .2, doorH + .05);
    if (R.chance(.6)) {
      const at = R.chance(.5) ? du0 + dw + .1 : du0 - .45;
      if (at > .15 && at + .35 < W - .15 && !used.slice(1).some(([a, b]) => at < b && at + .35 > a)) {
        place(await part(district.lantern), "l", at, at + .35, 1.1);
      }
    }
    if (R.chance(.8)) {
      const top = await load(`${kit}topper-${R.pick(district.toppers)}.png`);
      const th = 1.3 * U, tw = th * top.naturalWidth / top.naturalHeight;
      ctx.drawImage(top, shell.topper[0] + pad - tw / 2, shell.topper[1] + pad - th + .25 * U, tw, th);
    }
    Object.assign(canvas, { naturalWidth: canvas.width, naturalHeight: canvas.height, complete: true });
    return { image: canvas, origin: [ox, oy], unitPx: U, W, D, H };
  }

  const names = ["Marina", "Coral", "Kai", "Finn", "Noa", "Rory", "Skye", "Jules", "Isla", "Remy", "Theo", "Nell",
    "Ollie", "Pia", "Sam", "Wren", "Arlo", "Bea", "Cruz", "Dot", "Eli", "Fern", "Gus", "Hazel", "Indy", "Jo", "Lark", "Milo"];
  const hobbies = {
    fishing: ["The fish bite best in the morning, off the end of the pier.", "I fish every weekend. The town keeps the pier safe and fixed."],
    painting: ["I'm painting the boats in the harbor. Want to see when it's done?", "Murals around town are paid for by the arts council."],
    surfing: ["The waves were great today! Lifeguards watch the beach all summer.", "Lifeguards work for the town. Local government keeps beaches safe."],
    skating: ["The town voted to build a skate park. Citizens asked at a council meeting!", "Anyone can speak at a town council meeting. That's how the skate park happened."],
    music: ["My band plays at the harbor festival. The town gives us a permit to play.", "A permit is how a town says yes to an event in a public place."],
    jogging: ["I jog along the boardwalk every day. The town fixed the boards last spring.", "Roads, sidewalks and boardwalks are often paid for by local taxes."]
  };
  const greetings = ["Hi neighbor!", "Oh, hello there!", "Hey! Nice day by the water.", "Welcome to the harbor!"];

  // One neighbor: who they are and what they say. Their look leans toward the district's styles.
  function person(district, seed, looks) {
    const R = rng(seed + "/person");
    const pool = district.looks.filter(id => looks.includes(id));
    const look = R.chance(.7) && pool.length ? R.pick(pool) : R.pick(looks);
    const hobby = R.pick(Object.keys(hobbies));
    const name = R.pick(names);
    return { name, look, variant: String(1 + Math.floor(R.next() * 3)), level: 1 + Math.floor(R.next() * 4), hobby,
      lines: [`${R.pick(greetings)} I'm ${name}. I live right here.`, ...hobbies[hobby]] };
  }

  // This device's neighbor seed: made once, kept on the device, so the town is the same each visit.
  function deviceSeed() {
    try {
      let seed = localStorage.getItem("study-hub-town-seed");
      if (!seed) localStorage.setItem("study-hub-town-seed", seed = Math.random().toString(36).slice(2, 10));
      return seed;
    } catch { return "town"; }
  }

  return { house, person, rng, deviceSeed };
})();
if (typeof module !== "undefined") module.exports = TownHouses;
