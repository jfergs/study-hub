/* The explorable world. Places are scenes the player walks around in; doors link places to each other or to
   app screens; townsfolk talk and hand out quests; collectibles each carry a fact for the collection book.
   Floor positions are (s, t) points on the place's floor, as in the study room.
   Unlocks: { chapter: n } (a chapter checkpoint of the first guide cleared), { level: n }, or { badge: "id" }.
   Art is optional: a place without art is drawn with its palette until Gemini art is added. */
window.STUDY_WORLD = {
  start: "town-square",
  places: {
    "town-square": {
      name: "Town Square",
      blurb: "The heart of town. Every door leads somewhere to learn.",
      palette: { floor: "#c9a77c", floorDark: "#b38f66", wall: "#e9d6b2", trim: "#8a5a34", roof: "#9e4f32" },
      doors: [
        { id: "home", label: "Your Room", to: "#profile", s: .1, t: .62, sign: "room" },
        { id: "library", label: "Library", to: "#home", s: .1, t: .22, sign: "study" },
        { id: "quest-board", label: "Quest Board", to: "campaign", s: .34, t: .1, sign: "quest" },
        { id: "shop", label: "Shop", to: "#shop", s: .74, t: .1, sign: "shop" },
        { id: "museum", label: "Museum", to: "#museum", s: .3, t: .9, sign: "stats" },
        { id: "to-harbor", label: "Seabright Harbor", to: "place:harbor", s: .62, t: .9, sign: "town" },
        { id: "courthouse", label: "Courthouse Steps", to: "place:courthouse", s: .9, t: .5, sign: "quest",
          unlock: { chapter: 1 }, locked: "Clear Chapter 2 on the Quest Board to open the Courthouse." }
      ],
      people: [
        { id: "mayor", name: "Mayor Pemberton", look: "regency", variant: "2", s: .5, t: .38,
          lines: ["Welcome to Civic Town! Every building here helps you learn something.",
            "The Quest Board has your campaign. Clear chapters and new parts of town open up."] },
        { id: "librarian", name: "Librarian Juniper", look: "vintage", variant: "1", s: .32, t: .58,
          lines: ["Psst! Want a quick challenge? Today’s Daily Quest has five review questions.",
            "Answer them all and you’ll earn credits for the Shop."],
          quest: { label: "Start the Daily Quest", to: "quest" } }
      ],
      items: [
        { id: "constitution-card", name: "Constitution card", icon: "notebook", s: .68, t: .7,
          fact: "The U.S. Constitution was signed on September 17, 1787, in Philadelphia. Its first three words are “We the People.”" }
      ]
    },
    // A district scene: the ground is a drawn diorama (art/town/harbor/ground.png) with its own floor corners,
    // walkable areas ([s0, s1, t0, t1] rectangles) and house lots. Lots go to Harbor home styles (content/town.js)
    // when the player lives here, and to generated neighbors otherwise.
    harbor: {
      name: "Seabright Harbor",
      blurb: "A sunny beach town with a boardwalk and a fishing pier. Some of your neighbors live here.",
      palette: { floor: "#e3c98f", floorDark: "#c9ad73", wall: "#f3e6c4", trim: "#7a5a3a", roof: "#5f7f99" },
      scene: "harbor",
      backdrop: "#a9d8de",
      floor: {back:  [0.5087,  0.0285],  right:  [0.9954,  0.4523],  left:  [0.0134,  0.3765]},
      unit: .045,
      zoom: 3,
      walk: [[.02, .78, .02, .96], [.78, .93, .33, .5]],
      start: { s: .5, t: .46 },
      lots: [
        { id: "lot-a", s: .13, t: .17 }, { id: "lot-b", s: .13, t: .43 }, { id: "lot-c", s: .15, t: .77 },
        { id: "lot-d", s: .53, t: .11 }, { id: "lot-e", s: .5, t: .79 }
      ],
      doors: [
        { id: "harbor-to-square", label: "Town Square", to: "place:town-square", s: .42, t: .36, sign: "town" }
      ],
      people: [],
      items: [
        { id: "harbor-bottle", name: "Message in a bottle", icon: "notebook", s: .9, t: .42,
          fact: "Towns and cities have their own governments, often led by a mayor and a council, that run things like parks, beaches, libraries and fire departments." }
      ]
    },
    courthouse: {
      name: "Courthouse Steps",
      blurb: "Where laws are tested. The judicial branch interprets the law.",
      unlock: { chapter: 1 },
      palette: { floor: "#d9d2c3", floorDark: "#c2b8a3", wall: "#efe8da", trim: "#6e6a62", roof: "#5b6b7a" },
      doors: [
        { id: "back-to-square", label: "Town Square", to: "place:town-square", s: .1, t: .5, sign: "room" }
      ],
      people: [
        { id: "judge", name: "Judge Okafor", look: "minimalist", variant: "3", s: .5, t: .3,
          lines: ["The judicial branch decides whether laws follow the Constitution. That power is called judicial review.",
            "It comes from the 1803 case Marbury v. Madison."] }
      ],
      items: [
        { id: "gavel", name: "Judge’s gavel", icon: "tomes", s: .75, t: .55,
          fact: "Federal judges, including Supreme Court justices, are appointed by the President and confirmed by the Senate." }
      ]
    }
  }
};
