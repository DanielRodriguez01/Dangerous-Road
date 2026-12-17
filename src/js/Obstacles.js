// Aparición y velocidad del sistema visual actual; valores de prueba ajustables.
const OBSTACLE_SPEED = 240;
const INITIAL_SPAWN_DELAY = 1.3;
const MIN_SPAWN_INTERVAL = 1.9;
const MAX_SPAWN_INTERVAL = 2.8;
const PAIR_SPAWN_CHANCE = 0.28;
const LANE_EDGE_PADDING = 18;
const SPAWN_CLEARANCE = 16;
const SPAWN_POSITION_ATTEMPTS = 18;
const SUPPLY_SPAWN_INTERVAL = 30;
const SUPPLY_TYPES = [
  { type: 'smallKit', recovery: 15, width: 34, height: 30 },
  { type: 'largeKit', recovery: 30, width: 42, height: 36 },
  { type: 'supplyCrate', recovery: 40, width: 46, height: 40 },
];

// Distribución relativa por aparición. El total se normaliza al elegir el tipo.
const OBSTACLE_SPAWN_WEIGHTS = [
  { type: 'rock', weight: 35 },
  { type: 'branch', weight: 21 },
  { type: 'trunk', weight: 10 },
  { type: 'debris', weight: 24 },
  { type: 'vehicle', weight: 4 },
  { type: 'pothole', weight: 5 },
  { type: 'sinkhole', weight: 5 },
];

const ANIMATED_OBSTACLE_TYPES = new Set(['branch', 'trunk', 'vehicle']);

const FALL_DURATION = 0.85;
const BOUNCE_DURATION = 0.32;
const FALL_DISTANCE_MIN = 80;
const FALL_DISTANCE_MAX = 125;
const BOUNCE_HEIGHT_MIN = 7;
const BOUNCE_HEIGHT_MAX = 14;
const BROKEN_BRANCH_DURATION = 0.58;
const BROKEN_DEBRIS_DURATION = 0.52;
const DEBRIS_COLOR_SETS = [
  ['#985b42', '#a8a8a0', '#c3b79f'],
  ['#a76b4b', '#b6b2a7', '#d0c1a3'],
  ['#875642', '#c0b9a8', '#b0a28b'],
];
const DEBRIS_SHARDS = [
  { x: -0.22, y: -0.2, width: 0.58, height: 0.62, directionX: -1, directionY: -0.55, tone: 'light', shape: [[-0.5, 0.12], [-0.14, -0.5], [0.5, -0.24], [0.3, 0.5]] },
  { x: 0.22, y: -0.16, width: 0.54, height: 0.58, directionX: 0.95, directionY: -0.4, tone: 'base', shape: [[-0.5, -0.28], [0.08, -0.5], [0.5, 0.12], [-0.18, 0.5]] },
  { x: -0.03, y: 0.25, width: 0.68, height: 0.44, directionX: 0.15, directionY: 1, tone: 'dark', shape: [[-0.5, -0.12], [-0.05, -0.5], [0.5, -0.18], [0.28, 0.5], [-0.42, 0.32]] },
];

const COLOR_PALETTES = {
  rock: [
    { base: '#9b9e9d', light: '#d2d3cc', dark: '#414648' },
    { base: '#979084', light: '#d3c5b2', dark: '#45413c' },
    { base: '#939b9e', light: '#c9d0ce', dark: '#3e464a' },
  ],
  branch: [
    { base: '#b77a43', light: '#e4b570', dark: '#50331f' },
    { base: '#c0884d', light: '#ecc17b', dark: '#573821' },
    { base: '#aa7040', light: '#dba767', dark: '#49301e' },
  ],
  debris: [
    { base: '#8c8d88', light: '#c4bba9', dark: '#5e5144' },
    { base: '#858078', light: '#c1b19a', dark: '#66503b' },
    { base: '#7a8181', light: '#b8b6a9', dark: '#57483a' },
  ],
  trunk: [
    { base: '#79502e', light: '#b7854e', dark: '#3f291b', wood: '#c39a63' },
    { base: '#875b35', light: '#c09560', dark: '#49301f', wood: '#d0aa73' },
    { base: '#70472d', light: '#a9784d', dark: '#39251a', wood: '#b88b58' },
  ],
  vehicle: [
    { body: '#626b70', trim: '#a1a39b', glass: '#20282d' },
    { body: '#35485a', trim: '#82909a', glass: '#1a252d' },
    { body: '#6b5d4c', trim: '#a3957e', glass: '#272624' },
    { body: '#777872', trim: '#b1b0a5', glass: '#272c2d' },
  ],
  pothole: { rim: '#8b8478', edge: '#b3aa98', middle: '#424443', center: '#242728' },
  sinkhole: { rim: '#82796a', edge: '#c0b18e', middle: '#151718', center: '#000000' },
};

const ROCK_SHAPES = [
  [
    [-0.48, -0.12], [-0.34, -0.42], [-0.08, -0.5], [0.18, -0.38],
    [0.45, -0.27], [0.5, 0.08], [0.27, 0.42], [-0.08, 0.48], [-0.42, 0.3],
  ],
  [
    [-0.5, -0.22], [-0.21, -0.46], [0.08, -0.4], [0.38, -0.47],
    [0.48, -0.08], [0.34, 0.32], [0.02, 0.5], [-0.31, 0.39], [-0.47, 0.12],
  ],
  [
    [-0.44, -0.36], [-0.1, -0.48], [0.2, -0.36], [0.47, -0.16],
    [0.42, 0.2], [0.15, 0.45], [-0.18, 0.5], [-0.49, 0.22],
  ],
];

const PIT_SHAPES = [
  [
    [-0.49, -0.12], [-0.36, -0.43], [-0.08, -0.5], [0.18, -0.4],
    [0.48, -0.25], [0.42, 0.08], [0.29, 0.42], [-0.06, 0.48],
    [-0.4, 0.31], [-0.5, 0.08],
  ],
  [
    [-0.46, -0.32], [-0.18, -0.48], [0.12, -0.4], [0.45, -0.34],
    [0.5, -0.02], [0.34, 0.29], [0.1, 0.48], [-0.22, 0.41],
    [-0.48, 0.2],
  ],
  [
    [-0.5, -0.2], [-0.28, -0.48], [0.04, -0.42], [0.33, -0.48],
    [0.49, -0.14], [0.43, 0.2], [0.18, 0.42], [-0.16, 0.49],
    [-0.44, 0.29],
  ],
];

const TREE_CANOPY_PALETTES = [
  { base: '#31583a', mid: '#47784a', light: '#729257', dark: '#203c2d' },
  { base: '#3b6039', mid: '#587b45', light: '#879456', dark: '#29422d' },
  { base: '#2d563d', mid: '#3f704b', light: '#66885a', dark: '#1e3a2d' },
];

const TREE_CANOPY_PROFILES = [
  [[-0.52, -0.05], [-0.46, -0.31], [-0.3, -0.43], [-0.18, -0.4], [-0.05, -0.53], [0.13, -0.43], [0.3, -0.48], [0.43, -0.29], [0.52, -0.13], [0.46, 0.07], [0.53, 0.22], [0.34, 0.43], [0.17, 0.39], [0.03, 0.52], [-0.15, 0.42], [-0.33, 0.47], [-0.48, 0.27]],
  [[-0.53, -0.19], [-0.37, -0.43], [-0.2, -0.38], [-0.08, -0.51], [0.12, -0.4], [0.28, -0.48], [0.48, -0.3], [0.43, -0.1], [0.54, 0.06], [0.42, 0.28], [0.26, 0.48], [0.07, 0.42], [-0.08, 0.52], [-0.26, 0.4], [-0.46, 0.38], [-0.52, 0.12]],
  [[-0.51, -0.13], [-0.43, -0.37], [-0.25, -0.48], [-0.07, -0.39], [0.08, -0.52], [0.27, -0.4], [0.46, -0.32], [0.52, -0.08], [0.44, 0.1], [0.52, 0.29], [0.33, 0.42], [0.15, 0.4], [-0.01, 0.51], [-0.18, 0.4], [-0.39, 0.47], [-0.51, 0.22]],
];

const DEBRIS_FRAGMENTS = [
  { x: -0.31, y: -0.18, w: 0.42, h: 0.48, shape: [[-0.5, 0.1], [-0.25, -0.5], [0.38, -0.42], [0.5, 0.28], [0.05, 0.5]] },
  { x: 0.22, y: 0.12, w: 0.38, h: 0.35, shape: [[-0.5, -0.3], [0.12, -0.5], [0.5, -0.1], [0.34, 0.5], [-0.45, 0.3]] },
  { x: -0.02, y: 0.3, w: 0.32, h: 0.22, shape: [[-0.5, 0.05], [-0.12, -0.5], [0.5, -0.2], [0.35, 0.5], [-0.35, 0.4]] },
];

export default class Obstacles {
  constructor({ road, canvasHeight }) {
    this.road = road;
    this.canvasHeight = canvasHeight;
    this.level = 1;
    this.speed = OBSTACLE_SPEED;
    this.items = [];
    this.supplies = [];
    this.brokenBranches = [];
    this.brokenDebris = [];
    this.spawnTimer = INITIAL_SPAWN_DELAY;
    this.supplySpawnTimer = SUPPLY_SPAWN_INTERVAL;
    this.pendingObstacleCount = 0;
    this.nextId = 1;
    this.nextSupplyId = 1;
  }

  startLevel(level, speed) {
    this.level = level;
    this.speed = speed;
    this.items = [];
    this.supplies = [];
    this.brokenBranches = [];
    this.brokenDebris = [];
    this.spawnTimer = INITIAL_SPAWN_DELAY;
    this.supplySpawnTimer = SUPPLY_SPAWN_INTERVAL;
    this.pendingObstacleCount = 0;
  }

  clearActiveObjects() {
    this.items = [];
    this.supplies = [];
    this.brokenBranches = [];
    this.brokenDebris = [];
    this.speed = this.road.scrollSpeed;
    this.spawnTimer = INITIAL_SPAWN_DELAY;
    this.pendingObstacleCount = 0;
  }

  update(deltaTime) {
    const elapsed = Math.max(0, deltaTime);

    this.spawnTimer -= elapsed;
    if (this.spawnTimer <= 0) {
      this.spawnWave();
      this.spawnTimer = this.pendingObstacleCount > 0
        ? 0.5
        : this.randomBetween(MIN_SPAWN_INTERVAL, MAX_SPAWN_INTERVAL);
    }

    this.supplySpawnTimer -= elapsed;
    if (this.supplySpawnTimer <= 0) {
      this.supplySpawnTimer = this.spawnSupply()
        ? SUPPLY_SPAWN_INTERVAL
        : 1;
    }

    for (const obstacle of this.items) {
      const heldTime = Math.min(elapsed, obstacle.impactHoldRemaining ?? 0);
      obstacle.impactHoldRemaining = Math.max(0, (obstacle.impactHoldRemaining ?? 0) - heldTime);
      obstacle.y += this.speed * (elapsed - heldTime);
      this.updateEntryAnimation(obstacle, elapsed);
    }

    for (const supply of this.supplies) {
      supply.y += this.speed * elapsed;
    }

    for (const fragment of this.brokenBranches) {
      fragment.y += this.speed * elapsed;
      fragment.elapsed += elapsed;
    }
    for (const fragment of this.brokenDebris) {
      fragment.y += this.speed * elapsed + fragment.directionY * 42 * elapsed;
      fragment.x += fragment.directionX * 48 * elapsed;
      fragment.rotation += fragment.rotationSpeed * elapsed;
      fragment.elapsed += elapsed;
    }

    this.items = this.items.filter(
      (obstacle) => obstacle.y + obstacle.animationOffset - obstacle.radius <= this.canvasHeight,
    );
    this.supplies = this.supplies.filter(
      (supply) => supply.y - supply.height / 2 <= this.canvasHeight,
    );
    this.brokenBranches = this.brokenBranches.filter(
      (fragment) => fragment.elapsed < fragment.duration && fragment.y < this.canvasHeight,
    );
    this.brokenDebris = this.brokenDebris.filter(
      (fragment) => fragment.elapsed < fragment.duration && fragment.y < this.canvasHeight,
    );
  }

  updateEntryAnimation(obstacle, elapsed) {
    if (!ANIMATED_OBSTACLE_TYPES.has(obstacle.type)) {
      obstacle.animationPhase = 'settled';
      obstacle.animationTime = 0;
      obstacle.animationOffset = 0;
      obstacle.rotation = obstacle.landingRotation;
      return;
    }

    if (obstacle.animationPhase === 'falling') {
      obstacle.animationTime += elapsed;
      const progress = Math.min(1, obstacle.animationTime / FALL_DURATION);
      const easedProgress = progress * progress * (3 - 2 * progress);

      obstacle.animationOffset = obstacle.fallDistance * easedProgress;
      obstacle.rotation = obstacle.startRotation
        + (obstacle.landingRotation - obstacle.startRotation) * easedProgress;

      if (progress >= 1) {
        obstacle.animationPhase = 'bouncing';
        obstacle.animationTime = 0;
      }
      return;
    }

    if (obstacle.animationPhase === 'bouncing') {
      obstacle.animationTime += elapsed;
      const progress = Math.min(1, obstacle.animationTime / BOUNCE_DURATION);
      const bounce = Math.sin(progress * Math.PI) * obstacle.bounceHeight * (1 - progress);

      obstacle.animationOffset = obstacle.fallDistance - bounce;
      obstacle.rotation = obstacle.landingRotation
        + (obstacle.startRotation - obstacle.landingRotation) * 0.12 * Math.sin(progress * Math.PI);

      if (progress >= 1) {
        obstacle.animationPhase = 'settled';
        obstacle.animationOffset = obstacle.fallDistance;
        obstacle.rotation = obstacle.landingRotation;
      }
    }
  }

  draw(context) {
    for (const obstacle of this.items) {
      context.save();
      context.translate(obstacle.x, obstacle.y + obstacle.animationOffset);
      context.rotate(obstacle.rotation);

      switch (obstacle.type) {
        case 'rock':
          this.drawRock(context, obstacle);
          break;
        case 'branch':
          this.drawBranch(context, obstacle);
          break;
        case 'trunk':
          this.drawTrunk(context, obstacle);
          break;
        case 'debris':
          this.drawDebris(context, obstacle);
          break;
        case 'vehicle':
          this.drawAbandonedVehicle(context, obstacle);
          break;
        case 'pothole':
          this.drawPit(context, obstacle, false);
          break;
        case 'sinkhole':
          this.drawPit(context, obstacle, true);
          break;
        default:
          break;
      }

      context.restore();
    }

    for (const fragment of this.brokenBranches) {
      this.drawBrokenBranchFragment(context, fragment);
    }
    for (const fragment of this.brokenDebris) {
      this.drawBrokenDebrisFragment(context, fragment);
    }
  }

  breakBranch(obstacle) {
    if (obstacle.type !== 'branch') {
      return false;
    }
    const obstacleIndex = this.items.findIndex((item) => item.id === obstacle.id);
    if (obstacleIndex < 0) {
      return false;
    }

    const branch = this.items.splice(obstacleIndex, 1)[0];
    const centerY = branch.y + branch.animationOffset;
    for (const direction of [-1, 1]) {
      this.brokenBranches.push({
        id: `${branch.id}-broken-${direction}`,
        x: branch.x + direction * 2,
        y: centerY,
        width: branch.width,
        height: branch.height,
        rotation: branch.rotation,
        direction,
        palette: branch.palette,
        shape: branch.shape,
        elapsed: 0,
        duration: BROKEN_BRANCH_DURATION,
      });
    }
    return true;
  }

  drawBrokenBranchFragment(context, fragment) {
    const progress = Math.min(1, fragment.elapsed / fragment.duration);
    const separation = 4 + 20 * (1 - (1 - progress) ** 3);
    const hop = Math.sin(progress * Math.PI) * 8;
    const fade = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;

    context.save();
    context.globalAlpha *= Math.max(0, fade);
    context.translate(
      fragment.x + fragment.direction * separation,
      fragment.y - hop,
    );
    context.rotate(fragment.rotation + fragment.direction * 0.38 * progress);
    context.scale(fragment.width, fragment.height);
    context.beginPath();
    if (fragment.direction < 0) {
      context.rect(-0.55, -0.6, 0.56, 1.2);
    } else {
      context.rect(-0.01, -0.6, 0.56, 1.2);
    }
    context.clip();
    this.drawBranch(context, { width: 1, height: 1, palette: fragment.palette, shape: fragment.shape });
    context.beginPath();
    context.moveTo(0, -0.11);
    context.lineTo(fragment.direction * 0.1, -0.03);
    context.lineTo(0, 0.04);
    context.lineTo(fragment.direction * 0.09, 0.12);
    context.strokeStyle = '#422a1c';
    context.lineWidth = 0.035;
    context.stroke();
    context.restore();
  }

  breakDebris(obstacle) {
    if (obstacle.type !== 'debris') {
      return false;
    }
    const obstacleIndex = this.items.findIndex((item) => item.id === obstacle.id);
    if (obstacleIndex < 0) {
      return false;
    }

    const debris = this.items.splice(obstacleIndex, 1)[0];
    const colors = DEBRIS_COLOR_SETS[debris.shape % DEBRIS_COLOR_SETS.length];
    const visualRotation = debris.rotation + (debris.shape - 1) * 0.09;
    const cosine = Math.cos(visualRotation);
    const sine = Math.sin(visualRotation);

    DEBRIS_FRAGMENTS.forEach((piece, index) => {
      for (let shardIndex = 0; shardIndex < DEBRIS_SHARDS.length; shardIndex += 1) {
        const shard = DEBRIS_SHARDS[shardIndex];
        const localX = piece.x + shard.x * piece.w;
        const localY = piece.y + shard.y * piece.h;
        const directionX = shard.directionX * cosine - shard.directionY * sine;
        const directionY = shard.directionX * sine + shard.directionY * cosine;
        const tone = shard.tone === 'light' ? debris.palette.light
          : shard.tone === 'dark' ? debris.palette.dark
            : colors[index];

        this.brokenDebris.push({
          id: `${debris.id}-debris-${index}-${shardIndex}`,
          x: debris.x + localX * debris.width * cosine - localY * debris.height * sine,
          y: debris.y + debris.animationOffset + localX * debris.width * sine + localY * debris.height * cosine,
          width: shard.width * piece.w * debris.width,
          height: shard.height * piece.h * debris.height,
          shape: shard.shape,
          color: tone,
          darkColor: debris.palette.dark,
          directionX,
          directionY,
          rotation: visualRotation,
          rotationSpeed: (shardIndex - 1) * (index % 2 === 0 ? 2.1 : -1.8),
          elapsed: 0,
          duration: BROKEN_DEBRIS_DURATION,
        });
      }
    });
    return true;
  }

  drawBrokenDebrisFragment(context, fragment) {
    const progress = Math.min(1, fragment.elapsed / fragment.duration);
    const fade = progress > 0.65 ? 1 - (progress - 0.65) / 0.35 : 1;
    context.save();
    context.globalAlpha *= Math.max(0, fade);
    context.translate(
      fragment.x,
      fragment.y - Math.sin(progress * Math.PI) * 5,
    );
    context.rotate(fragment.rotation);
    context.scale(fragment.width, fragment.height);
    this.drawNormalizedPolygon(context, fragment.shape, 1, 1);
    context.fillStyle = fragment.color;
    context.fill();
    context.strokeStyle = fragment.darkColor;
    context.lineWidth = 1.5 / Math.max(1, Math.min(fragment.width, fragment.height));
    context.stroke();
    context.restore();
  }

  drawSupplies(context) {
    for (const supply of this.supplies) {
      context.save();
      context.translate(supply.x, supply.y);
      this.drawSupply(context, supply);
      context.restore();
    }
  }

  drawSupply(context, supply) {
    const { width, height, type } = supply;

    context.fillStyle = 'rgba(8, 10, 10, 0.45)';
    context.beginPath();
    context.ellipse(2, height * 0.42, width * 0.48, height * 0.16, 0, 0, Math.PI * 2);
    context.fill();

    if (type === 'supplyCrate') {
      context.fillStyle = '#80603e';
      context.strokeStyle = '#30271f';
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(-width / 2, -height / 2, width, height, 4);
      context.fill();
      context.stroke();
      context.fillStyle = '#aa865a';
      context.fillRect(-width * 0.36, -height * 0.12, width * 0.72, height * 0.16);
      context.fillRect(-width * 0.08, -height * 0.42, width * 0.16, height * 0.84);
      context.fillStyle = '#e9e0cb';
      context.fillRect(-width * 0.06, -height * 0.25, width * 0.12, height * 0.5);
      context.fillRect(-width * 0.24, -height * 0.06, width * 0.48, height * 0.12);
      return;
    }

    context.fillStyle = type === 'smallKit' ? '#e3dfd2' : '#d4d0c4';
    context.strokeStyle = '#59604f';
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(-width / 2, -height / 2, width, height, 6);
    context.fill();
    context.stroke();

    context.fillStyle = '#64734e';
    context.beginPath();
    context.roundRect(-width * 0.22, -height * 0.58, width * 0.44, height * 0.18, 3);
    context.fill();

    context.fillStyle = '#a84137';
    context.fillRect(-width * 0.075, -height * 0.28, width * 0.15, height * 0.56);
    context.fillRect(-width * 0.28, -height * 0.075, width * 0.56, height * 0.15);
  }

  collectSupplies(bounds) {
    const collected = [];
    this.supplies = this.supplies.filter((supply) => {
      const supplyBounds = {
        left: supply.x - supply.width / 2,
        right: supply.x + supply.width / 2,
        top: supply.y - supply.height / 2,
        bottom: supply.y + supply.height / 2,
      };
      const overlaps = bounds.left < supplyBounds.right
        && bounds.right > supplyBounds.left
        && bounds.top < supplyBounds.bottom
        && bounds.bottom > supplyBounds.top;

      if (overlaps) {
        collected.push(supply);
        return false;
      }
      return true;
    });
    return collected;
  }

  spawnSupply() {
    const definition = SUPPLY_TYPES[Math.floor(Math.random() * SUPPLY_TYPES.length)];
    const margin = Math.max(definition.width, definition.height) / 2 + LANE_EDGE_PADDING;
    const minimumX = this.road.x + margin;
    const maximumX = this.road.x + this.road.width - margin;
    const spawnY = -definition.height / 2;

    for (let attempt = 0; attempt < 24; attempt += 1) {
      const x = this.randomBetween(minimumX, maximumX);
      const supplyBounds = {
        left: x - definition.width / 2,
        right: x + definition.width / 2,
        top: spawnY - definition.height / 2,
        bottom: spawnY + definition.height / 2,
      };
      const overlapsObstacle = this.items.some((obstacle) => {
        const obstacleBounds = this.getCollisionBounds(obstacle);
        return this.boundsOverlap(supplyBounds, obstacleBounds, SPAWN_CLEARANCE);
      });
      const overlapsSupply = this.supplies.some((supply) => (
        this.boundsOverlap(supplyBounds, this.getSupplyBounds(supply), SPAWN_CLEARANCE)
      ));

      if (!overlapsObstacle && !overlapsSupply) {
        this.supplies.push({
          id: this.nextSupplyId++,
          ...definition,
          x,
          y: spawnY,
        });
        return true;
      }
    }

    return false;
  }

  getCollisions(bounds) {
    return this.items.filter((obstacle) => {
      const obstacleBounds = this.getCollisionBounds(obstacle);

      return bounds.left < obstacleBounds.right
        && bounds.right > obstacleBounds.left
        && bounds.top < obstacleBounds.bottom
        && bounds.bottom > obstacleBounds.top;
    });
  }

  getPotholeWheelContacts(obstacle, car) {
    if (obstacle.type !== 'pothole') {
      return [];
    }

    const shape = PIT_SHAPES[obstacle.shape];
    if (!shape) {
      return [];
    }

    const centerY = obstacle.y + (obstacle.animationOffset ?? 0);
    const cosine = Math.cos(obstacle.rotation ?? 0);
    const sine = Math.sin(obstacle.rotation ?? 0);
    const toWorldPoint = (localX, localY) => ({
      x: obstacle.x + localX * cosine - localY * sine,
      y: centerY + localX * sine + localY * cosine,
    });
    const pitPolygon = shape.map(([x, y]) => toWorldPoint(
      x * obstacle.width,
      y * obstacle.height,
    ));

    return car.getWheelPositions().filter((wheel) => {
      const wheelPolygon = [
        { x: wheel.x - 7, y: wheel.y - 17 },
        { x: wheel.x + 7, y: wheel.y - 17 },
        { x: wheel.x + 7, y: wheel.y + 17 },
        { x: wheel.x - 7, y: wheel.y + 17 },
      ];
      return this.polygonsIntersect(pitPolygon, wheelPolygon);
    });
  }

  getCollisionBounds(obstacle) {
    const cosine = Math.abs(Math.cos(obstacle.rotation));
    const sine = Math.abs(Math.sin(obstacle.rotation));
    const halfWidth = (obstacle.width * cosine + obstacle.height * sine) / 2;
    const halfHeight = (obstacle.width * sine + obstacle.height * cosine) / 2;
    const centerY = obstacle.y + obstacle.animationOffset;

    return {
      left: obstacle.x - halfWidth,
      right: obstacle.x + halfWidth,
      top: centerY - halfHeight,
      bottom: centerY + halfHeight,
    };
  }

  getSinkholeContactZone(obstacle, car) {
    if (obstacle.type !== 'sinkhole') {
      return null;
    }

    const shape = PIT_SHAPES[obstacle.shape];
    if (!shape) {
      return null;
    }

    const centerY = obstacle.y + (obstacle.animationOffset ?? 0);
    const cosine = Math.cos(obstacle.rotation ?? 0);
    const sine = Math.sin(obstacle.rotation ?? 0);
    const toWorldPoint = (localX, localY) => ({
      x: obstacle.x + localX * cosine - localY * sine,
      y: centerY + localX * sine + localY * cosine,
    });
    const outerPolygon = shape.map(([x, y]) => toWorldPoint(
      x * obstacle.width,
      y * obstacle.height,
    ));

    const carOutline = [
      [0, -78], [18, -78], [31, -71], [36, -54], [43, -20], [47, 0],
      [44, 32], [40, 52], [34, 68], [28, 76], [17, 78], [0, 78],
      [-17, 78], [-28, 76], [-34, 68], [-40, 52], [-44, 32], [-47, 0],
      [-43, -20], [-36, -54], [-31, -71], [-18, -78],
    ];
    const carPolygons = [carOutline.map(([x, y]) => ({ x: car.x + x, y: car.y + y }))];
    const wheelPositions = car.getWheelPositions();
    for (const wheel of wheelPositions) {
      carPolygons.push([
        { x: wheel.x - 7, y: wheel.y - 17 },
        { x: wheel.x + 7, y: wheel.y - 17 },
        { x: wheel.x + 7, y: wheel.y + 17 },
        { x: wheel.x - 7, y: wheel.y + 17 },
      ]);
    }

    const touchesOuterEdge = carPolygons.some((polygon) => (
      this.polygonsIntersect(polygon, outerPolygon)
    ));
    if (!touchesOuterEdge) {
      return null;
    }

    const sinkholeWheelIsInside = wheelPositions.some((wheel) => {
      const offsetX = wheel.x - obstacle.x;
      const offsetY = wheel.y - centerY;
      const localX = offsetX * cosine + offsetY * sine;
      const localY = -offsetX * sine + offsetY * cosine;
      const normalizedPoint = {
        x: localX / (obstacle.width * 0.76),
        y: localY / (obstacle.height * 0.72),
      };
      const innerPolygon = shape.map(([x, y]) => ({ x, y }));
      return this.pointInPolygon(normalizedPoint, innerPolygon);
    });

    return sinkholeWheelIsInside ? 'interior' : 'edge';
  }

  polygonsIntersect(firstPolygon, secondPolygon) {
    for (let firstIndex = 0; firstIndex < firstPolygon.length; firstIndex += 1) {
      const firstStart = firstPolygon[firstIndex];
      const firstEnd = firstPolygon[(firstIndex + 1) % firstPolygon.length];
      for (let secondIndex = 0; secondIndex < secondPolygon.length; secondIndex += 1) {
        const secondStart = secondPolygon[secondIndex];
        const secondEnd = secondPolygon[(secondIndex + 1) % secondPolygon.length];
        if (this.lineSegmentsIntersect(firstStart, firstEnd, secondStart, secondEnd)) {
          return true;
        }
      }
    }

    return this.pointInPolygon(firstPolygon[0], secondPolygon)
      || this.pointInPolygon(secondPolygon[0], firstPolygon);
  }

  lineSegmentsIntersect(firstStart, firstEnd, secondStart, secondEnd) {
    const cross = (start, end, point) => (
      (end.x - start.x) * (point.y - start.y)
      - (end.y - start.y) * (point.x - start.x)
    );
    const onSegment = (start, end, point) => (
      point.x >= Math.min(start.x, end.x) - 1e-8
      && point.x <= Math.max(start.x, end.x) + 1e-8
      && point.y >= Math.min(start.y, end.y) - 1e-8
      && point.y <= Math.max(start.y, end.y) + 1e-8
    );
    const firstCross = cross(firstStart, firstEnd, secondStart);
    const secondCross = cross(firstStart, firstEnd, secondEnd);
    const thirdCross = cross(secondStart, secondEnd, firstStart);
    const fourthCross = cross(secondStart, secondEnd, firstEnd);

    if (firstCross * secondCross < 0 && thirdCross * fourthCross < 0) {
      return true;
    }
    return (Math.abs(firstCross) <= 1e-8 && onSegment(firstStart, firstEnd, secondStart))
      || (Math.abs(secondCross) <= 1e-8 && onSegment(firstStart, firstEnd, secondEnd))
      || (Math.abs(thirdCross) <= 1e-8 && onSegment(secondStart, secondEnd, firstStart))
      || (Math.abs(fourthCross) <= 1e-8 && onSegment(secondStart, secondEnd, firstEnd));
  }

  pointInPolygon(point, polygon) {
    let inside = false;
    for (let current = 0, previous = polygon.length - 1; current < polygon.length; previous = current, current += 1) {
      const first = polygon[previous];
      const second = polygon[current];
      if (this.lineSegmentsIntersect(first, second, point, point)) {
        return true;
      }

      const crossesRay = (second.y > point.y) !== (first.y > point.y)
        && point.x < ((first.x - second.x) * (point.y - second.y))
          / (first.y - second.y) + second.x;
      if (crossesRay) {
        inside = !inside;
      }
    }
    return inside;
  }

  applyImpactShift(obstacle, direction, distance, rotationAmount, holdDuration = 0) {
    obstacle.landingRotation += direction * rotationAmount;
    obstacle.impactHoldRemaining = Math.max(obstacle.impactHoldRemaining ?? 0, holdDuration);
    const cosine = Math.abs(Math.cos(obstacle.landingRotation));
    const sine = Math.abs(Math.sin(obstacle.landingRotation));
    const halfWidth = (obstacle.width * cosine + obstacle.height * sine) / 2;
    const minimumX = this.road.x + halfWidth;
    const maximumX = this.road.x + this.road.width - halfWidth;
    obstacle.x = Math.max(
      minimumX,
      Math.min(maximumX, obstacle.x + direction * distance),
    );

    if (obstacle.animationPhase === 'settled') {
      obstacle.rotation = obstacle.landingRotation;
    }
  }

  spawnWave() {
    const laneCount = this.pendingObstacleCount
      || (Math.random() < PAIR_SPAWN_CHANCE ? 2 : 1);
    this.pendingObstacleCount = 0;
    const availableLanes = [0, 1, 2];
    let spawnedCount = 0;

    for (let index = 0; index < laneCount; index += 1) {
      const selectedIndex = Math.floor(Math.random() * availableLanes.length);
      const lane = availableLanes.splice(selectedIndex, 1)[0];
      let obstacle = null;
      for (let attempt = 0; attempt < SPAWN_POSITION_ATTEMPTS; attempt += 1) {
        const candidate = this.createObstacle(lane);
        if (this.hasSpawnSpace(candidate)) {
          obstacle = candidate;
          break;
        }
      }

      if (obstacle) {
        this.items.push(obstacle);
        spawnedCount += 1;
      } else {
        this.pendingObstacleCount += 1;
      }
    }

    return spawnedCount;
  }

  hasSpawnSpace(obstacle) {
    const bounds = this.getCollisionBounds(obstacle);
    const overlapsObstacle = this.items.some((other) => (
      this.boundsOverlap(bounds, this.getCollisionBounds(other), SPAWN_CLEARANCE)
    ));
    if (overlapsObstacle) return false;

    return !this.supplies.some((supply) => (
      this.boundsOverlap(bounds, this.getSupplyBounds(supply), SPAWN_CLEARANCE)
    ));
  }

  getSupplyBounds(supply) {
    return {
      left: supply.x - supply.width / 2,
      right: supply.x + supply.width / 2,
      top: supply.y - supply.height / 2,
      bottom: supply.y + supply.height / 2,
    };
  }

  boundsOverlap(first, second, clearance = 0) {
    return first.left - clearance < second.right
      && first.right + clearance > second.left
      && first.top - clearance < second.bottom
      && first.bottom + clearance > second.top;
  }

  createObstacle(lane) {
    const type = this.chooseObstacleType();
    const id = this.nextId++;
    const size = this.getSize(type);
    const radius = Math.hypot(size.width, size.height) / 2;
    const laneCenter = this.road.x + this.road.laneWidth * (lane + 0.5);
    const maxOffset = Math.max(
      0,
      this.road.laneWidth / 2 - radius - LANE_EDGE_PADDING,
    );
    const landingRotation = this.getRotation(type);
    const isThrown = this.shouldAnimateOnEntry(type, size.width);
    const startRotation = isThrown
      ? landingRotation + this.randomBetween(-0.24, 0.24)
      : landingRotation;
    const vehiclePalette = COLOR_PALETTES.vehicle[
      Math.floor(Math.random() * COLOR_PALETTES.vehicle.length)
    ];

    return {
      id,
      type,
      x: laneCenter + this.randomBetween(-maxOffset, maxOffset),
      y: -radius,
      width: size.width,
      height: size.height,
      radius,
      shape: Math.floor(Math.random() * ROCK_SHAPES.length),
      palette: this.getPalette(type),
      trunkVisual: type === 'trunk' ? this.createTrunkVisualStyle(id) : null,
      vehiclePalette,
      vehicleModel: type === 'vehicle' ? Math.floor(Math.random() * 2) : 0,
      vehicleDamage: type === 'vehicle' ? Math.floor(Math.random() * 3) : 0,
      animationPhase: isThrown ? 'falling' : 'settled',
      animationTime: 0,
      animationOffset: 0,
      fallDistance: isThrown ? this.randomBetween(FALL_DISTANCE_MIN, FALL_DISTANCE_MAX) : 0,
      bounceHeight: this.randomBetween(BOUNCE_HEIGHT_MIN, BOUNCE_HEIGHT_MAX),
      landingRotation,
      startRotation,
      rotation: startRotation,
    };
  }

  createTrunkVisualStyle(id) {
    // El generador local mantiene estable el aspecto sin alterar el azar del juego.
    let seed = (id * 2654435761) >>> 0;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const range = (minimum, maximum) => minimum + random() * (maximum - minimum);
    const barkMarks = Array.from({ length: 9 }, () => ({
      x: range(-0.39, 0.39),
      y: range(-0.28, 0.28),
      length: range(0.08, 0.24),
      bend: range(-0.07, 0.07),
      light: random() < 0.38,
    }));
    const branchCount = 2 + Math.floor(random() * 3);
    const branches = Array.from({ length: branchCount }, () => ({
      x: range(0.15, 0.85),
      side: random() < 0.5 ? -1 : 1,
      length: range(0.15, 0.3),
      angle: range(-0.35, 0.35),
    }));
    const roots = Array.from({ length: 5 + Math.floor(random() * 2) }, (_, index) => ({
      side: index % 2 === 0 ? -1 : 1,
      spread: range(-0.82, 0.82),
      length: range(0.52, 0.98),
      thickness: range(0.055, 0.105),
      bend: range(-0.28, 0.28),
      fork: random() > 0.42,
    }));
    const canopy = TREE_CANOPY_PALETTES[Math.floor(random() * TREE_CANOPY_PALETTES.length)];
    const leafPatches = Array.from({ length: 6 + Math.floor(random() * 3) }, () => ({
      x: range(-0.34, 0.34),
      y: range(-0.27, 0.27),
      scaleX: range(0.15, 0.27),
      scaleY: range(0.18, 0.3),
      profile: Math.floor(random() * TREE_CANOPY_PROFILES.length),
      tone: Math.floor(random() * 3),
    }));

    return {
      lengthScale: range(0.84, 1.02),
      thicknessScale: range(0.82, 1.2),
      rootSide: random() < 0.5 ? -1 : 1,
      barkMarks,
      branches,
      roots,
      canopy,
      canopyScale: range(0.84, 1.1),
      rootSpreadScale: range(0.86, 1.18),
      canopyProfile: Math.floor(random() * TREE_CANOPY_PROFILES.length),
      leafPatches,
    };
  }

  chooseObstacleType() {
    const weights = OBSTACLE_SPAWN_WEIGHTS.map((entry) => ({
      ...entry,
      weight: this.level >= 2 && ['trunk', 'vehicle', 'sinkhole'].includes(entry.type)
        ? entry.weight * 2
        : entry.weight,
    }));
    const totalWeight = weights.reduce((total, entry) => total + entry.weight, 0);
    let selection = Math.random() * totalWeight;

    for (const entry of weights) {
      selection -= entry.weight;
      if (selection < 0) {
        return entry.type;
      }
    }

    return 'rock';
  }

  getPalette(type) {
    if (type === 'pothole' || type === 'sinkhole') {
      return COLOR_PALETTES[type];
    }

    const paletteOptions = type === 'trunk' ? COLOR_PALETTES.trunk : COLOR_PALETTES[type];
    return paletteOptions[Math.floor(Math.random() * paletteOptions.length)];
  }

  getSize(type) {
    if (type === 'rock') {
      return { width: this.randomBetween(34, 54), height: this.randomBetween(28, 44) };
    }
    if (type === 'branch') {
      return { width: this.randomBetween(62, 86), height: this.randomBetween(17, 25) };
    }
    if (type === 'trunk') {
      return { width: this.randomBetween(72, 92), height: this.randomBetween(22, 32) };
    }
    if (type === 'debris') {
      return { width: this.randomBetween(48, 68), height: this.randomBetween(34, 48) };
    }
    if (type === 'vehicle') {
      return { width: this.randomBetween(66, 82), height: this.randomBetween(108, 132) };
    }
    if (type === 'pothole') {
      return { width: this.randomBetween(42, 58), height: this.randomBetween(30, 44) };
    }

    return { width: this.randomBetween(118, 138), height: this.randomBetween(82, 104) };
  }

  getRotation(type) {
    if (type === 'pothole' || type === 'sinkhole') {
      return this.randomBetween(-0.3, 0.3);
    }
    if (type === 'branch') {
      return this.randomBetween(-0.45, 0.45);
    }
    if (type === 'trunk') {
      return this.randomBetween(-0.7, 0.7);
    }
    if (type === 'vehicle') {
      return Math.random() < 0.15
        ? Math.PI + this.randomBetween(-0.35, 0.35)
        : this.randomBetween(-0.4, 0.4);
    }

    return this.randomBetween(-Math.PI, Math.PI);
  }

  shouldAnimateOnEntry(type, width) {
    if (!ANIMATED_OBSTACLE_TYPES.has(type)) {
      return false;
    }
    if (type === 'branch') {
      return width >= 72 && Math.random() < 0.55;
    }

    return true;
  }

  drawRock(context, obstacle) {
    const points = ROCK_SHAPES[obstacle.shape];
    const palette = obstacle.palette;

    // Sombra desplazada para leerla como una roca apoyada sobre el pavimento.
    context.save();
    context.translate(2, 4);
    this.drawNormalizedPolygon(context, points, obstacle.width, obstacle.height);
    context.fillStyle = 'rgba(12, 14, 15, 0.58)';
    context.fill();
    context.restore();

    this.drawNormalizedPolygon(context, points, obstacle.width, obstacle.height);
    const stone = context.createLinearGradient(-obstacle.width * 0.35, -obstacle.height * 0.35, obstacle.width * 0.3, obstacle.height * 0.4);
    stone.addColorStop(0, palette.light);
    stone.addColorStop(0.42, palette.base);
    stone.addColorStop(1, palette.dark);
    context.fillStyle = stone;
    context.fill();
    context.strokeStyle = palette.dark;
    context.lineWidth = 2;
    context.stroke();

    context.beginPath();
    context.moveTo(-obstacle.width * 0.32, -obstacle.height * 0.08);
    context.lineTo(-obstacle.width * 0.15, -obstacle.height * 0.34);
    context.lineTo(obstacle.width * 0.16, -obstacle.height * 0.25);
    context.lineTo(obstacle.width * 0.03, -obstacle.height * 0.02);
    context.closePath();
    context.fillStyle = palette.light;
    context.fill();

    context.beginPath();
    context.moveTo(obstacle.width * 0.02, obstacle.height * 0.04);
    context.lineTo(obstacle.width * 0.38, -obstacle.height * 0.02);
    context.lineTo(obstacle.width * 0.2, obstacle.height * 0.3);
    context.lineTo(-obstacle.width * 0.02, obstacle.height * 0.38);
    context.closePath();
    context.fillStyle = palette.dark;
    context.fill();

    this.drawNormalizedPolygon(context, points, obstacle.width, obstacle.height);
    context.strokeStyle = palette.light;
    context.lineWidth = 1;
    context.stroke();

    context.beginPath();
    context.moveTo(-obstacle.width * 0.03, -obstacle.height * 0.02);
    context.lineTo(-obstacle.width * 0.12, obstacle.height * 0.13);
    context.lineTo(-obstacle.width * 0.06, obstacle.height * 0.23);
    context.moveTo(obstacle.width * 0.18, -obstacle.height * 0.24);
    context.lineTo(obstacle.width * 0.1, -obstacle.height * 0.1);
    context.strokeStyle = palette.dark;
    context.lineWidth = 1.5;
    context.stroke();
  }

  drawBranch(context, obstacle) {
    const { width, height, palette } = obstacle;
    context.save();
    context.scale(width, height);
    context.lineCap = 'round';
    context.lineJoin = 'round';

    context.beginPath();
    context.moveTo(-0.49, 0.2);
    context.quadraticCurveTo(-0.28, -0.1, -0.04, 0.06);
    context.quadraticCurveTo(0.2, 0.2, 0.49, -0.2);
    context.moveTo(-0.24, -0.02);
    context.lineTo(-0.35, -0.42);
    context.moveTo(-0.05, 0.06);
    context.lineTo(-0.13, 0.43);
    context.moveTo(0.19, 0.1);
    context.lineTo(0.29, 0.42);
    context.moveTo(0.29, 0.02);
    context.lineTo(0.42, -0.47);
    context.strokeStyle = palette.dark;
    context.lineWidth = 0.16;
    context.stroke();

    context.beginPath();
    context.moveTo(-0.47, 0.16);
    context.quadraticCurveTo(-0.27, -0.06, -0.04, 0.1);
    context.quadraticCurveTo(0.2, 0.23, 0.47, -0.16);
    context.strokeStyle = palette.base;
    context.lineWidth = 0.085;
    context.stroke();

    context.beginPath();
    context.moveTo(-0.31, -0.02);
    context.lineTo(-0.27, 0.015);
    context.moveTo(0.05, 0.12);
    context.lineTo(0.1, 0.15);
    context.moveTo(0.31, -0.035);
    context.lineTo(0.35, -0.075);
    context.strokeStyle = palette.light;
    context.lineWidth = 0.045;
    context.stroke();

    // Pequeños grupos de hojas apagadas, fijados a la silueta para conservar la lectura de rama.
    const leafClusters = [
      [-0.34, -0.34], [-0.17, 0.34], [0.12, -0.04], [0.32, 0.31], [0.4, -0.35],
    ];
    for (let index = 0; index < leafClusters.length; index += 1) {
      const [x, y] = leafClusters[index];
      context.fillStyle = index % 2 === 0 ? '#74834d' : '#8a9258';
      context.beginPath();
      context.ellipse(x, y, 0.075, 0.05, index * 0.35, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#343d29';
      context.lineWidth = 0.018;
      context.stroke();
      context.beginPath();
      context.moveTo(x - 0.03, y + 0.015);
      context.lineTo(x + 0.03, y - 0.015);
      context.strokeStyle = '#c2bf7e';
      context.lineWidth = 0.012;
      context.stroke();
    }
    context.restore();
  }

  drawTrunk(context, obstacle) {
    const { width, height, palette } = obstacle;
    const style = obstacle.trunkVisual;
    const totalLength = width * 1.72 * style.lengthScale;
    const rootJoinX = style.rootSide * totalLength * 0.225;
    const crownJoinX = -style.rootSide * totalLength * 0.225;
    const trunkThickness = height * 0.76 * style.thicknessScale;
    const trunkHalf = trunkThickness / 2;
    const axis = crownJoinX - rootJoinX;
    const canopyCenterX = -style.rootSide * totalLength * 0.36;
    const canopyWidth = totalLength * 0.26 * style.canopyScale;
    const canopyHeight = Math.max(height * 2.1, canopyWidth * 1.2) * style.canopyScale;
    const bark = context.createLinearGradient(0, -trunkHalf, 0, trunkHalf);
    bark.addColorStop(0, '#bd8b58');
    bark.addColorStop(0.28, palette.light);
    bark.addColorStop(0.62, palette.base);
    bark.addColorStop(1, palette.dark);

    // 1. Ramas principales que prolongan el tronco hacia la copa.
    for (const branch of style.branches) {
      const startX = rootJoinX + axis * branch.x;
      const startY = branch.side * trunkHalf * 0.22;
      const endX = startX + axis * branch.length * 0.58;
      const endY = startY + branch.side * trunkThickness * (0.75 + branch.length)
        + Math.sin(branch.angle) * trunkThickness;
      context.beginPath();
      context.moveTo(startX, startY);
      context.quadraticCurveTo(startX + axis * branch.length * 0.24, endY * 0.62, endX, endY);
      context.strokeStyle = palette.dark;
      context.lineWidth = Math.max(4, trunkThickness * 0.2);
      context.lineCap = 'round';
      context.stroke();
      context.beginPath();
      context.moveTo(startX, startY);
      context.quadraticCurveTo(startX + axis * branch.length * 0.24, endY * 0.62, endX, endY);
      context.strokeStyle = palette.light;
      context.lineWidth = Math.max(1.5, trunkThickness * 0.07);
      context.stroke();
    }

    context.save();
    context.translate(3, 5);
    context.beginPath();
    context.ellipse((rootJoinX + crownJoinX) / 2, 1, totalLength * 0.31, trunkThickness * 0.76, 0, 0, Math.PI * 2);
    context.fillStyle = 'rgba(8, 10, 10, 0.42)';
    context.fill();
    context.restore();

    // 2. Tronco largo y curvado, unido a las ramas y al arranque de las raices.
    context.beginPath();
    context.moveTo(rootJoinX, -trunkHalf * 0.3);
    context.quadraticCurveTo(rootJoinX + axis * 0.36, -trunkHalf * 0.68, rootJoinX + axis * 0.58, -trunkHalf * 0.43);
    context.lineTo(crownJoinX + style.rootSide * trunkThickness * 0.14, -trunkHalf * 0.2);
    context.lineTo(crownJoinX, trunkHalf * 0.27);
    context.quadraticCurveTo(rootJoinX + axis * 0.48, trunkHalf * 0.68, rootJoinX + axis * 0.2, trunkHalf * 0.42);
    context.lineTo(rootJoinX + style.rootSide * trunkThickness * 0.1, trunkHalf * 0.6);
    context.closePath();
    context.fillStyle = bark;
    context.fill();
    context.strokeStyle = '#302016';
    context.lineWidth = 2;
    context.stroke();

    // 3. Raices gruesas, curvas y ramificadas que se abren desde el extremo arrancado.
    for (const root of style.roots) {
      const startX = rootJoinX + style.rootSide * totalLength * 0.035;
      const startY = root.spread * trunkThickness * 0.2;
      const bendX = startX + style.rootSide * totalLength * (0.08 + root.length * 0.055);
      const bendY = startY + root.side * trunkThickness * (0.42 + root.length * 0.22)
        + root.bend * trunkThickness;
      const endX = rootJoinX + style.rootSide * totalLength * root.length * 0.275;
      const endY = bendY + root.side * trunkThickness * (0.18 + root.length * 0.12);
      const rootWidth = Math.max(4, root.thickness * totalLength * style.rootSpreadScale);

      context.beginPath();
      context.moveTo(startX, startY - rootWidth * 0.38);
      context.quadraticCurveTo(bendX, bendY - rootWidth * 0.3, endX, endY);
      context.lineTo(endX - style.rootSide * rootWidth * 0.42, endY + root.side * rootWidth * 0.18);
      context.quadraticCurveTo(bendX, bendY + rootWidth * 0.38, startX, startY + rootWidth * 0.38);
      context.closePath();
      context.fillStyle = palette.dark;
      context.fill();
      context.strokeStyle = '#302016';
      context.lineWidth = 1.2;
      context.stroke();

      context.beginPath();
      context.moveTo(startX, startY);
      context.quadraticCurveTo(bendX, bendY, endX - style.rootSide * rootWidth * 0.12, endY - root.side * rootWidth * 0.08);
      context.strokeStyle = root.fork ? palette.light : palette.base;
      context.lineWidth = Math.max(2, rootWidth * 0.42);
      context.lineCap = 'round';
      context.stroke();

      if (root.fork) {
        context.beginPath();
        context.moveTo(bendX, bendY);
        context.quadraticCurveTo(
          bendX + style.rootSide * totalLength * 0.055,
          bendY + root.side * trunkThickness * 0.2,
          endX + style.rootSide * totalLength * 0.035,
          endY + root.side * trunkThickness * 0.22,
        );
        context.strokeStyle = palette.base;
        context.lineWidth = Math.max(1.8, rootWidth * 0.24);
        context.stroke();
      }
    }

    // 4. Copa organica en el extremo opuesto a las raices.
    this.drawTreeCanopy(context, style, canopyCenterX, canopyWidth, canopyHeight, crownJoinX, style.rootSide);

    // 5. Vetas de corteza visibles a lo largo del tronco.
    for (const mark of style.barkMarks) {
      const amount = 0.18 + ((mark.x + 0.39) / 0.78) * 0.62;
      const x = rootJoinX + axis * amount;
      const y = mark.y * trunkHalf * 0.75;
      context.beginPath();
      context.moveTo(x, y - mark.length * trunkThickness * 0.26);
      context.quadraticCurveTo(x + mark.bend * trunkThickness, y, x - mark.bend * trunkThickness, y + mark.length * trunkThickness * 0.26);
      context.strokeStyle = mark.light ? 'rgba(224, 174, 113, 0.82)' : 'rgba(40, 25, 16, 0.9)';
      context.lineWidth = mark.light ? 1.5 : 2;
      context.stroke();
    }
  }

  drawTreeCanopy(context, style, centerX, width, height, trunkJoinX, rootSide) {
    const palette = style.canopy;
    const halfHeight = height / 2;
    const profile = TREE_CANOPY_PROFILES[style.canopyProfile];
    const traceCanopy = (offsetX = 0, offsetY = 0) => {
      const points = profile.map(([x, y]) => [centerX + x * width + offsetX, y * height + offsetY]);
      const midpoint = (first, second) => [(first[0] + second[0]) / 2, (first[1] + second[1]) / 2];
      context.beginPath();
      const start = midpoint(points[points.length - 1], points[0]);
      context.moveTo(start[0], start[1]);
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index];
        const end = midpoint(point, points[(index + 1) % points.length]);
        context.quadraticCurveTo(point[0], point[1], end[0], end[1]);
      }
      context.closePath();
    };

    context.save();
    context.translate(2, 5);
    traceCanopy();
    context.fillStyle = 'rgba(8, 12, 9, 0.48)';
    context.fill();
    context.restore();

    traceCanopy();
    const foliage = context.createLinearGradient(centerX, -halfHeight, centerX, halfHeight);
    foliage.addColorStop(0, palette.light);
    foliage.addColorStop(0.5, palette.mid);
    foliage.addColorStop(1, palette.dark);
    context.fillStyle = foliage;
    context.fill();
    context.strokeStyle = '#182d22';
    context.lineWidth = 2;
    context.stroke();

    const tones = [palette.dark, palette.base, palette.light];
    for (const patch of style.leafPatches) {
      const patchProfile = TREE_CANOPY_PROFILES[patch.profile];
      const patchWidth = width * patch.scaleX;
      const patchHeight = height * patch.scaleY;
      const patchX = centerX + patch.x * width;
      const patchY = patch.y * height;
      context.beginPath();
      patchProfile.forEach(([x, y], index) => {
        const pointX = patchX + x * patchWidth;
        const pointY = patchY + y * patchHeight;
        if (index === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      });
      context.closePath();
      context.fillStyle = tones[patch.tone];
      context.fill();
      context.strokeStyle = 'rgba(19, 43, 30, 0.72)';
      context.lineWidth = 1;
      context.stroke();

      context.beginPath();
      context.moveTo(patchX - patchWidth * 0.18, patchY + patchHeight * 0.08);
      context.lineTo(patchX + patchWidth * 0.2, patchY - patchHeight * 0.12);
      context.strokeStyle = 'rgba(178, 194, 116, 0.58)';
      context.lineWidth = 1;
      context.stroke();
    }

    // Ramas visibles dentro del follaje, conectadas con la punta del tronco.
    context.beginPath();
    context.moveTo(trunkJoinX, 0);
    context.lineTo(centerX + rootSide * width * 0.08, -halfHeight * 0.12);
    context.lineTo(centerX - rootSide * width * 0.22, -halfHeight * 0.38);
    context.moveTo(trunkJoinX, 1);
    context.lineTo(centerX + rootSide * width * 0.16, halfHeight * 0.12);
    context.lineTo(centerX - rootSide * width * 0.28, halfHeight * 0.4);
    context.strokeStyle = 'rgba(73, 49, 32, 0.9)';
    context.lineWidth = Math.max(2.4, height * 0.045);
    context.lineCap = 'round';
    context.stroke();
  }

  drawDebris(context, obstacle) {
    const { width, height, palette } = obstacle;
    const colors = DEBRIS_COLOR_SETS[obstacle.shape % DEBRIS_COLOR_SETS.length];

    context.save();
    context.rotate((obstacle.shape - 1) * 0.09);
    context.translate(2, 3);
    for (const fragment of DEBRIS_FRAGMENTS) {
      context.save();
      context.translate(fragment.x * width, fragment.y * height);
      context.scale(fragment.w * width, fragment.h * height);
      this.drawNormalizedPolygon(context, fragment.shape, 1, 1);
      context.fillStyle = 'rgba(12, 14, 15, 0.48)';
      context.fill();
      context.restore();
    }
    context.restore();

    for (let index = 0; index < DEBRIS_FRAGMENTS.length; index += 1) {
      const fragment = DEBRIS_FRAGMENTS[index];
      context.save();
      context.translate(fragment.x * width, fragment.y * height);
      context.scale(fragment.w * width, fragment.h * height);
      this.drawNormalizedPolygon(context, fragment.shape, 1, 1);
      context.fillStyle = colors[index % colors.length];
      context.fill();
      context.strokeStyle = palette.dark;
      context.lineWidth = 1.5 / Math.min(fragment.w * width, fragment.h * height);
      context.stroke();

      if (index === 0) {
        // Juntas cortas para distinguir el fragmento de ladrillo del hormigón roto.
        context.beginPath();
        context.moveTo(-0.36, 0.02);
        context.lineTo(0.34, 0.02);
        context.moveTo(-0.08, -0.38);
        context.lineTo(0.02, 0.36);
        context.strokeStyle = '#633b31';
        context.lineWidth = 1.6 / Math.min(fragment.w * width, fragment.h * height);
        context.stroke();
      }

      context.beginPath();
      context.moveTo(-0.28, -0.05);
      context.lineTo(0.02, -0.22);
      context.lineTo(0.28, -0.06);
      context.strokeStyle = index === 1 ? palette.light : palette.dark;
      context.lineWidth = 1.2 / Math.min(fragment.w * width, fragment.h * height);
      context.stroke();
      context.beginPath();
      context.moveTo(-0.24, -0.18);
      context.lineTo(0.12, -0.34);
      context.strokeStyle = 'rgba(235, 221, 193, 0.8)';
      context.lineWidth = 1.3 / Math.min(fragment.w * width, fragment.h * height);
      context.stroke();
      context.restore();
    }
  }

  drawAbandonedVehicle(context, obstacle) {
    const { width, height, vehiclePalette, vehicleModel, vehicleDamage } = obstacle;
    const wheelWidth = width * 0.2;
    const wheelHeight = height * 0.2;

    context.save();
    context.translate(2, 5);
    this.drawVehicleBody(context, obstacle, '#111416');
    context.restore();

    for (const side of [-1, 1]) {
      for (const axle of [-0.27, 0.27]) {
        const wheelX = side * width * 0.4 - wheelWidth / 2;
        const wheelY = axle * height - wheelHeight / 2;
        context.fillStyle = '#101214';
        context.beginPath();
        context.roundRect(wheelX, wheelY, wheelWidth, wheelHeight, wheelWidth * 0.25);
        context.fill();
        context.strokeStyle = '#62676a';
        context.lineWidth = 1.5;
        context.stroke();

        context.strokeStyle = '#343a3d';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(wheelX + wheelWidth * 0.28, wheelY + wheelHeight * 0.25);
        context.lineTo(wheelX + wheelWidth * 0.72, wheelY + wheelHeight * 0.75);
        context.moveTo(wheelX + wheelWidth * 0.72, wheelY + wheelHeight * 0.25);
        context.lineTo(wheelX + wheelWidth * 0.28, wheelY + wheelHeight * 0.75);
        context.stroke();
      }
    }

    this.drawVehicleBody(context, obstacle, vehiclePalette.body);

    // Parabrisas delantero, techo, luneta trasera y ventanas laterales.
    context.beginPath();
    context.moveTo(-width * 0.34, -height * 0.35);
    context.quadraticCurveTo(0, -height * 0.4, width * 0.34, -height * 0.35);
    context.lineTo(width * 0.29, -height * 0.19);
    context.quadraticCurveTo(0, -height * 0.15, -width * 0.29, -height * 0.19);
    context.closePath();
    context.fillStyle = vehiclePalette.glass;
    context.fill();
    context.strokeStyle = vehiclePalette.trim;
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = '#343a3d';
    context.beginPath();
    context.moveTo(-width * 0.29, -height * 0.17);
    context.quadraticCurveTo(0, -height * 0.14, width * 0.29, -height * 0.17);
    context.lineTo(width * 0.28, height * 0.12);
    context.quadraticCurveTo(0, height * 0.15, -width * 0.28, height * 0.12);
    context.closePath();
    context.fill();
    context.strokeStyle = '#171c1f';
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = '#202b31';
    context.beginPath();
    context.moveTo(-width * 0.27, height * 0.18);
    context.quadraticCurveTo(0, height * 0.14, width * 0.27, height * 0.18);
    context.lineTo(width * 0.31, height * 0.32);
    context.quadraticCurveTo(0, height * 0.36, -width * 0.31, height * 0.32);
    context.closePath();
    context.fill();
    context.strokeStyle = vehiclePalette.trim;
    context.lineWidth = 1.5;
    context.stroke();

    context.fillStyle = '#263238';
    context.beginPath();
    context.moveTo(-width * 0.38, -height * 0.15);
    context.lineTo(-width * 0.29, -height * 0.12);
    context.lineTo(-width * 0.29, height * 0.1);
    context.lineTo(-width * 0.39, height * 0.13);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(width * 0.38, -height * 0.15);
    context.lineTo(width * 0.29, -height * 0.12);
    context.lineTo(width * 0.29, height * 0.1);
    context.lineTo(width * 0.39, height * 0.13);
    context.closePath();
    context.fill();

    // Espejos retrovisores a ambos lados del habitáculo.
    for (const side of [-1, 1]) {
      context.fillStyle = vehiclePalette.body;
      context.beginPath();
      context.ellipse(side * width * 0.43, -height * 0.14, width * 0.075, height * 0.035, side * 0.12, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#202527';
      context.lineWidth = 1.5;
      context.stroke();
      context.fillStyle = '#29353b';
      context.beginPath();
      context.ellipse(side * width * 0.43, -height * 0.14, width * 0.045, height * 0.018, side * 0.12, 0, Math.PI * 2);
      context.fill();
    }

    // Luces delanteras, paragolpes y luces traseras.
    context.fillStyle = '#e7d8a1';
    context.fillRect(-width * 0.34, -height * 0.46, width * 0.18, height * 0.035);
    context.fillRect(width * 0.16, -height * 0.46, width * 0.18, height * 0.035);
    context.fillStyle = '#8c3c35';
    context.fillRect(-width * 0.36, height * 0.44, width * 0.2, height * 0.035);
    context.fillRect(width * 0.16, height * 0.44, width * 0.2, height * 0.035);
    context.strokeStyle = '#b0aaa0';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-width * 0.31, -height * 0.49);
    context.lineTo(width * 0.31, -height * 0.49);
    context.moveTo(-width * 0.3, height * 0.48);
    context.lineTo(width * 0.3, height * 0.48);
    context.stroke();

    // Hendiduras y marcas de chapa dañada. Son solo decorativas.
    context.strokeStyle = 'rgba(20, 24, 26, 0.8)';
    context.lineWidth = 2;
    context.beginPath();
    if (vehicleDamage === 0) {
      context.moveTo(-width * 0.18, -height * 0.31);
      context.lineTo(-width * 0.04, -height * 0.24);
      context.lineTo(-width * 0.13, -height * 0.2);
      context.lineTo(width * 0.03, -height * 0.16);
    } else if (vehicleDamage === 1) {
      context.ellipse(width * 0.27, height * 0.27, width * 0.075, height * 0.045, 0.3, 0, Math.PI * 2);
    } else {
      context.moveTo(-width * 0.39, height * 0.04);
      context.lineTo(-width * 0.28, height * 0.08);
      context.lineTo(-width * 0.34, height * 0.15);
      context.moveTo(width * 0.3, -height * 0.02);
      context.lineTo(width * 0.4, height * 0.04);
    }
    context.stroke();

    if (vehicleDamage === 0) {
      context.strokeStyle = '#d1d1c4';
      context.lineWidth = 1.4;
      context.beginPath();
      context.moveTo(-width * 0.08, -height * 0.28);
      context.lineTo(width * 0.03, -height * 0.21);
      context.lineTo(-width * 0.02, -height * 0.18);
      context.moveTo(width * 0.03, -height * 0.21);
      context.lineTo(width * 0.12, -height * 0.29);
      context.stroke();
    } else if (vehicleDamage === 2) {
      context.fillStyle = '#343638';
      context.beginPath();
      context.moveTo(width * 0.2, height * 0.38);
      context.lineTo(width * 0.35, height * 0.35);
      context.lineTo(width * 0.31, height * 0.43);
      context.closePath();
      context.fill();
    }
  }

  drawVehicleBody(context, obstacle, color) {
    const { width, height, vehicleModel } = obstacle;
    const bodyGradient = context.createLinearGradient(-width * 0.45, 0, width * 0.45, 0);
    bodyGradient.addColorStop(0, '#252b2e');
    bodyGradient.addColorStop(0.18, color);
    bodyGradient.addColorStop(0.72, color);
    bodyGradient.addColorStop(1, '#272d30');
    context.fillStyle = bodyGradient;
    context.strokeStyle = '#24292b';
    context.lineWidth = 3;
    context.beginPath();
    if (vehicleModel === 0) {
      context.moveTo(0, -height / 2);
      context.bezierCurveTo(width * 0.28, -height * 0.48, width * 0.43, -height * 0.39, width * 0.46, -height * 0.25);
      context.lineTo(width * 0.5, height * 0.28);
      context.lineTo(width * 0.38, height * 0.45);
      context.quadraticCurveTo(0, height * 0.54, -width * 0.38, height * 0.45);
      context.lineTo(-width * 0.5, height * 0.28);
      context.lineTo(-width * 0.46, -height * 0.25);
      context.bezierCurveTo(-width * 0.43, -height * 0.39, -width * 0.28, -height * 0.48, 0, -height / 2);
    } else {
      context.moveTo(-width * 0.28, -height / 2);
      context.quadraticCurveTo(0, -height * 0.53, width * 0.28, -height / 2);
      context.lineTo(width * 0.45, -height * 0.35);
      context.lineTo(width * 0.49, height * 0.32);
      context.lineTo(width * 0.4, height * 0.48);
      context.quadraticCurveTo(0, height * 0.53, -width * 0.4, height * 0.48);
      context.lineTo(-width * 0.49, height * 0.32);
      context.lineTo(-width * 0.45, -height * 0.35);
      context.closePath();
    }
    context.closePath();
    context.fill();
    context.stroke();
  }

  drawPit(context, obstacle, isSinkhole) {
    const shape = PIT_SHAPES[obstacle.shape];
    const palette = obstacle.palette;
    const width = obstacle.width;
    const height = obstacle.height;

    this.drawNormalizedPolygon(context, shape, width, height);
    context.fillStyle = palette.rim;
    context.fill();
    context.strokeStyle = palette.edge;
    context.lineWidth = isSinkhole ? 3 : 2;
    context.stroke();

    this.drawNormalizedPolygon(context, shape, width * (isSinkhole ? 0.88 : 0.82), height * (isSinkhole ? 0.84 : 0.78));
    context.fillStyle = palette.middle;
    context.fill();
    context.strokeStyle = '#343536';
    context.lineWidth = 2;
    context.stroke();

    context.beginPath();
    context.moveTo(-width * 0.36, -height * 0.16);
    context.lineTo(-width * 0.27, -height * 0.31);
    context.moveTo(width * 0.22, height * 0.18);
    context.lineTo(width * 0.34, height * 0.08);
    context.strokeStyle = isSinkhole ? '#d0c09b' : '#c5b9a5';
    context.lineWidth = isSinkhole ? 2.5 : 2;
    context.stroke();

    this.drawNormalizedPolygon(context, shape, width * (isSinkhole ? 0.76 : 0.66), height * (isSinkhole ? 0.72 : 0.6));
    const gradient = context.createRadialGradient(0, -height * 0.08, 1, 0, 0, Math.max(width, height) * 0.42);
    gradient.addColorStop(0, palette.center);
    gradient.addColorStop(1, '#292b2b');
    context.fillStyle = isSinkhole ? '#000000' : gradient;
    context.fill();

    if (isSinkhole) {
      context.beginPath();
      context.moveTo(-width * 0.34, -height * 0.38);
      context.lineTo(-width * 0.2, -height * 0.48);
      context.lineTo(-width * 0.07, -height * 0.39);
      context.moveTo(width * 0.22, -height * 0.34);
      context.lineTo(width * 0.4, -height * 0.24);
      context.moveTo(-width * 0.36, height * 0.28);
      context.lineTo(-width * 0.2, height * 0.39);
      context.strokeStyle = palette.edge;
      context.lineWidth = 3;
      context.stroke();
    } else {
      context.beginPath();
      context.moveTo(-width * 0.35, -height * 0.28);
      context.lineTo(-width * 0.18, -height * 0.43);
      context.lineTo(-width * 0.05, -height * 0.34);
      context.strokeStyle = palette.edge;
      context.lineWidth = 2;
      context.stroke();
    }
  }

  drawNormalizedPolygon(context, points, width, height) {
    context.beginPath();
    context.moveTo(points[0][0] * width, points[0][1] * height);

    for (let index = 1; index < points.length; index += 1) {
      context.lineTo(points[index][0] * width, points[index][1] * height);
    }

    context.closePath();
  }

  randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
  }
}
