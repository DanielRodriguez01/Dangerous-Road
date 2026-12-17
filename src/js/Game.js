import Road from './Road.js';
import Car from './Car.js';
import Obstacles from './Obstacles.js';

const HEALTH_BAR = {
  x: 22,
  y: 22,
  width: 244,
  height: 42,
  padding: 5,
};

const OBSTACLE_DAMAGE = {
  rock: 8,
  branch: 10,
  trunk: 15,
  debris: 12,
  vehicle: 25,
  pothole: 15,
  sinkholeEdge: 15,
  sinkhole: 100,
  puddle: 8,
};

const SINKHOLE_FALL_DURATION = 1.1;
const LEVEL_ONE_DURATION = 180;
const LEVEL_TWO_DURATION = 300;
const LEVEL_TWO_SPEED = 288;
const ROAD_FUEL_BUDGET_SECONDS = 13 * 60;
const NORMAL_FUEL_CONSUMPTION_PER_SECOND = 100 / ROAD_FUEL_BUDGET_SECONDS;
const INITIAL_OPPORTUNITIES = 3;
const TANK_DAMAGE_PER_ROCK_HIT = 20;
const FUEL_EMPTY_STOP_DURATION = 3;
const STRUCTURAL_FAILURE_STOP_DURATION = FUEL_EMPTY_STOP_DURATION;
const FUEL_STAIN_DURATION = 3;
const FUEL_TRAIL_SAMPLE_INTERVAL = 0.05;
const FUEL_NOTIFICATION_DURATION = 2.6;
const POTHOLE_PARTICLES_PER_WHEEL = 8;
const MAX_POTHOLE_PARTICLES = 144;
const POTHOLE_STAIN_DURATION = 2.4;
const MAX_POTHOLE_STAINS = 48;
const STRUCTURAL_DAMAGE_PER_HIT = {
  trunk: 15,
  vehicle: 25,
};
const STRUCTURAL_FUEL_INCREASE_PER_STEP = 0.02;
const STRUCTURAL_FUEL_STEP = 20;
const FUEL_EXTRA_CONSUMPTION_PER_MINUTE = {
  0: 0,
  20: 2,
  40: 5,
  60: 10,
  80: 18,
  100: 30,
};
const FUEL_STAIN_INTERVALS = {
  20: 2,
  40: 1.4,
  60: 0.9,
  80: 0.5,
  100: 0.25,
};
const TANK_DAMAGE_WARNINGS = {
  20: '¡TANQUE DAÑADO! 20 %',
  40: '¡FUGA DE COMBUSTIBLE! 40 %',
  60: '¡ADVERTENCIA! DAÑO DEL TANQUE: 60 %',
  80: '¡FUGA IMPORTANTE! 80 %',
  100: '¡PELIGRO! TANQUE CRÍTICAMENTE DAÑADO: 100 %',
};
const REACTION_DURATIONS = {
  vehicle: 0.65,
  trunk: 0.65,
  puddle: 0.65,
  pothole: 0.4,
  sinkholeEdge: 0.4,
};
const BLUNT_OBSTACLE_TYPES = new Set(['vehicle', 'trunk']);
const COLLISION_SEPARATION_GAP = 4;

export default class Game {
  constructor({ context, canvasWidth, canvasHeight, roadSpeed, carSpeed }) {
    this.context = context;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.initialRoadSpeed = roadSpeed;
    this.road = new Road({ canvasWidth, canvasHeight, scrollSpeed: roadSpeed });
    this.car = new Car({ canvasWidth, canvasHeight, road: this.road, speed: carSpeed });
    this.obstacles = new Obstacles({ road: this.road, canvasHeight });
    this.lastFrameTime = null;
    this.gameOver = false;
    this.currentLevel = 1;
    this.levelDuration = LEVEL_ONE_DURATION;
    this.levelElapsed = 0;
    this.levelComplete = false;
    this.paused = false;
    this.opportunitiesRemaining = INITIAL_OPPORTUNITIES;
    this.fuel = 100;
    this.tankDamage = 0;
    this.fuelConsumptionEnabled = true;
    this.fuelOutElapsed = null;
    this.structuralFailureElapsed = null;
    this.fuelStainTimer = 0;
    this.fuelStains = [];
    this.fuelTrailTimer = 0;
    this.fuelTrail = [];
    this.fuelNotifications = [];
    this.potholeParticles = [];
    this.potholeStains = [];
    this.defeatReason = 'life';
    this.activeRoadSpeed = roadSpeed;
    this.activeContacts = new Set();
    this.potholePasses = new Set();
    this.sinkholeFall = null;
    this.collisionReaction = null;
    this.canvas = context.canvas ?? null;

    this.handleKeyDown = (event) => {
      if (event.code !== 'Space' && event.key !== ' ') {
        return;
      }

      event.preventDefault();
      if (!event.repeat) {
        this.togglePause();
      }
    };
    this.handlePointerDown = (event) => this.handleCanvasPointerDown(event);
    window.addEventListener('keydown', this.handleKeyDown);
    this.canvas?.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
  }

  start() {
    requestAnimationFrame((time) => this.frame(time));
  }

  frame(currentTime) {
    const deltaTime = this.lastFrameTime === null
      ? 0
      : (currentTime - this.lastFrameTime) / 1000;

    this.lastFrameTime = currentTime;
    this.update(deltaTime);
    this.draw();

    const isSinkholeFallRunning = this.sinkholeFall && !this.sinkholeFall.complete;
    if ((!this.gameOver && !this.levelComplete) || isSinkholeFallRunning) {
      requestAnimationFrame((time) => this.frame(time));
    }
  }

  update(deltaTime) {
    if (this.gameOver) {
      if (this.sinkholeFall && !this.sinkholeFall.complete) {
        this.sinkholeFall.elapsed += Math.max(0, deltaTime);
        this.sinkholeFall.progress = Math.min(
          1,
          this.sinkholeFall.elapsed / SINKHOLE_FALL_DURATION,
        );
        this.sinkholeFall.complete = this.sinkholeFall.progress >= 1;
      }
      return;
    }
    if (this.paused || this.levelComplete) {
      return;
    }

    const frameDelta = Math.max(0, deltaTime);
    if (this.structuralFailureElapsed !== null) {
      this.updateFuelSystem(frameDelta);
      this.updateStructuralFailure(frameDelta);
      this.updateFuelStains(frameDelta);
      this.updatePotholeEffects(frameDelta);
      return;
    }

    const fuelWasAlreadyEmpty = this.fuelOutElapsed !== null;
    this.updateFuelSystem(frameDelta);
    if (this.gameOver) {
      return;
    }

    if (this.fuelOutElapsed !== null) {
      if (fuelWasAlreadyEmpty) {
        this.updateFuelStains(frameDelta);
        this.updateFuelOutStop(frameDelta);
        this.updatePotholeEffects(frameDelta);
      }
      return;
    }

    this.levelElapsed = Math.min(
      this.levelDuration,
      this.levelElapsed + frameDelta,
    );
    if (this.levelElapsed >= this.levelDuration) {
      this.levelComplete = true;
      this.car.pressedKeys.clear();
      return;
    }

    const reactionWasActive = this.collisionReaction !== null;
    this.road.update(deltaTime);
    this.obstacles.update(deltaTime);
    this.car.update(deltaTime);
    this.updateFuelStains(frameDelta);
    this.updatePotholeEffects(frameDelta);
    this.checkCollisions();
    if (reactionWasActive && !this.gameOver) {
      this.updateCollisionReaction(deltaTime);
    }
  }

  getFuelLeakRate() {
    const thresholds = Object.keys(FUEL_EXTRA_CONSUMPTION_PER_MINUTE)
      .map(Number)
      .filter((threshold) => threshold <= this.tankDamage);
    const threshold = Math.max(...thresholds);
    return FUEL_EXTRA_CONSUMPTION_PER_MINUTE[threshold] / 60;
  }

  getFuelStainInterval() {
    const thresholds = Object.keys(FUEL_STAIN_INTERVALS)
      .map(Number)
      .filter((threshold) => threshold <= this.tankDamage);
    if (thresholds.length === 0) {
      return null;
    }
    return FUEL_STAIN_INTERVALS[Math.max(...thresholds)];
  }

  updateFuelSystem(deltaTime) {
    if (!this.fuelConsumptionEnabled || this.fuel <= 0) {
      return;
    }

    const structuralMultiplier = 1 + this.getStructuralFuelIncrease();
    const consumption = NORMAL_FUEL_CONSUMPTION_PER_SECOND * structuralMultiplier
      + this.getFuelLeakRate();
    const remainingFuel = this.fuel - consumption * deltaTime;
    this.fuel = remainingFuel <= 1e-9 ? 0 : remainingFuel;
    if (this.fuel === 0 && this.fuelOutElapsed === null) {
      this.fuelOutElapsed = 0;
      this.car.pressedKeys.clear();
      this.cancelCollisionReaction();
      this.car.controlLocked = true;
    }
  }

  getStructuralFuelIncrease() {
    const steps = Math.floor(this.car.structuralDamage / STRUCTURAL_FUEL_STEP);
    return Math.min(0.1, steps * STRUCTURAL_FUEL_INCREASE_PER_STEP);
  }

  createPotholeSplash(wheels) {
    const waterColors = ['rgba(143, 177, 184, 0.84)', 'rgba(189, 205, 195, 0.8)', 'rgba(116, 151, 159, 0.82)'];
    const mudColors = ['#493728', '#66503a', '#806344'];

    for (const wheel of wheels) {
      const outward = wheel.left ? -1 : 1;
      for (let index = 0; index < POTHOLE_PARTICLES_PER_WHEEL; index += 1) {
        const isMud = index >= 5;
        const duration = isMud ? 0.55 + Math.random() * 0.28 : 0.42 + Math.random() * 0.3;
        const startX = wheel.x + outward * Math.random() * 4;
        const startY = wheel.y + Math.random() * 4 - 2;
        const velocityX = outward * (40 + Math.random() * 96);
        const velocityY = 28 + Math.random() * 86;
        const particle = {
          x: startX,
          y: startY,
          startX,
          startY,
          previousX: startX,
          previousY: startY,
          vx: velocityX,
          vy: velocityY,
          elapsed: 0,
          duration,
          radius: isMud ? 2.8 + Math.random() * 3.1 : 1.6 + Math.random() * 2.8,
          color: isMud
            ? mudColors[Math.floor(Math.random() * mudColors.length)]
            : waterColors[Math.floor(Math.random() * waterColors.length)],
          isMud,
          shape: Math.floor(Math.random() * 3),
          angle: Math.atan2(velocityY, velocityX),
          carTarget: isMud && index >= 5
            ? {
              x: (wheel.left ? -1 : 1) * (index === 5 ? 38 : index === 6 ? 24 : 32),
              y: wheel.front ? (index === 5 ? -43 : -65) : (index === 5 ? 43 : 65),
              size: 3.5 + Math.random() * 2.8,
              color: mudColors[Math.floor(Math.random() * mudColors.length)],
              shape: Math.floor(Math.random() * 3),
              rotation: (Math.random() - 0.5) * 0.9,
            }
            : null,
          hitCar: false,
        };
        this.potholeParticles.push(particle);
      }

      for (let index = 0; index < 3; index += 1) {
        const shape = Array.from({ length: 10 }, () => 0.56 + Math.random() * 0.78);
        const smearDirection = index === 0 ? outward : (Math.random() - 0.5) * 2;
        this.potholeStains.push({
          x: wheel.x + smearDirection * (8 + Math.random() * 15),
          y: wheel.y - 28 + (Math.random() - 0.5) * 18,
          width: 12 + Math.random() * 17,
          height: 4 + Math.random() * 7,
          rotation: smearDirection * 0.25 + (Math.random() - 0.5) * 0.7,
          color: mudColors[Math.floor(Math.random() * mudColors.length)],
          shape,
          elapsed: 0,
          duration: POTHOLE_STAIN_DURATION,
        });
      }
    }

    if (this.potholeParticles.length > MAX_POTHOLE_PARTICLES) {
      this.potholeParticles.splice(0, this.potholeParticles.length - MAX_POTHOLE_PARTICLES);
    }
    if (this.potholeStains.length > MAX_POTHOLE_STAINS) {
      this.potholeStains.splice(0, this.potholeStains.length - MAX_POTHOLE_STAINS);
    }
  }

  updatePotholeEffects(deltaTime) {
    const elapsed = Math.max(0, deltaTime);
    for (const particle of this.potholeParticles) {
      particle.previousX = particle.x;
      particle.previousY = particle.y;
      particle.elapsed += elapsed;
      if (particle.carTarget && !particle.hitCar) {
        const progress = Math.min(1, particle.elapsed / 0.22);
        const eased = progress * progress * (3 - 2 * progress);
        particle.x = particle.startX
          + (this.car.x + particle.carTarget.x - particle.startX) * eased;
        particle.y = particle.startY
          + (this.car.y + particle.carTarget.y - particle.startY) * eased;
        if (progress >= 1) {
          this.car.addMudMark(particle.carTarget);
          particle.hitCar = true;
          particle.vx *= 0.18;
          particle.vy *= 0.18;
        }
      } else {
        particle.vy += 150 * elapsed;
        particle.x += particle.vx * elapsed;
        particle.y += particle.vy * elapsed;
      }
    }
    this.potholeParticles = this.potholeParticles.filter(
      (particle) => particle.elapsed < particle.duration,
    );

    for (const stain of this.potholeStains) {
      stain.elapsed += elapsed;
      stain.y += this.road.scrollSpeed * elapsed;
    }
    this.potholeStains = this.potholeStains.filter((stain) => (
      stain.elapsed < stain.duration && stain.y < this.canvasHeight + stain.height
    ));
  }

  drawPotholeStains() {
    const context = this.context;
    for (const stain of this.potholeStains) {
      const fade = Math.max(0, 1 - stain.elapsed / stain.duration);
      context.save();
      context.translate(stain.x, stain.y);
      context.rotate(stain.rotation);
      context.globalAlpha = fade * 0.76;
      context.fillStyle = stain.color;
      context.beginPath();
      stain.shape.forEach((scale, index) => {
        const angle = (index / stain.shape.length) * Math.PI * 2;
        const x = Math.cos(angle) * stain.width * scale - Math.max(0, Math.cos(angle)) * stain.width * 0.2;
        const y = Math.sin(angle) * stain.height * scale;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.fill();
      context.restore();
    }
  }

  drawPotholeParticles() {
    const context = this.context;
    for (const particle of this.potholeParticles) {
      const fade = Math.max(0, 1 - particle.elapsed / particle.duration);
      context.save();
      context.globalAlpha = fade * 0.32;
      context.strokeStyle = particle.color;
      context.lineWidth = Math.max(1, particle.radius * 0.52);
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(particle.previousX, particle.previousY);
      context.lineTo(particle.x, particle.y);
      context.stroke();
      context.restore();

      context.save();
      context.translate(particle.x, particle.y);
      context.rotate(particle.angle);
      context.globalAlpha = fade;
      context.fillStyle = particle.color;
      context.strokeStyle = particle.color;
      context.beginPath();
      const dropletShapes = [
        [[-0.72, -0.2], [-0.34, -0.72], [0.18, -1], [0.76, -0.42], [0.82, 0.22], [0.34, 0.72], [-0.38, 0.62]],
        [[-0.9, -0.16], [-0.42, -0.64], [0.12, -0.9], [0.72, -0.28], [0.68, 0.42], [0.08, 0.86], [-0.54, 0.48]],
        [[-0.76, -0.32], [-0.22, -0.82], [0.44, -0.72], [0.88, -0.12], [0.54, 0.62], [-0.12, 0.78], [-0.72, 0.36]],
      ];
      const dropletShape = dropletShapes[particle.shape];
      dropletShape.forEach(([x, y], index) => {
        const horizontalScale = particle.isMud ? 1.22 : 0.72;
        const verticalScale = particle.isMud ? 0.72 : 1.3;
        const pointX = x * particle.radius * horizontalScale;
        const pointY = y * particle.radius * verticalScale;
        if (index === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      });
      context.closePath();
      context.fill();
      if (!particle.isMud) {
        context.strokeStyle = 'rgba(218, 229, 220, 0.72)';
        context.lineWidth = 0.7;
        context.stroke();
      }
      context.restore();
    }
  }

  updateFuelOutStop(deltaTime) {
    this.fuelOutElapsed = Math.min(
      FUEL_EMPTY_STOP_DURATION,
      this.fuelOutElapsed + deltaTime,
    );
    const remainingRatio = 1 - this.fuelOutElapsed / FUEL_EMPTY_STOP_DURATION;
    this.road.scrollSpeed = this.activeRoadSpeed * remainingRatio;
    this.obstacles.speed = this.activeRoadSpeed * remainingRatio;

    if (this.fuelOutElapsed >= FUEL_EMPTY_STOP_DURATION) {
      this.gameOver = true;
      this.defeatReason = 'fuel';
      this.opportunitiesRemaining = Math.max(0, this.opportunitiesRemaining - 1);
      this.car.pressedKeys.clear();
      this.car.controlLocked = true;
      this.cancelCollisionReaction();
      this.car.controlLocked = true;
    }
  }

  beginStructuralFailure() {
    if (this.structuralFailureElapsed !== null || this.gameOver) {
      return false;
    }

    this.structuralFailureElapsed = 0;
    this.defeatReason = 'structural';
    this.car.pressedKeys.clear();
    this.cancelCollisionReaction();
    this.car.controlLocked = true;
    return true;
  }

  updateStructuralFailure(deltaTime) {
    this.structuralFailureElapsed = Math.min(
      STRUCTURAL_FAILURE_STOP_DURATION,
      this.structuralFailureElapsed + Math.max(0, deltaTime),
    );
    const remainingRatio = 1 - this.structuralFailureElapsed / STRUCTURAL_FAILURE_STOP_DURATION;
    this.road.scrollSpeed = this.activeRoadSpeed * remainingRatio;
    this.obstacles.speed = this.activeRoadSpeed * remainingRatio;
    this.road.update(deltaTime);
    this.obstacles.update(deltaTime);

    if (this.structuralFailureElapsed >= STRUCTURAL_FAILURE_STOP_DURATION) {
      this.gameOver = true;
      this.opportunitiesRemaining = Math.max(0, this.opportunitiesRemaining - 1);
      this.car.pressedKeys.clear();
      this.cancelCollisionReaction();
      this.car.controlLocked = true;
    }
  }

  addTankDamage(amount) {
    const previousDamage = this.tankDamage;
    this.tankDamage = Math.min(100, this.tankDamage + amount);
    for (const threshold of Object.keys(TANK_DAMAGE_WARNINGS).map(Number)) {
      if (previousDamage < threshold && this.tankDamage >= threshold) {
        this.fuelNotifications.push({
          text: TANK_DAMAGE_WARNINGS[threshold],
          elapsed: 0,
          duration: FUEL_NOTIFICATION_DURATION,
        });
      }
    }
  }

  recoverFuel(amount) {
    const previousFuel = this.fuel;
    this.fuel = Math.min(100, this.fuel + amount);
    const recovered = Math.round(this.fuel - previousFuel);
    this.fuelNotifications.push({
      text: recovered > 0 ? `COMBUSTIBLE +${recovered} %` : 'COMBUSTIBLE AL MÁXIMO',
      elapsed: 0,
      duration: FUEL_NOTIFICATION_DURATION,
    });
  }

  updateFuelStains(deltaTime) {
    for (const stain of this.fuelStains) {
      stain.elapsed += deltaTime;
      stain.y += this.road.scrollSpeed * deltaTime;
    }
    for (const point of this.fuelTrail) {
      point.elapsed += deltaTime;
      point.y += this.road.scrollSpeed * deltaTime;
    }
    this.fuelStains = this.fuelStains.filter((stain) => (
      stain.elapsed < FUEL_STAIN_DURATION && stain.y < this.canvasHeight + stain.radius
    ));
    this.fuelTrail = this.fuelTrail.filter((point) => (
      point.elapsed < FUEL_STAIN_DURATION && point.y < this.canvasHeight + 30
    ));
    for (const notification of this.fuelNotifications) {
      notification.elapsed += deltaTime;
    }
    this.fuelNotifications = this.fuelNotifications.filter(
      (notification) => notification.elapsed < notification.duration,
    );

    if (!this.fuelConsumptionEnabled || this.fuel <= 0 || this.tankDamage === 0) {
      return;
    }

    if (this.tankDamage > 50) {
      this.fuelTrailTimer += deltaTime;
      while (this.fuelTrailTimer >= FUEL_TRAIL_SAMPLE_INTERVAL) {
        this.fuelTrailTimer -= FUEL_TRAIL_SAMPLE_INTERVAL;
        this.fuelTrail.unshift({ x: this.car.x, y: this.car.y + 72, elapsed: 0 });
      }
      return;
    }

    const interval = this.getFuelStainInterval();
    if (interval === null) {
      return;
    }
    this.fuelStainTimer += deltaTime;
    while (this.fuelStainTimer >= interval) {
      this.fuelStainTimer -= interval;
      this.fuelStains.push({
        x: this.car.x + (Math.random() - 0.5) * 28,
        y: this.car.y + 72,
        radius: 8 + Math.random() * 7,
        elapsed: 0,
      });
    }
  }

  setFuelConsumptionEnabled(enabled) {
    this.fuelConsumptionEnabled = Boolean(enabled);
    if (!this.fuelConsumptionEnabled && this.fuelOutElapsed !== null) {
      this.fuelOutElapsed = null;
      this.road.scrollSpeed = this.activeRoadSpeed;
      this.obstacles.speed = this.activeRoadSpeed;
      this.car.controlLocked = this.collisionReaction !== null;
    }
  }

  checkCollisions() {
    const carBounds = this.car.getCollisionBounds();
    for (const obstacleId of this.potholePasses) {
      const pothole = this.obstacles.items.find((item) => item.id === obstacleId);
      if (!pothole || this.obstacles.getCollisionBounds(pothole).top > carBounds.bottom) {
        this.potholePasses.delete(obstacleId);
      }
    }
    const sinkholeZones = new Map();
    const potholeWheelContacts = new Map();
    const obstacleCollisions = this.obstacles.getCollisions(carBounds).filter((obstacle) => {
      if (obstacle.type === 'pothole') {
        const wheelContacts = this.obstacles.getPotholeWheelContacts(obstacle, this.car);
        if (wheelContacts.length === 0) {
          return false;
        }
        potholeWheelContacts.set(obstacle.id, wheelContacts);
        return true;
      }

      if (obstacle.type !== 'sinkhole') {
        return true;
      }

      const zone = this.obstacles.getSinkholeContactZone(obstacle, this.car);
      if (!zone) {
        return false;
      }
      sinkholeZones.set(obstacle.id, zone);
      return true;
    });
    const collisions = [
      ...obstacleCollisions,
      ...this.road.getHazardousPuddleCollisions(carBounds),
    ];
    const currentContacts = new Set(collisions.map((obstacle) => obstacle.id));

    for (const obstacle of collisions) {
      const sinkholeZone = sinkholeZones.get(obstacle.id);
      const isSinkholeInterior = obstacle.type === 'sinkhole' && sinkholeZone === 'interior';
      const isNewContact = !this.activeContacts.has(obstacle.id);
      const isFirstPotholePass = obstacle.type === 'pothole'
        && !this.potholePasses.has(obstacle.id);
      if (obstacle.type === 'pothole' && isNewContact && isFirstPotholePass) {
        this.createPotholeSplash(potholeWheelContacts.get(obstacle.id) ?? []);
        this.potholePasses.add(obstacle.id);
      } else if (obstacle.type === 'pothole' && !isFirstPotholePass) {
        continue;
      }
      const canApplyDamage = isNewContact && !this.car.isInvulnerable;
      const bluntImpact = BLUNT_OBSTACLE_TYPES.has(obstacle.type)
        ? this.resolveBluntCollision(obstacle, carBounds, canApplyDamage)
        : null;
      const sinkholeOverridesReaction = isSinkholeInterior
        && this.collisionReaction !== null;
      if (!isSinkholeInterior && this.activeContacts.has(obstacle.id)) {
        continue;
      }
      if (!isSinkholeInterior && this.car.isInvulnerable) {
        if (obstacle.type === 'branch') {
          this.obstacles.breakBranch(obstacle);
        } else if (obstacle.type === 'debris') {
          this.obstacles.breakDebris(obstacle);
        }
        continue;
      }

      if (isSinkholeInterior) {
        if (sinkholeOverridesReaction) {
          this.cancelCollisionReaction();
        }
        this.car.invulnerabilityRemaining = 0;
      }

      const damageType = obstacle.type === 'sinkhole' && sinkholeZone === 'edge'
        ? 'sinkholeEdge'
        : obstacle.type;
      const damageApplied = this.car.takeDamage(OBSTACLE_DAMAGE[damageType]);
      if (!damageApplied && this.car.life > 0) {
        continue;
      }
      if (obstacle.type === 'branch') {
        this.obstacles.breakBranch(obstacle);
      } else if (obstacle.type === 'debris') {
        this.obstacles.breakDebris(obstacle);
      }

      if (damageApplied && obstacle.type === 'rock') {
        this.addTankDamage(TANK_DAMAGE_PER_ROCK_HIT);
        if (this.tankDamage >= 100) {
          this.gameOver = true;
          this.defeatReason = 'tank';
          this.opportunitiesRemaining = Math.max(0, this.opportunitiesRemaining - 1);
          this.car.pressedKeys.clear();
          this.cancelCollisionReaction();
          this.car.controlLocked = true;
          break;
        }
      }

      if (damageApplied && Object.hasOwn(STRUCTURAL_DAMAGE_PER_HIT, obstacle.type)) {
        const structuralDamage = STRUCTURAL_DAMAGE_PER_HIT[obstacle.type];
        const dentX = Math.max(-34, Math.min(34, (bluntImpact?.impactX ?? obstacle.x) - this.car.x));
        const impactY = bluntImpact?.impactY ?? obstacle.y;
        const dentY = Math.max(-68, Math.min(68, impactY - this.car.y));
        const hitSide = Math.abs(dentX) > 8
          ? Math.sign(dentX)
          : -(bluntImpact?.playerDirection ?? 1);
        this.car.addStructuralDamage(structuralDamage);
        this.car.addBodyDent({
          x: dentX,
          y: dentY,
          side: hitSide,
          strength: obstacle.type === 'vehicle' ? 1 : 0.68,
        });
      }

      if (damageApplied && this.car.structuralDamage >= 100) {
        this.beginStructuralFailure();
        break;
      }

      if (this.car.life <= 0) {
        this.gameOver = true;
        this.defeatReason = 'life';
        this.opportunitiesRemaining = Math.max(0, this.opportunitiesRemaining - 1);
        this.car.pressedKeys.clear();
        this.cancelCollisionReaction();
        if (isSinkholeInterior) {
          this.sinkholeFall = {
            elapsed: 0,
            progress: 0,
            complete: false,
            startX: this.car.x,
            startY: this.car.y,
            targetX: obstacle.x,
            targetY: obstacle.y + obstacle.animationOffset,
          };
        }
        break;
      }

      if (damageApplied && !this.collisionReaction) {
        const reactionObstacle = damageType === obstacle.type
          ? obstacle
          : { ...obstacle, type: damageType };
        this.startCollisionReaction(reactionObstacle, bluntImpact);
      }
    }

    this.activeContacts = currentContacts;

    if (!this.gameOver && this.structuralFailureElapsed === null) {
      for (const supply of this.obstacles.collectSupplies(carBounds)) {
        this.car.heal(supply.recovery);
        if (supply.type === 'supplyCrate') {
          this.recoverFuel(30);
        }
      }
    }
  }

  resolveBluntCollision(obstacle, carBounds, isImpact = false) {
    const initialBounds = this.obstacles.getCollisionBounds(obstacle);
    const overlapX = Math.min(carBounds.right, initialBounds.right)
      - Math.max(carBounds.left, initialBounds.left);
    const overlapY = Math.min(carBounds.bottom, initialBounds.bottom)
      - Math.max(carBounds.top, initialBounds.top);

    if (overlapX <= 0 || overlapY <= 0) {
      return null;
    }

    const impactX = obstacle.x;
    const impactY = obstacle.y + (obstacle.animationOffset ?? 0);
    const playerDirection = this.car.x < obstacle.x ? -1 : 1;
    const minimumShift = isImpact ? (obstacle.type === 'vehicle' ? 38 : 30) : 0;
    const rotationAmount = isImpact ? (obstacle.type === 'vehicle' ? 0.14 : 0.18) : 0;
    const holdDuration = isImpact ? REACTION_DURATIONS[obstacle.type] : 0;

    this.obstacles.applyImpactShift(
      obstacle,
      -playerDirection,
      Math.max(minimumShift, overlapX + COLLISION_SEPARATION_GAP),
      rotationAmount,
      holdDuration,
    );

    let resolvedBounds = this.obstacles.getCollisionBounds(obstacle);
    const stillOverlapping = carBounds.left < resolvedBounds.right
      && carBounds.right > resolvedBounds.left
      && carBounds.top < resolvedBounds.bottom
      && carBounds.bottom > resolvedBounds.top;

    if (stillOverlapping) {
      const halfHeight = (resolvedBounds.bottom - resolvedBounds.top) / 2;
      const centerY = obstacle.y + (obstacle.animationOffset ?? 0);
      const pushUpCenter = carBounds.top - halfHeight - COLLISION_SEPARATION_GAP;
      const pushDownCenter = carBounds.bottom + halfHeight + COLLISION_SEPARATION_GAP;
      const targetCenter = Math.abs(centerY - pushUpCenter) <= Math.abs(centerY - pushDownCenter)
        ? pushUpCenter
        : pushDownCenter;

      obstacle.y = targetCenter - (obstacle.animationOffset ?? 0);
      obstacle.impactHoldRemaining = Math.max(
        obstacle.impactHoldRemaining ?? 0,
        holdDuration,
      );
      resolvedBounds = this.obstacles.getCollisionBounds(obstacle);
    }

    return {
      resolved: true,
      impactX,
      impactY,
      playerDirection,
      separated: !(carBounds.left < resolvedBounds.right
        && carBounds.right > resolvedBounds.left
        && carBounds.top < resolvedBounds.bottom
        && carBounds.bottom > resolvedBounds.top),
    };
  }

  startCollisionReaction(obstacle, physicalImpact = null) {
    const { type } = obstacle;
    if (!Object.hasOwn(REACTION_DURATIONS, type)) {
      return;
    }

    const impactY = physicalImpact?.impactY ?? (obstacle.y === undefined
      ? this.car.y
      : obstacle.y + (obstacle.animationOffset ?? 0));
    const playerDirection = physicalImpact?.playerDirection ?? (this.car.x < (obstacle.x ?? this.road.x + this.road.width / 2)
      ? -1
      : 1);
    const reaction = {
      type,
      duration: REACTION_DURATIONS[type],
      elapsed: 0,
      direction: playerDirection,
      impactX: physicalImpact?.impactX ?? obstacle.x ?? this.car.x,
      impactY,
      wheelName: null,
      wheelDirection: 0,
    };

    if (type === 'vehicle' && !physicalImpact?.resolved) {
      this.obstacles.applyImpactShift(obstacle, -playerDirection, 38, 0.14, reaction.duration);
    } else if (type === 'trunk' && !physicalImpact?.resolved) {
      this.obstacles.applyImpactShift(obstacle, -playerDirection, 30, 0.18, reaction.duration);
    } else if (type === 'pothole') {
      const wheel = this.findPotholeWheel(obstacle);
      reaction.wheelName = wheel?.name ?? null;
      reaction.wheelDirection = wheel
        ? (wheel.front ? (wheel.left ? -1 : 1) : (wheel.left ? 1 : -1))
        : (Math.random() < 0.5 ? -1 : 1);
    } else if (type === 'sinkholeEdge') {
      reaction.direction = this.car.x < obstacle.x ? -1 : 1;
    }

    this.collisionReaction = reaction;
    this.car.controlLocked = type !== 'pothole';
  }

  findPotholeWheel(obstacle) {
    const cosine = Math.cos(obstacle.rotation ?? 0);
    const sine = Math.sin(obstacle.rotation ?? 0);
    const wheelContacts = this.car.getWheelPositions().map((wheel) => {
      const offsetX = wheel.x - obstacle.x;
      const offsetY = wheel.y - (obstacle.y + (obstacle.animationOffset ?? 0));
      const localX = offsetX * cosine + offsetY * sine;
      const localY = -offsetX * sine + offsetY * cosine;
      const withinWheelArea = Math.abs(localX) <= obstacle.width / 2 + 7
        && Math.abs(localY) <= obstacle.height / 2 + 17;

      return {
        ...wheel,
        withinWheelArea,
        distance: localX * localX + localY * localY,
      };
    }).filter((wheel) => wheel.withinWheelArea);

    return wheelContacts.sort((first, second) => first.distance - second.distance)[0] ?? null;
  }

  updateCollisionReaction(deltaTime) {
    if (!this.collisionReaction) {
      return;
    }

    this.collisionReaction.elapsed = Math.min(
      this.collisionReaction.duration,
      this.collisionReaction.elapsed + Math.max(0, deltaTime),
    );
    if (this.collisionReaction.elapsed >= this.collisionReaction.duration) {
      this.cancelCollisionReaction();
    }
  }

  cancelCollisionReaction() {
    this.collisionReaction = null;
    this.car.controlLocked = false;
  }

  getCollisionReactionPose() {
    const reaction = this.collisionReaction;
    if (!reaction) {
      return null;
    }

    const progress = Math.min(1, reaction.elapsed / reaction.duration);
    const recovery = (1 - progress) ** 2;
    const oscillation = Math.sin(progress * Math.PI * 8) * recovery;
    let offsetX = 0;
    let offsetY = 0;
    let rotation = 0;

    if (reaction.type === 'vehicle') {
      offsetX = reaction.direction * (19 * recovery + 5 * oscillation);
      offsetY = 27 * recovery + 8 * oscillation;
      rotation = -reaction.direction * 0.16 * recovery + oscillation * 0.05;
    } else if (reaction.type === 'trunk') {
      offsetX = reaction.direction * 10 * recovery;
      offsetY = 27 * recovery + 7 * oscillation;
      rotation = -reaction.direction * 0.15 * recovery + oscillation * 0.045;
    } else if (reaction.type === 'puddle') {
      const skid = Math.sin(progress * Math.PI);
      offsetX = reaction.direction * 18 * skid;
      offsetY = 5 * skid;
      rotation = reaction.direction * 0.2 * skid;
    } else if (reaction.type === 'pothole') {
      const suspensionRecovery = 1 - progress;
      offsetY = -12 * Math.sin(progress * Math.PI * 2) * suspensionRecovery
        + 3.5 * Math.sin(progress * Math.PI * 4) * suspensionRecovery;
      rotation = reaction.wheelDirection * 0.13 * Math.sin(progress * Math.PI);
    } else if (reaction.type === 'sinkholeEdge') {
      offsetX = reaction.direction * (7 * recovery + 2.5 * oscillation);
      offsetY = 9 * recovery + 3 * oscillation;
      rotation = -reaction.direction * 0.075 * recovery + oscillation * 0.025;
    }

    const visualHalfWidth = Math.max(
      56,
      43 * Math.abs(Math.cos(rotation)) + 78 * Math.abs(Math.sin(rotation)),
    );
    const minimumX = this.road.x + visualHalfWidth;
    const maximumX = this.road.x + this.road.width - visualHalfWidth;
    offsetX = Math.max(minimumX - this.car.x, Math.min(maximumX - this.car.x, offsetX));

    return { offsetX, offsetY, rotation };
  }

  togglePause() {
    if (this.gameOver || this.levelComplete) {
      return false;
    }

    this.paused = !this.paused;
    return true;
  }

  handleCanvasPointerDown(event) {
    if (!this.canvas) {
      return;
    }

    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const point = {
      x: (event.clientX - rect.left) * this.canvasWidth / rect.width,
      y: (event.clientY - rect.top) * this.canvasHeight / rect.height,
    };

    if (this.gameOver) {
      const fallFinished = !this.sinkholeFall || this.sinkholeFall.complete;
      if (fallFinished && this.isInsideButton(point, this.getDefeatButtonBounds())) {
        event.preventDefault();
        if (this.opportunitiesRemaining > 0) {
          this.retryCurrentLevel();
        } else {
          this.startNewGame();
        }
      }
    }

    if (this.levelComplete && this.currentLevel === 1) {
      if (this.isInsideButton(point, this.getContinueButtonBounds())) {
        event.preventDefault();
        this.startLevelTwo();
      }
      return;
    }

    if (
      !this.gameOver
      && !this.levelComplete
      && this.isInsideButton(point, this.getPauseButtonBounds())
    ) {
      event.preventDefault();
      this.togglePause();
    }
  }

  getPauseButtonBounds() {
    const scale = this.getCanvasScale();
    const size = 64 * scale;

    return {
      x: this.canvasWidth - 22 - size,
      y: 88,
      width: size,
      height: size,
    };
  }

  getCanvasScale() {
    const rect = this.canvas?.getBoundingClientRect();
    return rect?.width > 0 ? this.canvasWidth / rect.width : 1;
  }

  getDefeatButtonBounds() {
    const scale = this.getCanvasScale();
    const panelWidth = Math.min(560, this.canvasWidth - 48);
    const width = Math.min(panelWidth - 40, Math.max(260, 240 * scale));
    const height = Math.max(56, 48 * scale);

    return {
      x: (this.canvasWidth - width) / 2,
      y: this.canvasHeight / 2 + 24,
      width,
      height,
    };
  }

  getContinueButtonBounds() {
    const rect = this.canvas?.getBoundingClientRect();
    const scale = rect?.width > 0 ? this.canvasWidth / rect.width : 1;
    const width = 260;
    const height = Math.max(56, 48 * scale);

    return {
      x: (this.canvasWidth - width) / 2,
      y: this.canvasHeight / 2 + 58,
      width,
      height,
    };
  }

  isInsideButton(point, button) {
    return point.x >= button.x
      && point.x <= button.x + button.width
      && point.y >= button.y
      && point.y <= button.y + button.height;
  }

  startLevelTwo() {
    if (!this.levelComplete || this.currentLevel !== 1) {
      return false;
    }

    this.currentLevel = 2;
    this.levelDuration = LEVEL_TWO_DURATION;
    this.levelElapsed = 0;
    this.levelComplete = false;
    this.paused = false;
    this.startLevelRun({ restoreCar: false, speed: LEVEL_TWO_SPEED });
    return true;
  }

  startLevelRun({ restoreCar, speed }) {
    this.gameOver = false;
    this.levelComplete = false;
    this.paused = false;
    this.levelElapsed = 0;
    this.activeRoadSpeed = speed;
    this.cancelCollisionReaction();
    if (restoreCar) {
      this.car.resetForRetry();
      this.structuralFailureElapsed = null;
      this.fuel = 100;
      this.tankDamage = 0;
      this.fuelConsumptionEnabled = true;
      this.fuelOutElapsed = null;
      this.fuelStainTimer = 0;
      this.fuelStains = [];
      this.fuelTrailTimer = 0;
      this.fuelTrail = [];
      this.fuelNotifications = [];
      this.defeatReason = 'life';
    } else {
      this.car.pressedKeys.clear();
    }

    this.road.reset(this.currentLevel, speed);
    this.obstacles.startLevel(this.currentLevel, speed);
    this.activeContacts.clear();
    this.sinkholeFall = null;
    this.lastFrameTime = null;
    requestAnimationFrame((time) => this.frame(time));
  }

  retryCurrentLevel() {
    if (!this.gameOver || this.opportunitiesRemaining <= 0) {
      return false;
    }

    const structuralFailureDefeat = this.defeatReason === 'structural';
    if (structuralFailureDefeat) {
      this.car.structuralDamage = 80;
    }

    this.gameOver = false;
    this.levelComplete = false;
    this.paused = false;
    this.car.resetForRetry();
    this.structuralFailureElapsed = null;
    this.cancelCollisionReaction();
    this.sinkholeFall = null;
    if (structuralFailureDefeat) {
      this.road.scrollSpeed = this.activeRoadSpeed;
      this.obstacles.speed = this.activeRoadSpeed;
    } else {
      this.road.reset(this.currentLevel, this.activeRoadSpeed);
    }
    this.obstacles.clearActiveObjects();
    this.obstacles.speed = this.activeRoadSpeed;
    this.activeContacts.clear();
    this.potholePasses.clear();
    this.fuelStains = [];
    this.fuelTrail = [];
    this.fuelNotifications = [];
    this.defeatReason = 'life';
    this.lastFrameTime = null;
    requestAnimationFrame((time) => this.frame(time));
    return true;
  }

  startNewGame() {
    if (!this.gameOver || this.opportunitiesRemaining > 0) {
      return false;
    }

    this.opportunitiesRemaining = INITIAL_OPPORTUNITIES;
    this.currentLevel = 1;
    this.levelDuration = LEVEL_ONE_DURATION;
    if (Object.hasOwn(this, 'score')) {
      this.score = 0;
    }
    this.car.clearMudMarks();
    this.car.clearAccumulatedDamage();
    this.potholeParticles = [];
    this.potholeStains = [];
    this.startLevelRun({ restoreCar: true, speed: this.initialRoadSpeed });
    return true;
  }

  draw() {
    this.context.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
    this.road.draw(this.context);
    this.drawPotholeStains();
    this.obstacles.draw(this.context);
    this.drawFuelStains();
    this.obstacles.drawSupplies(this.context);
    if (this.sinkholeFall) {
      if (!this.sinkholeFall.complete) {
        this.drawFallingCar();
      }
    } else {
      this.car.draw(this.context, { pose: this.getCollisionReactionPose() });
    }
    this.drawPotholeParticles();
    this.drawCollisionReactionEffect();
    this.drawHealthBar();
    this.drawOpportunitiesIndicator();
    this.drawFuelHud();
    this.drawLevelHud();
    this.drawFuelNotifications();

    if (this.gameOver && (!this.sinkholeFall || this.sinkholeFall.complete)) {
      this.drawDefeatNotice();
    } else if (this.levelComplete) {
      this.drawLevelCompleteNotice();
    } else if (this.paused) {
      this.drawPauseNotice();
    }

    if (!this.gameOver && !this.levelComplete) {
      this.drawPauseButton();
    }
  }

  drawFallingCar() {
    const fall = this.sinkholeFall;
    const progress = fall.progress;
    const easedProgress = progress * progress * (3 - 2 * progress);
    const centerX = fall.startX + (fall.targetX - fall.startX) * easedProgress;
    const centerY = fall.startY + (fall.targetY - fall.startY) * easedProgress;
    const scaleX = 1 - easedProgress * 0.72;
    const scaleY = 1 - easedProgress * 0.78;

    this.context.save();
    this.context.globalAlpha = 1 - easedProgress * 0.2;
    this.context.translate(centerX, centerY);
    this.context.rotate(-0.12 * easedProgress);
    this.context.scale(scaleX, scaleY);
    this.context.translate(-this.car.x, -this.car.y);
    this.car.draw(this.context, { forceVisible: true });
    this.context.restore();
  }

  drawCollisionReactionEffect() {
    const reaction = this.collisionReaction;
    if (!reaction || reaction.type === 'pothole' || reaction.type === 'sinkholeEdge') {
      return;
    }

    const progress = Math.min(1, reaction.elapsed / reaction.duration);
    const fade = 1 - progress;
    const spread = 10 + progress * 20;
    const context = this.context;

    context.save();
    context.globalAlpha = fade * 0.8;
    context.translate(reaction.impactX, reaction.impactY);

    if (reaction.type === 'vehicle') {
      context.strokeStyle = '#f0d293';
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(0, 0, spread * 0.72, 0, Math.PI * 2);
      context.stroke();

      context.beginPath();
      context.moveTo(-spread, -spread * 0.55);
      context.lineTo(-spread * 0.28, -spread * 0.14);
      context.moveTo(spread, -spread * 0.5);
      context.lineTo(spread * 0.3, -spread * 0.12);
      context.moveTo(-spread * 0.92, spread * 0.3);
      context.lineTo(-spread * 0.35, spread * 0.12);
      context.moveTo(spread * 0.9, spread * 0.28);
      context.lineTo(spread * 0.34, spread * 0.1);
      context.stroke();
    } else if (reaction.type === 'trunk') {
      context.fillStyle = 'rgba(174, 163, 139, 0.72)';
      for (const [x, y, radius] of [
        [-0.78, 0.18, 5],
        [-0.38, -0.3, 6],
        [0.05, 0.08, 7],
        [0.48, -0.24, 5],
        [0.82, 0.22, 4],
      ]) {
        context.beginPath();
        context.ellipse(
          x * spread,
          y * spread,
          radius * fade + 1,
          radius * fade * 0.65 + 1,
          0,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
    } else if (reaction.type === 'puddle') {
      context.strokeStyle = 'rgba(178, 220, 229, 0.88)';
      context.lineWidth = 2.5;
      for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(0, 0);
        context.quadraticCurveTo(side * spread * 0.5, -spread * 0.85, side * spread, -spread * 0.58);
        context.moveTo(0, 2);
        context.quadraticCurveTo(side * spread * 0.58, -spread * 0.15, side * spread * 1.12, spread * 0.05);
        context.stroke();
      }

      context.fillStyle = 'rgba(153, 205, 218, 0.9)';
      const droplets = [
        [-1, -0.5, 3.3], [-1, 0.28, 2.6], [-0.48, -0.95, 2.8],
        [0.48, -0.95, 2.8], [1, -0.5, 3.3], [1, 0.28, 2.6],
      ];
      for (const [side, vertical, radius] of droplets) {
        const distance = spread * (0.25 + progress * 0.78);
        context.beginPath();
        context.ellipse(
          side * distance,
          vertical * spread * (0.35 + progress * 0.65),
          radius * fade + 0.4,
          radius * fade * 1.45 + 0.5,
          side * 0.35,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
    }

    context.restore();
  }

  drawFuelStains() {
    const context = this.context;
    if (this.tankDamage > 50) {
      const severity = Math.min(1, (this.tankDamage - 50) / 50);
      const width = this.tankDamage <= 80
        ? 24 + ((this.tankDamage - 50) / 30) * 18
        : 42 + ((this.tankDamage - 80) / 20) * 22;
      const red = Math.round(17 - severity * 14);
      const green = Math.round(20 - severity * 16);
      const blue = Math.round(21 - severity * 16);

      context.save();
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = width;
      context.strokeStyle = `rgb(${red}, ${green}, ${blue})`;
      for (let index = 0; index < this.fuelTrail.length - 1; index += 1) {
        const point = this.fuelTrail[index];
        const nextPoint = this.fuelTrail[index + 1];
        const age = (point.elapsed + nextPoint.elapsed) / 2;
        context.globalAlpha = (0.78 + severity * 0.22)
          * Math.max(0, 1 - age / FUEL_STAIN_DURATION);
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineTo(nextPoint.x, nextPoint.y);
        context.stroke();
      }
      context.restore();
      return;
    }

    const spotProgress = Math.max(0, Math.min(1, (this.tankDamage - 20) / 30));
    const spotRadiusScale = 1 + spotProgress * 0.75;
    const spotAlpha = 0.42 + spotProgress * 0.38;
    const red = Math.round(23 - spotProgress * 17);
    const green = Math.round(27 - spotProgress * 20);
    const blue = Math.round(29 - spotProgress * 21);

    for (const stain of this.fuelStains) {
      const alpha = Math.min(spotAlpha, (1 - stain.elapsed / FUEL_STAIN_DURATION) * spotAlpha);
      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = `rgb(${red}, ${green}, ${blue})`;
      context.beginPath();
      context.ellipse(
        stain.x,
        stain.y,
        stain.radius * 1.55 * spotRadiusScale,
        stain.radius * 0.7 * spotRadiusScale,
        -0.2,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.fillStyle = `rgba(112, 128, 131, ${0.52 - spotProgress * 0.3})`;
      context.beginPath();
      context.ellipse(
        stain.x - stain.radius * 0.2,
        stain.y - stain.radius * 0.12,
        stain.radius * 0.58 * spotRadiusScale,
        stain.radius * 0.16 * spotRadiusScale,
        -0.2,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.restore();
    }
  }

  drawFuelNotifications() {
    const notification = this.fuelNotifications.at(-1);
    if (!notification) {
      return;
    }
    const progress = notification.elapsed / notification.duration;
    const alpha = Math.min(1, progress * 5, (1 - progress) * 5);
    const y = this.canvasHeight - 92;
    this.context.save();
    this.context.globalAlpha = alpha;
    this.context.font = 'bold 18px monospace';
    this.context.textAlign = 'center';
    this.context.textBaseline = 'middle';
    this.context.fillStyle = 'rgba(20, 22, 22, 0.92)';
    const textWidth = this.context.measureText(notification.text).width;
    this.context.beginPath();
    this.context.roundRect(this.canvasWidth / 2 - textWidth / 2 - 18, y - 18, textWidth + 36, 36, 5);
    this.context.fill();
    this.context.fillStyle = '#e4dfcf';
    this.context.fillText(notification.text, this.canvasWidth / 2, y);
    this.context.restore();
  }

  drawFuelHud() {
    const x = HEALTH_BAR.x;
    const y = HEALTH_BAR.y + HEALTH_BAR.height + 8 + 34 + 6;
    const width = HEALTH_BAR.width;
    const height = 78;
    const padding = 8;
    const barWidth = width - padding * 2;
    const fuelRatio = Math.max(0, Math.min(1, this.fuel / 100));
    const tankRatio = Math.max(0, Math.min(1, this.tankDamage / 100));
    const structuralRatio = Math.max(0, Math.min(1, this.car.structuralDamage / 100));

    this.context.save();
    this.context.fillStyle = 'rgba(20, 22, 22, 0.94)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(x, y, width, height, 5);
    this.context.fill();
    this.context.stroke();

    this.context.font = 'bold 11px monospace';
    this.context.textBaseline = 'top';
    this.context.textAlign = 'left';
    this.context.fillStyle = '#e4dfcf';
    this.context.fillText(`COMBUSTIBLE ${Math.ceil(this.fuel)} %`, x + padding, y + 6);
    this.context.fillStyle = '#393c3d';
    this.context.fillRect(x + padding, y + 22, barWidth, 9);
    this.context.fillStyle = this.fuel > 25 ? '#b99a4a' : '#a84b43';
    this.context.fillRect(x + padding, y + 22, barWidth * fuelRatio, 9);

    this.context.fillStyle = '#e4dfcf';
    this.context.fillText(`DAÑO DEL TANQUE ${this.tankDamage} %`, x + padding, y + 36);
    this.context.fillStyle = '#393c3d';
    this.context.fillRect(x + padding + 133, y + 38, barWidth - 133, 8);
    this.context.fillStyle = tankRatio > 0.6 ? '#a84b43' : '#947a4d';
    this.context.fillRect(x + padding + 133, y + 38, (barWidth - 133) * tankRatio, 8);

    this.context.fillStyle = '#e4dfcf';
    this.context.fillText(`DAÑO ESTRUCTURAL ${this.car.structuralDamage} %`, x + padding, y + 52);
    this.context.fillStyle = '#393c3d';
    this.context.fillRect(x + padding, y + 65, barWidth, 8);
    this.context.fillStyle = structuralRatio > 0.6
      ? '#a84b43'
      : structuralRatio > 0.2
        ? '#b99a4a'
        : '#718f57';
    this.context.fillRect(x + padding, y + 65, barWidth * structuralRatio, 8);
    this.context.restore();
  }

  drawHealthBar() {
    const { x, y, width, height, padding } = HEALTH_BAR;
    const trackWidth = width - padding * 2;
    const trackHeight = 12;
    const trackY = y + height - trackHeight - padding;
    const lifeRatio = Math.max(0, Math.min(1, this.car.life / this.car.maxLife));
    const fillColor = this.car.life > 60
      ? '#718f57'
      : this.car.life > 30
        ? '#b99a4a'
        : '#a84b43';

    this.context.save();
    this.context.fillStyle = 'rgba(20, 22, 22, 0.94)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(x, y, width, height, 5);
    this.context.fill();
    this.context.stroke();

    this.context.fillStyle = '#e4dfcf';
    this.context.font = 'bold 14px monospace';
    this.context.textBaseline = 'top';
    this.context.fillText(`VIDA ${this.car.life} / ${this.car.maxLife}`, x + padding, y + 5);

    this.context.fillStyle = '#393c3d';
    this.context.fillRect(x + padding, trackY, trackWidth, trackHeight);
    this.context.fillStyle = fillColor;
    this.context.fillRect(x + padding, trackY, trackWidth * lifeRatio, trackHeight);
    this.context.restore();
  }

  drawOpportunitiesIndicator() {
    const x = HEALTH_BAR.x;
    const y = HEALTH_BAR.y + HEALTH_BAR.height + 8;
    const width = 172;
    const height = 34;

    this.context.save();
    this.context.fillStyle = 'rgba(20, 22, 22, 0.94)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(x, y, width, height, 5);
    this.context.fill();
    this.context.stroke();
    this.context.fillStyle = '#e4dfcf';
    this.context.font = 'bold 12px monospace';
    this.context.textAlign = 'left';
    this.context.textBaseline = 'middle';
    this.context.fillText('INTENTOS', x + 9, y + height / 2);

    for (let index = 0; index < INITIAL_OPPORTUNITIES; index += 1) {
      const heartX = x + 91 + index * 23;
      const heartY = y + height / 2;
      this.context.beginPath();
      this.context.moveTo(heartX, heartY + 7);
      this.context.bezierCurveTo(heartX - 3, heartY + 4, heartX - 9, heartY, heartX - 9, heartY - 4);
      this.context.bezierCurveTo(heartX - 9, heartY - 11, heartX - 1, heartY - 11, heartX, heartY - 5);
      this.context.bezierCurveTo(heartX + 1, heartY - 11, heartX + 9, heartY - 11, heartX + 9, heartY - 4);
      this.context.bezierCurveTo(heartX + 9, heartY, heartX + 3, heartY + 4, heartX, heartY + 7);
      this.context.closePath();
      this.context.fillStyle = index < this.opportunitiesRemaining ? '#bd5148' : '#4b4742';
      this.context.fill();
      this.context.strokeStyle = '#d1c9b8';
      this.context.lineWidth = 1;
      this.context.stroke();
    }
    this.context.restore();
  }

  drawLevelHud() {
    const width = 244;
    const height = 42;
    const x = this.canvasWidth - 22 - width;
    const y = 22;
    const padding = 10;
    const remainingSeconds = Math.ceil(
      Math.max(0, this.levelDuration - this.levelElapsed),
    );
    const minutes = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
    const seconds = String(remainingSeconds % 60).padStart(2, '0');
    const progress = Math.max(0, Math.min(1, this.levelElapsed / this.levelDuration));
    const trackY = y + height + 6;
    const trackHeight = 12;
    const trackX = x + 4;
    const trackWidth = width - 8;

    this.context.save();
    this.context.fillStyle = 'rgba(20, 22, 22, 0.94)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(x, y, width, height, 5);
    this.context.fill();
    this.context.stroke();

    this.context.fillStyle = '#e4dfcf';
    this.context.font = 'bold 14px monospace';
    this.context.textBaseline = 'middle';
    this.context.textAlign = 'left';
    this.context.fillText(`NIVEL ${this.currentLevel}`, x + padding, y + height / 2);
    this.context.textAlign = 'right';
    this.context.fillText(`${minutes}:${seconds}`, x + width - padding, y + height / 2);

    this.context.fillStyle = '#393c3d';
    this.context.beginPath();
    this.context.roundRect(trackX, trackY, trackWidth, trackHeight, 5);
    this.context.fill();
    if (progress > 0) {
      this.context.fillStyle = '#718f57';
      this.context.beginPath();
      this.context.roundRect(trackX, trackY, trackWidth * progress, trackHeight, 5);
      this.context.fill();
    }
    this.context.restore();
  }

  drawLevelCompleteNotice() {
    const centerX = this.canvasWidth / 2;
    const centerY = this.canvasHeight / 2;
    const panelWidth = 560;
    const continueButton = this.currentLevel === 1 ? this.getContinueButtonBounds() : null;
    const panelHeight = continueButton
      ? Math.max(240, (58 + continueButton.height) * 2)
      : 176;

    this.context.save();
    this.context.fillStyle = 'rgba(8, 10, 11, 0.62)';
    this.context.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

    this.context.fillStyle = 'rgba(20, 22, 22, 0.97)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(
      centerX - panelWidth / 2,
      centerY - panelHeight / 2,
      panelWidth,
      panelHeight,
      8,
    );
    this.context.fill();
    this.context.stroke();

    this.context.textAlign = 'center';
    this.context.textBaseline = 'middle';
    this.context.font = 'bold 28px monospace';
    this.context.fillStyle = '#e4dfcf';
    this.context.fillText(`NIVEL ${this.currentLevel} COMPLETADO`, centerX, centerY - 58);
    this.context.font = 'bold 16px monospace';
    this.context.fillStyle = '#b9b5a9';
    this.context.fillText(`VIDA ${this.car.life} / ${this.car.maxLife}`, centerX, centerY - 20);

    if (continueButton) {
      this.context.fillStyle = '#64734e';
      this.context.strokeStyle = '#a29e91';
      this.context.lineWidth = 2;
      this.context.beginPath();
      this.context.roundRect(
        continueButton.x,
        continueButton.y,
        continueButton.width,
        continueButton.height,
        8,
      );
      this.context.fill();
      this.context.stroke();
      this.context.font = 'bold 18px monospace';
      this.context.fillStyle = '#f1eee4';
      this.context.fillText(
        'CONTINUAR',
        centerX,
        continueButton.y + continueButton.height / 2,
      );
    }
    this.context.restore();
  }

  drawPauseNotice() {
    const centerX = this.canvasWidth / 2;
    const centerY = this.canvasHeight / 2;

    this.context.save();
    this.context.fillStyle = 'rgba(8, 10, 11, 0.62)';
    this.context.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    this.context.fillStyle = 'rgba(20, 22, 22, 0.97)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(centerX - 180, centerY - 70, 360, 140, 8);
    this.context.fill();
    this.context.stroke();
    this.context.textAlign = 'center';
    this.context.textBaseline = 'middle';
    this.context.font = 'bold 30px monospace';
    this.context.fillStyle = '#e4dfcf';
    this.context.fillText('PAUSA', centerX, centerY);
    this.context.restore();
  }

  drawPauseButton() {
    const touchArea = this.getPauseButtonBounds();
    const scale = this.getCanvasScale();
    const buttonSize = 34 * scale;
    const centerX = touchArea.x + touchArea.width / 2;
    const centerY = touchArea.y + touchArea.height / 2;
    const buttonX = centerX - buttonSize / 2;
    const buttonY = centerY - buttonSize / 2;
    const iconSize = buttonSize * 0.32;

    this.context.save();
    this.context.fillStyle = 'rgba(20, 22, 22, 0.94)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(buttonX, buttonY, buttonSize, buttonSize, 6);
    this.context.fill();
    this.context.stroke();

    this.context.fillStyle = '#e4dfcf';
    if (this.paused) {
      this.context.beginPath();
      this.context.moveTo(centerX - iconSize * 0.55, centerY - iconSize);
      this.context.lineTo(centerX + iconSize, centerY);
      this.context.lineTo(centerX - iconSize * 0.55, centerY + iconSize);
      this.context.closePath();
      this.context.fill();
    } else {
      this.context.fillRect(centerX - iconSize, centerY - iconSize, iconSize * 0.58, iconSize * 2);
      this.context.fillRect(centerX + iconSize * 0.42, centerY - iconSize, iconSize * 0.58, iconSize * 2);
    }
    this.context.restore();
  }

  drawDefeatNotice() {
    const centerX = this.canvasWidth / 2;
    const centerY = this.canvasHeight / 2;
    const button = this.getDefeatButtonBounds();
    const panelHeight = button.height * 2 + 80;
    const panelWidth = Math.min(560, this.canvasWidth - 48);
    const tankDamageDefeat = this.defeatReason === 'tank';
    const structuralDamageDefeat = this.defeatReason === 'structural';
    const definitive = this.opportunitiesRemaining === 0;
    const title = !tankDamageDefeat && definitive ? 'DERROTA DEFINITIVA' : 'DERROTA';
    const buttonLabel = definitive ? 'NUEVA PARTIDA' : 'REINTENTAR';

    this.context.save();
    this.context.fillStyle = 'rgba(8, 10, 11, 0.68)';
    this.context.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
    this.context.fillStyle = 'rgba(20, 22, 22, 0.97)';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(
      centerX - panelWidth / 2,
      centerY - panelHeight / 2,
      panelWidth,
      panelHeight,
      8,
    );
    this.context.fill();
    this.context.stroke();

    this.context.textAlign = 'center';
    this.context.textBaseline = 'middle';
    this.context.font = definitive ? 'bold 26px monospace' : 'bold 32px monospace';
    this.context.lineWidth = 5;
    this.context.strokeStyle = '#17191a';
    this.context.strokeText(title, centerX, centerY - panelHeight / 2 + 46);
    this.context.fillStyle = '#d7d0c2';
    this.context.fillText(title, centerX, centerY - panelHeight / 2 + 46);
    this.context.font = 'bold 16px monospace';
    this.context.fillStyle = '#b9b5a9';
    if (tankDamageDefeat) {
      this.context.fillText(
        'El vehículo no puede continuar debido a que',
        centerX,
        centerY - panelHeight / 2 + 84,
      );
      this.context.fillText(
        'el tanque recibió el 100 % del daño.',
        centerX,
        centerY - panelHeight / 2 + 104,
      );
    } else if (structuralDamageDefeat) {
      this.context.fillText(
        'El vehÃ­culo no puede continuar porque alcanzÃ³',
        centerX,
        centerY - panelHeight / 2 + 84,
      );
      this.context.fillText(
        'el 100 % de daÃ±o estructural.',
        centerX,
        centerY - panelHeight / 2 + 104,
      );
    } else {
      this.context.fillText(
        definitive
          ? 'Se agotaron las oportunidades.'
          : this.defeatReason === 'fuel'
            ? `COMBUSTIBLE AGOTADO · OPORTUNIDADES: ${this.opportunitiesRemaining}`
            : `OPORTUNIDADES RESTANTES: ${this.opportunitiesRemaining}`,
        centerX,
        centerY - panelHeight / 2 + 88,
      );
    }

    this.context.fillStyle = '#64734e';
    this.context.strokeStyle = '#a29e91';
    this.context.lineWidth = 2;
    this.context.beginPath();
    this.context.roundRect(button.x, button.y, button.width, button.height, 8);
    this.context.fill();
    this.context.stroke();
    this.context.font = 'bold 18px monospace';
    this.context.fillStyle = '#f1eee4';
    this.context.fillText(buttonLabel, centerX, button.y + button.height / 2);
    this.context.restore();
  }
}
