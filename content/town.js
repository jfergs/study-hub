/* Districts of the outside world: each has a ground scene and a kit of house parts for generated neighbors.
   Shell geometry is in the shell PNG's own pixels: origin is the back ground corner, unit is pixels per house unit
   (x runs toward the right wall, y toward the left wall, z up). Doors and windows are drawn flat and are slanted
   onto the walls in code; windows are [face (l = front-left wall, r = front-right wall), center along the wall, bottom height]. */
window.STUDY_TOWN = {
  // Town Square has civic buildings (place.buildings in content/world.js) and no neighbor lots.
  square: { name: "Town Square", styles: [], exteriors: [], looks: [] },
  harbor: {
    name: "Seabright Harbor",
    kit: "art/town/harbor/",
    styles: ["surfer", "skater", "punk", "artist"],
    // Home styles whose drawn exteriors exist (art/town/homes/<style>-<size>.png); others build from the kit for now.
    exteriors: ["surfer"],
    shells: [
      {"name": "narrow-two-story", "origin": [139.7, 271.8], "unit": 43.2, "W": 4, "D": 3, "H": 5, "gable": 2, "topper": [126.7, 27.7], "windows": [["l", 0.8, 1.0], ["l", 3.2, 1.0], ["r", 1.5, 1.0], ["l", 2.0, 3.4], ["r", 1.5, 3.4]]},
      {"name": "wide-one-story", "origin": [184.1, 118.5], "unit": 43.2, "W": 6, "D": 4, "H": 2.6, "gable": 0, "topper": [188.4, 25.6], "windows": [["l", 0.8, 1.0], ["l", 5.2, 1.0], ["r", 2.0, 1.0]]},
      {"name": "cabin", "origin": [179.2, 140.0], "unit": 43.2, "W": 4, "D": 4, "H": 2.6, "gable": 1.6, "topper": [144.7, 27.6], "windows": [["l", 0.8, 1.0], ["l", 3.2, 1.0], ["r", 2.0, 1.0]]},
      {"name": "three-story-deck", "origin": [177.8, 342.5], "unit": 43.2, "W": 4, "D": 4, "H": 7.6, "gable": 0, "topper": [177.8, 66.0], "windows": [["l", 0.8, 1.0], ["l", 3.2, 1.0], ["r", 2.0, 1.0], ["l", 2.0, 3.4], ["r", 2.0, 3.4], ["l", 2.0, 5.9], ["r", 2.0, 5.9]]},
      {"name": "steep-cottage", "origin": [158.0, 224.2], "unit": 43.2, "W": 4, "D": 3.4, "H": 3, "gable": 3, "topper": [136.4, 27.6], "windows": [["l", 0.8, 1.0], ["l", 3.2, 1.0], ["r", 1.7, 1.0]]},
      {"name": "tower", "origin": [136.5, 351.9], "unit": 43.2, "W": 3, "D": 3, "H": 7, "gable": 0, "topper": [136.5, 2.0], "windows": [["r", 1.5, 1.0], ["l", 1.5, 3.4], ["r", 1.5, 3.4]]}
    ],
    doors: [1, 2, 3, 4, 5, 6], windows: [7, 8, 9, 10, 11, 12], awning: 13, flowers: 14, lantern: 15, ring: 16,
    toppers: [1, 2, 3, 4, 5, 6, 7, 8],
    // Neighbors here lean toward these looks.
    looks: ["surfer", "skater", "punk", "artist", "surfer", "skater"]
  }
};
