# Boids Flocking Algorithm Implementation

## Overview

This simulation now uses a **boids-inspired flocking algorithm** developed by Craig Reynolds (1986). Instead of pairwise collision forces, particles follow emergent flocking behaviors through simple local rules.

## What Changed

### Before: Pairwise Collision System
- Each particle pair calculated collision/attraction forces
- Forces applied to both particles immediately
- Required tracking processed pairs to avoid duplicates
- Force conflicts between collision repulsion and attraction

### After: Boids Accumulation System
- Each particle accumulates forces from **all** nearby neighbors
- Forces are averaged before application
- No pair tracking needed (single-pass per particle)
- Natural separation prevents overlap without explicit collision detection

## Three Boids Forces

### 1. Separation Force (Lines 91-102)

**Purpose**: Avoid crowding - steer away from nearby neighbors

**Implementation**:
```javascript
const desiredSeparation = (bb.diameter + other.diameter) * 0.7;
if (dist < desiredSeparation) {
  const weight = 1.0 / dist; // Inverse distance weighting
  separationX += (-dx / dist) * weight;
  separationY += (-dy / dist) * weight;
}
```

**Key Features**:
- **Inverse distance weighting**: Closer neighbors exert stronger repulsion (1/distance)
- **Direction**: Always away from neighbor (-dx, -dy)
- **Accumulation**: Forces from multiple neighbors are summed
- **Universal**: Applies to ALL particle types (prevents overlap everywhere)

**Desired Separation Distance**:
- `0.7 × (diameter₁ + diameter₂)`
- Slightly larger than actual particle sizes
- Creates comfortable "personal space" around each particle

### 2. Cohesion Force (Lines 104-110)

**Purpose**: Move toward the center of mass of nearby same-type neighbors

**Implementation**:
```javascript
if (bb.attracted && other.attracted && dist < 80) {
  cohesionX += dx;
  cohesionY += dy;
  cohesionCount++;
}
```

**Key Features**:
- **Type-specific**: Only between attracted (red) particles
- **Center of mass**: Averages positions of neighbors
- **Range limited**: 80px radius for cohesion effect
- **Clustering**: Creates loose groups without forced overlap

**Why Only Attracted Particles**:
- Repelled (green) particles don't need to cluster
- Attracted particles naturally form flocks
- Mimics social behavior (like-seeks-like)

### 3. Alignment Force (Not Implemented)

**Note**: The third boids force (alignment - matching neighbor velocities) is not currently implemented. This could be added for smoother, more coordinated movement patterns.

## Force Application

### Separation (Lines 113-125)

```javascript
if (separationCount > 0) {
  // 1. Average the accumulated forces
  separationX /= separationCount;
  separationY /= separationCount;

  // 2. Normalize to unit vector
  const separationMag = Math.sqrt(separationX² + separationY²);

  // 3. Scale by strength and apply
  bb.applyForce((separationX / separationMag) * 0.8, ...);
}
```

**Averaging Prevents**:
- Force explosions from many neighbors
- Unfair advantage for particles with few neighbors
- Creates smooth, predictable behavior

**Strength**: `0.8` - Strong enough to prevent overlap, not so strong particles bounce

### Cohesion (Lines 127-139)

```javascript
if (cohesionCount > 0) {
  // 1. Average to get direction to center
  cohesionX /= cohesionCount;
  cohesionY /= cohesionCount;

  // 2. Normalize and scale
  bb.applyForce((cohesionX / cohesionMag) * 0.03, ...);
}
```

**Strength**: `0.03` - Gentle pull toward neighbors, allowing natural orbiting

## Optimizations

### 1. Spatial Hashing Still Active

The spatial hash grid (from previous optimizations) is still used to limit neighbor queries:

```javascript
const nearby = spatialHash.getNearby(bb);
```

**Performance**: O(n) instead of O(n²) for finding neighbors

### 2. Early Distance Rejection

```javascript
if (distSq === 0 || distSq > 10000) continue;
```

Skips particles beyond 100px without expensive calculations.

### 3. Single Pass Per Particle

Unlike the previous pairwise system:
- **Before**: Each pair processed once = n(n-1)/2 iterations with pair tracking
- **After**: Each particle processes neighbors once = n iterations, simpler logic

### 4. No Pair Tracking

Removed `processedPairs` Set and order-independent key generation. Simpler, faster, less memory.

### 5. Inverse Distance Weighting

```javascript
const weight = 1.0 / dist;
```

Natural falloff without expensive exponential calculations. Closer = stronger effect.

## Tuning Parameters

### Separation Parameters

**Location**: `sketch.js:93, 122`

```javascript
const desiredSeparation = (bb.diameter + other.diameter) * 0.7;  // Line 93
const separationStrength = 0.8;                                  // Line 122
```

**Adjustments**:
- **Increase 0.7 → 0.8**: More spacing between particles
- **Decrease 0.7 → 0.6**: Tighter packing
- **Increase strength 0.8 → 1.0**: Stronger repulsion (less overlap)
- **Decrease strength 0.8 → 0.5**: Softer separation (more touch)

### Cohesion Parameters

**Location**: `sketch.js:105, 136`

```javascript
if (bb.attracted && other.attracted && dist < 80) {  // Line 105
const cohesionStrength = 0.03;                       // Line 136
```

**Adjustments**:
- **Increase range 80 → 100**: Larger flocks form
- **Decrease range 80 → 60**: Smaller, tighter groups
- **Increase strength 0.03 → 0.05**: Faster clustering
- **Decrease strength 0.03 → 0.01**: Looser associations

## Behavior Comparison

| Aspect | Old System | New Boids System |
|--------|------------|------------------|
| Overlap prevention | Collision force zones | Continuous separation force |
| Clustering | Dead zone + attraction | Cohesion to center of mass |
| Force calculation | Pairwise symmetric | Per-particle accumulated |
| Code complexity | 3 distance zones | 2 simple accumulations |
| Emergent behavior | Limited | Natural flocking |
| Performance | O(n) with pair tracking | O(n) single pass |

## Expected Behavior

### Attracted Particles (Red)
- Form loose, natural flocks
- Maintain spacing (no overlap)
- Orbit around shared center of mass
- Fluid, organic movement

### Repelled Particles (Green)
- Spread evenly across space
- Avoid each other naturally
- No clustering tendency
- Maximum coverage

### Mixed Interactions
Currently simplified - could be enhanced with:
- Repelled particles fleeing attracted clusters
- Attracted particles chasing repelled ones
- Predator-prey dynamics

## Adding Alignment (Future Enhancement)

To add the third boids force:

```javascript
// In the neighbor loop:
if (bb.attracted && other.attracted && dist < 80) {
  alignmentVelX += other.velocity.x;
  alignmentVelY += other.velocity.y;
  alignmentCount++;
}

// After the loop:
if (alignmentCount > 0) {
  alignmentVelX /= alignmentCount;
  alignmentVelY /= alignmentCount;
  // Apply desired velocity - current velocity
  const steer = (alignmentVelX - bb.velocity.x) * 0.05;
  bb.applyForce(steer, ...);
}
```

This would make particles match their neighbors' velocities for smoother, coordinated movement.

## References

- Reynolds, C. W. (1987). "Flocks, herds and schools: A distributed behavioral model"
- Processing.org Flocking Example: https://processing.org/examples/flocking.html
- Inverse distance weighting ensures natural force falloff
- Accumulation + averaging prevents force explosions from dense neighborhoods
