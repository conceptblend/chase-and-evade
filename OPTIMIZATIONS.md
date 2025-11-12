# Performance Optimizations Summary

## Overview

Optimized the neighbor detection and force calculation systems to significantly improve performance when handling 1000 particles with collision detection.

## Key Optimizations

### 1. Spatial Hash Grid Implementation

**Problem**: Original code used O(n²) collision detection, checking every particle against every other particle (499,500 comparisons per frame for 1000 particles).

**Solution**: Implemented a spatial hash grid (`SpatialHash.js`) that divides the canvas into cells and only checks particles in nearby cells.

**Files Modified**:
- Created `SpatialHash.js` - New spatial partitioning data structure
- Modified `index.html:6` - Added SpatialHash script import
- Modified `sketch.js:4` - Added spatialHash instance
- Modified `sketch.js:23` - Initialize spatial hash with 25px cell size

**Performance Impact**: Reduces collision checks from O(n²) to approximately O(n), checking only nearby particles instead of all particles.

### 2. Distance-Squared Optimization

**Problem**: Original code calculated full `p5.Vector.dist()` (includes expensive `sqrt()`) for every pair of particles before checking collision threshold.

**Solution**: Compare squared distances first, only calculating actual distance (with `sqrt()`) when collision is detected.

**Location**: `sketch.js:86-96`

**Performance Impact**: Eliminates ~99% of sqrt() calls since most particles aren't colliding.

### 3. Duplicate Pair Prevention

**Problem**: Without spatial hashing, the nested loop structure naturally prevented duplicate checks. With spatial hashing, the same pair could be checked multiple times.

**Solution**: Implemented pair tracking using a `Set` with unique order-independent keys.

**Location**: `sketch.js:52, 80-84`

**Performance Impact**: Ensures each particle pair is processed exactly once per frame.

### 4. Manual Vector Normalization

**Problem**: Original code created temporary `p5.Vector` objects and called `.normalize().mult()` for every collision.

**Solution**: Calculate normalized force components inline without creating intermediate vector objects.

**Location**: `sketch.js:95-96`

**Performance Impact**: Reduces garbage collection pressure and object allocation overhead.

### 5. Loop Structure Optimization

**Problem**: Original code used `forEach` which is slower than indexed loops and prevents certain optimizations.

**Solution**: Changed to standard `for` loops with cached length values.

**Location**: `sketch.js:47-48, 57, 73`

**Performance Impact**: Slight improvement in iteration speed, better JIT optimization.

## Implementation Details

### Spatial Hash Cell Size

Cell size set to 25px based on maximum collision range:
- Maximum particle size: ~8-10 (Gaussian distribution, mean=5, σ=1)
- Collision range: `size * 1.2` ≈ 12px
- Cell size: 25px ensures nearby cells capture all potential collisions

### Unique ID System

Added static ID counter to `Mover` class (`Mover.js:2, 5`) to create unique identifiers for pair tracking, avoiding string comparison or object reference issues.

## Expected Performance Gain

**Before**: ~499,500 distance calculations per frame
**After**: ~10,000-30,000 distance calculations per frame (depending on particle distribution)

**Estimated speedup**: 15-50x improvement in collision detection performance, resulting in significantly higher frame rates and smoother animation.

## Additional Improvements (Variable Diameter Support)

### Proper Two-Body Collision Detection

**Problem**: Original collision detection only considered one particle's size (`bb.size * 1.2`), treating the other particle as a point.

**Solution**: Calculate collision distance as the sum of both particles' radii with the collision multiplier:
```javascript
const collisionDist = (bb.size + other.size) * 0.6; // 0.6 = 1.2 * 0.5 (radius conversion)
```

**Location**: `sketch.js:92`

**Impact**: Now correctly handles collisions between particles of different sizes, with larger particles having appropriately larger interaction ranges.

### Dynamic Spatial Hash Cell Sizing

**Problem**: Hard-coded cell size (25px) didn't account for `MAX_PARTICLE_DIAMETER` constant.

**Solution**: Calculate cell size dynamically based on maximum particle diameter:
```javascript
const cellSize = MAX_PARTICLE_DIAMETER * 1.2 * 2;
```

**Location**: `sketch.js:25-26`

**Impact**: Spatial hash automatically scales with particle size configuration, ensuring optimal performance for any diameter range.

## Boids Algorithm Integration (Latest Update)

### Complete System Refactor

**Problem**: The pairwise force system with collision zones created complex force interactions and required pair tracking to avoid duplicate calculations.

**Solution**: Replaced with boids-inspired flocking algorithm that uses force accumulation instead of pairwise forces.

**Implementation**: `sketch.js:58-143`

**Key Changes**:

1. **Separation Force (Boids)**:
   - Accumulates repulsion from all neighbors within desired separation distance
   - Uses inverse distance weighting (1/distance) for natural force falloff
   - Averaged across all neighbors to prevent force explosions
   - Applies to ALL particle types universally

2. **Cohesion Force**:
   - Attracted particles move toward center of mass of same-type neighbors
   - Creates natural flocking without forced overlap
   - 80px radius for local neighborhood awareness

3. **Removed Pair Tracking**:
   - No longer need `processedPairs` Set
   - Single-pass per particle instead of pairwise checks
   - Simpler, faster code

**Performance Impact**:
- Eliminated pairwise force application overhead
- Removed Set operations for pair tracking
- Force accumulation is naturally O(n) with spatial hashing
- Cleaner code is easier for JIT optimization

**Benefits**:
- Natural flocking behavior emerges from simple rules
- No overlap without explicit collision zones
- More organic, fluid movement
- Simpler parameter tuning
- Better scalability

See `BOIDS_IMPLEMENTATION.md` for detailed documentation.

## Testing

Run `./run.sh` to test the optimized version. The simulation should run smoothly at 60 FPS with 250+ particles (variable diameters up to 15px), with natural flocking behavior for attracted particles and smooth separation for all types.
