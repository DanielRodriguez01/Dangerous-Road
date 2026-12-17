const ROAD_WIDTH = 704;
const LANE_COUNT = 3;
const LANE_DASH_LENGTH = 52;
const LANE_GAP_LENGTH = 44;
const LANE_MARKING_PERIOD = LANE_DASH_LENGTH + LANE_GAP_LENGTH;
const SCENERY_SEGMENT_HEIGHT = 240;
const SCROLL_LOOP_LENGTH = 1440;
const PUDDLE_SHAPES = [
  [[0.04, 0.5], [0.18, 0.16], [0.49, 0.11], [0.83, 0.24], [0.97, 0.57], [0.76, 0.88], [0.43, 0.91], [0.13, 0.78]],
  [[0.03, 0.59], [0.11, 0.27], [0.32, 0.12], [0.56, 0.19], [0.76, 0.04], [0.96, 0.32], [0.91, 0.68], [0.72, 0.88], [0.48, 0.77], [0.23, 0.97]],
  [[0.02, 0.44], [0.2, 0.2], [0.46, 0.14], [0.68, 0.24], [0.94, 0.12], [0.98, 0.5], [0.79, 0.81], [0.5, 0.92], [0.22, 0.78]],
];
const PUDDLE_CURVE_STEPS = 6;

function getSmoothedPuddlePoints(puddle, x, y) {
  const shape = PUDDLE_SHAPES[puddle.shape];
  const points = [];
  const midpoint = (first, second) => [
    (first[0] + second[0]) / 2,
    (first[1] + second[1]) / 2,
  ];

  for (let index = 0; index < shape.length; index += 1) {
    const previous = shape[(index - 1 + shape.length) % shape.length];
    const current = shape[index];
    const next = shape[(index + 1) % shape.length];
    const start = midpoint(previous, current);
    const end = midpoint(current, next);

    for (let step = 1; step <= PUDDLE_CURVE_STEPS; step += 1) {
      const amount = step / PUDDLE_CURVE_STEPS;
      const inverse = 1 - amount;
      const normalizedX = inverse * inverse * start[0]
        + 2 * inverse * amount * current[0]
        + amount * amount * end[0];
      const normalizedY = inverse * inverse * start[1]
        + 2 * inverse * amount * current[1]
        + amount * amount * end[1];
      points.push({ x: x + normalizedX * puddle.width, y: y + normalizedY * puddle.height });
    }
  }

  return points;
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const currentPoint = polygon[index];
    const previousPoint = polygon[previous];
    const crosses = (currentPoint.y > point.y) !== (previousPoint.y > point.y)
      && point.x < ((previousPoint.x - currentPoint.x) * (point.y - currentPoint.y))
        / (previousPoint.y - currentPoint.y) + currentPoint.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function segmentsIntersect(a, b, c, d) {
  const cross = (first, second, third) => (
    (second.x - first.x) * (third.y - first.y)
    - (second.y - first.y) * (third.x - first.x)
  );
  const abC = cross(a, b, c);
  const abD = cross(a, b, d);
  const cdA = cross(c, d, a);
  const cdB = cross(c, d, b);
  const onSegment = (first, second, point) => (
    point.x >= Math.min(first.x, second.x)
    && point.x <= Math.max(first.x, second.x)
    && point.y >= Math.min(first.y, second.y)
    && point.y <= Math.max(first.y, second.y)
  );

  if (abC * abD < 0 && cdA * cdB < 0) return true;
  return (abC === 0 && onSegment(a, b, c))
    || (abD === 0 && onSegment(a, b, d))
    || (cdA === 0 && onSegment(c, d, a))
    || (cdB === 0 && onSegment(c, d, b));
}

function polygonIntersectsBounds(polygon, bounds) {
  const corners = [
    { x: bounds.left, y: bounds.top },
    { x: bounds.right, y: bounds.top },
    { x: bounds.right, y: bounds.bottom },
    { x: bounds.left, y: bounds.bottom },
  ];
  if (polygon.some((point) => (
    point.x >= bounds.left && point.x <= bounds.right
    && point.y >= bounds.top && point.y <= bounds.bottom
  ))) return true;
  if (corners.some((corner) => pointInPolygon(corner, polygon))) return true;

  for (let index = 0; index < polygon.length; index += 1) {
    const first = polygon[index];
    const second = polygon[(index + 1) % polygon.length];
    for (let corner = 0; corner < corners.length; corner += 1) {
      if (segmentsIntersect(first, second, corners[corner], corners[(corner + 1) % corners.length])) {
        return true;
      }
    }
  }
  return false;
}

const SCENERY_PATTERNS = [
  {
    buildingX: 24,
    buildingWidth: 82,
    buildingHeight: 116,
    buildingColor: '#747a79',
    roofColor: '#5b4940',
    windowColor: '#4d5557',
    treeX: 198,
    treeTrunkColor: '#5b3b2a',
    treeColor: '#38493a',
    treeHighlightColor: '#5a6044',
    rubbleX: 130,
    rubbleColor: '#b09d7d',
    rubbleDarkColor: '#66503d',
    rubbleHighlightColor: '#c5c0b3',
    puddle: { x: 132, y: 154, width: 128, height: 38, shape: 0, dangerous: false },
  },
  {
    buildingX: 128,
    buildingWidth: 102,
    buildingHeight: 92,
    buildingColor: '#71808a',
    roofColor: '#775141',
    windowColor: '#42494d',
    treeX: 42,
    treeTrunkColor: '#62422e',
    treeColor: '#3c4e38',
    treeHighlightColor: '#626344',
    rubbleX: 224,
    rubbleColor: '#b0b0a5',
    rubbleDarkColor: '#704e37',
    rubbleHighlightColor: '#b4a282',
    puddle: { x: 244, y: 148, width: 110, height: 46, shape: 1, dangerous: true },
  },
  {
    buildingX: 34,
    buildingWidth: 116,
    buildingHeight: 104,
    buildingColor: '#9a886e',
    roofColor: '#66483d',
    windowColor: '#544f47',
    treeX: 220,
    treeTrunkColor: '#573d2c',
    treeColor: '#394633',
    treeHighlightColor: '#686849',
    rubbleX: 164,
    rubbleColor: '#a89a81',
    rubbleDarkColor: '#63513d',
    rubbleHighlightColor: '#c0b5a0',
    puddle: { x: 116, y: 158, width: 138, height: 40, shape: 2, dangerous: false },
  },
];

export default class Road {
  constructor({ canvasWidth, canvasHeight, scrollSpeed }) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.scrollSpeed = scrollSpeed;
    this.width = ROAD_WIDTH;
    this.x = (canvasWidth - this.width) / 2;
    this.laneWidth = this.width / LANE_COUNT;
    this.scrollOffset = 0;
    this.level = 1;
  }

  setLevel(level) {
    this.level = level;
  }

  reset(level, scrollSpeed = this.scrollSpeed) {
    this.level = level;
    this.scrollSpeed = scrollSpeed;
    this.scrollOffset = 0;
  }

  update(deltaTime) {
    const distance = this.scrollSpeed * Math.max(0, deltaTime);
    this.scrollOffset = (this.scrollOffset + distance) % SCROLL_LOOP_LENGTH;
  }

  draw(context) {
    this.drawCitySides(context);
    this.drawAsphalt(context);
    this.drawRoadEdges(context);
    this.drawLaneDividers(context);
    this.drawPuddles(context);
  }

  drawCitySides(context) {
    const sideWidth = this.x;
    const sceneryOffset = this.scrollOffset % SCENERY_SEGMENT_HEIGHT;
    const firstPattern = Math.floor(this.scrollOffset / SCENERY_SEGMENT_HEIGHT);
    const segmentCount = Math.ceil(this.canvasHeight / SCENERY_SEGMENT_HEIGHT) + 1;

    context.fillStyle = '#3f443f';
    context.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

    for (let segment = -1; segment < segmentCount; segment += 1) {
      const y = segment * SCENERY_SEGMENT_HEIGHT + sceneryOffset;
      const patternIndex = this.positiveModulo(
        segment - firstPattern,
        SCENERY_PATTERNS.length,
      );

      this.drawCityObjects(context, 0, y, sideWidth, SCENERY_PATTERNS[patternIndex], false);
      this.drawCityObjects(
        context,
        this.x + this.width,
        y,
        sideWidth,
        SCENERY_PATTERNS[patternIndex],
        true,
      );
    }
  }

  drawCityObjects(context, sideX, y, sideWidth, pattern, mirrored) {
    const toSideX = (position, width = 0) => (
      mirrored ? sideX + sideWidth - position - width : sideX + position
    );

    const buildingX = toSideX(pattern.buildingX, pattern.buildingWidth);
    const buildingY = y + 26;
    const buildingHeight = pattern.buildingHeight;

    context.fillStyle = pattern.buildingColor;
    context.fillRect(buildingX, buildingY, pattern.buildingWidth, buildingHeight);

    context.fillStyle = pattern.roofColor;
    context.fillRect(buildingX + 8, buildingY + 10, pattern.buildingWidth - 16, 10);

    context.fillStyle = pattern.windowColor;
    for (let windowY = buildingY + 30; windowY < buildingY + buildingHeight - 12; windowY += 26) {
      context.fillRect(buildingX + 12, windowY, 12, 10);
      context.fillRect(buildingX + pattern.buildingWidth - 24, windowY, 12, 10);
    }

    this.drawTree(context, toSideX(pattern.treeX), y + 164, pattern);
    this.drawRubble(context, toSideX(pattern.rubbleX), y + 190, pattern);
  }

  drawPuddles(context) {
    if (this.level < 2) {
      return;
    }

    const sideWidth = this.x;
    const sceneryOffset = this.scrollOffset % SCENERY_SEGMENT_HEIGHT;
    const firstPattern = Math.floor(this.scrollOffset / SCENERY_SEGMENT_HEIGHT);
    const segmentCount = Math.ceil(this.canvasHeight / SCENERY_SEGMENT_HEIGHT) + 1;

    for (let segment = -1; segment < segmentCount; segment += 1) {
      const y = segment * SCENERY_SEGMENT_HEIGHT + sceneryOffset;
      const patternIndex = this.positiveModulo(
        segment - firstPattern,
        SCENERY_PATTERNS.length,
      );
      const puddle = SCENERY_PATTERNS[patternIndex].puddle;

      if (!puddle) {
        continue;
      }

      for (const mirrored of [false, true]) {
        const sideX = mirrored ? this.x + this.width : 0;
        const puddleX = mirrored
          ? sideX + sideWidth - puddle.x - puddle.width
          : sideX + puddle.x;
        this.drawPuddle(
          context,
          puddleX,
          y + puddle.y,
          puddle.width,
          puddle.height,
          puddle.dangerous,
          puddle.shape,
        );
      }
    }
  }

  drawPuddle(context, x, y, width, height, dangerous, shapeIndex) {
    context.fillStyle = 'rgba(8, 13, 16, 0.28)';
    context.beginPath();
    this.drawPuddleShape(context, x + 3, y + 3, width, height, shapeIndex);
    context.fill();

    context.beginPath();
    this.drawPuddleShape(context, x, y, width, height, shapeIndex);
    const water = context.createLinearGradient(x, y, x + width * 0.72, y + height);
    water.addColorStop(0, dangerous ? 'rgba(76, 119, 139, 0.96)' : 'rgba(78, 116, 130, 0.84)');
    water.addColorStop(0.48, dangerous ? 'rgba(37, 72, 90, 0.94)' : 'rgba(49, 81, 94, 0.82)');
    water.addColorStop(1, dangerous ? 'rgba(20, 41, 54, 0.98)' : 'rgba(31, 54, 63, 0.9)');
    context.fillStyle = water;
    context.fill();
    context.strokeStyle = dangerous ? '#85969a' : '#687d82';
    context.lineWidth = dangerous ? 2.5 : 1.8;
    context.stroke();

    context.beginPath();
    this.drawPuddleShape(context, x + width * 0.035, y + height * 0.04, width * 0.93, height * 0.9, shapeIndex);
    context.strokeStyle = dangerous ? 'rgba(144, 181, 194, 0.7)' : 'rgba(130, 162, 169, 0.58)';
    context.lineWidth = 1;
    context.stroke();

    context.strokeStyle = dangerous ? 'rgba(194, 219, 222, 0.88)' : 'rgba(178, 202, 204, 0.72)';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(x + width * 0.25, y + height * 0.38);
    context.quadraticCurveTo(x + width * 0.42, y + height * 0.2, x + width * 0.6, y + height * 0.32);
    context.moveTo(x + width * 0.52, y + height * 0.64);
    context.quadraticCurveTo(x + width * 0.67, y + height * 0.52, x + width * 0.8, y + height * 0.59);
    context.moveTo(x + width * 0.13, y + height * 0.55);
    context.quadraticCurveTo(x + width * 0.2, y + height * 0.49, x + width * 0.27, y + height * 0.52);
    context.stroke();

    context.fillStyle = dangerous ? 'rgba(211, 230, 232, 0.72)' : 'rgba(194, 215, 217, 0.55)';
    context.beginPath();
    context.ellipse(x + width * 0.68, y + height * 0.3, width * 0.07, height * 0.035, -0.18, 0, Math.PI * 2);
    context.fill();
  }

  drawPuddleShape(context, x, y, width, height, shapeIndex) {
    const shape = PUDDLE_SHAPES[shapeIndex];
    const midpoint = (first, second) => [
      (first[0] + second[0]) / 2,
      (first[1] + second[1]) / 2,
    ];
    const start = midpoint(shape[shape.length - 1], shape[0]);
    context.moveTo(x + start[0] * width, y + start[1] * height);
    for (let index = 0; index < shape.length; index += 1) {
      const current = shape[index];
      const next = shape[(index + 1) % shape.length];
      const end = midpoint(current, next);
      context.quadraticCurveTo(
        x + current[0] * width,
        y + current[1] * height,
        x + end[0] * width,
        y + end[1] * height,
      );
    }
    context.closePath();
  }

  getHazardousPuddleCollisions(bounds) {
    if (this.level < 2) {
      return [];
    }

    const sceneryOffset = this.scrollOffset % SCENERY_SEGMENT_HEIGHT;
    const firstPattern = Math.floor(this.scrollOffset / SCENERY_SEGMENT_HEIGHT);
    const segmentCount = Math.ceil(this.canvasHeight / SCENERY_SEGMENT_HEIGHT) + 1;
    const collisions = [];

    for (let segment = -1; segment < segmentCount; segment += 1) {
      const y = segment * SCENERY_SEGMENT_HEIGHT + sceneryOffset;
      const patternIndex = this.positiveModulo(
        segment - firstPattern,
        SCENERY_PATTERNS.length,
      );
      const puddle = SCENERY_PATTERNS[patternIndex].puddle;

      if (!puddle?.dangerous) {
        continue;
      }

      for (const side of [0, 1]) {
        const sideX = side === 0 ? 0 : this.x + this.width;
        const puddleX = side === 0
          ? sideX + puddle.x
          : sideX + this.x - puddle.x - puddle.width;
        const puddlePolygon = getSmoothedPuddlePoints(puddle, puddleX, y + puddle.y);

        if (polygonIntersectsBounds(puddlePolygon, bounds)) {
          collisions.push({
            id: `puddle-${firstPattern}-${segment}-${side}`,
            type: 'puddle',
            x: puddleX + puddle.width / 2,
            y: y + puddle.y + puddle.height / 2,
            side: side === 0 ? 'left' : 'right',
          });
        }
      }
    }

    return collisions;
  }

  drawTree(context, x, y, pattern) {
    context.fillStyle = pattern.treeTrunkColor;
    context.fillRect(x + 10, y + 18, 8, 24);

    context.fillStyle = pattern.treeColor;
    context.beginPath();
    context.arc(x + 14, y + 14, 18, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = pattern.treeHighlightColor;
    context.beginPath();
    context.arc(x + 5, y + 20, 10, 0, Math.PI * 2);
    context.fill();
  }

  drawRubble(context, x, y, pattern) {
    context.fillStyle = pattern.rubbleColor;
    context.beginPath();
    context.moveTo(x, y + 18);
    context.lineTo(x + 12, y + 2);
    context.lineTo(x + 25, y + 15);
    context.lineTo(x + 36, y + 5);
    context.lineTo(x + 48, y + 20);
    context.closePath();
    context.fill();

    context.fillStyle = pattern.rubbleDarkColor;
    context.fillRect(x + 7, y + 20, 42, 5);

    context.fillStyle = pattern.rubbleHighlightColor;
    context.beginPath();
    context.moveTo(x + 11, y + 15);
    context.lineTo(x + 19, y + 6);
    context.lineTo(x + 25, y + 14);
    context.closePath();
    context.fill();
  }

  drawAsphalt(context) {
    context.fillStyle = '#343638';
    context.fillRect(this.x, 0, this.width, this.canvasHeight);
  }

  drawRoadEdges(context) {
    context.fillStyle = '#77786f';
    context.fillRect(this.x, 0, 10, this.canvasHeight);
    context.fillRect(this.x + this.width - 10, 0, 10, this.canvasHeight);

    context.fillStyle = '#a09e91';
    context.fillRect(this.x + 10, 0, 3, this.canvasHeight);
    context.fillRect(this.x + this.width - 13, 0, 3, this.canvasHeight);
  }

  drawLaneDividers(context) {
    const dashOffset = this.scrollOffset % LANE_MARKING_PERIOD;
    const firstDashY = -LANE_DASH_LENGTH + dashOffset;
    const dividerWidth = 5;

    context.fillStyle = '#c2bfae';

    for (let lane = 1; lane < LANE_COUNT; lane += 1) {
      const x = this.x + this.laneWidth * lane - dividerWidth / 2;

      for (
        let y = firstDashY;
        y < this.canvasHeight;
        y += LANE_MARKING_PERIOD
      ) {
        context.fillRect(x, y, dividerWidth, LANE_DASH_LENGTH);
      }
    }
  }

  positiveModulo(value, divisor) {
    return ((value % divisor) + divisor) % divisor;
  }
}
