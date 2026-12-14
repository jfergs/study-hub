/* Original pixel art and illustrated rooms, using shared 160 × 96 layout anchors. */
const StudioArt = (() => {
  const wardrobes = {
    plain: ["#59518d", "#8d83bc", "#e7d5ab"],
    artist: ["#315a76", "#5d91a1", "#eeba67"],
    goth: ["#30273e", "#5a3c65", "#bda9c6"],
    cyber: ["#22495c", "#4d8190", "#6ff2cc"],
    preppy: ["#a5576f", "#da8b91", "#faf0cf"],
    equestrian: ["#5c443d", "#946250", "#e2b381"],
    farmer: ["#425b57", "#729282", "#eec16e"],
    "scholar-robe": ["#35476f", "#52638b", "#f0cf87"],
    tweed: ["#70513f", "#a78260", "#f5dfad"],
    pastel: ["#ac83bb", "#e9b1cc", "#fff1cf"]
  };
  const palettes = {
    "study-nook": ["#e8bc86", "#f4d3a3", "#a97155", "#865849", "#83b9b2", "#ebd095"],
    library: ["#77928a", "#8da29a", "#7b5a4f", "#5e463f", "#92b8b3", "#cf9b72"],
    "secret-library": ["#584762", "#78627b", "#674d5f", "#473448", "#4c527b", "#aa7e94"],
    observatory: ["#535878", "#676c8e", "#514963", "#42394f", "#333e62", "#b0a0d4"],
    "supreme-court": ["#baa380", "#d3bd9b", "#8a7a70", "#6f605a", "#86abb2", "#d8bb83"]
  };
  const atlasCells = new WeakMap();
  const bodyVariants = new WeakMap();
  const bodyArt = {
    farmer: ["outfits", 0], tweed: ["outfits", 1], cyber: ["outfits", 2], pastel: ["outfits", 3],
    plain: ["outfits2", 0], goth: ["outfits2", 1], artist: ["outfits2", 2], "scholar-robe": ["outfits2", 3]
  };
  const hairArt = { natural: 0, coils: 1, braids: 2, "mint-sweep": 3 };
  function atlasPart(image, index) {
    if (!image?.complete || !image.naturalWidth) return null;
    if (!atlasCells.has(image)) {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const width = Math.floor(canvas.width / 2);
      const { data: sheetPixels } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let split = Math.floor(canvas.height / 2);
      let minCoverage = Infinity;
      for (let y = Math.floor(canvas.height * .36); y < canvas.height * .64; y++) {
        let coverage = 0;
        for (let x = 0; x < canvas.width; x++) {
          if (sheetPixels[(y * canvas.width + x) * 4 + 3] >= 112) coverage++;
        }
        const score = coverage + Math.abs(y - canvas.height / 2) / canvas.height;
        if (score < minCoverage) { split = y; minCoverage = score; }
      }
      const cells = Array.from({ length: 4 }, (_, i) => {
        const left = i % 2 * width;
        const top = i < 2 ? 0 : split;
        const height = i < 2 ? split : canvas.height - split;
        const rgba = ctx.getImageData(left, top, width, height).data;
        let minX = width, minY = height, maxX = -1, maxY = -1, count = 0;
        for (let y = 2; y < height - 2; y++) {
          for (let x = 2; x < width - 2; x++) {
            if (rgba[(y * width + x) * 4 + 3] < 112) continue;
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
            count++;
          }
        }
        if (count < 40 || count > width * height * .8) return null;
        return [left + minX, top + minY, maxX - minX + 1, maxY - minY + 1];
      });
      atlasCells.set(image, cells);
    }
    return atlasCells.get(image)[index];
  }
  function skinMatchedBody(image, index, crop, skin) {
    if (!bodyVariants.has(image)) bodyVariants.set(image, new Map());
    const variants = bodyVariants.get(image);
    const key = index + skin;
    if (variants.has(key)) return variants.get(key);
    const width = crop[2];
    const height = crop[3];
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, ...crop, 0, 0, width, height);
    const frame = ctx.getImageData(0, 0, width, height);
    const tone = [1, 3, 5].map(offset => parseInt(skin.slice(offset, offset + 2), 16));
    for (let y = 0; y < height * .61; y++) {
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const v = y / height;
        const hand = (u < .22 || u > .78) && v > .36;
        const neck = u > .42 && u < .58 && v < .07;
        if (!hand && !neck) continue;
        const p = (y * width + x) * 4;
        const [r, g, b] = [frame.data[p], frame.data[p + 1], frame.data[p + 2]];
        if (frame.data[p + 3] < 112 || r < 150 || r - g < 19 || r - g > 79 || g - b < 11 || g - b > 58) continue;
        const light = (r - 231) * .72;
        for (let c = 0; c < 3; c++) frame.data[p + c] = tone[c] + light;
      }
    }
    ctx.putImageData(frame, 0, 0);
    if (variants.size >= 16) variants.delete(variants.keys().next().value);
    variants.set(key, canvas);
    return canvas;
  }
  function draw(canvas, items, background, visit = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(canvas.width / 160, 0, 0, canvas.height / 96, 0, 0);
    const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    function shape(color, points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fill();
    }
    function gem(color, x, y, radius) {
      shape(color, [[x, y - radius], [x + radius, y], [x, y + radius], [x - radius, y]]);
    }
    const ink = "#33283c";
    const [wall, light, floor, seam, sky, rug] = palettes[items.room.id] || palettes["study-nook"];
    rect(wall, 0, 0, 160, 96);
    shape(light, [[96, 0], [160, 0], [160, 72], [96, 59]]);
    rect(light, 0, 4, 160, 3);
    rect(seam, 0, 61, 160, 4);
    rect(floor, 0, 65, 160, 31);
    shape(floor, [[0, 65], [96, 58], [160, 72], [160, 96], [0, 96]]);
    shape(seam, [[0, 65], [96, 58], [160, 72], [160, 73.5], [96, 60], [0, 66.5]]);
    for (let y = 68; y < 96; y += 7) {
      rect(seam, 0, y, 160, 1);
      for (let x = y % 3 * 8; x < 160; x += 26) {
        rect(seam, x, y, 1, 7);
        rect(rug, x + 4, y + 2.5, 7, .5);
        rect(seam, x + 15.5, y + 5, 4, .5);
      }
    }
    rect(seam, 38, 77, 86, 13);
    rect(rug, 41, 75, 80, 13);
    rect(light, 45, 77, 72, 1);
    rect(light, 45, 85, 72, 1);
    for (let x = 44; x < 118; x += 3) {
      rect(light, x, 76, 1, .5);
      rect(light, x + 1, 86, 1, .5);
    }
    rect(ink, 13, 13, 38, 34);
    rect(items.background.id === "stars" ? "#333151" : sky, 16, 16, 32, 27);
    if (items.background.id === "stars") {
      [[20, 23], [26, 19], [42, 20], [38, 36], [19, 38]].forEach(([x, y]) => rect("#ffe6a5", x, y, 1, 1));
    } else {
      rect("#f9de9f", 36, 20, 6, 6);
      rect("#718e78", 16, 38, 32, 5);
    }
    rect(light, 31, 16, 2, 27);
    rect(light, 12, 44, 40, 3);
    rect("#fff1cc", 16, 16, .5, 23);
    rect("#fff1cc", 32.5, 17, .5, 25);

    // These furnishings share the window and floor anchors.
    rect(ink, 109, 51, 37, 5);
    rect(rug, 110, 49, 35, 3);
    rect(seam, 112, 56, 4, 16);
    rect(seam, 139, 56, 4, 16);
    if (items.room.id === "secret-library") {
      const wood = "#785465";
      const brass = "#d5a765";
      // An alcove with book spines, a ladder, and a lit reading corner.
      rect(ink, 105, 15, 46, 36);
      rect(wood, 108, 18, 40, 31);
      for (let y = 20; y < 46; y += 10) {
        for (let x = 109; x < 146; x += 4) {
          const tones = ["#a98aa8", "#cf9b77", "#738e9e", "#a8aa83"];
          rect(tones[(x + y / 2) % tones.length], x, y + x % 3, 2.5, 7 - x % 3);
          rect(brass, x + .5, y + 5.5, 1.5, .5);
        }
        rect(ink, 108, y + 7, 40, 1);
      }
      rect(brass, 135, 31, 1.5, 36);
      rect(brass, 143, 31, 1.5, 36);
      for (let y = 35; y < 66; y += 6) rect(brass, 135, y, 9, 1);
      rect("#875970", 20, 55, 19, 16);
      rect(ink, 19, 64, 23, 9);
      rect("#b88190", 20, 64, 21, 5);
      rect("#ce9d9d", 22, 56, 14, 7);
      rect(brass, 44, 51, 1, 19);
      rect("#f1ca83", 41, 49, 7, 5);
      rect("#ffe4a8", 42.5, 50, 4, 2);
    } else if (items.room.id === "library") {
      rect(ink, 109, 19, 37, 30);
      rect(seam, 111, 21, 33, 26);
      for (let x = 113; x < 142; x += 5) {
        rect(x % 2 ? "#dea46e" : "#a5baa4", x, 24 + x % 3, 3, 9);
        rect(x % 2 ? "#a682a9" : "#d6c68a", x, 37, 3, 9);
      }
      rect(ink, 110, 34, 35, 2);
    } else if (items.room.id === "observatory") {
      rect(ink, 126, 38, 3, 11);
      rect("#a7a5c6", 119, 34, 16, 6);
      rect("#e4b980", 132, 32, 5, 9);
    } else if (items.room.id === "supreme-court") {
      rect(ink, 115, 40, 25, 2);
      rect("#f0dbc0", 117, 37, 21, 3);
      for (const x of [118, 125, 132]) rect("#f0dbc0", x, 42, 3, 7);
    } else {
      rect("#a25751", 124, 43, 9, 6);
      rect("#527860", 127, 32, 3, 12);
      rect("#8fa77a", 123, 35, 6, 3);
      rect("#74966d", 129, 33, 6, 4);
    }

    if (background?.naturalWidth) {
      const scale = Math.max(160 / background.naturalWidth, 96 / background.naturalHeight);
      const width = background.naturalWidth * scale;
      const height = background.naturalHeight * scale;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(background, (160 - width) / 2, (96 - height) / 2, width, height);
      if (items.room.id === "study-nook" && items.background.id === "stars") {
        rect("#33305c50", 0, 0, 160, 96);
        for (const [x, y] of [[49, 17], [60, 12], [77, 14], [88, 9], [99, 17]]) {
          rect("#ffe0a9", x, y - 1, .5, 2.5);
          rect("#ffe0a9", x - 1, y, 2.5, .5);
        }
      }
    }
    const position = visit.position || { x: 80, y: 82 };
    function drawFurniture([id, item]) {
      const { x, y } = item;
      rect("#20152970", x - 8, y - 1, 16, 2);
      if (id === "lamp") {
        if (visit.lit) {
          const glow = ctx.createRadialGradient(x, y - 11, 1, x, y - 11, 15);
          glow.addColorStop(0, "#ffcf7699");
          glow.addColorStop(1, "#ffcf7600");
          rect(glow, x - 15, y - 26, 30, 30);
        }
        rect("#5a4052", x - 6, y - 10, 12, 3);
        rect("#b08766", x - 5, y - 7, 2, 7);
        rect("#b08766", x + 3, y - 7, 2, 7);
        rect("#b08766", x - .5, y - 17, 1, 7);
        shape(visit.lit ? "#ffe3a6" : "#aa807e", [[x - 3, y - 20], [x + 3, y - 20], [x + 5, y - 14], [x - 5, y - 14]]);
      }
      if (id === "shelf") {
        rect(ink, x - 8, y - 15, 16, 15);
        rect("#815468", x - 7, y - 14, 14, 13);
        for (const offset of [-5, -2, 1, 4]) {
          rect(offset % 2 ? "#dab37b" : "#839ca9", x + offset, y - 12, 2, 5);
          rect(offset % 2 ? "#a286ab" : "#bd797b", x + offset, y - 6, 2, 4);
        }
        rect(ink, x - 7, y - 7, 14, 1);
      }
      if (id === "planter") {
        shape("#b66f64", [[x - 6, y - 7], [x + 6, y - 7], [x + 4, y], [x - 4, y]]);
        rect("#86655a", x - 6, y - 7, 12, 1);
        rect("#769c72", x - .5, y - 15, 1, 8);
        shape("#a4bb82", [[x - 1, y - 11], [x - 6, y - 13], [x - 6, y - 16], [x - 2, y - 15]]);
        shape("#779c70", [[x + 1, y - 10], [x + 2, y - 15], [x + 6, y - 16], [x + 5, y - 12]]);
        if (visit.watered) gem("#afdcdd", x + 4, y - 8.5, 1.2);
      }
    }
    const furniture = visit.furniture || [];
    furniture.filter(([, item]) => item.y <= position.y).forEach(drawFurniture);
    ctx.save();
    ctx.translate(position.x, position.y - (visit.step || 0));
    const depth = (.78 + (position.y - 65) * .013) * (visit.cutaway ? .83 : 1);
    ctx.scale(depth, depth);
    ctx.translate(-80, -82);
    const [cloth, shade, trim] = wardrobes[items.clothing.id] || wardrobes.plain;
    const chosenTone = { "fair-tone": "#f6c2a0", "peach-tone": "#efae88", "golden-tone": "#d8a477",
      "warm-brown-tone": "#ad7254", "deep-brown-tone": "#81503e" }[items.tone?.id];
    const skin = chosenTone || { starter: "#efae88", owl: "#b87858", rocket: "#d89776", crown: "#f6c2a0" }[items.character.id];
    const hair = { starter: "#593c53", owl: "#674535", rocket: "#303649", crown: "#ad6d45" }[items.character.id];
    const [sheet, outfitIndex] = bodyArt[items.clothing.id] || [];
    const outfitImage = visit.characterSheets?.get(sheet);
    const outfit = outfitImage && atlasPart(outfitImage, outfitIndex);
    const hairImage = visit.characterSheets?.get("hair");
    const hairSprite = Object.hasOwn(hairArt, items.hair.id) && hairImage && atlasPart(hairImage, hairArt[items.hair.id]);
    ctx.imageSmoothingEnabled = false;
    rect("#20152958", 68, 81, 24, 2);
    if (outfit) {
      const height = 31;
      const width = Math.min(31, height * outfit[2] / outfit[3]);
      const body = skinMatchedBody(outfitImage, outfitIndex, outfit, skin);
      ctx.drawImage(body, 80 - width / 2, 82 - height, width, height);
    } else {
    rect(ink, 72, 74, 7, 8);
    rect(ink, 82, 74, 7, 8);
    rect(trim, 71, 79, 7, 2);
    rect(trim, 83, 79, 7, 2);
    shape(ink, [[76, 55], [86, 55], [92, 58], [96, 64], [95, 72], [92, 73], [91, 77],
      [70, 77], [69, 73], [66, 73], [65, 66], [68, 60]]);
    shape(cloth, [[76, 56], [85, 56], [90, 58], [94, 64], [93, 70], [90, 69], [89, 75],
      [72, 75], [71, 69], [67, 70], [66.5, 66], [70, 60]]);
    shape(shade, [[71, 60], [76, 57], [78, 59], [73, 65], [71, 69], [67, 68]]);
    shape("#28223b55", [[88, 60], [91, 61], [93, 67], [90, 69], [89, 75], [73, 75], [74, 72], [86, 71]]);
    rect(skin, 67, 69.5, 3.5, 2.5);
    rect(skin, 91, 69.5, 3, 2.5);
    if (items.clothing.id === "scholar-robe") {
      shape(ink, [[74, 57], [88, 57], [93, 63], [95, 76], [90, 79], [83, 76],
        [76, 78], [66, 77], [69, 63]]);
      shape(cloth, [[75, 58], [87, 58], [91, 63], [94, 75], [90, 78], [83, 75],
        [76, 77], [67, 76], [70, 63]]);
      shape(shade, [[74, 61], [76, 63], [72, 72], [70, 76], [67.5, 75], [70, 65]]);
      shape(shade, [[87, 61], [90, 64], [93, 75], [90, 77], [88, 72], [86, 65]]);
      shape(trim, [[74, 60], [80, 63], [87, 60], [87, 61], [80, 64.5], [74, 61]]);
      shape(trim, [[68, 74.5], [76, 75.5], [83, 73.5], [90, 76.5], [93, 74.5], [94, 75],
        [90, 77.5], [83, 74.5], [76, 76.5], [68, 75.5]]);
      gem(trim, 80, 66, 2.5);
      for (const [x, y] of [[71, 70], [74, 73], [87, 71], [91, 74]]) gem(trim, x, y, 1.1);
    } else if (["artist", "farmer"].includes(items.clothing.id)) {
      rect(trim, 72, 58, 16, 7);
      rect(cloth, 73, 58, 3, 9);
      rect(cloth, 84, 58, 3, 9);
      rect(shade, 76, 67, 8, 5);
      rect(trim, 75, 65, 1, 1);
      rect(trim, 84, 65, 1, 1);
      if (items.clothing.id === "artist") {
        rect("#eb848b", 73, 70, 2, 2);
        rect("#b8d69b", 85, 72, 3, 1);
      }
    } else {
      rect(shade, 72, 61, 3, 11);
      rect(trim, 79, 58, 3, 11);
      if (items.clothing.id === "cyber") {
        rect(shade, 65, 59, 8, 5);
        rect(shade, 88, 59, 8, 5);
        rect(trim, 88, 61, 7, 1);
        rect(ink, 76, 68, 11, 3);
      }
      if (items.clothing.id === "preppy") {
        rect("#faf0cf", 75, 59, 11, 3);
        rect("#faf0cf", 77, 62, 7, 2);
        rect(ink, 79, 61, 2, 5);
        rect(trim, 85, 66, 3, 2);
      }
      if (items.clothing.id === "goth") {
        rect(ink, 67, 65, 5, 13);
        rect(ink, 89, 65, 5, 13);
        rect(shade, 71, 70, 5, 8);
        rect(shade, 85, 70, 5, 8);
        rect(trim, 77, 62, 7, 1);
        rect(trim, 82, 63, 1, 3);
      }
      if (items.clothing.id === "equestrian") {
        rect("#e2b381", 72, 70, 17, 2);
        rect(ink, 71, 76, 8, 5);
        rect(ink, 82, 76, 8, 5);
        rect(trim, 85, 62, 2, 2);
        rect(shade, 75, 59, 10, 3);
      }
      if (items.clothing.id === "tweed") {
        shape(trim, [[74, 58], [86, 58], [80, 67]]);
        shape("#533a40", [[76, 58], [84, 58], [80, 62]]);
        for (let y = 64; y < 73; y += 2) rect("#bd947044", 72, y, 15, .5);
        rect("#533a40", 74, 69, 4, 1);
      }
      if (items.clothing.id === "pastel") {
        shape(shade, [[71, 59], [75, 55], [85, 55], [90, 59], [86, 63], [75, 63]]);
        rect(trim, 77, 62, .5, 4);
        rect(trim, 83, 62, .5, 4);
        rect("#f6d0df", 76, 69, 8, 4);
        rect(trim, 78, 68, 4, 3);
        rect(trim, 78, 66, 1, 3);
        rect(trim, 81, 66, 1, 3);
      }
    }
    }
    shape(ink, [[68, 44], [72, 38], [88, 38], [92, 44], [93, 50], [90, 55], [84, 58], [76, 58], [70, 55], [67, 50]]);
    shape(skin, [[69, 45], [73, 39], [87, 39], [91, 45], [92, 50], [89, 54], [83, 57], [77, 57], [71, 54], [68, 50]]);
    shape("#9e4d593d", [[69, 48], [72, 50], [75, 54], [84, 56], [89, 52], [92, 47], [92, 51], [88, 55], [83, 57], [77, 57], [71, 54]]);
    rect("#ffe1ba88", 76, 44, 8, 2);
    if (items.accessory.id === "scholar-hood") {
      shape(ink, [[65, 49], [66, 40], [71, 33], [79, 29], [86, 30], [92, 35], [95, 42],
        [95, 49], [91, 51], [88, 44], [81, 41], [73, 44], [70, 51]]);
      shape("#35476f", [[66, 48], [68, 39], [73, 33], [80, 30], [86, 31], [91, 36],
        [94, 43], [94, 48], [91, 50], [89, 43], [81, 39.5], [72, 43], [69, 50]]);
      shape("#68769d", [[69, 39], [74, 33.5], [81, 31], [86, 32], [89, 35], [83, 33.5], [77, 35]]);
      shape("#f0cf87", [[69, 48], [72, 42], [81, 38.5], [89, 42], [92, 48],
        [91, 49], [88, 43], [81, 40], [73, 43], [70, 49]]);
      gem("#fff1b5", 81, 35, 2);
      gem("#ddad6f", 72, 39, 1);
      gem("#ddad6f", 90, 39, 1);
    } else if (items.hair.id === "rainbow") {
      rect("#65466e", 72, 33, 15.5, 3);
      rect("#65466e", 69.5, 35, 20, 9);
      rect("#a868a7", 72, 34, 15.5, 5);
      rect("#d381ad", 70, 36, 7, 6.5);
      rect("#e9a3b5", 72, 36.5, 4, 7);
      rect("#efbb8e", 76, 35, 4, 7);
      rect("#eed1a3", 80, 35, 3.5, 6);
      rect("#8fc4c1", 83.5, 35.5, 3.5, 5);
      rect("#8f8cbe", 87, 36.5, 2, 7);
      rect("#fad7dc", 72.5, 37, .5, 4);
      rect("#fff0c4", 77.5, 35.5, 2, .5);
    } else if (!hairSprite) {
      shape(ink, [[65, 43], [67, 36], [73, 31], [79, 29.5], [85, 30], [92, 34], [95, 40], [94, 50],
        [90, 50], [87, 43], [82, 41], [79, 46], [78, 40], [72, 46], [69, 51], [66, 48]]);
      shape(hair, [[66, 43], [68, 37], [74, 32], [80, 30.5], [85, 31], [91, 35], [94, 40], [93, 49],
        [90.5, 48], [88, 42], [82, 39.5], [79.5, 44.5], [79, 38.5], [72, 44.5], [69, 49.5], [67, 46]]);
      shape("#ffe3af55", [[68, 40], [73, 34], [80, 32], [86, 33], [89, 35], [81, 34], [75, 36], [72, 41]]);
      shape("#f1b7ab40", [[85, 34.5], [91, 37], [93, 41], [92, 47], [91, 42], [88, 39]]);
      rect("#fff2d866", 76, 33.5, 4, .5);
    }
    for (const x of [73, 84]) {
      shape(ink, [[x - 1, 46.5], [x + 3.5, 46], [x + 4.5, 47.5], [x + 4, 50], [x + 1, 50.5]]);
      rect("#825f95", x + 1, 47.5, 2.5, 2.5);
      rect("#fff1dc", x + 1, 47, 1, 1);
      rect("#d9a4bd", x + 3, 49, .5, .5);
      rect("#da8a8899", x - .5, 51, 4, 1);
    }
    rect("#e9a27b", 80, 50, 1, 1);
    if (items.expression?.id === "smile-face") {
      shape("#934a64", [[77.5, 52.5], [83.5, 52.5], [82.5, 55], [79, 55]]);
      rect("#fff1dc", 79, 53, 3, .5);
    } else {
      shape("#934a64", [[78, 53], [83, 53], [82, 54.5], [79.5, 54.5]]);
      rect("#f8c7b1", 80, 54, 1.5, .5);
    }
    if (hairSprite && items.accessory.id !== "scholar-hood") {
      const width = items.hair.id === "coils" ? 30 : 28;
      const height = width * hairSprite[3] / hairSprite[2];
      const browLine = items.hair.id === "braids" ? .52 : .8;
      ctx.drawImage(hairImage, ...hairSprite, 80 - width / 2, 44 - height * browLine, width, height);
    }
    if (items.gear?.id === "satchel") {
      shape("#b5865d", [[74, 58], [76, 58], [88, 69], [87, 71]]);
      shape("#523644", [[84, 67], [92, 67], [93, 74], [91, 76], [84, 75]]);
      rect("#a97552", 85, 68, 7, 6);
      rect("#d4a66f", 86, 68, 6, 2);
      rect("#f4d499", 88, 70, 2, 1);
    }
    if (items.eyewear?.id === "round-glasses" && items.accessory.id !== "hacker-visor") {
      for (const x of [72, 83]) {
        rect(ink, x + .5, 45, 5.5, .5);
        rect(ink, x + .5, 50, 5.5, .5);
        rect(ink, x, 45.5, .5, 4.5);
        rect(ink, x + 6, 45.5, .5, 4.5);
      }
      rect(ink, 78.5, 47, 4.5, .5);
    }
    if (items.accessory.id === "straw-hat") {
      shape(ink, [[62, 40], [66, 37], [70, 36], [73, 29], [85, 28], [90, 31], [92, 36], [98, 38],
        [99, 40], [95, 43], [67, 44], [62, 42]]);
      shape("#d8aa67", [[63, 40], [67, 38], [71, 37], [74, 30], [85, 29], [89, 32], [91, 37], [98, 39],
        [97, 41], [94, 42], [68, 43], [64, 42]]);
      shape("#785748", [[71, 36], [80, 37], [91, 36], [92, 38], [81, 39], [70, 38]]);
      rect("#ffe0a1", 76, 31, 8, .5);
    }
    if (items.accessory.id === "cap") {
      rect(ink, 68, 32, 25, 4);
      rect(ink, 73, 35, 15, 4);
      rect("#e2b381", 91, 35, 1, 7);
    }
    if (items.accessory.id === "sparkles") {
      for (const [x, y] of [[62, 43], [98, 36]]) {
        rect("#fff0b1", x, y - 2, 1, 5);
        rect("#fff0b1", x - 2, y, 5, 1);
      }
    }
    if (items.accessory.id === "hacker-visor") {
      shape(ink, [[66, 45], [71, 43.5], [92, 43.5], [95, 46], [93, 51], [87, 52.5],
        [77, 51.5], [70, 52], [66, 49]]);
      shape("#315e70", [[68, 45.5], [72, 44.5], [92, 44.5], [94, 46], [92, 50], [87, 51.5], [72, 50.5], [68, 48.5]]);
      shape("#89f0d7", [[70, 46.5], [91, 45.5], [90, 48.5], [86, 50], [72, 49.5]]);
      rect("#e6ffe6", 73, 46.5, 10, .5);
      rect("#e6b679", 90, 46.5, 2, 2);
    }
    if (items.prop?.id === "scholar-book") {
      // The book floats opposite the pet, clear of the hands and robe.
      rect(ink, 99, 58, 17, 9);
      rect("#c69a61", 100, 58, 15, 7);
      rect("#fff0bc", 100, 57, 6.5, 6.5);
      rect("#ffe0a0", 107.5, 57, 7.5, 6.5);
      rect("#ac875d", 107, 58, .5, 6);
      for (const x of [102, 110]) {
        rect("#c69a61", x, 59, 3.5, .5);
        rect("#c69a61", x, 61, 3, .5);
      }
      gem("#ffe9a2", 103, 54.5, 1.5);
    }
    if (items.prop?.id === "cocoa") {
      rect(ink, 94, 63, 6, 6);
      rect("#e3ba93", 94.5, 63.5, 5, 5);
      rect("#694737", 95, 63.5, 4, 1);
      rect("#eadac6", 100, 65, 1.5, 2);
      rect("#fff1d580", 96, 60.5, .5, 2);
    }
    if (items.pet.id === "shadow-cat" || items.pet.id === "calico") {
      rect(ink, 48, 75, 13, 8);
      rect(ink, 48, 71, 3, 5);
      rect(ink, 57, 71, 3, 5);
      rect(ink, 60, 77, 5, 2);
      if (items.pet.id === "calico") {
        rect("#f1d9ba", 49, 75.5, 11, 6.5);
        rect("#ce895a", 49, 72, 2, 6);
        rect("#87645b", 57, 75, 3, 3);
        rect("#4f4832", 50, 77, 2, 1);
        rect("#4f4832", 56, 77, 2, 1);
      } else {
        rect("#e2b2ed", 50, 77, 2, 1);
        rect("#e2b2ed", 56, 77, 2, 1);
      }
    }
    ctx.restore();
    furniture.filter(([, item]) => item.y > position.y).forEach(drawFurniture);
    return true;
  }
  return { draw };
})();
