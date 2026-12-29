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
motor readings, calibration progress, and reserved level 2 tide fields. Level 1
targets 7.2 V / 4.8 V, and Level 2 targets 4 V / 8 V, with a ±0.25 V tolerance.
Keep both readings within tolerance for three seconds to complete a level;
progress resets if either reading drifts out of range. Both motor indicators
activate and their rotors spin when calibration completes. Move the wiper by
dragging it or focusing the circuit and using Left/Right or A/D; hold Shift for
larger keyboard steps. The 12 V supply is divided live between the motors.
A single animation loop updates and renders the scene, with menu, playing,
paused, level-complete, and win states centralized in the game state.
