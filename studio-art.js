/* Draws the study room: illustrated room art, furniture, the player's look and pet,
   all placed on a shared 160 × 96 floor grid. Sprites come from the StudyHub design sheets. */
const StudioArt = (() => {
  const fallbackWalls = {
    "study-nook": ["#e8bc86", "#a97155"], library: ["#77928a", "#7b5a4f"], "secret-library": ["#584762", "#674d5f"],
    observatory: ["#535878", "#514963"], "cyber-studio": ["#2b2742", "#3b3356"], "pastel-nook": ["#f2c9d8", "#e7b49c"],
    "supreme-court": ["#baa380", "#8a7a70"]
  };
  const ready = image => image?.complete && image.naturalWidth > 0;

  // Sprite height in grid units for a figure standing at floor depth y.
  function figureHeight(y, cutaway, base) {
    const near = cutaway ? (y - 66) / 22 : (y - 65) / 25;
    return base * (cutaway ? .86 : 1.15) * (.88 + Math.max(0, Math.min(1, near)) * .2);
  }

  function draw(canvas, items, background, visit = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    const sprites = visit.sprites || new Map();
    const cutaway = !!visit.cutaway;
    const position = visit.position || { x: 80, y: 82 };
    const lookImage = sprites.get("look/" + items.look.id + "-" + (items.variant || "f"));
    if (!ready(lookImage)) return false;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const unit = canvas.width / 160;
    ctx.setTransform(unit, 0, 0, canvas.height / 96, 0, 0);
    if (visit.closeup) {
      // Zoom on the player while keeping the frame filled.
      const zoom = 2.2;
      const cx = Math.max(160 / zoom / 2, Math.min(160 - 160 / zoom / 2, position.x));
      const cy = Math.max(96 / zoom / 2, Math.min(96 - 96 / zoom / 2, position.y - 14));
      ctx.translate(80, 48);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (ready(background)) {
      const scale = Math.max(160 / background.naturalWidth, 96 / background.naturalHeight);
      const width = background.naturalWidth * scale;
      const height = background.naturalHeight * scale;
      ctx.drawImage(background, (160 - width) / 2, (96 - height) / 2, width, height);
    } else {
      const [wall, floor] = fallbackWalls[items.room.id] || fallbackWalls["study-nook"];
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, 160, 62);
      ctx.fillStyle = floor;
      ctx.fillRect(0, 62, 160, 34);
    }

    const shadow = (x, y, w) => {
      ctx.fillStyle = "rgba(32, 21, 41, .32)";
      ctx.beginPath();
      ctx.ellipse(x, y, w / 2, w / 7, 0, 0, Math.PI * 2);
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

    const furniture = visit.furniture || [];
    const scenery = [];
    for (const [id, item] of furniture) {
      const image = sprites.get("furniture/" + id);
      if (item.floor) {
        // Rugs lie flat under everything else.
        if (ready(image)) {
          ctx.save();
          ctx.globalAlpha = .96;
          ctx.translate(item.x, item.y);
          if (cutaway) {
            // Lay the rug on the isometric floor: turn it 45° and flatten it.
            ctx.scale(1, .5);
            ctx.rotate(Math.PI / 4);
            const side = item.h * 2.2;
            ctx.drawImage(image, -side / 2, -side * .62, side, side * 1.24);
          } else {
            const w = item.h * 2.6;
            ctx.drawImage(image, -w / 2, -item.h / 2, w, item.h);
          }
          ctx.restore();
        }
        continue;
      }
      scenery.push({ y: item.y, paint: () => {
        if (id === "lamp" && visit.lit) {
          const glow = ctx.createRadialGradient(item.x, item.y - item.h * .85, 1, item.x, item.y - item.h * .85, item.h * .9);
          glow.addColorStop(0, "rgba(255, 214, 140, .45)");
          glow.addColorStop(1, "rgba(255, 214, 140, 0)");
          ctx.fillStyle = glow;
          ctx.fillRect(item.x - item.h, item.y - item.h * 1.8, item.h * 2, item.h * 2);
        }
        shadow(item.x, item.y, item.h * .5);
        sprite(image, item.x, item.y, item.h);
        if (id === "planter" && visit.watered) {
          ctx.fillStyle = "#bfe7f2";
          for (const [dx, dy] of [[-4, -6], [3, -9], [5, -4]]) ctx.fillRect(item.x + dx, item.y - item.h * .5 + dy, 1, 1.6);
        }
      } });
    }

    const height = figureHeight(position.y, cutaway, 44);
    const step = visit.step || 0;
    const facing = visit.facing === "left";
    scenery.push({ y: position.y, paint: () => {
      shadow(position.x, position.y, height * .42);
      sprite(lookImage, position.x, position.y - step * .8, height, facing);
    } });
    const petImage = items.pet.id !== "no-pet" && sprites.get("pet/" + items.pet.id);
    if (ready(petImage)) {
      const side = facing ? 1 : -1;
      const petY = Math.min(position.y + 3, cutaway ? 89 : 92);
      const petX = position.x + side * height * .42;
      const petH = figureHeight(petY, cutaway, items.pet.id === "robot" ? 15 : 13);
      scenery.push({ y: petY, paint: () => {
        shadow(petX, petY, petH * .7);
        sprite(petImage, petX, petY - (step ? .4 : 0), petH, !facing);
      } });
    }
    scenery.sort((a, b) => a.y - b.y).forEach(entry => entry.paint());
    return true;
  }

  // A head-and-shoulders crop of a look for portraits and shop tiles.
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

  return { draw, portrait, figureHeight };
})();
