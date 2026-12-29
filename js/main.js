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

function drawLightBeam(topX, topWidth, bottomX, bottomWidth) {
  const beam = context.createLinearGradient(topX, 0, bottomX, 460);
  beam.addColorStop(0, "rgba(110, 255, 230, 0.13)");
  beam.addColorStop(1, "rgba(71, 199, 222, 0)");

  context.fillStyle = beam;
  context.beginPath();
  context.moveTo(topX - topWidth / 2, 0);
  context.lineTo(topX + topWidth / 2, 0);
  context.lineTo(bottomX + bottomWidth / 2, 460);
  context.lineTo(bottomX - bottomWidth / 2, 460);
  context.closePath();
  context.fill();
}

function drawBranchCoral(x, baseY, scale, color, glow) {
  const branches = [
    [0, 0, -5, -24, -23, -38],
    [-5, -24, -11, -42, -15, -59],
    [-13, -47, -28, -55, -34, -71],
    [-6, -29, 10, -44, 13, -61],
    [11, -43, 26, -51, 30, -67],
    [0, 0, 4, -26, 22, -42],
    [11, -30, 21, -42, 19, -56],
    [1, -8, -15, -17, -23, -29],
  ];

  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.strokeStyle = color;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = 8;
  context.shadowColor = glow;
  context.shadowBlur = 20;

  for (const [startX, startY, controlX, controlY, endX, endY] of branches) {
    context.beginPath();
    context.moveTo(startX, startY);
    context.quadraticCurveTo(controlX, controlY, endX, endY);
    context.stroke();
  }

  context.restore();
}

function drawTubeCoral(x, baseY, scale, color, glow) {
  const tubes = [
    [-28, 54, 13],
    [-9, 76, 15],
    [13, 61, 14],
    [32, 43, 12],
    [0, 42, 12],
  ];

  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.strokeStyle = color;
  context.lineCap = "round";
  context.lineWidth = 10;
  context.shadowColor = glow;
  context.shadowBlur = 18;

  for (const [offsetX, height, width] of tubes) {
    const topY = -height;
    context.beginPath();
    context.moveTo(offsetX, -2);
    context.lineTo(offsetX, topY);
    context.stroke();

    context.fillStyle = "#b5fff0";
    context.beginPath();
    context.ellipse(offsetX, topY, width * 0.32, 3.2, 0, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawFanCoral(x, baseY, scale, color, glow) {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.strokeStyle = color;
  context.lineWidth = 2.5;
  context.lineCap = "round";
  context.shadowColor = glow;
  context.shadowBlur = 16;

  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(-64, -57);
  context.quadraticCurveTo(-3, -166, 68, -55);
  context.closePath();
  context.stroke();

  for (let index = 0; index <= 10; index += 1) {
    const position = index / 10;
    const endX = -64 + position * 132;
    const endY = -57 - Math.sin(position * Math.PI) * 37;

    context.beginPath();
    context.moveTo(0, 0);
    context.quadraticCurveTo(endX * 0.32, -86, endX, endY);
    context.stroke();
  }

  context.restore();
}

function drawSeaPlant(x, baseY, scale, color, glow, lean) {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.strokeStyle = color;
  context.lineCap = "round";
  context.lineWidth = 7;
  context.shadowColor = glow;
  context.shadowBlur = 15;

  for (let index = 0; index < 3; index += 1) {
    const offset = (index - 1) * 12;
    context.beginPath();
    context.moveTo(offset, 0);
    context.bezierCurveTo(
      offset + lean * 0.25,
      -34,
      offset - lean,
      -68 - index * 6,
      offset + lean * (index % 2 === 0 ? 1 : -1),
      -114 + index * 8,
    );
    context.stroke();
  }

  context.restore();
}

function drawSeafloor() {
  const floor = context.createLinearGradient(0, 422, 0, LOGICAL_HEIGHT);
  floor.addColorStop(0, "#123a45");
  floor.addColorStop(1, "#071923");

  context.fillStyle = floor;
  context.beginPath();
  context.moveTo(0, 462);
  context.quadraticCurveTo(145, 423, 278, 467);
  context.quadraticCurveTo(435, 505, 570, 458);
  context.quadraticCurveTo(736, 416, 960, 469);
  context.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  context.lineTo(0, LOGICAL_HEIGHT);
  context.closePath();
  context.fill();

  const stones = [
    [70, 484, 74, 30],
    [220, 493, 98, 25],
    [475, 488, 122, 34],
    [740, 488, 110, 30],
    [900, 482, 80, 36],
  ];

  for (const [x, y, width, height] of stones) {
    context.fillStyle = "#17434a";
    context.beginPath();
    context.ellipse(x, y, width / 2, height / 2, 0, Math.PI, Math.PI * 2);
    context.fill();
  }
}

function drawParticles() {
  for (let index = 0; index < 52; index += 1) {
    const x = (index * 173 + 47) % LOGICAL_WIDTH;
    const y = (index * 97 + 31) % 440;
    const radius = index % 7 === 0 ? 2 : 1;
    const alpha = index % 3 === 0 ? 0.6 : 0.28;

    context.fillStyle = `rgba(170, 255, 239, ${alpha})`;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawReef() {
  const water = context.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  water.addColorStop(0, "#06314a");
  water.addColorStop(0.55, "#075064");
  water.addColorStop(1, "#092b3c");
  context.fillStyle = water;
  context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const sunGlow = context.createRadialGradient(473, 25, 8, 473, 25, 430);
  sunGlow.addColorStop(0, "rgba(135, 255, 226, 0.31)");
  sunGlow.addColorStop(1, "rgba(54, 193, 214, 0)");
  context.fillStyle = sunGlow;
  context.fillRect(0, 0, LOGICAL_WIDTH, 460);

  drawLightBeam(333, 42, 270, 180);
  drawLightBeam(477, 34, 485, 210);
  drawLightBeam(595, 22, 690, 145);

  context.fillStyle = "rgba(4, 37, 52, 0.54)";
  context.beginPath();
  context.moveTo(0, 407);
  context.quadraticCurveTo(170, 363, 310, 420);
  context.quadraticCurveTo(465, 452, 636, 411);
  context.quadraticCurveTo(812, 366, 960, 422);
  context.lineTo(960, 492);
  context.lineTo(0, 492);
  context.closePath();
  context.fill();

  drawSeafloor();

  drawSeaPlant(70, 474, 1.15, "#28b7a7", "#52ffdb", 28);
  drawBranchCoral(185, 476, 1.1, "#ff6d9d", "#ff4fcb");
  drawFanCoral(317, 474, 0.88, "#54e2ce", "#30fff2");
  drawTubeCoral(432, 474, 0.78, "#ffbd69", "#ffab42");
  drawSeaPlant(535, 474, 0.92, "#32b9a2", "#2fffd1", -26);
  drawBranchCoral(704, 477, 1.3, "#a783ff", "#9164ff");
  drawTubeCoral(824, 474, 0.95, "#ff758d", "#ff3d8e");
  drawFanCoral(929, 478, 0.8, "#4ce0d4", "#28ffe8");
  drawSeaPlant(16, 482, 0.78, "#49d8af", "#35f7bc", -28);

  const bubbles = [
    [108, 347, 5],
    [137, 302, 3],
    [286, 355, 4],
    [370, 273, 3],
    [551, 338, 5],
    [616, 299, 3],
    [769, 329, 4],
    [885, 279, 5],
    [853, 371, 2],
  ];

  context.save();
  context.strokeStyle = "rgba(147, 255, 238, 0.65)";
  context.lineWidth = 1.5;
  context.shadowColor = "#48ffe7";
  context.shadowBlur = 8;

  for (const [x, y, radius] of bubbles) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = "rgba(190, 255, 245, 0.18)";
    context.beginPath();
    context.arc(x - radius * 0.32, y - radius * 0.32, radius * 0.24, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
  drawParticles();
}

drawReef();
