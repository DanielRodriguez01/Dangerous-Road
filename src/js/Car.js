const CAR_WIDTH = 96;
const CAR_HEIGHT = 156;
const CAR_MOVEMENT_HALF_WIDTH = 56;
const CAR_COLLISION_HALF_WIDTH = 54;
const MAX_LIFE = 100;
const INVULNERABILITY_DURATION = 1.25;
const INVULNERABILITY_BLINK_RATE = 12;
const MAX_MUD_MARKS = 32;
const MAX_BODY_DENTS = 24;
const MAX_STRUCTURAL_DAMAGE = 100;
const MUD_MARK_SHAPES = [
  [[-0.95, -0.15], [-0.62, -0.82], [0.08, -1], [0.72, -0.56], [1, 0.16], [0.42, 0.84], [-0.28, 0.72], [-0.82, 0.4]],
  [[-0.9, -0.42], [-0.3, -0.94], [0.38, -0.76], [0.95, -0.22], [0.66, 0.5], [0.12, 0.98], [-0.64, 0.65], [-1, 0.08]],
  [[-0.82, -0.55], [-0.18, -0.9], [0.54, -0.72], [1, -0.05], [0.68, 0.76], [-0.02, 0.92], [-0.72, 0.52]],
];

export default class Car {
  constructor({ canvasWidth, canvasHeight, road, speed }) {
    this.startX = canvasWidth / 2;
    this.startY = canvasHeight - CAR_HEIGHT / 2 - 40;
    this.x = this.startX;
    this.y = this.startY;
    this.road = road;
    this.speed = speed;
    this.pressedKeys = new Set();
    this.controlLocked = false;
    this.maxLife = MAX_LIFE;
    this.life = this.maxLife;
    this.invulnerabilityRemaining = 0;
    this.invulnerabilityBlinkTime = 0;
    this.mudMarks = [];
    this.bodyDents = [];
    this.structuralDamage = 0;

    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();

      if (this.isMovementKey(key)) {
        event.preventDefault();
        this.pressedKeys.add(key);
      }
    };

    this.handleKeyUp = (event) => {
      this.pressedKeys.delete(event.key.toLowerCase());
    };

    this.handleBlur = () => this.pressedKeys.clear();

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  isMovementKey(key) {
    return key === 'arrowleft' || key === 'arrowright' || key === 'a' || key === 'd';
  }

  update(deltaTime) {
    const elapsed = Math.max(0, deltaTime);
    const movingLeft = this.pressedKeys.has('arrowleft') || this.pressedKeys.has('a');
    const movingRight = this.pressedKeys.has('arrowright') || this.pressedKeys.has('d');
    const direction = Number(movingRight) - Number(movingLeft);
    const agility = Math.max(0, 1 - this.structuralDamage / MAX_STRUCTURAL_DAMAGE);

    if (!this.controlLocked) {
      this.x += direction * this.speed * agility * elapsed;
    }

    const minimumX = this.road.x + CAR_MOVEMENT_HALF_WIDTH;
    const maximumX = this.road.x + this.road.width - CAR_MOVEMENT_HALF_WIDTH;
    this.x = Math.max(minimumX, Math.min(maximumX, this.x));

    this.invulnerabilityRemaining = Math.max(0, this.invulnerabilityRemaining - elapsed);
    if (this.invulnerabilityRemaining > 0) {
      this.invulnerabilityBlinkTime += elapsed;
    }
  }

  get isInvulnerable() {
    return this.invulnerabilityRemaining > 0;
  }

  getCollisionBounds() {
    return {
      left: this.x - CAR_COLLISION_HALF_WIDTH,
      right: this.x + CAR_COLLISION_HALF_WIDTH,
      top: this.y - CAR_HEIGHT / 2,
      bottom: this.y + CAR_HEIGHT / 2,
    };
  }

  getWheelPositions() {
    return [
      { name: 'frontLeft', x: this.x - 39, y: this.y - 43, front: true, left: true },
      { name: 'frontRight', x: this.x + 39, y: this.y - 43, front: true, left: false },
      { name: 'rearLeft', x: this.x - 39, y: this.y + 43, front: false, left: true },
      { name: 'rearRight', x: this.x + 39, y: this.y + 43, front: false, left: false },
    ];
  }

  takeDamage(amount) {
    if (this.life <= 0 || this.isInvulnerable) {
      return false;
    }

    this.life = Math.max(0, this.life - Math.max(0, amount));
    this.invulnerabilityRemaining = INVULNERABILITY_DURATION;
    this.invulnerabilityBlinkTime = 0;
    return true;
  }

  heal(amount) {
    if (this.life <= 0) {
      return false;
    }

    this.life = Math.min(this.maxLife, this.life + Math.max(0, amount));
    return true;
  }

  addMudMark(mark) {
    if (this.mudMarks.length >= MAX_MUD_MARKS) {
      return false;
    }

    this.mudMarks.push({ ...mark });
    return true;
  }

  clearMudMarks() {
    this.mudMarks = [];
  }

  addBodyDent(dent) {
    if (this.bodyDents.length >= MAX_BODY_DENTS) {
      const closestDent = this.bodyDents.reduce((closest, current) => {
        const currentDistance = (current.x - dent.x) ** 2 + (current.y - dent.y) ** 2;
        const closestDistance = (closest.x - dent.x) ** 2 + (closest.y - dent.y) ** 2;
        return currentDistance < closestDistance ? current : closest;
      });
      closestDent.strength = Math.min(2.5, closestDent.strength + dent.strength * 0.35);
      return;
    }
    this.bodyDents.push({ ...dent });
  }

  addStructuralDamage(amount) {
    this.structuralDamage = Math.min(
      MAX_STRUCTURAL_DAMAGE,
      this.structuralDamage + Math.max(0, amount),
    );
  }

  clearAccumulatedDamage() {
    this.bodyDents = [];
    this.structuralDamage = 0;
  }

  resetForRetry() {
    this.x = this.startX;
    this.y = this.startY;
    this.life = this.maxLife;
    this.pressedKeys.clear();
    this.controlLocked = false;
    this.invulnerabilityRemaining = 0;
    this.invulnerabilityBlinkTime = 0;
  }

  draw(context, { forceVisible = false, pose = null } = {}) {
    if (
      !forceVisible
      && this.isInvulnerable
      && Math.floor(this.invulnerabilityBlinkTime * INVULNERABILITY_BLINK_RATE) % 2 === 1
    ) {
      return;
    }

    context.save();
    context.translate(
      this.x + (pose?.offsetX ?? 0),
      this.y + (pose?.offsetY ?? 0),
    );
    context.rotate(pose?.rotation ?? 0);

    this.drawShadow(context);
    this.drawWheels(context);
    this.drawMirrors(context);
    this.drawBody(context);
    this.drawWindows(context);
    this.drawDetails(context);
    this.drawBodyDents(context);
    this.drawMudMarks(context);

    context.restore();
  }

  drawMudMarks(context) {
    for (const mark of this.mudMarks) {
      const shape = MUD_MARK_SHAPES[mark.shape % MUD_MARK_SHAPES.length];
      context.save();
      context.translate(mark.x, mark.y);
      context.rotate(mark.rotation ?? 0);
      context.globalAlpha = 0.9;
      context.fillStyle = 'rgba(36, 25, 18, 0.55)';
      context.beginPath();
      shape.forEach(([x, y], index) => {
        const pointX = x * mark.size;
        const pointY = y * mark.size * 0.72;
        if (index === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      });
      context.closePath();
      context.fill();

      context.fillStyle = mark.color;
      context.beginPath();
      shape.forEach(([x, y], index) => {
        const pointX = x * mark.size * 0.78 - mark.size * 0.12;
        const pointY = y * mark.size * 0.52 - mark.size * 0.1;
        if (index === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      });
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(210, 171, 119, 0.52)';
      context.lineWidth = 0.8;
      context.beginPath();
      context.moveTo(-mark.size * 0.42, -mark.size * 0.12);
      context.quadraticCurveTo(-mark.size * 0.05, -mark.size * 0.32, mark.size * 0.3, -mark.size * 0.12);
      context.stroke();
      context.restore();
    }
  }

  drawBodyDents(context) {
    for (const dent of this.bodyDents) {
      const { x, y, strength, side } = dent;
      const visualStrength = Math.min(1.7, strength);
      const width = 7 + visualStrength * 7;
      const height = 4 + visualStrength * 5;

      context.save();
      context.translate(x, y);
      context.rotate((side ?? 1) * -0.22);
      context.fillStyle = 'rgba(74, 8, 15, 0.72)';
      context.beginPath();
      context.ellipse(0, 1, width, height, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(148, 16, 25, 0.92)';
      context.beginPath();
      context.ellipse(0, 0, width * 0.74, height * 0.58, 0, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = 'rgba(255, 145, 128, 0.85)';
      context.lineWidth = 1.1;
      context.beginPath();
      context.moveTo(-width * 0.72, -height * 0.3);
      context.quadraticCurveTo(0, -height * 1.45, width * 0.62, -height * 0.16);
      context.stroke();

      context.strokeStyle = 'rgba(76, 10, 15, 0.85)';
      context.lineWidth = 1.4;
      context.beginPath();
      context.moveTo(-width * 0.55, height * 0.55);
      context.lineTo(-width * 0.95, height * 1.25);
      context.moveTo(width * 0.36, height * 0.48);
      context.lineTo(width * 0.78, height * 1.05);
      context.stroke();
      context.restore();

      if (Math.abs(y) > 55) {
        const bumperY = Math.sign(y) * 70;
        context.strokeStyle = 'rgba(79, 8, 15, 0.92)';
        context.lineWidth = 2.6;
        context.beginPath();
        context.moveTo(x - width, bumperY);
        context.lineTo(x - width * 0.52, bumperY + Math.sign(y) * 3);
        context.lineTo(x, bumperY - Math.sign(y) * 2);
        context.lineTo(x + width * 0.48, bumperY + Math.sign(y) * 2);
        context.lineTo(x + width, bumperY);
        context.stroke();
        context.strokeStyle = 'rgba(255, 131, 111, 0.72)';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(x - width * 0.72, bumperY - Math.sign(y) * 2);
        context.lineTo(x, bumperY - Math.sign(y) * 4);
        context.lineTo(x + width * 0.66, bumperY - Math.sign(y));
        context.stroke();
      }

      if (Math.abs(x) > 25) {
        const bodyEdge = 44 - Math.max(0, Math.abs(y) - 20) * 0.31;
        const edgeX = Math.sign(x) * bodyEdge;
        context.strokeStyle = 'rgba(88, 9, 17, 0.95)';
        context.lineWidth = 2.4;
        context.beginPath();
        context.moveTo(edgeX, y - 7);
        context.lineTo(edgeX - Math.sign(x) * 3, y - 2);
        context.lineTo(edgeX - Math.sign(x) * 1, y + 2);
        context.lineTo(edgeX - Math.sign(x) * 4, y + 7);
        context.stroke();
        context.strokeStyle = 'rgba(255, 113, 101, 0.72)';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(edgeX - Math.sign(x) * 1, y - 5);
        context.lineTo(edgeX - Math.sign(x) * 4, y - 1);
        context.stroke();
      }
    }
  }

  drawShadow(context) {
    context.save();
    context.translate(0, 5);
    context.fillStyle = 'rgba(0, 0, 0, 0.38)';
    this.drawBodyShape(context);
    context.fill();
    context.restore();
  }

  drawWheels(context) {
    for (const x of [-39, 39]) {
      for (const y of [-43, 43]) {
        this.drawRoundedRectangle(context, x - 7, y - 17, 14, 34, 5, '#111315');
        this.drawRoundedRectangle(context, x - 4, y - 13, 8, 26, 3, '#292d30');
      }
    }
  }

  drawMirrors(context) {
    for (const side of [-1, 1]) {
      context.save();
      context.translate(side * 45, -14);
      context.rotate(side * 0.12);
      if (side === 1) {
        context.scale(-1, 1);
      }
      this.drawRoundedRectangle(context, -5, -8, 14, 17, 4, '#ff4139');
      this.drawRoundedRectangle(context, -2, -4, 8, 8, 2, '#2d3438');
      context.restore();
    }
  }

  drawBody(context) {
    const bodyGradient = context.createLinearGradient(-CAR_WIDTH / 2, 0, CAR_WIDTH / 2, 0);
    bodyGradient.addColorStop(0, '#a90f19');
    bodyGradient.addColorStop(0.3, '#ed2029');
    bodyGradient.addColorStop(0.52, '#ff4139');
    bodyGradient.addColorStop(0.75, '#e51c25');
    bodyGradient.addColorStop(1, '#9e1019');

    context.fillStyle = bodyGradient;
    context.strokeStyle = '#760c15';
    context.lineWidth = 2;
    this.drawBodyShape(context);
    context.fill();
    context.stroke();

    context.strokeStyle = 'rgba(255, 183, 164, 0.55)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-23, -56);
    context.quadraticCurveTo(-31, -20, -29, 34);
    context.moveTo(23, -56);
    context.quadraticCurveTo(31, -20, 29, 34);
    context.stroke();
  }

  drawBodyShape(context) {
    context.beginPath();
    context.moveTo(0, -78);
    context.bezierCurveTo(18, -78, 31, -71, 36, -54);
    context.lineTo(43, -20);
    context.bezierCurveTo(47, 1, 44, 32, 40, 52);
    context.lineTo(34, 68);
    context.bezierCurveTo(28, 76, 17, 78, 0, 78);
    context.bezierCurveTo(-17, 78, -28, 76, -34, 68);
    context.lineTo(-40, 52);
    context.bezierCurveTo(-44, 32, -47, 1, -43, -20);
    context.lineTo(-36, -54);
    context.bezierCurveTo(-31, -71, -18, -78, 0, -78);
    context.closePath();
  }

  drawWindows(context) {
    context.fillStyle = '#13191e';
    context.strokeStyle = '#75141a';
    context.lineWidth = 2;

    context.beginPath();
    context.moveTo(-25, -49);
    context.quadraticCurveTo(0, -59, 25, -49);
    context.lineTo(30, -19);
    context.quadraticCurveTo(0, -12, -30, -19);
    context.closePath();
    context.fill();
    context.stroke();

    this.drawRoundedRectangle(context, -22, -14, 44, 39, 8, '#20272c');
    this.drawRoundedRectangle(context, -19, -11, 38, 32, 6, '#11161b');

    context.fillStyle = '#151b20';
    context.beginPath();
    context.moveTo(-24, 31);
    context.quadraticCurveTo(0, 37, 24, 31);
    context.lineTo(20, 49);
    context.quadraticCurveTo(0, 55, -20, 49);
    context.closePath();
    context.fill();
    context.stroke();

    context.strokeStyle = 'rgba(190, 208, 215, 0.45)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-20, -44);
    context.lineTo(-24, -23);
    context.moveTo(20, -44);
    context.lineTo(24, -23);
    context.stroke();
  }

  drawDetails(context) {
    this.drawRoundedRectangle(context, -23, -72, 15, 6, 3, '#fff0bd');
    this.drawRoundedRectangle(context, 8, -72, 15, 6, 3, '#fff0bd');

    this.drawRoundedRectangle(context, -30, 57, 13, 7, 3, '#ffb08a');
    this.drawRoundedRectangle(context, 17, 57, 13, 7, 3, '#ffb08a');

    context.strokeStyle = '#7f1119';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-19, 28);
    context.lineTo(-31, 34);
    context.moveTo(19, 28);
    context.lineTo(31, 34);
    context.stroke();

  }

  drawRoundedRectangle(context, x, y, width, height, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
  }
}
