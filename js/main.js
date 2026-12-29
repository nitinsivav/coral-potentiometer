const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

const canvas = document.querySelector("#game-canvas");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("The game canvas was not found.");
}

canvas.width = LOGICAL_WIDTH;
canvas.height = LOGICAL_HEIGHT;

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("A 2D canvas context could not be created.");
}

context.fillStyle = "#182630";
context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
