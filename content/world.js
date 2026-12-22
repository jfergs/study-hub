/* The explorable world. Places are scenes the player walks around in; doors link places to each other or to
   app screens; townsfolk talk and hand out quests; collectibles each carry a fact for the collection book.
   Floor positions are (s, t) points on the place's floor, as in the study room.
   Unlocks: { chapter: n } (a chapter checkpoint of the first guide cleared), { level: n }, or { badge: "id" }.
   Art is optional: a place without art is drawn with its palette until Gemini art is added. */
window.STUDY_WORLD = {
  start: "town-square",
  // Mini-games a townsperson can start (quest.to "game:<id>"). Passing a round once earns its hidden ribbon item.
  games: {
    "who-decides": {
      title: "Who Decides?",
      intro: "Which level of government is in charge?",
      round: 5, pass: 4, reward: "who-decides-ribbon",
      choices: { federal: "Federal", state: "State", local: "Local", both: "Both federal and state" },
      cards: [
        { text: "Printing money", answer: "federal", why: "The Constitution gives Congress the power to coin money. It’s a delegated power." },
        { text: "Declaring war", answer: "federal", why: "Only Congress can declare war. Defense is a delegated power of the national government." },
        { text: "Making a treaty with another country", answer: "federal", why: "The President makes treaties and the Senate approves them. States can’t make treaties." },
        { text: "Delivering the mail", answer: "federal", why: "The Constitution lets Congress set up post offices, so the Postal Service is federal." },
        { text: "Issuing driver’s licenses", answer: "state", why: "Driving rules and licenses are a reserved power of the states." },
        { text: "Setting the rules for getting married", answer: "state", why: "Marriage licenses come from the states, a reserved power." },
        { text: "Running elections and polling places", answer: "state", why: "States run elections, with help from their counties and towns." },
        { text: "Creating towns, cities and counties", answer: "state", why: "Local governments get their powers from their state." },
        { text: "Fixing a pothole on your street", answer: "local", why: "Town and city streets are taken care of by local government." },
        { text: "Running the town fire department", answer: "local", why: "Fire departments are usually run by towns, cities or counties." },
        { text: "Picking up trash and recycling", answer: "local", why: "Trash pickup is a local service paid for by the town." },
        { text: "Collecting taxes", answer: "both", why: "Both the national and state governments can tax. Shared powers are called concurrent powers." },
        { text: "Having courts to settle disputes", answer: "both", why: "There are federal courts and state courts. Courts are a concurrent power." },
        { text: "Borrowing money", answer: "both", why: "Both the national and state governments can borrow money, a concurrent power." }
      ]
    }
  },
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
          lines: ["Welcome to Civic Town! I’m the mayor, the head of our local government.",
            "Our town council and I take care of local things: parks, trash pickup, the fire station and fixing streets.",
            "The Quest Board has your campaign. Clear chapters and new parts of town open up."] },
        { id: "clerk", name: "Clerk Ada", look: "light-academia", variant: "1", s: .62, t: .3,
          lines: ["I work at Town Hall. People ask me all day who is in charge of what!",
            "In the United States, power is shared between the national (federal) government, the states, and local towns and cities. That sharing is called federalism.",
            "Think you can sort it out? Let’s play Who Decides?"],
          quest: { label: "Play Who Decides?", to: "game:who-decides" } },
        { id: "postmaster", name: "Postmaster Okoro", look: "vintage", variant: "3", s: .78, t: .52,
          lines: ["The Post Office is part of the federal government. The Constitution gives Congress the power to set up post offices.",
            "Powers the Constitution gives to the national government are called delegated powers: printing money, making treaties, running the mail, declaring war."] },
        { id: "capitol-aide", name: "Capitol aide Reyes", look: "varsity", variant: "2", s: .2, t: .42,
          lines: ["I just came from the State Capitol. States have their own governments, with a governor and a legislature.",
            "The Tenth Amendment says powers not given to the national government are reserved to the states or the people.",
            "That’s why states issue driver’s licenses, run elections and set up schools and local governments."] },
        { id: "librarian", name: "Librarian Juniper", look: "vintage", variant: "1", s: .32, t: .58,
          lines: ["Psst! Want a quick challenge? Today’s Daily Quest has five review questions.",
            "Answer them all and you’ll earn credits for the Shop."],
          quest: { label: "Start the Daily Quest", to: "quest" } }
      ],
      items: [
        { id: "who-decides-ribbon", name: "Who Decides? ribbon", icon: "study-guide", s: .5, t: .5, hidden: true,
          fact: "Federalism divides power. Delegated powers belong to the national government, reserved powers to the states (Tenth Amendment), and concurrent powers, like taxing and having courts, are shared by both." },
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
      zoom: 2.2,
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
