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

const POTENTIOMETER = Object.freeze({
  trackStart: 280,
  trackEnd: 680,
  trackY: 211,
});

const CALCIFYING_BARRIER = Object.freeze({
  width: 30,
  height: 44,
  centerY: 170,
  verticalAmplitude: 120,
  minX: 260,
  maxX: 670,
  phaseDuration: 8,
  movers: [
    { startX: 580, speed: 40, verticalDirection: -1 },
    { startX: 420, speed: 20, verticalDirection: 1 },
  ],
});

const MAX_BARRIER_HITS = 3;

const wiperReadout = document.querySelector("#wiper-readout");
const supplyVoltageOutput = document.querySelector("#hud-supply-voltage");
const levelOutput = document.querySelector("#hud-level");
const targetSplitOutput = document.querySelector("#hud-target-split");
const toleranceOutput = document.querySelector("#hud-tolerance");
const leftVoltageOutput = document.querySelector("#hud-actual-left");
const rightVoltageOutput = document.querySelector("#hud-actual-right");
const leftProgress = document.querySelector("#left-progress");
const rightProgress = document.querySelector("#right-progress");
const leftProgressValue = document.querySelector("#left-progress-value");
const rightProgressValue = document.querySelector("#right-progress-value");
const leftProgressState = document.querySelector("#left-progress-state");
const rightProgressState = document.querySelector("#right-progress-state");
const holdProgress = document.querySelector("#hold-progress");
const holdProgressValue = document.querySelector("#hold-progress-value");
const calibrationInstructions = document.querySelector("#calibration-instructions");
const calibrationFeedback = document.querySelector("#calibration-feedback");
const gameActionButton = document.querySelector("#game-action");
const pauseGameButton = document.querySelector("#pause-game");
const resumeGameButton = document.querySelector("#resume-game");
const restartGameButton = document.querySelector("#restart-game");
const gameDialog = document.querySelector("#game-dialog");
const gameDialogTitle = document.querySelector("#game-dialog-title");
const gameDialogDescription = document.querySelector("#game-dialog-description");
const gameDialogAction = document.querySelector("#game-dialog-action");
const gameDialogRestart = document.querySelector("#game-dialog-restart");
const levelOneTutorial = document.querySelector("#level-one-tutorial");
const levelTwoInstructions = document.querySelector("#level-two-instructions");
const tidePanel = document.querySelector("#tide-status");
const tidePhaseOutput = document.querySelector("#tide-phase");
const tideTimeToReversalOutput = document.querySelector("#tide-time-to-reversal");
const barrierHitsOutput = document.querySelector("#barrier-hits");
const soundEffectsToggle = document.querySelector("#sound-effects-toggle");
const ambientSoundToggle = document.querySelector("#ambient-sound-toggle");
const soundFeedback = document.querySelector("#sound-feedback");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (
  !(wiperReadout instanceof HTMLElement)
  || !(supplyVoltageOutput instanceof HTMLElement)
  || !(levelOutput instanceof HTMLElement)
  || !(targetSplitOutput instanceof HTMLElement)
  || !(toleranceOutput instanceof HTMLElement)
  || !(leftVoltageOutput instanceof HTMLElement)
  || !(rightVoltageOutput instanceof HTMLElement)
  || !(leftProgress instanceof HTMLProgressElement)
  || !(rightProgress instanceof HTMLProgressElement)
  || !(leftProgressValue instanceof HTMLElement)
  || !(rightProgressValue instanceof HTMLElement)
  || !(leftProgressState instanceof HTMLElement)
  || !(rightProgressState instanceof HTMLElement)
  || !(holdProgress instanceof HTMLProgressElement)
  || !(holdProgressValue instanceof HTMLElement)
  || !(calibrationInstructions instanceof HTMLElement)
  || !(calibrationFeedback instanceof HTMLElement)
  || !(gameActionButton instanceof HTMLButtonElement)
  || !(pauseGameButton instanceof HTMLButtonElement)
  || !(resumeGameButton instanceof HTMLButtonElement)
  || !(restartGameButton instanceof HTMLButtonElement)
  || !(gameDialog instanceof HTMLDialogElement)
  || !(gameDialogTitle instanceof HTMLElement)
  || !(gameDialogDescription instanceof HTMLElement)
  || !(gameDialogAction instanceof HTMLButtonElement)
  || !(gameDialogRestart instanceof HTMLButtonElement)
  || !(levelOneTutorial instanceof HTMLElement)
  || !(levelTwoInstructions instanceof HTMLElement)
  || !(tidePanel instanceof HTMLElement)
  || !(tidePhaseOutput instanceof HTMLElement)
  || !(tideTimeToReversalOutput instanceof HTMLElement)
  || !(barrierHitsOutput instanceof HTMLElement)
  || !(soundEffectsToggle instanceof HTMLButtonElement)
  || !(ambientSoundToggle instanceof HTMLButtonElement)
  || !(soundFeedback instanceof HTMLElement)
) {
  throw new Error("One or more calibration controls or readouts were not found.");
}

const GAME_STATES = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "levelComplete",
  LOST: "lost",
  WIN: "win",
});

const CALIBRATION = Object.freeze({
  levels: {
    1: {
      leftTarget: 7.2,
      rightTarget: 4.8,
      tolerance: 0.5,
      holdDuration: 3,
    },
    2: {
      leftTarget: 4,
      rightTarget: 8,
      tolerance: 0.25,
      holdDuration: 4,
    },
  },
});

const gameState = {
  current: GAME_STATES.MENU,
  previous: null,
  level: 1,
  timeInState: 0,
  elapsedPlayTime: 0,
  reefTime: 0,
  wiperPosition: 0.35,
  supplyVoltage: 12,
  calibrationHoldSeconds: 0,
  barrierTime: 0,
  barrierCollision: false,
  barrierHits: 0,
  barrierPositions: CALCIFYING_BARRIER.movers.map(({ startX }) => startX),
  motors: {
    left: false,
    right: false,
  },
};

let audioContext = null;
let soundEffectsEnabled = false;
let oceanAmbienceEnabled = false;
let ambienceNodes = null;

function updateSoundControls() {
  soundEffectsToggle.setAttribute("aria-pressed", String(soundEffectsEnabled));
  ambientSoundToggle.setAttribute("aria-pressed", String(oceanAmbienceEnabled));
  soundEffectsToggle.textContent = `Sound effects: ${soundEffectsEnabled ? "On" : "Off"}`;
  ambientSoundToggle.textContent = `Ocean ambience: ${oceanAmbienceEnabled ? "On" : "Off"}`;

  if (soundEffectsEnabled && oceanAmbienceEnabled) {
    soundFeedback.textContent = "Sound effects and ocean ambience are on.";
  } else if (soundEffectsEnabled) {
    soundFeedback.textContent = "Sound effects are on; ocean ambience is off.";
  } else if (oceanAmbienceEnabled) {
    soundFeedback.textContent = "Ocean ambience is on; sound effects are off.";
  } else {
    soundFeedback.textContent = "Sound is off.";
  }
}

function reportAudioError(error) {
  const detail = error instanceof Error ? error.message : "Unknown audio error.";
  soundFeedback.textContent = `Audio could not start: ${detail}`;
}

function ensureAudioReady() {
  if (!audioContext) {
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) {
      soundFeedback.textContent = "Audio is not supported in this browser.";
      return false;
    }

    try {
      audioContext = new AudioContextConstructor();
    } catch (error) {
      reportAudioError(error);
      return false;
    }
  }

  if (audioContext.state === "closed") {
    soundFeedback.textContent = "Audio is unavailable because its context is closed.";
    return false;
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().then(() => {
      if (oceanAmbienceEnabled) {
        startOceanAmbience();
      }
    }).catch(reportAudioError);
  }

  return true;
}

function startOceanAmbience() {
  if (
    !oceanAmbienceEnabled
    || !audioContext
    || audioContext.state !== "running"
    || ambienceNodes
  ) {
    return;
  }

  const bufferLength = audioContext.sampleRate * 2;
  const noiseBuffer = audioContext.createBuffer(1, bufferLength, audioContext.sampleRate);
  const noiseSamples = noiseBuffer.getChannelData(0);
  for (let index = 0; index < bufferLength; index += 1) {
    noiseSamples[index] = Math.random() * 2 - 1;
  }

  const source = audioContext.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = audioContext.createGain();
  gain.gain.value = 0.008;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);
  source.start();
  ambienceNodes = { source, filter, gain };
}

function stopOceanAmbience() {
  if (!ambienceNodes) {
    return;
  }

  ambienceNodes.source.stop();
  ambienceNodes.source.disconnect();
  ambienceNodes.filter.disconnect();
  ambienceNodes.gain.disconnect();
  ambienceNodes = null;
}

function playGameSound(name) {
  if (!soundEffectsEnabled || !audioContext || audioContext.state !== "running") {
    return;
  }

  const soundNotes = {
    hit: { frequencies: [145], duration: 0.14, waveform: "triangle" },
    complete: { frequencies: [392, 494, 659], duration: 0.17, waveform: "sine" },
    lost: { frequencies: [247, 185, 139], duration: 0.2, waveform: "triangle" },
    victory: { frequencies: [523, 659, 784, 1047], duration: 0.16, waveform: "sine" },
  }[name];

  if (!soundNotes) {
    return;
  }

  soundNotes.frequencies.forEach((frequency, index) => {
    const startTime = audioContext.currentTime + index * 0.12;
    const endTime = startTime + soundNotes.duration;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = soundNotes.waveform;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.035, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  });
}

function getCalibrationRules() {
  const rules = CALIBRATION.levels[gameState.level];
  if (!rules) {
    throw new Error(`No calibration targets configured for level ${gameState.level}.`);
  }

  return rules;
}

function getActualVoltages() {
  return {
    left: gameState.supplyVoltage * gameState.wiperPosition,
    right: gameState.supplyVoltage * (1 - gameState.wiperPosition),
  };
}

function getCalcifyingBarriers() {
  if (gameState.level !== 2) {
    return [];
  }

  const verticalWave = Math.cos(
    Math.PI * gameState.barrierTime / CALCIFYING_BARRIER.phaseDuration,
  );

  return gameState.barrierPositions.map((x, index) => {
    const mover = CALCIFYING_BARRIER.movers[index];
    const centerY = CALCIFYING_BARRIER.centerY
      + mover.verticalDirection * CALCIFYING_BARRIER.verticalAmplitude * verticalWave;

    return {
      x,
      y: centerY - CALCIFYING_BARRIER.height / 2,
      width: CALCIFYING_BARRIER.width,
      height: CALCIFYING_BARRIER.height,
    };
  });
}

function getTideState() {
  const phaseProgress = gameState.barrierTime % CALCIFYING_BARRIER.phaseDuration;
  const phaseNumber = Math.floor(
    gameState.barrierTime / CALCIFYING_BARRIER.phaseDuration,
  );
  const isEbb = phaseNumber % 2 === 0;

  return {
    name: isEbb ? "Ebb" : "Flood",
    direction: isEbb ? -1 : 1,
    secondsUntilReversal: CALCIFYING_BARRIER.phaseDuration - phaseProgress,
  };
}

function updateTideReadouts() {
  const isLevelTwo = gameState.level === 2;
  tidePanel.hidden = !isLevelTwo;

  if (!isLevelTwo) {
    return;
  }

  const tide = getTideState();
  const directionArrow = tide.direction < 0 ? "←" : "→";
  tidePhaseOutput.textContent = `${tide.name} ${directionArrow}`;
  tideTimeToReversalOutput.textContent =
    `${tide.secondsUntilReversal.toFixed(1)} sec`;
  barrierHitsOutput.textContent = `${gameState.barrierHits} / ${MAX_BARRIER_HITS}`;
}

function advanceTideAndBarriers(deltaSeconds) {
  let remainingSeconds = deltaSeconds;

  while (remainingSeconds > 0) {
    const tide = getTideState();
    const stepSeconds = Math.min(remainingSeconds, tide.secondsUntilReversal);

    gameState.barrierPositions = gameState.barrierPositions.map(
      (position, index) => {
        const speed = CALCIFYING_BARRIER.movers[index].speed;
        const nextPosition = position + tide.direction * speed * stepSeconds;

        return Math.max(
          CALCIFYING_BARRIER.minX,
          Math.min(CALCIFYING_BARRIER.maxX, nextPosition),
        );
      },
    );

    gameState.barrierTime += stepSeconds;
    remainingSeconds -= stepSeconds;
  }
}

function isWiperCollidingWithBarrier() {
  const wiperX = POTENTIOMETER.trackStart
    + (POTENTIOMETER.trackEnd - POTENTIOMETER.trackStart) * gameState.wiperPosition;
  const wiperY = 170;
  const wiperRadius = 12;

  return getCalcifyingBarriers().some((barrier) => {
    const closestX = Math.max(barrier.x, Math.min(wiperX, barrier.x + barrier.width));
    const closestY = Math.max(barrier.y, Math.min(wiperY, barrier.y + barrier.height));
    const distanceX = wiperX - closestX;
    const distanceY = wiperY - closestY;

    return distanceX * distanceX + distanceY * distanceY <= wiperRadius * wiperRadius;
  });
}

function getToleranceStatus() {
  const rules = getCalibrationRules();
  const actual = getActualVoltages();

  return {
    left: Math.abs(actual.left - rules.leftTarget) <= rules.tolerance,
    right: Math.abs(actual.right - rules.rightTarget) <= rules.tolerance,
  };
}

function updateVoltageReadouts() {
  const rules = getCalibrationRules();
  const actual = getActualVoltages();
  levelOutput.textContent = String(gameState.level);
  supplyVoltageOutput.textContent = `${gameState.supplyVoltage.toFixed(2)} V`;
  targetSplitOutput.textContent =
    `${rules.leftTarget.toFixed(2)} V / ${rules.rightTarget.toFixed(2)} V`;
  toleranceOutput.textContent = `±${rules.tolerance.toFixed(2)} V`;
  leftVoltageOutput.textContent = `${actual.left.toFixed(2)} V`;
  rightVoltageOutput.textContent = `${actual.right.toFixed(2)} V`;
}

function setProgress(progressElement, valueElement, progressStateElement, value, inRange) {
  const percent = Math.round(value);
  progressElement.value = percent;
  progressElement.setAttribute("value", String(percent));
  progressElement.textContent = `${percent}%`;
  progressElement.setAttribute("aria-valuetext", `${percent} percent`);
  valueElement.textContent = `${percent}%`;
  progressStateElement.textContent = value >= 100
    ? "Running"
    : inRange
      ? "In range"
      : "Adjust";
}

function updateCalibrationDisplay() {
  const rules = getCalibrationRules();
  levelOneTutorial.hidden = gameState.level !== 1;
  levelTwoInstructions.hidden = gameState.level !== 2;
  calibrationInstructions.textContent =
    `Bring both motors within ±${rules.tolerance.toFixed(2)} V and hold steady for `
    + `${rules.holdDuration} seconds to start them.`
    + (gameState.level === 2
      ? " Barriers sweep across the wiper near mid-phase; each contact resets the hold."
        + ` ${MAX_BARRIER_HITS} hits end the level.`
      : "");
  const status = getToleranceStatus();
  const bothInRange = status.left && status.right;
  const canCalibrate = bothInRange && !gameState.barrierCollision;
  const progress = canCalibrate
    ? (gameState.calibrationHoldSeconds / rules.holdDuration) * 100
    : 0;
  const holdSeconds = canCalibrate ? gameState.calibrationHoldSeconds : 0;
  const holdPercent = Math.round(progress);
  setProgress(leftProgress, leftProgressValue, leftProgressState, progress, status.left);
  setProgress(rightProgress, rightProgressValue, rightProgressState, progress, status.right);
  holdProgress.value = holdPercent;
  holdProgress.setAttribute("value", String(holdPercent));
  holdProgress.textContent = `${holdPercent}%`;
  holdProgress.setAttribute("aria-valuetext", `${holdPercent} percent`);
  holdProgressValue.textContent =
    `${holdSeconds.toFixed(1)} / ${rules.holdDuration.toFixed(1)} sec`;

  if (gameState.current === GAME_STATES.MENU) {
    calibrationFeedback.textContent =
      "Start when ready. Progress resets if either reading leaves tolerance.";
  } else if (gameState.current === GAME_STATES.PAUSED) {
    calibrationFeedback.textContent = "Calibration paused. Resume when you are ready.";
  } else if (gameState.current === GAME_STATES.LEVEL_COMPLETE) {
    calibrationFeedback.textContent = "Both motors are calibrated and running. Continue to the next level.";
  } else if (gameState.current === GAME_STATES.LOST) {
    calibrationFeedback.textContent = "Three barrier hits ended the level. Retry Level 2 or restart.";
  } else if (gameState.current === GAME_STATES.WIN) {
    calibrationFeedback.textContent = "Both motors are running. All levels are calibrated!";
  } else if (gameState.barrierCollision) {
    calibrationFeedback.textContent = "A calcifying barrier hit the wiper. Hold progress reset.";
  } else if (bothInRange) {
    calibrationFeedback.textContent = "Both readings are in range. Keep the wiper steady.";
  } else if (status.left && !status.right) {
    calibrationFeedback.textContent = "Left motor is in range. Adjust the right motor.";
  } else if (!status.left && status.right) {
    calibrationFeedback.textContent = "Right motor is in range. Adjust the left motor.";
  } else {
    calibrationFeedback.textContent = "Adjust the wiper until both motors are within tolerance.";
  }
}

function updateCalibration(deltaSeconds) {
  const rules = getCalibrationRules();
  const status = getToleranceStatus();

  if (status.left && status.right && !gameState.barrierCollision) {
    gameState.calibrationHoldSeconds = Math.min(
      rules.holdDuration,
      gameState.calibrationHoldSeconds + deltaSeconds,
    );
    if (gameState.calibrationHoldSeconds >= rules.holdDuration) {
      gameState.motors.left = true;
      gameState.motors.right = true;
    }
  } else {
    gameState.calibrationHoldSeconds = 0;
    gameState.motors.left = false;
    gameState.motors.right = false;
  }

  updateCalibrationDisplay();

  if (!gameState.motors.left || !gameState.motors.right) {
    return;
  }

  transitionGameState(
    gameState.level === Object.keys(CALIBRATION.levels).length
      ? GAME_STATES.WIN
      : GAME_STATES.LEVEL_COMPLETE,
  );
}

function updateGameActionButton() {
  if (gameState.current === GAME_STATES.MENU) {
    gameActionButton.textContent = "Start game";
  }

  gameActionButton.hidden = gameState.current !== GAME_STATES.MENU;
  pauseGameButton.hidden = gameState.current !== GAME_STATES.PLAYING;
  resumeGameButton.hidden = gameState.current !== GAME_STATES.PAUSED;
}

function updateGameDialog() {
  let content = null;

  if (gameState.current === GAME_STATES.LEVEL_COMPLETE) {
    content = {
      title: "Level 1 complete",
      description: "Both motors are calibrated. Continue to the Calcifying Tide for the final challenge.",
      action: "Continue to Level 2",
    };
  } else if (gameState.current === GAME_STATES.LOST) {
    content = {
      title: "Calibration lost",
      description: `Three barrier hits ended Level 2. Retry the tide or restart from Level 1.`,
      action: "Retry Level 2",
      restart: "Restart from Level 1",
    };
  } else if (gameState.current === GAME_STATES.WIN) {
    content = {
      title: "Final victory",
      description: "Both reef motors are calibrated. You completed the full reef calibration run!",
      action: "Play again",
    };
  }

  if (!content) {
    if (gameDialog.open) {
      gameDialog.close();
    }
    return;
  }

  gameDialogTitle.textContent = content.title;
  gameDialogDescription.textContent = content.description;
  gameDialogAction.textContent = content.action;
  gameDialogRestart.hidden = !content.restart;
  gameDialogRestart.textContent = content.restart || "";

  if (!gameDialog.open) {
    gameDialog.showModal();
  }
}

function transitionGameState(nextState) {
  if (!Object.values(GAME_STATES).includes(nextState)) {
    throw new Error(`Unknown game state: ${nextState}`);
  }

  if (gameState.current === nextState) {
    return;
  }

  gameState.previous = gameState.current;
  gameState.current = nextState;
  gameState.timeInState = 0;
  if (nextState === GAME_STATES.LEVEL_COMPLETE) {
    playGameSound("complete");
  } else if (nextState === GAME_STATES.LOST) {
    playGameSound("lost");
  } else if (nextState === GAME_STATES.WIN) {
    playGameSound("victory");
  }
  updateGameActionButton();
  updateCalibrationDisplay();
  updateTideReadouts();
  updateGameDialog();
}

function setWiperPosition(position) {
  const clampedPosition = Math.max(0, Math.min(1, position));
  const percentage = Math.round(clampedPosition * 100);
  gameState.wiperPosition = percentage / 100;
  wiperReadout.textContent = `${percentage}%`;
  updateVoltageReadouts();
  updateCalibrationDisplay();
}

function restartGame() {
  gameState.level = 1;
  gameState.timeInState = 0;
  gameState.elapsedPlayTime = 0;
  gameState.reefTime = 0;
  gameState.calibrationHoldSeconds = 0;
  gameState.barrierTime = 0;
  gameState.barrierCollision = false;
  gameState.barrierHits = 0;
  gameState.barrierPositions = CALCIFYING_BARRIER.movers.map(({ startX }) => startX);
  gameState.motors.left = false;
  gameState.motors.right = false;
  previousFrameTime = null;
  setWiperPosition(0.35);

  if (gameState.current !== GAME_STATES.MENU) {
    transitionGameState(GAME_STATES.MENU);
    return;
  }

  updateGameActionButton();
  updateCalibrationDisplay();
  updateTideReadouts();
}

function retryLevelTwo() {
  gameState.level = 2;
  gameState.timeInState = 0;
  gameState.elapsedPlayTime = 0;
  gameState.reefTime = 0;
  gameState.calibrationHoldSeconds = 0;
  gameState.barrierTime = 0;
  gameState.barrierCollision = false;
  gameState.barrierHits = 0;
  gameState.barrierPositions = CALCIFYING_BARRIER.movers.map(({ startX }) => startX);
  gameState.motors.left = false;
  gameState.motors.right = false;
  previousFrameTime = null;
  setWiperPosition(0.25);
  transitionGameState(GAME_STATES.PLAYING);
}

function drawWire(points, color, glow) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.shadowColor = glow;
  context.shadowBlur = 10;
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);

  for (const [x, y] of points.slice(1)) {
    context.lineTo(x, y);
  }

  context.stroke();
  context.restore();
}

function drawMotor(x, y, label, color, glow, isRunning, timeSeconds) {
  context.save();
  context.shadowColor = glow;
  context.shadowBlur = isRunning ? 24 : 12;
  context.fillStyle = "#092331";
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(x, y, 34, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  context.shadowBlur = 0;
  context.strokeStyle = "rgba(214, 255, 246, 0.82)";
  context.lineWidth = 2;
  context.lineCap = "round";
  context.translate(x, y);
  context.rotate(isRunning && !prefersReducedMotion.matches ? timeSeconds * 6 : 0);

  for (let index = 0; index < 3; index += 1) {
    const angle = (index * Math.PI * 2) / 3 - Math.PI / 2;
    context.beginPath();
    context.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
    context.lineTo(Math.cos(angle) * 23, Math.sin(angle) * 23);
    context.stroke();
  }

  context.fillStyle = color;
  context.beginPath();
  context.arc(0, 0, 7, 0, Math.PI * 2);
  context.fill();

  context.setTransform(1, 0, 0, 1, 0, 0);
  context.fillStyle = "#e0fff6";
  context.font = "bold 11px 'Courier New', monospace";
  context.textAlign = "center";
  context.fillText(label, x, y + 54);
  context.restore();
}

function drawPotentiometerAndMotors() {
  const panel = context.createLinearGradient(0, 120, 0, 452);
  panel.addColorStop(0, "rgba(4, 25, 39, 0.94)");
  panel.addColorStop(1, "rgba(5, 28, 38, 0.9)");
  context.fillStyle = panel;
  context.strokeStyle = "rgba(107, 255, 219, 0.65)";
  context.lineWidth = 2;
  context.shadowColor = "rgba(46, 255, 211, 0.3)";
  context.shadowBlur = 18;
  context.fillRect(145, 118, 670, 332);
  context.shadowBlur = 0;
  context.strokeRect(145, 118, 670, 332);

  context.fillStyle = "#9effe9";
  context.font = "bold 14px 'Courier New', monospace";
  context.textAlign = "center";
  context.fillText("TWO-NODE POTENTIOMETER  /  VOLTAGE DIVIDER", 480, 148);

  drawWire([[250, POTENTIOMETER.trackY], [250, 294], [390, 294], [390, 320]], "#48dfc1", "#30ffe0");
  drawWire([[710, POTENTIOMETER.trackY], [710, 294], [570, 294], [570, 320]], "#c08bff", "#9d64ff");

  const wiperX = POTENTIOMETER.trackStart
    + (POTENTIOMETER.trackEnd - POTENTIOMETER.trackStart) * gameState.wiperPosition;
  drawWire([[390, 410], [570, 410]], "#ffd875", "#ffbc42");
  drawWire([[390, 388], [390, 410]], "#48dfc1", "#30ffe0");
  drawWire([[570, 388], [570, 410]], "#c08bff", "#9d64ff");

  context.save();
  context.strokeStyle = "#a7ffeb";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.shadowColor = "#48ffe1";
  context.shadowBlur = 14;
  context.beginPath();
  context.moveTo(260, POTENTIOMETER.trackY);
  context.lineTo(POTENTIOMETER.trackStart, POTENTIOMETER.trackY);

  const trackSteps = 20;
  const trackWidth = POTENTIOMETER.trackEnd - POTENTIOMETER.trackStart;
  for (let index = 1; index <= trackSteps; index += 1) {
    const x = POTENTIOMETER.trackStart + (trackWidth * index) / trackSteps;
    const y = POTENTIOMETER.trackY + (index === trackSteps ? 0 : index % 2 === 0 ? -8 : 8);
    context.lineTo(x, y);
  }

  context.lineTo(700, POTENTIOMETER.trackY);
  context.stroke();
  context.restore();

  for (const [x, label, color, glow] of [
    [250, "NODE A", "#48dfc1", "#30ffe0"],
    [710, "NODE B", "#c08bff", "#9d64ff"],
  ]) {
    context.save();
    context.fillStyle = "#092331";
    context.strokeStyle = color;
    context.lineWidth = 3;
    context.shadowColor = glow;
    context.shadowBlur = 12;
    context.beginPath();
    context.arc(x, POTENTIOMETER.trackY, 8, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.shadowBlur = 0;
    context.fillStyle = "#d9fff5";
    context.font = "bold 10px 'Courier New', monospace";
    context.textAlign = "center";
    context.fillText(label, x, 187);
    context.restore();
  }

  context.save();
  context.fillStyle = "#ffd875";
  context.strokeStyle = "#fff3c4";
  context.lineWidth = 2;
  context.shadowColor = "#ffbc42";
  context.shadowBlur = 15;
  context.beginPath();
  context.moveTo(wiperX, 197);
  context.lineTo(wiperX - 10, 181);
  context.lineTo(wiperX + 10, 181);
  context.closePath();
  context.fill();
  context.stroke();
  context.beginPath();
  context.arc(wiperX, 170, 11, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.restore();

  drawMotor(
    390,
    354,
    "LEFT MOTOR",
    "#48dfc1",
    "#30ffe0",
    gameState.motors.left,
    gameState.reefTime,
  );
  drawMotor(
    570,
    354,
    "RIGHT MOTOR",
    "#c08bff",
    "#9d64ff",
    gameState.motors.right,
    gameState.reefTime,
  );
}

function drawCalcifyingBarriers() {
  for (const barrier of getCalcifyingBarriers()) {
    context.save();
    context.fillStyle = "rgba(201, 202, 180, 0.94)";
    context.strokeStyle = "#5f6b60";
    context.lineWidth = 2;
    context.fillRect(barrier.x, barrier.y, barrier.width, barrier.height);
    context.strokeRect(
      barrier.x + 1,
      barrier.y + 1,
      barrier.width - 2,
      barrier.height - 2,
    );

    context.strokeStyle = "rgba(87, 105, 94, 0.9)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(barrier.x + 5, barrier.y + 7);
    context.lineTo(barrier.x + 12, barrier.y + 15);
    context.lineTo(barrier.x + 7, barrier.y + 24);
    context.moveTo(barrier.x + 22, barrier.y + 4);
    context.lineTo(barrier.x + 16, barrier.y + 16);
    context.lineTo(barrier.x + 24, barrier.y + 29);
    context.moveTo(barrier.x + 5, barrier.y + 34);
    context.lineTo(barrier.x + 13, barrier.y + 28);
    context.stroke();

    context.fillStyle = "#edf0de";
    context.fillRect(barrier.x + 3, barrier.y + 3, 5, 5);
    context.fillRect(barrier.x + barrier.width - 8, barrier.y + barrier.height - 8, 5, 5);
    context.restore();
  }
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

function drawParticles(timeSeconds) {
  const animationTime = prefersReducedMotion.matches ? 0 : timeSeconds;

  for (let index = 0; index < 52; index += 1) {
    const x = (index * 173 + 47 + Math.sin(animationTime * 0.3 + index) * 4) % LOGICAL_WIDTH;
    const y = (index * 97 + 31 + Math.sin(animationTime * 0.45 + index * 0.7) * 6) % 440;
    const radius = index % 7 === 0 ? 2 : 1;
    const alpha = index % 3 === 0 ? 0.6 : 0.28;

    context.fillStyle = `rgba(170, 255, 239, ${alpha})`;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawLevelOneReef(timeSeconds) {
  const water = context.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  water.addColorStop(0, "#184b5a");
  water.addColorStop(0.65, "#14515a");
  water.addColorStop(1, "#123743");
  context.fillStyle = water;
  context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const sunlight = context.createRadialGradient(478, 28, 12, 478, 28, 360);
  sunlight.addColorStop(0, "rgba(204, 239, 213, 0.2)");
  sunlight.addColorStop(1, "rgba(204, 239, 213, 0)");
  context.fillStyle = sunlight;
  context.fillRect(0, 0, LOGICAL_WIDTH, 440);

  drawLightBeam(465, 40, 490, 190);
  drawSeafloor();
  drawSeaPlant(45, 476, 0.62, "#488f80", "#487d72", 18);
  drawTubeCoral(135, 474, 0.5, "#a38371", "#806c5d");
  drawBranchCoral(850, 477, 0.62, "#8c7c75", "#726b61");
  drawSeaPlant(920, 476, 0.68, "#4c8f82", "#487d72", -18);
  drawParticles(timeSeconds);
}

function drawTideCurrents() {
  const tide = getTideState();
  const spacing = 164;
  const driftDistance = 70;
  const animationTime = prefersReducedMotion.matches ? 0 : gameState.barrierTime;

  context.save();
  context.strokeStyle = "rgba(181, 222, 216, 0.58)";
  context.fillStyle = "rgba(181, 222, 216, 0.58)";
  context.lineWidth = 2;
  context.lineCap = "round";

  for (const y of [78, 99, 473, 499]) {
    for (let index = 0; index < 7; index += 1) {
      const offset = (index * spacing + tide.direction * animationTime * 34)
        % (LOGICAL_WIDTH + spacing);
      const x = ((offset + LOGICAL_WIDTH + spacing) % (LOGICAL_WIDTH + spacing)) - spacing / 2;
      const startX = tide.direction < 0 ? x + driftDistance : x;
      const endX = tide.direction < 0 ? x : x + driftDistance;
      const arrowOffset = tide.direction < 0 ? 6 : -6;

      context.beginPath();
      context.moveTo(startX, y);
      context.lineTo(endX, y);
      context.stroke();
      context.beginPath();
      context.moveTo(endX, y);
      context.lineTo(endX + arrowOffset, y - 5);
      context.lineTo(endX + arrowOffset, y + 5);
      context.closePath();
      context.fill();
    }
  }

  context.restore();
}

function drawLevelTwoReef(timeSeconds) {
  const water = context.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  water.addColorStop(0, "#102a43");
  water.addColorStop(0.58, "#14515d");
  water.addColorStop(1, "#173d48");
  context.fillStyle = water;
  context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  const tideLight = context.createRadialGradient(480, 38, 12, 480, 38, 520);
  tideLight.addColorStop(0, "rgba(159, 205, 198, 0.2)");
  tideLight.addColorStop(1, "rgba(159, 205, 198, 0)");
  context.fillStyle = tideLight;
  context.fillRect(0, 0, LOGICAL_WIDTH, 460);

  context.fillStyle = "rgba(5, 28, 43, 0.65)";
  context.beginPath();
  context.moveTo(0, 420);
  context.quadraticCurveTo(150, 378, 290, 420);
  context.lineTo(360, 454);
  context.quadraticCurveTo(530, 486, 682, 438);
  context.quadraticCurveTo(823, 397, LOGICAL_WIDTH, 439);
  context.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  context.lineTo(0, LOGICAL_HEIGHT);
  context.closePath();
  context.fill();

  const shelf = context.createLinearGradient(0, 446, 0, LOGICAL_HEIGHT);
  shelf.addColorStop(0, "#31575a");
  shelf.addColorStop(1, "#182f3a");
  context.fillStyle = shelf;
  context.beginPath();
  context.moveTo(0, 470);
  context.quadraticCurveTo(180, 433, 350, 472);
  context.quadraticCurveTo(525, 515, 700, 468);
  context.quadraticCurveTo(840, 437, LOGICAL_WIDTH, 478);
  context.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
  context.lineTo(0, LOGICAL_HEIGHT);
  context.closePath();
  context.fill();

  drawTideCurrents();
  drawSeaPlant(48, 480, 0.7, "#4b8c83", "#466f71", 22);
  drawTubeCoral(113, 474, 0.56, "#b18d68", "#7d735f");
  drawFanCoral(878, 480, 0.58, "#6a9c9b", "#547d81");
  drawSeaPlant(933, 480, 0.62, "#518b82", "#466f71", -20);

  context.fillStyle = "#e0e9df";
  context.font = "bold 15px 'Courier New', monospace";
  context.textAlign = "center";
  context.fillText("CALCIFYING TIDE", LOGICAL_WIDTH / 2, 39);
  const tide = getTideState();
  context.font = "12px 'Courier New', monospace";
  context.fillText(
    `${tide.name.toUpperCase()} CURRENT ${tide.direction < 0 ? "←" : "→"}`,
    LOGICAL_WIDTH / 2,
    59,
  );
  drawParticles(timeSeconds);
}

function drawReef(timeSeconds) {
  if (gameState.level === 1) {
    drawLevelOneReef(timeSeconds);
    return;
  }

  if (gameState.level === 2) {
    drawLevelTwoReef(timeSeconds);
    return;
  }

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
    const floatingY = 250 + ((y - 250 - timeSeconds * 15 - radius * 9) % 150 + 150) % 150;

    context.beginPath();
    context.arc(x, floatingY, radius, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = "rgba(190, 255, 245, 0.18)";
    context.beginPath();
    context.arc(
      x - radius * 0.32,
      floatingY - radius * 0.32,
      radius * 0.24,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  context.restore();
  drawParticles(timeSeconds);
}

let previousFrameTime = null;

function updateGame(deltaSeconds) {
  if (gameState.current !== GAME_STATES.PAUSED) {
    gameState.timeInState += deltaSeconds;
    gameState.reefTime += deltaSeconds;
  }

  if (gameState.current === GAME_STATES.PLAYING) {
    gameState.elapsedPlayTime += deltaSeconds;
    if (gameState.level === 2) {
      advanceTideAndBarriers(deltaSeconds);
      const previousCollision = gameState.barrierCollision;
      gameState.barrierCollision = isWiperCollidingWithBarrier();

      if (gameState.barrierCollision && !previousCollision) {
        gameState.barrierHits += 1;
        playGameSound("hit");
        if (gameState.barrierHits >= MAX_BARRIER_HITS) {
          transitionGameState(GAME_STATES.LOST);
        }
      }
    } else {
      gameState.barrierCollision = false;
    }
    updateCalibration(deltaSeconds);
  } else if (
    gameState.current !== GAME_STATES.PAUSED
    && gameState.current !== GAME_STATES.LOST
  ) {
    gameState.barrierCollision = false;
  }

  updateTideReadouts();
}

function renderGame() {
  drawReef(gameState.reefTime);
  drawPotentiometerAndMotors();
  drawCalcifyingBarriers();
}

function getCanvasPosition(event) {
  const bounds = canvas.getBoundingClientRect();

  return {
    x: ((event.clientX - bounds.left) / bounds.width) * LOGICAL_WIDTH,
    y: ((event.clientY - bounds.top) / bounds.height) * LOGICAL_HEIGHT,
  };
}

function isNearPotentiometer(position) {
  return position.x >= POTENTIOMETER.trackStart - 40
    && position.x <= POTENTIOMETER.trackEnd + 40
    && position.y >= 150
    && position.y <= 240;
}

let activePointerId = null;

canvas.addEventListener("pointerdown", (event) => {
  canvas.focus({ preventScroll: true });
  const position = getCanvasPosition(event);
  if (!isNearPotentiometer(position)) {
    return;
  }

  activePointerId = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  setWiperPosition(
    (position.x - POTENTIOMETER.trackStart)
      / (POTENTIOMETER.trackEnd - POTENTIOMETER.trackStart),
  );
  event.preventDefault();
});

canvas.addEventListener("pointermove", (event) => {
  const position = getCanvasPosition(event);

  if (activePointerId === event.pointerId) {
    setWiperPosition(
      (position.x - POTENTIOMETER.trackStart)
        / (POTENTIOMETER.trackEnd - POTENTIOMETER.trackStart),
    );
    return;
  }

  canvas.style.cursor = isNearPotentiometer(position) ? "ew-resize" : "default";
});

function stopWiperDrag(event) {
  if (activePointerId !== event.pointerId) {
    return;
  }

  activePointerId = null;
}

canvas.addEventListener("pointerup", stopWiperDrag);
canvas.addEventListener("pointercancel", stopWiperDrag);
function moveWiperWithKeyboard(event) {
  const isSmallStepLeft = event.key === "ArrowLeft" || event.key.toLowerCase() === "a";
  const isSmallStepRight = event.key === "ArrowRight" || event.key.toLowerCase() === "d";
  const step = event.shiftKey ? 0.05 : 0.01;

  if (isSmallStepLeft) {
    setWiperPosition(gameState.wiperPosition - step);
  } else if (isSmallStepRight) {
    setWiperPosition(gameState.wiperPosition + step);
  } else if (event.key === "Home") {
    setWiperPosition(0);
  } else if (event.key === "End") {
    setWiperPosition(1);
  } else {
    return false;
  }

  event.preventDefault();
  return true;
}

function performGameAction() {
  if (gameState.current === GAME_STATES.MENU) {
    transitionGameState(GAME_STATES.PLAYING);
  } else if (gameState.current === GAME_STATES.PLAYING) {
    transitionGameState(GAME_STATES.PAUSED);
  } else if (gameState.current === GAME_STATES.PAUSED) {
    transitionGameState(GAME_STATES.PLAYING);
  } else if (gameState.current === GAME_STATES.LEVEL_COMPLETE) {
    gameState.level += 1;
    gameState.calibrationHoldSeconds = 0;
    gameState.barrierTime = 0;
    gameState.barrierCollision = false;
    gameState.barrierHits = 0;
    gameState.barrierPositions = CALCIFYING_BARRIER.movers.map(({ startX }) => startX);
    gameState.motors.left = false;
    gameState.motors.right = false;
    setWiperPosition(0.25);
    transitionGameState(GAME_STATES.PLAYING);
  } else if (gameState.current === GAME_STATES.WIN) {
    restartGame();
  }
}

gameActionButton.addEventListener("click", performGameAction);
soundEffectsToggle.addEventListener("click", () => {
  if (!soundEffectsEnabled && !ensureAudioReady()) {
    return;
  }

  soundEffectsEnabled = !soundEffectsEnabled;
  updateSoundControls();
});
ambientSoundToggle.addEventListener("click", () => {
  const enableAmbience = !oceanAmbienceEnabled;
  if (enableAmbience && !ensureAudioReady()) {
    return;
  }

  oceanAmbienceEnabled = enableAmbience;
  updateSoundControls();
  if (oceanAmbienceEnabled) {
    startOceanAmbience();
  } else {
    stopOceanAmbience();
  }
});
gameDialogAction.addEventListener("click", () => {
  if (gameState.current === GAME_STATES.LEVEL_COMPLETE) {
    performGameAction();
  } else if (gameState.current === GAME_STATES.LOST) {
    retryLevelTwo();
  } else if (gameState.current === GAME_STATES.WIN) {
    restartGame();
  }
});
gameDialogRestart.addEventListener("click", restartGame);
gameDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
});
pauseGameButton.addEventListener("click", () => {
  transitionGameState(GAME_STATES.PAUSED);
  resumeGameButton.focus();
});
resumeGameButton.addEventListener("click", () => {
  transitionGameState(GAME_STATES.PLAYING);
  pauseGameButton.focus();
});
restartGameButton.addEventListener("click", restartGame);

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const isHtmlElement = target instanceof HTMLElement;
  const isEditable = isHtmlElement
    && (target.isContentEditable || target.closest("input, textarea, select"));
  const isInteractive = isHtmlElement
    && target.closest("button, a, [role='button']");

  if (isEditable) {
    return;
  }

  if (!isInteractive && moveWiperWithKeyboard(event)) {
    return;
  }

  if (event.key === "Escape" && (
    gameState.current === GAME_STATES.PLAYING
    || gameState.current === GAME_STATES.PAUSED
  )) {
    performGameAction();
    event.preventDefault();
    return;
  }

  if (
    (event.key === "Enter" || event.key === " ")
    && !(target instanceof HTMLElement && target.closest("button"))
    && [GAME_STATES.MENU, GAME_STATES.PLAYING, GAME_STATES.PAUSED].includes(gameState.current)
  ) {
    performGameAction();
    event.preventDefault();
  }
});

setWiperPosition(gameState.wiperPosition);
updateGameActionButton();
updateCalibrationDisplay();
updateTideReadouts();
updateSoundControls();

function gameLoop(timestamp) {
  const deltaSeconds = previousFrameTime === null
    ? 0
    : Math.min((timestamp - previousFrameTime) / 1000, 0.05);
  previousFrameTime = timestamp;

  updateGame(deltaSeconds);
  renderGame();
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
