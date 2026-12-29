# Potentiometer Calibration

A 2D browser game built with vanilla HTML, CSS, and JavaScript using the HTML5 canvas.

## Run locally

Open `index.html` in a modern web browser. No build step or dependencies are required.

## Project structure

```text
.
├── index.html
├── styles.css
└── js/
    └── main.js
```

The game canvas uses a fixed logical resolution of 960 × 540 and scales to fit
the available page width. The underwater reef is drawn from original Canvas 2D
shapes. The responsive page includes an accessible HUD for level, target split,
motor readings, calibration progress, and Level 2 tide phase and countdown. The
essential calibration status is positioned above the centered game canvas.
Level 1 targets 7.2 V / 4.8 V, with ±0.5 V tolerance and a three-second hold.
Level 2 targets 4 V / 8 V, with ±0.25 V tolerance and a four-second hold.
Moving calcifying barriers appear in Level 2 only; their collision boxes match
their visible rectangles, and a wiper hit resets the hold without changing its
position. Level 2 uses a distinct deeper reef layout and an eight-second ebb/flood
tide cycle. The current direction and time to reversal appear in the HUD; the
barriers and visible current arrows reverse together. Barriers also sweep
vertically across the wiper track near each phase midpoint, leaving predictable
clear intervals long enough to calibrate. Contact resets the hold, so the player
must time calibration around the hazard. Three distinct barrier hits lose Level
2; the HUD shows the hit count. Accessible game windows offer Level 2 after
Level 1, retry/restart after a loss, and a final victory after Level 2. The tide
pauses with the game, and active play automatically pauses when its browser tab
is hidden; the tide resets on retry or restart. Progress also resets if either
reading drifts out of range. Both motor indicators activate and their
rotors spin when calibration completes.
Move the wiper by dragging it or using Left/Right, A/D,
or Home/End; keyboard movement works without focusing a separate control. Hold
Shift for larger steps. The short Level 1 tutorial and game controls appear below
the canvas. Pause/resume and restart controls are also below the canvas; Escape
pauses or resumes play, and Enter/Space activate the focused button. The 12 V
supply is divided live between the motors. A single animation loop updates and
renders the scene, with menu, playing, paused, level-complete, lost, and final-win
states centralized in the game state.
Sound effects and generated ocean ambience are independently toggleable and off
by default. The page also respects reduced-motion preferences for decorative
canvas animation.

## Play-test verification

The following checks were played in a browser against the local page:

- Level 1 calibrated at 60% to 7.20 V / 4.80 V, completed its three-second
  hold, and opened the Level 2 transition.
- Level 2 began at the 4 V / 8 V target; its Ebb/Flood phase reversed on the
  eight-second timer. A barrier contact reset the hold, and a clear interval
  allowed calibration to finish and show final victory.
- Leaving the Level 2 wiper out of range resulted in three barrier hits and
  the loss dialog. Retry reset the hit counter and tide; Restart returned to
  the Level 1 menu.
- Pausing froze the tide countdown. A simulated hidden-tab event paused play
  and required an explicit resume. Mouse dragging adjusted the wiper and
  updated both voltage readings. Both sound toggles changed their accessible
  pressed state and defaulted to off.
- At viewport widths of 320, 375, 390, and 1440 CSS pixels, the page had no
  horizontal overflow and the canvas remained visible.
- No browser runtime errors were reported during these checks.

Source checks: `node --check js/main.js` and `git diff --check`.
