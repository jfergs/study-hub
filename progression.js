/* Shared Study Hub session and progression rules. */
const Progression = (() => {
  const look = (id, label, price, extra = {}) => ({ id, slot: "look", label, price, ...extra });
  // Themes redrawn as empty rooms with their own movable furniture sets.
  const shellThemes = new Set(["cottagecore", "dark-academia", "light-academia", "witchcore", "goth", "explorer", "artist", "hacker", "gamer", "solarpunk", "skater", "punk", "y2k", "kawaii", "equestrian", "varsity", "surfer", "vintage", "regency", "minimalist"]);
  const cosmetics = [
    look("light-academia", "Light Academia", 0), look("skater", "Skater", 0),
    look("varsity", "Varsity", 0), look("farmer", "Farmer", 0),
    look("artist", "Artist", 60), look("gamer", "Gamer", 60), look("surfer", "Surfer", 60),
    look("explorer", "Explorer", 60), look("vintage", "Vintage", 60), look("minimalist", "Minimalist", 60),
    look("dark-academia", "Dark Academia", 80), look("equestrian", "Equestrian", 80), look("kawaii", "Kawaii", 80),
    look("punk", "Punk", 80), look("goth", "Goth", 80), look("y2k", "Y2K Pop", 80),
    look("hacker", "Hacker", 100),
    look("witchcore", "Witchcore", 0, { level: 5 }), look("solarpunk", "Solarpunk", 0, { level: 8 }),
    look("regency", "Regency Scholar", 0, { level: 12 }),
    { id: "no-pet", slot: "pet", label: "No pet", price: 0 },
    { id: "duck", slot: "pet", label: "Study duck", price: 40 },
    { id: "calico", slot: "pet", label: "Calico study cat", price: 50 },
    { id: "owl", slot: "pet", label: "Night owl", price: 70 },
    { id: "robot", slot: "pet", label: "Helper bot", price: 90 },
    ...[
      ["cottagecore", "Cottagecore", 0, "Spacious Cottage Room", "Expanded Herbologist Lodge", "Grand Greenhouse Sanctuary", "Enchanted Garden Manor"],
      ["light-academia", "Light Academia", 40, "Sunlit Study Room", "Botanist’s Writing Studio", "Orangery Conservatory Library", "Grand Athenaeum Atrium"],
      ["artist", "Artist", 40, "Spacious Studio Room", "Atelier Creative Workshop", "Grand Loft Gallery Sanctuary", "Museum of Modern Wonders"],
      ["explorer", "Nature Explorer", 40, "Spacious Ranger Cabin", "Field Station Headquarters", "Grand Treehouse Observatory", "Canopy Expedition Lodge"],
      ["skater", "Skater", 40, "Spacious Skate Room", "Urban Skate Studio", "Skate Warehouse Loft", "Rooftop Skate Park Loft"],
      ["varsity", "Athletic", 40, "Spacious Athlete Room", "Varsity Study Clubhouse", "Championship Arena Suite", "Hall of Champions Dome"],
      ["surfer", "Coastal", 40, "Spacious Beach Room", "Oceanfront Surf Studio", "Coastal Beach House Pavilion", "Lighthouse Surf Retreat"],
      ["minimalist", "Minimalist", 40, "Spacious Zen Studio", "Architect’s Studio Loft", "Penthouse Atrium Sanctuary", "Skyline Glass Pavilion"],
      ["dark-academia", "Dark Academia", 50, "Spacious Dorm Room", "Curator’s Study Library", "Grand Gothic Library Hall", "Ancient University Archive"],
      ["gamer", "Gamer", 50, "Spacious Gamer Room", "Retro Arcade Den", "Mega Esports & Arcade Lounge", "Legendary Gaming Arena"],
      ["kawaii", "Kawaii", 50, "Spacious Kawaii Room", "Cute Pastel Bedroom Suite", "Kawaii Fantasy Sanctuary", "Candy Cloud Castle"],
      ["equestrian", "Equestrian", 50, "Spacious Tack Room", "Stablemaster’s Study Suite", "Grand Country Estate Library", "Royal Riding Academy"],
      ["vintage", "Vintage", 50, "Spacious Retro Room", "Vintage Collector’s Den", "Retro Analog Archive Hall", "Golden Age Movie Palace"],
      ["punk", "Punk", 50, "Spacious Jam Room", "Rehearsal Studio & Den", "Underground Rock Loft", "Stadium Rock Headliner Loft"],
      ["y2k", "Y2K Pop Star", 50, "Spacious Star Bedroom", "Pop Star Studio Suite", "Neon Pop Penthouse Suite", "Galactic Pop Palace"],
      ["witchcore", "Witchcore", 60, "Apprentice Study Room", "Hearth Witch Sanctuary", "Enchanted Observatory Tower", "Grand Arcane Academy"],
      ["goth", "Goth", 60, "Spacious Attic Studio", "Nocturnal Study Parlor", "Gothic Cathedral Sanctuary", "Moonlit Castle Keep"],
      ["hacker", "Cyberpunk", 60, "Spacious Cyber Room", "Hacker’s Workshop Suite", "Megacity Penthouse Command", "Orbital Data Citadel"],
      ["solarpunk", "Solarpunk", 60, "Spacious Solarpunk Room", "Solar Laboratory & Studio", "Orbital Solarium Sanctuary", "Floating Garden Biodome"],
      ["regency", "Regency", 60, "Spacious Regency Chamber", "Regency Salon Study", "Grand Palace Royal Library", "Imperial Ballroom Library"]
    ].map(([theme, label, price, ...tiers]) => ({ id: "room-" + theme, slot: "room", theme, label, price, tiers, shell: shellThemes.has(theme) })),
    { id: "supreme-court", slot: "room", label: "Supreme Court", price: 0, badge: "us-civics-federalism/champion", tiers: ["Supreme Court"] }
  ];
  // Version 1 avatar pieces. Purchases are refunded once when a profile is upgraded.
  const retired = { owl: 30, rocket: 100, crown: 200, cap: 20, sparkles: 45, artist: 45, goth: 45, cyber: 45,
    preppy: 45, equestrian: 45, farmer: 45, tweed: 40, pastel: 35, "hacker-visor": 30, cocoa: 15,
    "round-glasses": 20, satchel: 25, "straw-hat": 25, rainbow: 25, braids: 25, "mint-sweep": 25,
    "shadow-cat": 70, calico: 55, stars: 35 };
  const rules = { version: 2, mastery: { credits: 6, xp: 20 }, review: { credits: 1, xp: 6 },
    assisted: { xp: 3 }, effort: { xp: 2 }, redemption: { credits: 3, xp: 10 }, session: { xp: 15 },
    daily: { credits: 5, xp: 20 }, quest: { credits: 15, xp: 40 }, chapter: { credits: 20, xp: 60 },
    boss: { credits: 60, xp: 150 }, pass: .8 };
  const defaults = { look: "light-academia", pet: "no-pet", room: "room-cottagecore" };
  // Every look includes three characters to choose from. Buying a look unlocks all three.
  const variants = ["1", "2", "3"];
  const legacyVariants = { f: "1", m: "2", nb: "3" };
  const variantOf = value => legacyVariants[value] || (variants.includes(value) ? value : "1");
  const fresh = (date = new Date().toISOString()) => {
    const data = { version: 3, modules: {}, ledger: {}, owned: Object.values(defaults), equipped: defaults.look, badges: {} };
    giveStarters(data, defaults.room, date);
    return data;
  };
  const item = id => cosmetics.find(entry => entry.id === id);
  const design = data => {
    const saved = { ...defaults, ...data.design };
    for (const slot of Object.keys(defaults)) if (item(saved[slot])?.slot !== slot) saved[slot] = defaults[slot];
    // Hair is only stored once the player picks a style; no hair key means the character's own hair.
    return { look: saved.look, variant: variantOf(saved.variant), pet: saved.pet, room: saved.room,
      ...(hairStyles.some(style => style.id === saved.hair) ? { hair: saved.hair } : {}) };
  };
  const emptyModule = () => ({ history: [], stats: {}, sessions: {}, active: {} });
  const concept = q => q.conceptId || q.id;
  const balance = data => Object.values(data.ledger).reduce((sum, event) => sum + event.delta, 0);
  // Outfits upgrade three times (levels 2-4) per style; the level applies to all three characters of
  // that style. A level needs its art, so outfit upgrades open style by style.
  const outfitUpgrades = { 2: { price: 40, level: 3 }, 3: { price: 80, level: 6 }, 4: { price: 140, level: 10 } };
  const outfitArt = new Set(["artist", "dark-academia", "equestrian", "explorer", "farmer", "gamer", "goth", "hacker", "kawaii", "light-academia", "minimalist", "punk", "regency", "skater", "solarpunk", "surfer", "varsity", "vintage", "witchcore", "y2k"]);
  function lookLevel(data, look) {
    let level = 1;
    while (level < 4 && data.ledger[`look-level/${look}/${level + 1}`]) level++;
    return level;
  }
  function upgradeOutfit(data, look, date) {
    if (item(look)?.slot !== "look" || !data.owned.includes(look) || !outfitArt.has(look)) return false;
    const next = lookLevel(data, look) + 1;
    const rule = outfitUpgrades[next];
    if (!rule || player(data).level < rule.level || balance(data) < rule.price) return false;
    data.ledger[`look-level/${look}/${next}`] = { delta: -rule.price, xp: 0, date, rulesVersion: rules.version };
    return true;
  }
  // Pets level up the same way: base + 3 upgrades, once the art exists.
  const petUpgrades = { 2: { price: 30, level: 3 }, 3: { price: 60, level: 6 }, 4: { price: 100, level: 10 } };
  const petArt = new Set(["calico", "duck", "owl", "robot"]);
  function petLevel(data, pet) {
    let level = 1;
    while (level < 4 && data.ledger[`pet-level/${pet}/${level + 1}`]) level++;
    return level;
  }
  function upgradePet(data, pet, date) {
    if (item(pet)?.slot !== "pet" || pet === "no-pet" || !data.owned.includes(pet) || !petArt.has(pet)) return false;
    const next = petLevel(data, pet) + 1;
    const rule = petUpgrades[next];
    if (!rule || player(data).level < rule.level || balance(data) < rule.price) return false;
    data.ledger[`pet-level/${pet}/${next}`] = { delta: -rule.price, xp: 0, date, rulesVersion: rules.version };
    return true;
  }
  // Hair is a free choice, not an upgrade: any hairstyle on any character. Characters are drawn as a
  // hairless body plus a hair layer; "own" keeps the character's original hair. Styles appear here as
  // their art is added (art/hair/<id>.png), and layered bodies as art/looks/<style>-<n>[-<level>]-body.png.
  const hairStyles = [
    { id: "artist-1", label: "Beret bob" },
    { id: "artist-2", label: "Curly mop" },
    { id: "artist-3", label: "Top bun" },
    { id: "dark-academia-1", label: "Low ponytail" },
    { id: "dark-academia-2", label: "Swept back" },
    { id: "dark-academia-3", label: "Wavy tousle" },
    { id: "equestrian-1", label: "Riding helmet" },
    { id: "equestrian-2", label: "Side part" },
    { id: "equestrian-3", label: "Cowboy hat" },
    { id: "explorer-1", label: "Pith helmet" },
    { id: "explorer-2", label: "Explorer cap" },
    { id: "explorer-3", label: "Bush hat" },
    { id: "farmer-1", label: "Flower braids" },
    { id: "farmer-2", label: "Flat cap" },
    { id: "farmer-3", label: "Straw hat" },
    { id: "gamer-1", label: "Cat-ear headset" },
    { id: "gamer-2", label: "Spiky with headphones" },
    { id: "gamer-3", label: "Purple beanie" },
    { id: "goth-1", label: "Long with bangs" },
    { id: "goth-2", label: "Long waves" },
    { id: "goth-3", label: "Shaggy" },
    { id: "hacker-1", label: "Neon bob" },
    { id: "hacker-2", label: "Faux hawk" },
    { id: "hacker-3", label: "Neon sweep" },
    { id: "kawaii-1", label: "Bunny pigtails" },
    { id: "kawaii-2", label: "Fluffy pink" },
    { id: "kawaii-3", label: "Lilac waves" },
    { id: "light-academia-1", label: "Bow and braids" },
    { id: "light-academia-2", label: "Short curls" },
    { id: "light-academia-3", label: "Soft waves" },
    { id: "minimalist-1", label: "Low bun" },
    { id: "minimalist-2", label: "Neat crop" },
    { id: "minimalist-3", label: "Textured crop" },
    { id: "punk-1", label: "Pink spikes" },
    { id: "punk-2", label: "Mohawk" },
    { id: "punk-3", label: "Slouch beanie" },
    { id: "regency-1", label: "Tiara updo" },
    { id: "regency-2", label: "Red curls" },
    { id: "regency-3", label: "Crown" },
    { id: "skater-1", label: "Messy bun" },
    { id: "skater-2", label: "Backwards cap" },
    { id: "skater-3", label: "Bucket hat" },
    { id: "solarpunk-1", label: "Space buns" },
    { id: "solarpunk-2", label: "Twists" },
    { id: "solarpunk-3", label: "Braided top" },
    { id: "surfer-1", label: "Beach waves" },
    { id: "surfer-2", label: "Surfer shag" },
    { id: "surfer-3", label: "Sun hat" },
    { id: "varsity-1", label: "Sporty ponytail" },
    { id: "varsity-2", label: "Headband curls" },
    { id: "varsity-3", label: "Ball cap" },
    { id: "vintage-1", label: "Victory rolls" },
    { id: "vintage-2", label: "Feathered" },
    { id: "vintage-3", label: "Headphones" },
    { id: "witchcore-1", label: "Witch hat" },
    { id: "witchcore-2", label: "Pointed hat" },
    { id: "witchcore-3", label: "Star wizard hat" },
    { id: "y2k-1", label: "Star pigtails" },
    { id: "y2k-2", label: "Bleached spikes" },
    { id: "y2k-3", label: "Pastel with stars" }
  ];
  // Activity poses: each character is drawn studying, reading, cooking, asleep and doing its style's
  // wild card, at every outfit level (art/characters/<style>/poses/; see art below). Styles appear in
  // poseArt as their art is added; until then activities play with the standing drawing.
  const poses = ["study", "read", "cook", "sleep", "wild"];
  const poseArt = new Set(["artist", "dark-academia", "equestrian", "explorer", "farmer", "gamer", "goth", "hacker", "kawaii", "light-academia", "minimalist", "punk", "regency", "skater", "solarpunk", "surfer", "varsity", "vintage", "witchcore", "y2k"]);
  const wildCards = {
    "light-academia": { button: "Write a letter", verb: "wrote a letter with a quill" },
    skater: { button: "Do a kickflip", verb: "landed a kickflip" },
    varsity: { button: "Shoot hoops", verb: "shot some hoops" },
    farmer: { button: "Plant seeds", verb: "planted some seeds" },
    artist: { button: "Paint", verb: "painted at the easel" },
    gamer: { button: "Play a handheld", verb: "beat a level" },
    surfer: { button: "Wax the board", verb: "waxed the surfboard" },
    explorer: { button: "Use binoculars", verb: "spotted something through the binoculars" },
    vintage: { button: "Snap a photo", verb: "snapped a photo" },
    minimalist: { button: "Meditate", verb: "meditated for a moment" },
    "dark-academia": { button: "Write by candlelight", verb: "wrote by candlelight" },
    equestrian: { button: "Polish riding boots", verb: "polished the riding boots" },
    kawaii: { button: "Plushie dance", verb: "danced with a plushie" },
    punk: { button: "Guitar solo", verb: "played a guitar solo" },
    goth: { button: "Brew a potion", verb: "brewed a potion" },
    y2k: { button: "Sing", verb: "sang a pop song" },
    hacker: { button: "Jack into VR", verb: "explored VR with goggles and gloves" },
    witchcore: { button: "Read tarot", verb: "read the tarot cards" },
    solarpunk: { button: "Fly the solar drone", verb: "flew the solar drone" },
    regency: { button: "Take tea", verb: "took tea from fine china" }
  };
  // Styles whose characters have a back view (art/characters/<style>/back/).
  const backArt = new Set(["artist", "dark-academia", "equestrian", "explorer", "farmer", "gamer", "goth", "hacker", "kawaii", "light-academia", "minimalist", "punk", "regency", "skater", "solarpunk", "surfer", "varsity", "vintage", "witchcore", "y2k"]);
  const layeredLooks = new Set(["artist", "dark-academia", "equestrian", "explorer", "farmer", "gamer", "goth", "hacker", "kawaii", "light-academia", "minimalist", "punk", "regency", "skater", "solarpunk", "surfer", "varsity", "vintage", "witchcore", "y2k"]);
  function setHair(data, hair) {
    if (hair !== "own" && !hairStyles.some(style => style.id === hair)) return false;
    const { hair: _old, ...rest } = design(data);
    data.design = hair === "own" ? rest : { ...rest, hair };
    return true;
  }
  // Test mode: a separate profile with everything unlocked (all styles, pets and rooms owned, level 20,
  // plenty of credits, every award) for trying the app out. It never touches the real profile.
  // The code that opens it is kept only as a SHA-256 hash.
  const testCodeHash = "e115de84a2e1184453fbbb07f5163369aa85b688e27984508f9722824320675a";
  function testProfile(date = new Date().toISOString()) {
    const data = fresh(date);
    data.testMode = true;
    data.ledger["test/credits"] = { delta: 1000000, xp: levelStart(20), date };
    data.owned = [...new Set([...data.owned, ...cosmetics.map(entry => entry.id)])];
    for (const kind of ["first-session", "ten", "unstoppable", "century", "redemption", "campaign", "boss", "perfect", "champion"]) {
      data.badges["us-civics-federalism/" + kind] = { label: kind, date };
    }
    for (const room of data.owned) giveStarters(data, room, date);
    return data;
  }
  function setVariant(data, variant) {
    if (!variants.includes(variant)) return false;
    data.design = { ...design(data), variant };
    return true;
  }
  // Version 2 room IDs. Owned rooms, the equipped room and their furniture move to the new themes.
  const roomRenames = { "study-nook": "room-cottagecore", library: "room-light-academia", "pastel-nook": "room-kawaii",
    "secret-library": "room-dark-academia", "cyber-studio": "room-hacker", observatory: "room-witchcore" };
  function renameRooms(data) {
    data.owned = [...new Set((data.owned || []).map(id => roomRenames[id] || id))];
    if (data.design?.room) data.design.room = roomRenames[data.design.room] || data.design.room;
    for (const key of Object.keys(data.ledger || {})) {
      const match = key.match(/^furniture\/([^/]+)\/(.+)$/);
      if (match && roomRenames[match[1]]) {
        data.ledger[`furniture/${roomRenames[match[1]]}/${match[2]}`] ||= data.ledger[key];
        delete data.ledger[key];
      }
    }
  }
  // Rooms that were redrawn no longer take the generic pieces: refund those once.
  function refundRetiredFurniture(data, date) {
    for (const key of Object.keys(data.ledger || {})) {
      const match = key.match(/^furniture\/([^/]+)\/(.+)$/);
      if (!match || furniture[match[2]]?.theme || !item(match[1])?.shell || data.ledger["refund/" + key]) continue;
      data.ledger["refund/" + key] = { delta: -data.ledger[key].delta, xp: 0, date, rulesVersion: rules.version };
    }
  }
  function upgrade(data, date = new Date().toISOString()) {
    if (data.version === 3) {
      refundRetiredFurniture(data, date);
      for (const room of data.owned) giveStarters(data, room, date);
      return data;
    }
    if (data.version !== 1 && data.version !== 2) throw new Error("This progress was saved by an unknown Study Hub version.");
    renameRooms(data);
    if (data.version === 1) {
      for (const [id, price] of Object.entries(retired)) {
        const spent = data.ledger["cosmetic/" + id];
        if (spent && !data.ledger["refund/" + id]) data.ledger["refund/" + id] = { delta: -spent.delta || price, xp: 0, date, rulesVersion: 2 };
      }
      const rooms = data.owned.filter(id => item(id)?.slot === "room");
      const room = item(data.design?.room)?.slot === "room" ? data.design.room : defaults.room;
      data.owned = [...new Set([...Object.values(defaults), ...rooms])];
      data.design = { ...defaults, room: data.owned.includes(room) ? room : defaults.room };
      data.equipped = defaults.look;
    }
    data.owned = [...new Set([...data.owned.filter(id => item(id)), ...Object.values(defaults)])];
    data.version = 3;
    refundRetiredFurniture(data, date);
    for (const room of data.owned) giveStarters(data, room, date);
    return data;
  }

  const powerups = {
    fifty: { label: "50/50", price: 12, text: "Remove two incorrect choices." },
    hint: { label: "Oracle", price: 8, text: "Reveal a study hint." },
    retry: { label: "Second Chance", price: 10, text: "Check your selection and retry once if incorrect." },
    swap: { label: "Question Swap", price: 15, text: "Replace an unanswered question with another concept on the same topic." },
    book: { label: "Open Book", price: 14, text: "Show relevant study notes." }
  };
  const modes = ["exam", "adaptive", "boss", "chapter", "quest"];
  // Furniture: h is the height relative to a standing character. Floor pieces (rugs) lie flat.
  // Generic pieces fit the older, already-furnished rooms. Redrawn rooms use their theme's own set.
  const actions = { lamp: "Toggle lamp", plant: "Water the plant", shelf: "Open study notes" };
  const furniture = {
    rug: { label: "Patchwork rug", price: 30, floor: true, h: .5 },
    lamp: { label: "Reading lamp", price: 25, kind: "lamp", action: actions.lamp, h: .95 },
    planter: { label: "Monstera planter", price: 20, kind: "plant", action: actions.plant, h: .7 },
    shelf: { label: "Study shelf", price: 45, kind: "shelf", action: actions.shelf, h: .95 }
  };
  const themeFurniture = {
    cottagecore: [
      ["desk", "Study desk", 30, .95], ["bed", "Patchwork bed", 40, .85], ["armchair", "Wingback armchair", 35, .9],
      ["bookshelf", "Bookshelf", 40, 1.35, "shelf"], ["stove", "Wood stove", 45, 1.3], ["fern", "Potted fern", 15, .75, "plant"],
      ["rug", "Braided rug", 25, .45, "rug"], ["lamp", "Floor lamp", 20, 1.2, "lamp"], ["side-table", "Tea table", 20, .65],
      ["flower-basket", "Wildflower basket", 15, .5], ["chest", "Storage chest", 25, .6], ["lemon-tree", "Lemon tree", 30, 1.1, "plant"]
    ],
    // Generated by the art pipeline: one 12-piece set per finished theme.
    "dark-academia": [["desk", "Study desk", 30, 0.95], ["bed", "Burgundy bed", 40, 0.85], ["armchair", "Wingback chair", 35, 0.9], ["bookcase", "Old bookcase", 40, 1.35, "shelf"], ["globe", "Globe", 25, 0.85], ["rug", "Persian rug", 25, 0.45, "rug"], ["lamp", "Brass lamp", 20, 1.2, "lamp"], ["typewriter", "Typewriter table", 30, 0.8], ["books", "Book stack", 15, 0.6], ["fern", "Potted fern", 15, 0.75, "plant"], ["gramophone", "Gramophone", 35, 0.8], ["clock", "Grandfather clock", 45, 1.45]],
    "light-academia": [["desk", "Writing desk", 30, 0.95], ["bed", "Cream bed", 40, 0.85], ["armchair", "Cream armchair", 35, 0.85], ["bookshelf", "White bookshelf", 40, 1.35, "shelf"], ["drafting", "Drafting table", 30, 0.95], ["rug", "Jute rug", 25, 0.45, "rug"], ["lamp", "Brass lamp", 20, 1.2, "lamp"], ["citrus-tree", "Citrus tree", 30, 1.1, "plant"], ["bust", "Classical bust", 30, 1.1], ["piano", "Upright piano", 50, 1.1], ["sofa", "Cream sofa", 40, 0.8], ["tea-cart", "Tea cart", 20, 0.75]],
    "witchcore": [["desk", "Spellbook desk", 30, 0.95], ["bed", "Starry bed", 40, 0.85], ["armchair", "Velvet armchair", 35, 0.9], ["potion-shelf", "Potion shelf", 40, 1.3, "shelf"], ["cauldron", "Cauldron", 35, 0.7], ["rug", "Moon rug", 25, 0.45, "rug"], ["crystal", "Crystal ball", 30, 0.8], ["broom", "Broom stand", 15, 1.1], ["telescope", "Telescope", 35, 1.1], ["mandrake", "Mandrake plant", 15, 0.7, "plant"], ["cabinet", "Apothecary cabinet", 40, 1.3], ["lamp", "Candelabra", 20, 1.2, "lamp"]],
    "goth": [["desk", "Gothic desk", 30, 0.95], ["bed", "Four-poster bed", 45, 1.25], ["chaise", "Velvet chaise", 35, 0.75], ["bookcase", "Black bookcase", 40, 1.35, "shelf"], ["lamp", "Iron candelabra", 20, 1.25, "lamp"], ["rug", "Crimson rug", 25, 0.45, "rug"], ["piano", "Grand piano", 55, 0.95], ["raven", "Raven perch", 25, 1.1], ["mirror", "Gothic mirror", 30, 1.3], ["rose", "Black rose", 15, 0.7, "plant"], ["chest", "Antique chest", 25, 0.6], ["table", "Skull side table", 20, 0.75]],
    "explorer": [["desk", "Field desk", 30, 0.95], ["cot", "Camp cot", 35, 0.6], ["armchair", "Leather armchair", 35, 0.9], ["gear-rack", "Gear rack", 30, 1.25, "shelf"], ["stove", "Camp stove", 35, 0.8], ["rug", "Grass mat", 20, 0.45, "rug"], ["lamp", "Lantern lamp", 20, 1.15, "lamp"], ["specimen-case", "Specimen case", 35, 1.1], ["telescope", "Telescope", 35, 1.1], ["fern", "Potted fern", 15, 0.75, "plant"], ["crates", "Supply crates", 20, 0.8], ["hammock", "Hammock", 40, 0.85]],
    "artist": [["desk", "Drafting desk", 30, 0.95], ["bed", "Blue bed", 40, 0.85], ["lounge-chair", "Lounge chair", 35, 0.85], ["canvas-rack", "Canvas rack", 30, 1.2, "shelf"], ["easel", "Easel", 30, 1.25], ["rug", "Paint-splatter rug", 25, 0.45, "rug"], ["lamp", "Architect lamp", 20, 1.2, "lamp"], ["pottery-wheel", "Pottery wheel", 35, 0.75], ["supply-cart", "Paint cart", 20, 0.85], ["monstera", "Monstera", 15, 0.9, "plant"], ["sculpture", "Sculpture", 30, 1.1], ["press", "Printing press", 45, 0.95]],
    "hacker": [["desk", "Triple-monitor desk", 40, 1.0], ["bed", "Neon bed", 40, 0.85], ["chair", "Gaming chair", 30, 1.0], ["server-rack", "Server rack", 40, 1.4, "shelf"], ["holo-table", "Holo table", 45, 0.9], ["rug", "Circuit rug", 25, 0.45, "rug"], ["lamp", "Neon lamp", 20, 1.2, "lamp"], ["drone", "Drone dock", 30, 0.7], ["fridge", "Mini fridge", 25, 0.8], ["cyber-plant", "Glow plant", 15, 0.8, "plant"], ["workbench", "Robot workbench", 45, 1.0], ["sofa", "Purple sofa", 40, 0.8]],
    "gamer": [["desk", "Gaming desk", 35, 1.0], ["bed", "Game bed", 40, 0.85], ["chair", "Gaming chair", 30, 1.0], ["arcade", "Arcade cabinet", 50, 1.4], ["tv", "TV and consoles", 45, 1.0], ["rug", "RGB rug", 25, 0.45, "rug"], ["lamp", "LED lamp", 20, 1.2, "lamp"], ["beanbag", "Beanbag", 20, 0.6], ["pinball", "Pinball machine", 50, 1.15], ["vending", "Snack machine", 40, 1.4], ["plant", "Potted plant", 15, 0.75, "plant"], ["sofa", "Orange sofa", 40, 0.8]],
    "solarpunk": [["desk", "Laptop desk", 30, 0.95], ["bed", "Leafy bed", 40, 0.85], ["lounge-chair", "Lounge chair", 35, 0.85], ["hydro-shelf", "Hydroponic shelf", 40, 1.3, "shelf"], ["battery", "Solar battery", 30, 1.0], ["rug", "Leaf rug", 25, 0.45, "rug"], ["lamp", "Sun lamp", 20, 1.2, "lamp"], ["robot", "Helper robot", 40, 0.9], ["telescope", "Telescope", 35, 1.1], ["tree", "Potted tree", 30, 1.3, "plant"], ["seed-cabinet", "Seed cabinet", 30, 1.1], ["planter", "Veggie planter", 20, 0.6, "plant"]],
    "skater": [["desk", "Computer desk", 30, 0.95], ["bed", "Navy bed", 40, 0.85], ["beanbag", "Beanbag", 20, 0.6], ["sneaker-shelf", "Sneaker shelf", 35, 1.3, "shelf"], ["ramp", "Mini ramp", 45, 0.7], ["rug", "Graffiti rug", 25, 0.45, "rug"], ["lamp", "Street lamp", 20, 1.3, "lamp"], ["clothes-rack", "Hoodie rack", 25, 1.15], ["boombox", "Boombox", 25, 0.5], ["snake-plant", "Snake plant", 15, 0.8, "plant"], ["repair-bench", "Repair bench", 35, 0.85], ["couch", "Couch", 40, 0.8]],
    "punk": [["desk", "Laptop desk", 30, 0.95], ["bed", "Dark bed", 40, 0.85], ["sofa", "Leather sofa", 40, 0.8], ["guitar", "Electric guitar", 35, 1.1], ["drums", "Drum kit", 50, 0.9], ["rug", "Checkered rug", 25, 0.45, "rug"], ["microphone", "Mic stand", 20, 1.2], ["amplifier", "Amplifier", 30, 0.75], ["synth", "Keyboard synth", 35, 0.9], ["jukebox", "Jukebox", 50, 1.25], ["cactus", "Cactus", 15, 0.7, "plant"], ["record-crate", "Record crate", 20, 0.55]],
    "y2k": [["desk", "Retro computer desk", 30, 0.95], ["bed", "Star bed", 40, 0.85], ["chair", "Inflatable chair", 30, 0.8], ["vanity", "Light-up vanity", 40, 1.2], ["keyboard", "Keyboard", 35, 0.9], ["rug", "Star rug", 25, 0.45, "rug"], ["lamp", "Lava lamp", 20, 1.1, "lamp"], ["microphone", "Mic stand", 20, 1.2], ["trophy-shelf", "Trophy shelf", 40, 1.3, "shelf"], ["boombox", "Boombox", 25, 0.5], ["plant", "Potted plant", 15, 0.75, "plant"], ["sofa", "Pink sofa", 40, 0.8]],
    "kawaii": [["desk", "Cute desk", 30, 0.95], ["bed", "Canopy bed", 45, 1.25], ["armchair", "Cloud armchair", 35, 0.85], ["plush-shelf", "Plushie shelf", 35, 1.25, "shelf"], ["teddy", "Giant teddy", 30, 0.9], ["rug", "Rainbow rug", 25, 0.45, "rug"], ["lamp", "Mushroom lamp", 20, 1.1, "lamp"], ["cat-tree", "Cat tree", 35, 1.3], ["tea-table", "Tea table", 20, 0.6], ["plant", "Cute plant", 15, 0.7, "plant"], ["toy-chest", "Toy chest", 25, 0.65], ["sofa", "Pink sofa", 40, 0.8]],
    "equestrian": [["desk", "Wooden desk", 30, 0.95], ["bed", "Plaid bed", 40, 0.85], ["armchair", "Leather armchair", 35, 0.9], ["tack-rack", "Saddle rack", 35, 1.1], ["hay", "Hay bale", 15, 0.6], ["rug", "Woven rug", 25, 0.45, "rug"], ["lamp", "Lantern lamp", 20, 1.15, "lamp"], ["trophy-cabinet", "Trophy cabinet", 40, 1.35], ["fence", "Fence section", 20, 0.8], ["plant", "Potted plant", 15, 0.75, "plant"], ["chest", "Horseshoe chest", 25, 0.6], ["bookshelf", "Bookshelf", 40, 1.35, "shelf"]],
    "varsity": [["desk", "Laptop desk", 30, 0.95], ["bed", "Blue bed", 40, 0.85], ["weight-bench", "Weight bench", 35, 0.8], ["ball-rack", "Ball rack", 30, 1.1], ["treadmill", "Treadmill", 45, 1.0], ["rug", "Exercise mat", 20, 0.45, "rug"], ["lamp", "Floor lamp", 20, 1.2, "lamp"], ["trophy-cabinet", "Trophy cabinet", 40, 1.35, "shelf"], ["hoop", "Mini hoop", 30, 1.3], ["dumbbells", "Dumbbell rack", 30, 0.8], ["plant", "Potted plant", 15, 0.75, "plant"], ["team-bench", "Team bench", 25, 0.6]],
    "surfer": [["desk", "Driftwood desk", 30, 0.95], ["bed", "Striped bed", 40, 0.85], ["armchair", "Wicker armchair", 35, 0.85], ["board-rack", "Surfboard rack", 35, 1.35, "shelf"], ["hammock", "Hammock", 40, 0.85], ["rug", "Beach rug", 25, 0.45, "rug"], ["lamp", "Shell lamp", 20, 1.2, "lamp"], ["sofa", "Rattan sofa", 40, 0.8], ["coffee-table", "Coffee table", 20, 0.55], ["palm", "Potted palm", 20, 1.2, "plant"], ["basket", "Beach basket", 15, 0.6], ["fish-tank", "Fish tank", 40, 1.1]],
    "vintage": [["desk", "Typewriter desk", 30, 0.95], ["bed", "Orange bed", 40, 0.85], ["armchair", "Mustard armchair", 35, 0.9], ["record-player", "Record player", 35, 0.85], ["tv", "CRT TV", 35, 1.0], ["rug", "Retro rug", 25, 0.45, "rug"], ["lamp", "Mushroom lamp", 20, 1.1, "lamp"], ["jukebox", "Jukebox", 50, 1.25], ["pinball", "Pinball machine", 50, 1.15], ["plant", "Potted plant", 15, 0.75, "plant"], ["projector", "Film projector", 35, 0.9], ["sofa", "Leather sofa", 40, 0.8]],
    "regency": [["desk", "Ornate desk", 35, 0.95], ["bed", "Canopy bed", 50, 1.3], ["chaise", "Velvet chaise", 40, 0.75], ["bookcase", "Gilded bookcase", 45, 1.4, "shelf"], ["harp", "Harp", 45, 1.3], ["rug", "Persian rug", 25, 0.45, "rug"], ["lamp", "Gold candelabra", 25, 1.25, "lamp"], ["piano", "Grand piano", 60, 0.95], ["mirror", "Gilded mirror", 35, 1.3], ["orange-tree", "Orange tree", 30, 1.15, "plant"], ["tea-table", "Silver tea table", 25, 0.7], ["sofa", "Velvet sofa", 45, 0.8]],
    "minimalist": [["desk", "White desk", 30, 0.95], ["bed", "Low bed", 40, 0.6], ["lounge-chair", "Lounge chair", 35, 0.85], ["bookshelf", "Floating shelf", 35, 1.2, "shelf"], ["drafting", "Drafting table", 30, 0.95], ["rug", "Grey rug", 20, 0.45, "rug"], ["lamp", "Arc lamp", 25, 1.3, "lamp"], ["sofa", "White sofa", 40, 0.8], ["coffee-table", "Coffee table", 20, 0.55], ["fig", "Fiddle-leaf fig", 25, 1.2, "plant"], ["bonsai", "Bonsai", 25, 0.8, "plant"], ["sideboard", "Sideboard", 30, 0.75]]
  };
  for (const [theme, pieces] of Object.entries(themeFurniture)) {
    for (const [piece, label, price, h, kind] of pieces) {
      furniture[`${theme}-${piece}`] = { label, price, h, theme, iso: true, ...(kind === "rug" ? { floor: true } : kind ? { kind, action: actions[kind] } : {}) };
    }
  }
  const furnitureFor = room => {
    const entry = item(room);
    // Redrawn rooms take furniture from any finished style, so players can mix and match.
    return Object.keys(furniture).filter(id => entry?.slot === "room" && (furniture[id].theme ? !!entry.shell : !entry.shell));
  };
  // How many pieces fit in a room at each tier.
  const capacity = { 1: 8, 2: 12, 3: 16, 4: 20 };
  const placed = (data, room) => furnitureFor(room).filter(id => Object.hasOwn(data.ledger, `furniture/${room}/${id}`));
  // The floor is a grid of tiles that grows with the room tier. Each piece covers a square of tiles
  // (big pieces 2 × 2, the rest 1 × 1) and pieces never overlap; rugs only block other rugs.
  const gridSize = { 1: 6, 2: 8, 3: 10, 4: 12 };
  // Most pieces cover 2 × 2 tiles; small things (lamps, plants, stands, clocks) cover one.
  const smallPiece = /lamp|candelabra|plant|fern|palm|monstera|mandrake|rose|cactus|bonsai|\bfig\b|books|broom|bust|sculpture|globe|crystal|clock|microphone|guitar|easel|telescope|raven|mirror|basket|boombox|drone|hay|teddy|tree/;
  function footprint(id) {
    const piece = furniture[id];
    if (!piece) return 1;
    if (piece.floor) return 2;
    const own = piece.theme ? id.slice(piece.theme.length + 1) : id;
    return smallPiece.test(`${own} ${piece.label.toLowerCase()}`) ? 1 : 2;
  }
  const gridFor = (data, room) => gridSize[roomTier(data, room)] || gridSize[1];
  // The tile square whose center is nearest to (s, t), kept inside the room.
  function cellAt(n, size, s, t) {
    const fit = v => Math.max(0, Math.min(n - size, Math.round(v * n - size / 2)));
    return { i: fit(s), j: fit(t), size };
  }
  const center = (n, cell) => [(cell.i + cell.size / 2) / n, (cell.j + cell.size / 2) / n];
  const overlaps = (a, b) => a.i < b.i + b.size && b.i < a.i + a.size && a.j < b.j + b.size && b.j < a.j + a.size;
  // Where every piece sits, on tiles. Saved spots are kept when free; anything that collides (older saves,
  // or a room that just changed size) moves to the nearest free tile.
  function placements(data, room) {
    const n = gridFor(data, room);
    const result = [];
    placed(data, room).forEach((id, index) => {
      const saved = data.layout?.[room]?.[id];
      const [s, t] = validSpot(saved) ? saved : anchors[id] || spots[index % spots.length];
      const size = footprint(id);
      const floor = !!furniture[id].floor;
      const clash = cell => result.some(other => other.floor === floor && overlaps(cell, other.cell));
      let cell = cellAt(n, size, s, t);
      if (clash(cell)) {
        const options = [];
        for (let i = 0; i <= n - size; i++) for (let j = 0; j <= n - size; j++) {
          const option = { i, j, size };
          if (!clash(option)) options.push([option, Math.hypot(i - cell.i, j - cell.j)]);
        }
        if (options.length) cell = options.sort((a, b) => a[1] - b[1])[0][0];
      }
      result.push({ id, cell, floor });
    });
    return { n, pieces: result };
  }
  // The tiles a piece would cover at (s, t), and whether they are free.
  function freeCell(data, room, id, s, t) {
    const { n, pieces } = placements(data, room);
    const cell = cellAt(n, footprint(id), s, t);
    const floor = !!furniture[id]?.floor;
    const ok = !pieces.some(other => other.id !== id && other.floor === floor && overlaps(cell, other.cell));
    const [cs, ct] = center(n, cell);
    return { n, cell, ok, s: cs, t: ct };
  }
  function furnish(data, room, id, date) {
    if (item(room)?.slot !== "room" || design(data).room !== room || !furnitureFor(room).includes(id)) return false;
    if (data.ledger[`furniture/${room}/${id}`] || balance(data) < furniture[id].price) return false;
    if (placed(data, room).length >= capacity[roomTier(data, room)]) return false;
    return place(data, room, id, date, false);
  }
  function place(data, room, id, date, free) {
    const key = `furniture/${room}/${id}`;
    // Start the new piece on the free tile farthest from everything already in the room,
    // keeping the middle of the floor clear for walking.
    const { n, pieces } = placements(data, room);
    const size = footprint(id);
    const floor = !!furniture[id].floor;
    const taken = [[.55, .55], ...pieces.map(piece => center(n, piece.cell))];
    let best = null;
    for (let i = 0; i <= n - size; i++) for (let j = 0; j <= n - size; j++) {
      const cell = { i, j, size };
      if (pieces.some(other => other.floor === floor && overlaps(cell, other.cell))) continue;
      const [s, t] = center(n, cell);
      // Spread pieces out, but keep the front of the room open so nothing hides the character,
      // and stand tall pieces against a back wall.
      const spread = Math.min(...taken.map(([ts, tt]) => Math.hypot(s - ts, t - tt)));
      const front = Math.max(0, s + t - 1);
      const wall = furniture[id].h > 1.05 ? Math.min(s, t) : 0;
      const score = floor ? -Math.hypot(s - .5, t - .5) : spread - .45 * front - .5 * wall;
      if (!best || score > best.score + 1e-9) best = { score, cell };
    }
    if (!best) return false;
    data.ledger[key] = { delta: free ? 0 : -furniture[id].price, xp: 0, date, rulesVersion: rules.version, ...(free ? { starter: true } : {}) };
    ((data.layout ||= {})[room] ||= {})[id] = center(n, best.cell).map(v => Math.round(v * 1000) / 1000);
    return true;
  }
  // Every redrawn room comes with its own style's bed, desk, chair and lamp. These starter pieces
  // can be upgraded three times. A starter piece the player had already bought is refunded.
  const starterRoles = { bed: ["bed", "cot"], desk: ["desk"], chair: ["armchair", "chair", "lounge-chair", "chaise", "beanbag", "sofa", "team-bench"], lamp: ["lamp"] };
  // A style without its own piece for a role borrows a matching one from another style.
  const starterBorrow = { punk: { lamp: "goth-lamp" } };
  function startersFor(theme) {
    const ids = Object.keys(furniture).filter(id => furniture[id].theme === theme);
    return Object.fromEntries(Object.entries(starterRoles).map(([role, names]) => {
      const own = names.map(name => `${theme}-${name}`).find(id => ids.includes(id)) ||
        (furniture[starterBorrow[theme]?.[role]] ? starterBorrow[theme][role] : undefined);
      return [role, own];
    }).filter(([, id]) => id));
  }
  const starterRole = id => {
    const theme = furniture[id]?.theme;
    return theme ? Object.entries(startersFor(theme)).find(([, piece]) => piece === id)?.[0] : undefined;
  };
  function giveStarters(data, room, date) {
    const entry = item(room);
    if (!entry?.shell || !data.owned.includes(room) || data.ledger[`starter/${room}`]) return;
    data.ledger[`starter/${room}`] = { delta: 0, xp: 0, date, rulesVersion: rules.version };
    for (const id of Object.values(startersFor(entry.theme))) {
      const key = `furniture/${room}/${id}`;
      if (data.ledger[key]) {
        if (data.ledger[key].delta < 0 && !data.ledger["refund/" + key]) data.ledger["refund/" + key] = { delta: -data.ledger[key].delta, xp: 0, date, rulesVersion: rules.version };
        continue;
      }
      place(data, room, id, date, true);
    }
  }
  // Every redrawn piece levels up from 1 to 4 (base + 3 upgrades). A level needs its art, so upgrades open
  // piece by piece as the art is added; upgradeArt lists the pieces that have it.
  const furnitureUpgrades = { 2: { price: 30, level: 2 }, 3: { price: 60, level: 5 }, 4: { price: 100, level: 9 } };
  const upgradeArt = new Set(["artist-bed", "artist-canvas-rack", "artist-desk", "artist-easel", "artist-lamp", "artist-lounge-chair", "artist-monstera", "artist-pottery-wheel", "artist-press", "artist-rug", "artist-sculpture", "artist-supply-cart", "cottagecore-armchair", "cottagecore-bed", "cottagecore-bookshelf", "cottagecore-chest", "cottagecore-desk", "cottagecore-fern", "cottagecore-flower-basket", "cottagecore-lamp", "cottagecore-lemon-tree", "cottagecore-rug", "cottagecore-side-table", "cottagecore-stove", "dark-academia-armchair", "dark-academia-bed", "dark-academia-bookcase", "dark-academia-books", "dark-academia-clock", "dark-academia-desk", "dark-academia-fern", "dark-academia-globe", "dark-academia-gramophone", "dark-academia-lamp", "dark-academia-rug", "dark-academia-typewriter", "equestrian-armchair", "equestrian-bed", "equestrian-bookshelf", "equestrian-chest", "equestrian-desk", "equestrian-fence", "equestrian-hay", "equestrian-lamp", "equestrian-plant", "equestrian-rug", "equestrian-tack-rack", "equestrian-trophy-cabinet", "explorer-armchair", "explorer-cot", "explorer-crates", "explorer-desk", "explorer-fern", "explorer-gear-rack", "explorer-hammock", "explorer-lamp", "explorer-rug", "explorer-specimen-case", "explorer-stove", "explorer-telescope", "gamer-arcade", "gamer-beanbag", "gamer-bed", "gamer-chair", "gamer-desk", "gamer-lamp", "gamer-pinball", "gamer-plant", "gamer-rug", "gamer-sofa", "gamer-tv", "gamer-vending", "goth-bed", "goth-bookcase", "goth-chaise", "goth-chest", "goth-desk", "goth-lamp", "goth-mirror", "goth-piano", "goth-raven", "goth-rose", "goth-rug", "goth-table", "hacker-bed", "hacker-chair", "hacker-cyber-plant", "hacker-desk", "hacker-drone", "hacker-fridge", "hacker-holo-table", "hacker-lamp", "hacker-rug", "hacker-server-rack", "hacker-sofa", "hacker-workbench", "kawaii-armchair", "kawaii-bed", "kawaii-cat-tree", "kawaii-desk", "kawaii-lamp", "kawaii-plant", "kawaii-plush-shelf", "kawaii-rug", "kawaii-sofa", "kawaii-tea-table", "kawaii-teddy", "kawaii-toy-chest", "light-academia-armchair", "light-academia-bed", "light-academia-bookshelf", "light-academia-bust", "light-academia-citrus-tree", "light-academia-desk", "light-academia-drafting", "light-academia-lamp", "light-academia-piano", "light-academia-rug", "light-academia-sofa", "light-academia-tea-cart", "minimalist-bed", "minimalist-bonsai", "minimalist-bookshelf", "minimalist-coffee-table", "minimalist-desk", "minimalist-drafting", "minimalist-fig", "minimalist-lamp", "minimalist-lounge-chair", "minimalist-rug", "minimalist-sideboard", "minimalist-sofa", "punk-amplifier", "punk-bed", "punk-cactus", "punk-desk", "punk-drums", "punk-guitar", "punk-jukebox", "punk-microphone", "punk-record-crate", "punk-rug", "punk-sofa", "punk-synth", "regency-bed", "regency-bookcase", "regency-chaise", "regency-desk", "regency-harp", "regency-lamp", "regency-mirror", "regency-orange-tree", "regency-piano", "regency-rug", "regency-sofa", "regency-tea-table", "skater-beanbag", "skater-bed", "skater-boombox", "skater-clothes-rack", "skater-couch", "skater-desk", "skater-lamp", "skater-ramp", "skater-repair-bench", "skater-rug", "skater-snake-plant", "skater-sneaker-shelf", "solarpunk-battery", "solarpunk-bed", "solarpunk-desk", "solarpunk-hydro-shelf", "solarpunk-lamp", "solarpunk-lounge-chair", "solarpunk-planter", "solarpunk-robot", "solarpunk-rug", "solarpunk-seed-cabinet", "solarpunk-telescope", "solarpunk-tree", "surfer-armchair", "surfer-basket", "surfer-bed", "surfer-board-rack", "surfer-coffee-table", "surfer-desk", "surfer-fish-tank", "surfer-hammock", "surfer-lamp", "surfer-palm", "surfer-rug", "surfer-sofa", "varsity-ball-rack", "varsity-bed", "varsity-desk", "varsity-dumbbells", "varsity-hoop", "varsity-lamp", "varsity-plant", "varsity-rug", "varsity-team-bench", "varsity-treadmill", "varsity-trophy-cabinet", "varsity-weight-bench", "vintage-armchair", "vintage-bed", "vintage-desk", "vintage-jukebox", "vintage-lamp", "vintage-pinball", "vintage-plant", "vintage-projector", "vintage-record-player", "vintage-rug", "vintage-sofa", "vintage-tv", "witchcore-armchair", "witchcore-bed", "witchcore-broom", "witchcore-cabinet", "witchcore-cauldron", "witchcore-crystal", "witchcore-desk", "witchcore-lamp", "witchcore-mandrake", "witchcore-potion-shelf", "witchcore-rug", "witchcore-telescope", "y2k-bed", "y2k-boombox", "y2k-chair", "y2k-desk", "y2k-keyboard", "y2k-lamp", "y2k-microphone", "y2k-plant", "y2k-rug", "y2k-sofa", "y2k-trophy-shelf", "y2k-vanity"]);
  function pieceLevel(data, room, id) {
    let level = 1;
    while (level < 4 && data.ledger[`furniture-level/${room}/${id}/${level + 1}`]) level++;
    return level;
  }
  const canLevel = id => !!furniture[id]?.theme && upgradeArt.has(id);
  function upgradeFurniture(data, room, id, date) {
    if (!placed(data, room).includes(id) || !canLevel(id)) return false;
    const next = pieceLevel(data, room, id) + 1;
    const rule = furnitureUpgrades[next];
    if (!rule || player(data).level < rule.level || balance(data) < rule.price) return false;
    data.ledger[`furniture-level/${room}/${id}/${next}`] = { delta: -rule.price, xp: 0, date, rulesVersion: rules.version };
    return true;
  }
  // Floor positions are (s, t): s runs from the back corner to the right corner, t from the back corner
  // to the left corner. Players can move pieces; until they do, pieces use these starting spots.
  const anchors = { rug: [.5, .5], lamp: [.18, .78], planter: [.8, .16], shelf: [.1, .4] };
  // Starting spots, wall-side first; the middle of the floor stays clear for walking.
  const spots = [[.15, .25], [.25, .15], [.15, .6], [.6, .15], [.15, .85], [.85, .15], [.4, .15], [.15, .4], [.85, .45], [.45, .85],
    [.8, .8], [.3, .3], [.65, .3], [.3, .65], [.85, .7], [.7, .85]];
  const onFloor = value => Number.isFinite(value) && value >= 0 && value <= 1;
  // A saved spot is [s, t] or [s, t, 1], where 1 means the player flipped the piece.
  const validSpot = spot => Array.isArray(spot) && (spot.length === 2 || (spot.length === 3 && (spot[2] === 0 || spot[2] === 1))) &&
    onFloor(spot[0]) && onFloor(spot[1]);
  // Which way each sprite was drawn. Beds and desks have their back to the left wall (they face right);
  // most other pieces face left with their back to the right wall. Round things look the same either way.
  const facesRight = /bed|\bcot\b|desk|drafting|press|workbench|pottery/;
  const facesAny = /lamp|candelabra|fern|plant|tree|palm|monstera|mandrake|rose|cactus|bonsai|fig|globe|crystal|bust|sculpture|books|crates|hay|basket|teddy|broom/;
  function facing(id) {
    const piece = furniture[id];
    if (!piece?.theme || piece.floor) return "any";
    const text = `${id.slice(piece.theme.length + 1)} ${piece.label.toLowerCase()}`;
    return facesRight.test(text) ? "R" : facesAny.test(text) ? "any" : "L";
  }
  // Pieces turn to face out of the room from the nearer back wall; the player can flip them either way.
  function flipped(id, s, t, manual) {
    const native = facing(id);
    const auto = native !== "any" && native !== (s < t ? "R" : "L");
    return auto !== !!manual;
  }
  function roomFurniture(data, room) {
    const { n, pieces } = placements(data, room);
    return pieces.map(({ id, cell }) => {
      const [s, t] = center(n, cell);
      const manual = data.layout?.[room]?.[id]?.[2] === 1;
      return [id, { ...furniture[id], s, t, cell, grid: n, flip: flipped(id, s, t, manual), manual, level: pieceLevel(data, room, id),
        starter: !!data.ledger[`furniture/${room}/${id}`]?.starter }];
    });
  }
  // Turns a piece to face the other way (and back again).
  function flipFurniture(data, room, id) {
    const entry = roomFurniture(data, room).find(([piece]) => piece === id);
    if (!entry) return false;
    const [, piece] = entry;
    const spot = [Math.round(piece.s * 1000) / 1000, Math.round(piece.t * 1000) / 1000];
    ((data.layout ||= {})[room] ||= {})[id] = piece.manual ? spot : [...spot, 1];
    return true;
  }
  // Moves a piece to the tiles nearest (s, t). Returns false when another piece is in the way.
  function moveFurniture(data, room, id, s, t) {
    if (!placed(data, room).includes(id) || !onFloor(s) || !onFloor(t)) return false;
    const spot = freeCell(data, room, id, s, t);
    if (!spot.ok) return false;
    const manual = data.layout?.[room]?.[id]?.[2] === 1;
    ((data.layout ||= {})[room] ||= {})[id] = [...center(spot.n, spot.cell).map(v => Math.round(v * 1000) / 1000), ...(manual ? [1] : [])];
    return true;
  }
  // Room sharing. A share holds only what is needed to rebuild the room on another device: no names,
  // scores or study history. It is checked strictly when read, since anyone can edit a code.
  const awardKinds = ["first-session", "ten", "unstoppable", "century", "redemption", "campaign", "boss", "perfect", "champion"];
  function shareRoom(data) {
    const chosen = design(data);
    const room = chosen.room;
    const outfit = lookLevel(data, chosen.look);
    const petLv = chosen.pet === "no-pet" ? 1 : petLevel(data, chosen.pet);
    return { v: 1, l: chosen.look, c: chosen.variant, p: chosen.pet, r: room, t: roomTier(data, room), ...(outfit > 1 ? { ll: outfit } : {}), ...(chosen.hair ? { h: chosen.hair } : {}), ...(petLv > 1 ? { pl: petLv } : {}),
      f: roomFurniture(data, room).map(([id, piece]) => {
        const flags = (piece.manual ? 1 : 0) | ((piece.level - 1) << 1);
        return [id, Math.round(piece.s * 100), Math.round(piece.t * 100), ...(flags ? [flags] : [])];
      }),
      a: [...new Set(Object.keys(data.badges).map(id => id.split("/").pop()))].filter(kind => awardKinds.includes(kind)),
      lv: player(data).level };
  }
  function readShare(share) {
    const bad = () => { throw new Error("This room code is not valid."); };
    if (!share || typeof share !== "object" || share.v !== 1) bad();
    const look = item(share.l), pet = item(share.p), room = item(share.r);
    if (look?.slot !== "look" || pet?.slot !== "pet" || room?.slot !== "room" || !variants.includes(share.c)) bad();
    const tier = share.t;
    if (!Number.isInteger(tier) || tier < 1 || tier > maxTier(room)) bad();
    const allowed = furnitureFor(room.id);
    if (!Array.isArray(share.f) || share.f.length > capacity[tier]) bad();
    const seen = new Set();
    const pieces = share.f.map(entry => {
      if (!Array.isArray(entry) || (entry.length !== 3 && !(entry.length === 4 && Number.isInteger(entry[3]) && entry[3] >= 1 && entry[3] <= 7)) ||
        !allowed.includes(entry[0]) || seen.has(entry[0])) bad();
      const [id, s, t, flags = 0] = entry;
      const level = 1 + (flags >> 1);
      if (level > 1 && !canLevel(id)) bad();
      if (![s, t].every(v => Number.isInteger(v) && v >= 0 && v <= 100)) bad();
      seen.add(id);
      const n = gridSize[tier] || gridSize[1];
      const cell = cellAt(n, footprint(id), s / 100, t / 100);
      const [cs, ct] = center(n, cell);
      return [id, { ...furniture[id], s: cs, t: ct, cell, grid: n, flip: flipped(id, cs, ct, (flags & 1) === 1), level }];
    });
    if (!Array.isArray(share.a) || share.a.some(kind => !awardKinds.includes(kind)) || new Set(share.a).size !== share.a.length) bad();
    if (!Number.isInteger(share.lv) || share.lv < 1 || share.lv > 999) bad();
    if (share.ll !== undefined && (!Number.isInteger(share.ll) || share.ll < 2 || share.ll > 4 || !outfitArt.has(look.id))) bad();
    if (share.h !== undefined && !hairStyles.some(style => style.id === share.h)) bad();
    if (share.pl !== undefined && (!Number.isInteger(share.pl) || share.pl < 2 || share.pl > 4 || !petArt.has(pet.id))) bad();
    return { look, variant: share.c, pet, room, tier, pieces, awards: share.a, level: share.lv, outfit: share.ll || 1, petLevel: share.pl || 1, hair: share.h || "own" };
  }

  // World exploration. Progress lives in data.world: places visited, people talked to, items collected.
  // Picking up a collectible for the first time pays a small reward.
  const worldKinds = ["visited", "talked", "collected"];
  const collectReward = { credits: 5, xp: 10 };
  function worldOpen(data, unlock, guideId) {
    if (!unlock) return true;
    if (unlock.level) return player(data).level >= unlock.level;
    if (unlock.badge) return !!data.badges[unlock.badge];
    if (Number.isInteger(unlock.chapter)) return !!data.modules[guideId]?.chapters?.[unlock.chapter];
    return false;
  }
  function worldMark(data, kind, id, date) {
    if (!worldKinds.includes(kind) || typeof id !== "string" || !/^[a-z0-9-]{1,60}$/.test(id)) return false;
    const world = data.world ||= { visited: {}, talked: {}, collected: {} };
    const book = world[kind] ||= {};
    if (book[id]) return false;
    book[id] = date;
    if (kind === "collected") {
      data.ledger["world/collect/" + id] = { delta: collectReward.credits, xp: collectReward.xp, date, rulesVersion: rules.version };
    }
    return true;
  }

  // Room upgrades: tier 2 and tier 3 cost credits and need a minimum level.
  const tierRules = { 2: { price: 60, level: 3 }, 3: { price: 120, level: 7 }, 4: { price: 200, level: 12 } };
  // The fourth, largest room size opens per theme once its art exists.
  const fourthTierArt = new Set(["artist", "cottagecore", "dark-academia", "equestrian", "explorer", "gamer", "goth", "hacker", "kawaii", "light-academia", "minimalist", "punk", "regency", "skater", "solarpunk", "surfer", "varsity", "vintage", "witchcore", "y2k"]);
  const maxTier = entry => Math.min(entry?.tiers?.length || 1, entry?.theme && !fourthTierArt.has(entry.theme) ? 3 : 4);
  function roomTier(data, room) {
    let tier = 1;
    while (tier < maxTier(item(room)) && data.ledger[`room-tier/${room}/${tier + 1}`]) tier++;
    return tier;
  }
  function upgradeRoom(data, room, date) {
    const entry = item(room);
    if (entry?.slot !== "room" || !data.owned.includes(room)) return false;
    const next = roomTier(data, room) + 1;
    const rule = tierRules[next];
    if (!rule || next > maxTier(entry) || player(data).level < rule.level || balance(data) < rule.price) return false;
    data.ledger[`room-tier/${room}/${next}`] = { delta: -rule.price, xp: 0, date, rulesVersion: rules.version };
    return true;
  }
  const dayKey = (date = new Date()) => {
    const d = new Date(date);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  };
  // Each level needs 40 XP more than the one before: 100, 140, 180, ...
  const levelStart = level => 100 * (level - 1) + 20 * (level - 1) * (level - 2);
  function levelFor(xp) {
    let level = 1;
    while (levelStart(level + 1) <= xp) level++;
    return level;
  }
  const xpOf = data => Object.values(data.ledger).reduce((sum, event) => sum + (event.xp ?? Math.max(0, event.delta) * 5), 0);
  function player(data) {
    const xp = xpOf(data);
    const level = levelFor(xp);
    const stats = Object.values(data.modules).flatMap(m => Object.values(m.stats));
    const days = new Set(Object.values(data.modules).flatMap(m => Object.values(m.sessions)
      .filter(s => s.result).map(s => dayKey(s.result.date))));
    const date = new Date();
    if (!days.has(dayKey(date))) date.setDate(date.getDate() - 1);
    let streak = 0;
    while (days.has(dayKey(date))) { streak++; date.setDate(date.getDate() - 1); }
    return { xp, level, into: xp - levelStart(level), needed: levelStart(level + 1) - levelStart(level),
      title: level >= 10 ? "Scholar" : level >= 4 ? "Knowledge Explorer" : "Apprentice",
      answered: stats.reduce((sum, s) => sum + s.seen, 0), correct: stats.reduce((sum, s) => sum + s.right, 0), streak };
  }

  function purchasePower(data, id, date) {
    if (!Object.hasOwn(powerups, id) || balance(data) < powerups[id].price) return false;
    const inventory = data.powerups ||= {};
    inventory[id] = (inventory[id] || 0) + 1;
    data.ledger["power/" + Object.keys(data.ledger).length] = { delta: -powerups[id].price, xp: 0, date };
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
    const levelBefore = levelFor(xpOf(data));
    const today = dayKey(date);
    const firstToday = !Object.values(data.modules).some(m => Object.values(m.sessions)
      .some(s => s.result && dayKey(s.result.date) === today));
    let correct = 0, assisted = 0, points = 0, xp = 0, sessionCredits = 0, sessionXp = 0;
    const bonuses = [];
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
      if (!ok) { sessionXp += rules.effort.xp; return; }
      if (helped) { sessionXp += rules.assisted.xp; return; }
      if (redeemed) s.redeemed = true;
      const bonus = redeemed ? rules.redemption : { credits: 0, xp: 0 };
      const id = JSON.stringify([moduleId, "mastery", key]);
      if (!s.mastered && !data.ledger[id]) {
        s.mastered = true;
        s.rewardDay = today;
        const difficulty = q.difficulty === "advanced" ? 2 : q.difficulty === "intermediate" ? 1 : 0;
        const delta = rules.mastery.credits + difficulty + bonus.credits;
        const earned = rules.mastery.xp + difficulty * 5 + bonus.xp;
        data.ledger[id] = { delta, xp: earned, moduleId, conceptId: key, sessionId: session.id, date, rulesVersion: rules.version };
        points += delta;
        xp += earned;
        return;
      }
      s.mastered = true;
      sessionXp += rules.review.xp + bonus.xp;
      sessionCredits += bonus.credits;
      if (s.rewardDay !== today) {
        s.rewardDay = today;
        sessionCredits += rules.review.credits;
      }
    });
    const award = (label, reward) => {
      sessionCredits += reward.credits || 0;
      sessionXp += reward.xp;
      bonuses.push({ label, credits: reward.credits || 0, xp: reward.xp });
    };
    award("Session complete", rules.session);
    if (firstToday) award("First session today", rules.daily);
    const passed = correct / session.questions.length >= rules.pass;
    if (session.mode === "quest" && !module.quests?.[session.day]) {
      (module.quests ||= {})[session.day] = true;
      award("Daily Quest", rules.quest);
    }
    if (session.mode === "chapter" && assisted === 0 && passed) {
      const chapters = module.chapters ||= {};
      if (!chapters[session.chapter]) award("Checkpoint cleared", rules.chapter);
      chapters[session.chapter] ||= date;
    }
    if (session.mode === "boss" && passed && !module.boss) {
      module.boss = date;
      award("Boss defeated", rules.boss);
    }
    data.ledger["session/" + session.id] = { delta: sessionCredits, xp: sessionXp, moduleId, sessionId: session.id, date, rulesVersion: rules.version };
    points += sessionCredits;
    xp += sessionXp;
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
    unlock(moduleId + "/campaign", "Campaign Graduate", Object.keys(module.chapters || {}).length >= session.chapterCount);
    unlock(moduleId + "/boss", "Boss Slayer", !!module.boss);
    if (session.conceptCount) unlock(moduleId + "/champion", "Subject Champion",
      Object.values(module.stats).filter(s => s.mastered).length >= session.conceptCount);
    const size = session.questions.length;
    session.result = { date, size, correct, score: Math.round(correct / size * 100), mode: session.mode, assisted,
      points, xp, levelBefore, levelAfter: levelFor(xpOf(data)), bonuses, badges };
    module.history = [...module.history, session.result].slice(-25);
    delete module.active[session.key];
    return session.result;
  }

  function buy(data, id, date) {
    const entry = item(id);
    if (!entry || entry.badge && !data.badges[entry.badge] || entry.level && player(data).level < entry.level) return false;
    if (!data.owned.includes(id)) {
      if (balance(data) < entry.price) return false;
      if (entry.price) data.ledger["item/" + id] = { delta: -entry.price, xp: 0, date, rulesVersion: rules.version };
      data.owned.push(id);
    }
    data.design = { ...design(data), [entry.slot]: id };
    if (entry.slot === "look") data.equipped = id;
    if (entry.slot === "room") giveStarters(data, id, date);
    return true;
  }

  function validateBackup(data) {
    if (data && typeof data === "object" && (data.version === 1 || data.version === 2)) {
      try { data = upgrade(structuredClone(data)); } catch { throw new Error("This is not a valid Study Hub backup."); }
    }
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
    if (!record(data) || data.version !== 3 || !values(data.modules, module) ||
        !values(data.ledger, e => record(e) && Number.isSafeInteger(e.delta) && (e.xp === undefined || integer(e.xp))) || !integer(balance(data)) ||
        !values(data.badges, b => record(b) && typeof b.label === "string") ||
        !strings(data.owned) || !data.owned.every(known) || !data.owned.includes(defaults.look) ||
        !data.owned.includes(data.equipped) || item(data.equipped).slot !== "look" || data.powerups !== undefined &&
        (!record(data.powerups) || Object.entries(data.powerups).some(([id, count]) =>
          !Object.hasOwn(powerups, id) || !integer(count)))) throw new Error("This is not a valid Study Hub backup.");
    if (data.design !== undefined && (!record(data.design) || Object.entries(data.design).some(([slot, id]) => {
      if (slot === "variant") return !variants.includes(id) && !Object.hasOwn(legacyVariants, id);
      if (slot === "hair") return id !== "own" && !hairStyles.some(style => style.id === id);
      const entry = item(id);
      return !entry || entry.slot !== slot || (slot === "look" && id !== data.equipped) ||
        ((entry.price > 0 || entry.level || entry.badge) && !data.owned.includes(id));
    }))) throw new Error("This backup contains an invalid avatar or room.");
    if (data.layout !== undefined && (!record(data.layout) || Object.entries(data.layout).some(([room, pieces]) =>
      item(room)?.slot !== "room" || !record(pieces) || Object.entries(pieces).some(([id, spot]) =>
        !Object.hasOwn(furniture, id) || !validSpot(spot))))) {
      throw new Error("This is not a valid Study Hub backup.");
    }
    if (data.world !== undefined && (!record(data.world) || Object.entries(data.world).some(([kind, book]) =>
      !worldKinds.includes(kind) || !record(book) || Object.keys(book).length > 500 ||
      Object.entries(book).some(([id, date]) => !/^[a-z0-9-]{1,60}$/.test(id) || typeof date !== "string" || Number.isNaN(Date.parse(date)))))) {
      throw new Error("This is not a valid Study Hub backup.");
    }
    return { version: 3, modules: data.modules, ledger: data.ledger, owned: data.owned, equipped: data.equipped,
      badges: data.badges, ...(data.design ? { design: data.design } : {}),
      ...(data.powerups ? { powerups: data.powerups } : {}), ...(data.layout ? { layout: data.layout } : {}),
      ...(data.world ? { world: data.world } : {}) };
  }

  // Every art file path is built here, so the folder layout lives in one place:
  //   art/characters/<style>/<n>[-<level>].png          front, own hair (body/, back/, poses/<n>[-<level>]-<pose>.png)
  //   art/hair/<id>.png, art/hair/back/<id>.png
  //   art/furniture/<theme>/<piece>[-<level>].png      (furniture/classic/ for the four original pieces)
  //   art/rooms/<theme>/<tier>.png, art/rooms/supreme-court.png
  //   art/pets/<pet>[-<level>].png, art/awards/<id>.png, art/awards/shelves/<theme>.png, art/icons/<id>.png
  const levelPart = level => level > 1 ? "-" + level : "";
  const art = {
    // part: "" (front), "body" (hairless front), "back" (hairless back) or a pose name ("study", "sleep", ...)
    character: (look, variant, level = 1, part = "") => {
      const name = `${variant}${levelPart(level)}`;
      if (!part) return `art/characters/${look}/${name}.png`;
      if (part === "body" || part === "back") return `art/characters/${look}/${part}/${name}.png`;
      return `art/characters/${look}/poses/${name}-${part}.png`;
    },
    hair: (id, back = false) => `art/hair/${back ? "back/" : ""}${id}.png`,
    furniture: (id, level = 1) => {
      const theme = furniture[id]?.theme;
      return theme ? `art/furniture/${theme}/${id.slice(theme.length + 1)}${levelPart(level)}.png` : `art/furniture/classic/${id}${levelPart(level)}.png`;
    },
    room: (theme, tier = 1) => theme === "supreme-court" ? "art/rooms/supreme-court.png" : `art/rooms/${theme || "cottagecore"}/${tier}.png`,
    pet: (id, level = 1) => `art/pets/${id}${levelPart(level)}.png`,
    award: id => `art/awards/${id}.png`,
    shelf: theme => `art/awards/shelves/${theme || "cottagecore"}.png`,
    icon: id => `art/icons/${id}.png`
  };

  return { art, worldOpen, worldMark, collectReward, shareRoom, readShare, awardKinds, fresh, upgrade, emptyModule, select, concept, migrate, assist, complete, buy, balance, cosmetics, item, design, variants, setVariant, furniture,
    furnish, furnitureFor, testCodeHash, testProfile, poses, poseArt, wildCards, backArt, hairStyles, layeredLooks, setHair, petUpgrades, petArt, petLevel, upgradePet, outfitUpgrades, outfitArt, lookLevel, upgradeOutfit, startersFor, starterRole, pieceLevel, upgradeFurniture, furnitureUpgrades, canLevel, upgradeArt, fourthTierArt, maxTier, roomFurniture, moveFurniture, flipFurniture, facing, flippedAt: flipped, freeCell, footprint, gridFor, gridSize, capacity, roomTier, upgradeRoom, tierRules, rules, validateBackup, powerups, purchasePower, usePower, player, levelStart, levelFor, dayKey, modes };
})();
if (typeof module !== "undefined") module.exports = Progression;
