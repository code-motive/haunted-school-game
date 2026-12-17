# Haunted School intro: brief

- **Kind:** a short story film, the game's intro (made with the anidoodle skill).
- **Style:** pixel art (the user's choice): a 240 x 135 grid, 16 colours, dither for half tints, motion in 3-frame cels.
- **Shape:** 16:9, 1920 x 1080, to match the TV game (Claude's choice).
- **Length:** 12 s, 6 bars at 120 bpm (Claude's choice: "short").
- **Sound:** spooky chiptune (the user's choice): A dorian, a clock-tick hat, four bell bongs, a chromatic climb, the title hit.
- **Title:** HAUNTED SCHOOL (the user's choice).
- **Idea:** a dark school strikes midnight, its windows light up, a ghost swoops at you, and the title's two O's open as the ghost's eyes.

Files: `haunted-school-intro.mp4` (video with sound) and `haunted-school-intro.html` (a self-contained offline player).
Source: `src/canvas-core/hauntedIntro.ts` (picture) and `src/canvas-core/hauntedIntroScore.ts` (score).

Rebuild: `npm install`, then `node tools/render.mjs hauntedIntro` (MP4) and `node tools/emit.mjs hauntedIntro --out out/hauntedIntro.html`.
