# Art layout

Every path is built by `Progression.art` in `progression.js`; change the layout there and nowhere else.
`progression.test.js` fails if a file on disk is one the app cannot reach, or if expected art is missing.

```
art/
  characters/<style>/          one folder per style (20), three characters each
    1.png 2.png 3.png          front, with the character's own hair (outfit level 1)
    1-2.png … 3-4.png          the same at outfit levels 2-4
    body/                      hairless fronts (1.png … 3-4.png) for swapped hairstyles
    back/                      hairless back views (1.png … 3-4.png), shown walking away
    poses/                     hairless activity poses: <n>[-<level>]-<pose>.png
                               pose = study, read, cook, sleep (lying, head on the left), wild
  hair/<style>-<n>.png         the 60 hairstyles (hats included), front
  hair/back/<style>-<n>.png    the same from behind
  layers.json                  head anchors [center x, top y, head width] for every body and hairstyle,
                               keyed by name (e.g. "goth-1-2-body-sleep", "goth-1-back")
  furniture/<theme>/<piece>.png        the 12-piece set per theme; <piece>-2.png … -4.png are upgrades
  furniture/classic/                   the four original pieces (lamp, planter, rug, shelf)
  rooms/<theme>/1.png … 4.png          room sizes; rooms/supreme-court.png is the Subject Champion room
  pets/<pet>.png, <pet>-2.png … -4.png
  awards/<award>.png, awards/shelves/<theme>.png
  icons/
```

Character numbers follow the original sheets (developer note, not shown to students): 1 is the feminine
version, 2 the masculine version, 3 the alt version.

The service worker downloads the everyday art at install (level 1, bodies, hair, rooms 1-3). Upgrades,
back views, poses and the fourth room size are saved the first time they are shown (`finalize.py` builds
the list).

Source sheets and the scripts that cut them live outside the repo, in `~/dev/study-hub-art/`.
