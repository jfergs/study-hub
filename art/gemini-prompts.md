# Gemini prompts for rooms, furniture and awards

Generate each image in one Gemini chat per theme so the style stays consistent. After the first room, start each prompt with "Same art style and same isometric angle as the previous image."

Every image: plain flat solid white background, no text, no labels, no people or animals, no drop shadows on the background, high resolution, square.

## Room shells (three per theme)

Tier 1:

> Isometric pixel-art game asset in a cozy 16/32-bit RPG style with clean dark outlines. A single empty {THEME} study room shown as a cutaway diorama: two back walls meeting in the middle (a left wall and a right wall) and the floor, seen from a standard 2:1 isometric angle, centered and filling the frame. The floor must be completely empty: no furniture, rugs, plants, boxes or objects on the floor. Decorate only the walls ({WALL DETAILS}). Keep the middle of the left wall blank for a shelf. Small cozy room, floor about 6 by 6 tiles. Plain flat solid white background, no text, no characters.

Tier 2: the same prompt with "a larger version of the same room, floor about 9 by 9 tiles, richer wall details".
Tier 3: the same prompt with "a grand version of the same room, floor about 12 by 12 tiles, grandest wall details".

## Furniture set (one per theme)

> Same art style and isometric angle. A sprite sheet of 12 separate {THEME} furniture pieces, each drawn standing on its own and facing the same isometric direction, evenly spaced in a 4 by 3 grid with clear space around each piece, plain flat solid white background, no shadows, no text: {PIECES}.

## Award shelf and awards (once)

> Isometric pixel-art wooden award display shelf mounted on a left-hand wall, facing toward the viewer and the right, three empty shelves, warm wood, clean dark outlines, plain flat solid white background, no text, nothing on the shelves.

> A sprite sheet of 9 small pixel-art awards evenly spaced in a 3 by 3 grid on a plain flat solid white background, no text: a bronze star medal, a gold medal with a blue ribbon, a lightning-bolt trophy, a brain-shaped golden trophy, a phoenix feather badge, a rolled diploma with a red ribbon, a sword-and-shield trophy, a golden 100-percent plaque, a golden crown trophy.
