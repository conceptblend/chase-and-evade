const TOTAL_PARTICLES = 250;
const MAX_PARTICLE_DIAMETER = 15;

// Particle Type Configuration System
const PARTICLE_TYPES = {
  cohesive: {
    name: "Cohesive",
    color: { r: 128, g: 64, b: 64 },
    strokeColor: { r: 255, g: 255, b: 255 }, // No stroke
    weight: 0.5, // 50% spawn probability
    separationStrength: 1.0,
    forces: {
      cohesive: 0.3, // Attracted to same type
      xenophilic: 0.0, // Neutral to xenophilic
      repeller: 0.0, // Neutral to repellers (separation handles it)
    },
  },
  xenophilic: {
    name: "Xenophilic",
    color: { r: 64, g: 128, b: 200 },
    strokeColor: { r: 255, g: 255, b: 255 }, // White stroke for distinction
    weight: 0.3, // 30% spawn probability
    separationStrength: 1.0,
    forces: {
      cohesive: 0.1, // Attracted to cohesive types
      xenophilic: -0.01, // Slightly repelled by same type
      repeller: 0.02, // Slightly attracted even to repellers
    },
  },
  repeller: {
    name: "Repeller",
    color: { r: 32, g: 128, b: 32 },
    strokeColor: { r: 255, g: 255, b: 255 }, // Black stroke
    weight: 0.2, // 20% spawn probability
    separationStrength: 1.5, // Stronger personal space
    forces: {
      cohesive: -0.09, // Actively avoid cohesive
      xenophilic: -0.09, // Actively avoid xenophilic
      repeller: -0.01, // Even avoid other repellers
    },
  },
};

let c;
let cRadius;
let b = [];
let spatialHash;

function getAnomalyPosition(radius) {
  const degrees = Math.PI * ((frameCount / 1000) % 360);
  const radiusMod = radius + Math.sin(degrees * 7) * radius * 0.8;
  return createVector(0.5 * width + Math.cos(degrees) * radiusMod, 0.5 * height + Math.sin(degrees) * radiusMod);
}

// Weighted random type selector
function getRandomParticleType() {
  const typeKeys = Object.keys(PARTICLE_TYPES);
  const cumulativeWeights = [];
  let sum = 0;

  // Build cumulative weight array
  for (let key of typeKeys) {
    sum += PARTICLE_TYPES[key].weight;
    cumulativeWeights.push(sum);
  }

  // Select type based on weighted random
  const rand = Math.random() * sum;
  for (let i = 0; i < cumulativeWeights.length; i++) {
    if (rand < cumulativeWeights[i]) return typeKeys[i];
  }
  return typeKeys[0]; // Fallback
}

function setup() {
  createCanvas(512, 512);
  pixelDensity(2);
  // background(220);

  cRadius = Math.min(width, height) * 0.3;

  // Initialize spatial hash with cell size optimized for collision radius
  // Using max particle diameter * 1.2 (collision multiplier) * 2 (two particles)
  const cellSize = MAX_PARTICLE_DIAMETER * 1.2 * 2;
  spatialHash = new SpatialHash(cellSize);

  // Create particles with weighted random types
  for (let n = TOTAL_PARTICLES; n > 0; n--) {
    b.push(
      new Mover(
        Math.random() * width,
        Math.random() * height,
        randGaussDistro(0, 0.015).z0,
        randGaussDistro(0, 0.015).z1,
        Math.round(randGaussDistro(MAX_PARTICLE_DIAMETER, 2).z0),
        getRandomParticleType() // Use weighted type selection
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

  // const anomalyPos = getAnomalyPosition(cRadius);
  // const range = width * 0.25;

  for (let i = 0; i < b.length; i++) {
    const bb = b[i];
    const bbConfig = bb.getTypeConfig();

    // Get nearby particles using spatial hash
    const nearby = spatialHash.getNearby(bb);

    // Accumulate separation force from all neighbors (boids-style)
    let separationX = 0;
    let separationY = 0;
    let separationCount = 0;

    // Accumulate interaction forces based on type matrix
    let interactionX = 0;
    let interactionY = 0;
    let interactionCount = 0;

    for (let j = 0; j < nearby.length; j++) {
      const other = nearby[j];

      // Skip self
      if (bb === other) continue;

      const otherConfig = other.getTypeConfig();

      // Calculate distance squared first (cheaper than sqrt)
      const dx = other.position.x - bb.position.x;
      const dy = other.position.y - bb.position.y;
      const distSq = dx * dx + dy * dy;

      // Skip if particles are too far apart
      if (distSq === 0 || distSq > 10000) continue; // ~100px max interaction range

      // Calculate actual distance
      const dist = Math.sqrt(distSq);

      // SEPARATION FORCE (Boids-style): Avoid crowding neighbors
      // Desired separation distance based on particle sizes
      const desiredSeparation = (bb.diameter + other.diameter) * 0.7;

      if (dist < desiredSeparation) {
        // Calculate repulsion weighted by distance (closer = stronger)
        // Type-specific separation strength modifier
        const weight = 1.0 / dist; // Inverse distance weighting
        const sepStrength = (bbConfig.separationStrength + otherConfig.separationStrength) / 2;
        separationX += (-dx / dist) * weight * sepStrength;
        separationY += (-dy / dist) * weight * sepStrength;
        separationCount++;
      }

      // INTERACTION FORCE: Use type interaction matrix
      // Apply forces based on how this particle type responds to other particle type
      if (dist < 80 && dist > desiredSeparation) {
        const forceStrength = bbConfig.forces[other.type] || 0;

        if (forceStrength !== 0) {
          // Positive = attraction, negative = repulsion
          interactionX += (dx / dist) * forceStrength;
          interactionY += (dy / dist) * forceStrength;
          interactionCount++;
        }
      }
    }

    // Apply averaged separation force
    if (separationCount > 0) {
      // Average the accumulated forces
      separationX /= separationCount;
      separationY /= separationCount;

      // Normalize and scale
      const separationMag = Math.sqrt(separationX * separationX + separationY * separationY);
      if (separationMag > 0) {
        const separationStrength = 0.8;
        bb.applyForce(
          (separationX / separationMag) * separationStrength,
          (separationY / separationMag) * separationStrength
        );
      }
    }

    // Apply interaction force (attraction/repulsion based on type matrix)
    if (interactionCount > 0) {
      // Average to get direction
      interactionX /= interactionCount;
      interactionY /= interactionCount;

      // Normalize and scale
      const interactionMag = Math.sqrt(interactionX * interactionX + interactionY * interactionY);
      if (interactionMag > 0) {
        // Force strength is already baked into the accumulated values
        bb.applyForce(interactionX, interactionY);
      }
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
