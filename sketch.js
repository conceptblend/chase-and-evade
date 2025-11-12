const TOTAL_PARTICLES = 250;
const MAX_PARTICLE_DIAMETER = 15;

let c;
let cRadius;
let b = [];
let spatialHash;

function getAnomalyPosition(radius) {
  const degrees = Math.PI * ((frameCount / 1000) % 360);
  const radiusMod = radius + Math.sin(degrees * 7) * radius * 0.8;
  return createVector(0.5 * width + Math.cos(degrees) * radiusMod, 0.5 * height + Math.sin(degrees) * radiusMod);
}

function setup() {
  createCanvas(512, 512);
  pixelDensity(2);
  // background(220);
  noStroke();

  cRadius = Math.min(width, height) * 0.3;

  // Initialize spatial hash with cell size optimized for collision radius
  // Using max particle diameter * 1.2 (collision multiplier) * 2 (two particles)
  const cellSize = MAX_PARTICLE_DIAMETER * 1.2 * 2;
  spatialHash = new SpatialHash(cellSize);

  for (let n = TOTAL_PARTICLES; n > 0; n--) {
    b.push(
      new Mover(
        Math.random() * width,
        Math.random() * height,
        randGaussDistro(0, 0.015).z0,
        randGaussDistro(0, 0.015).z1,
        // 2,
        Math.round(randGaussDistro(MAX_PARTICLE_DIAMETER, 2).z0),
        Math.random() > 0.3
      )
    );
  }
}

function draw() {
  background(220);

  // Rebuild spatial hash each frame
  spatialHash.clear();
  for (let i = 0; i < b.length; i++) {
    spatialHash.insert(b[i]);
  }

  // Track processed pairs to avoid duplicate collision checks
  const processedPairs = new Set();

  // const anomalyPos = getAnomalyPosition(cRadius);
  // const range = width * 0.25;

  for (let i = 0; i < b.length; i++) {
    const bb = b[i];

    // const dx = anomalyPos.x - bb.position.x;
    // const dy = anomalyPos.y - bb.position.y;
    // const rangeFactor = (dx * dx + dy * dy) / (range*range);

    // check if mouse is in range
    // if (rangeFactor <= 1) {
    //   const multiplier = bb.attracted ? 1 : -1;
    //   bb.applyForce(0.05 * Math.sign(dx) * multiplier, 0.05 * Math.sign(dy) * multiplier)
    // }

    // Get nearby particles using spatial hash
    const nearby = spatialHash.getNearby(bb);

    for (let j = 0; j < nearby.length; j++) {
      const other = nearby[j];

      // Skip self
      if (bb === other) continue;

      // Create unique pair identifier (order-independent)
      const pairKey = bb < other ? `${bb.id}_${other.id}` : `${other.id}_${bb.id}`;

      // Skip if already processed
      if (processedPairs.has(pairKey)) continue;
      processedPairs.add(pairKey);

      // Calculate distance squared first (cheaper than sqrt)
      const dx = other.position.x - bb.position.x;
      const dy = other.position.y - bb.position.y;
      const distSq = dx * dx + dy * dy;

      // Skip if particles are too far apart
      if (distSq === 0 || distSq > 10000) continue; // ~100px max interaction range

      // Calculate actual distance
      const dist = Math.sqrt(distSq);

      // Collision distance should be sum of both radii (diameter/2) with 1.2x multiplier
      const collisionDist = (bb.diameter + other.diameter) * 0.6; // 0.6 = 1.2 * 0.5 (radius conversion)

      // Minimum distance for attraction (sum of actual radii without multiplier)
      const minAttractionDist = (bb.diameter + other.diameter) * 0.5;

      if (dist < collisionDist) {
        // COLLISION: Strong repulsion, no attraction
        const forceMagnitude = 1.5;
        const forceX = (dx / dist) * forceMagnitude;
        const forceY = (dy / dist) * forceMagnitude;

        // Apply equal and opposite forces (Newton's 3rd law)
        bb.applyForce(-forceX, -forceY);
        other.applyForce(forceX, forceY);
      } else if (dist > minAttractionDist) {
        // FAR ENOUGH: Apply attraction/repulsion based on particle types
        // Attraction only applies when particles are NOT too close
        const forceMagnitude = 0.05;
        const forceX = (dx / dist) * forceMagnitude;
        const forceY = (dy / dist) * forceMagnitude;

        if (bb.attracted && other.attracted) {
          // Both attracted: pull toward each other
          bb.applyForce(forceX, forceY);
          other.applyForce(-forceX, -forceY);
          // } else if (!bb.attracted && !other.attracted) {
          //   // Both repelled: push away from each other
          //   bb.applyForce(-forceX, -forceY);
          //   other.applyForce(forceX, forceY);
        } else {
          // Mixed types: attracted moves toward, repelled moves away
          if (bb.attracted) {
            bb.applyForce(forceX, forceY);
            other.applyForce(forceX, forceY);
          } else {
            bb.applyForce(-forceX, -forceY);
            other.applyForce(-forceX, -forceY);
          }
        }
      }
      // else: Dead zone between minAttractionDist and collisionDist - no forces applied
    }

    bb.update();
    bb.draw();
  }

  // Draw anomaly
  // push();
  // fill(255,0,0);
  // circle(anomalyPos.x, anomalyPos.y, 3);
  // pop();
}

function clamp(val, min, max) {
  return Math.max(Math.min(val, max), min);
}
