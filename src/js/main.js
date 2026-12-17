import Game from './Game.js';

const canvas = document.getElementById('gameCanvas');
const context = canvas.getContext('2d');

const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;
const PROVISIONAL_ROAD_SPEED = 240;
const PROVISIONAL_CAR_SPEED = 420;

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const game = new Game({
  context,
  canvasWidth: CANVAS_WIDTH,
  canvasHeight: CANVAS_HEIGHT,
  roadSpeed: PROVISIONAL_ROAD_SPEED,
  carSpeed: PROVISIONAL_CAR_SPEED,
});

function resizeCanvas() {
  const container = canvas.parentElement;
  const scale = Math.min(
    container.clientWidth / CANVAS_WIDTH,
    container.clientHeight / CANVAS_HEIGHT,
  );

  canvas.style.width = `${CANVAS_WIDTH * scale}px`;
  canvas.style.height = `${CANVAS_HEIGHT * scale}px`;
}

resizeCanvas();
game.start();

window.addEventListener('resize', resizeCanvas);
