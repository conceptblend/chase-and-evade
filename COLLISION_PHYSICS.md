# Collision Physics Documentation

## Problem: Overlapping Particles in Dense Clusters

### The Issue

When attracted particles cluster together, they often end up overlapping significantly, especially in the center of large groups. This happens because:

1. **Force accumulation from multiple neighbors**: A particle surrounded by 5-10 attracted neighbors receives attraction forces from all of them simultaneously
2. **Constant collision force**: A fixed repulsion force (e.g., 0.9) applies the same push regardless of how deeply particles overlap
3. **Force imbalance**: Multiple weak attraction forces (5 × 0.05 = 0.25 total) can overpower a single collision force, pushing particles deeper into overlap

### Visual Example

```
Before fix:           After fix:
  ●●●●●                 ● ● ● ●
 ●●●●●●●               ● ● ● ● ●
  ●●●●●                 ● ● ● ●
(heavily overlapped)   (proper spacing)
```

## Solution: Distance-Based Force Zones

### Implementation

The force system is divided into three distance zones with different behaviors:

```javascript
const collisionDist = (bb.diameter + other.diameter) * 0.6;  // Overlap threshold
const minAttractionDist = (bb.diameter + other.diameter) * 0.5;  // Attraction cutoff

if (dist < collisionDist) {
  // Zone 1: COLLISION - Strong repulsion only
} else if (dist > minAttractionDist) {
  // Zone 2: ATTRACTION - Apply attraction/repulsion forces
}
// Zone 3: DEAD ZONE - No forces (between minAttractionDist and collisionDist)
```

**Location**: `sketch.js:98-139`

### How It Works

**Three distinct force zones**:

1. **Zone 1 - Collision (dist < collisionDist)**:
   - Strong repulsion force (1.5)
   - NO attraction forces applied
   - Particles actively push apart

2. **Zone 2 - Attraction Range (dist > minAttractionDist)**:
   - Attraction/repulsion forces apply (0.05)
   - Particles seek or avoid each other
   - Normal clustering behavior

3. **Zone 3 - Dead Zone (between the two)**:
   - NO forces applied at all
   - Natural equilibrium zone
   - Prevents attraction from fighting collision

### Distance Zones Visualization

```
         Dead Zone
    ←───────────────→
    |               |
────●───────────────●────
    ^               ^
    |               |
collisionDist   minAttractionDist
(diameter × 0.6)  (diameter × 0.5)

Closer ← particle → Farther
```

### Force Behavior by Distance

| Distance | Zone | Attracted Particles | Repelled Particles |
|----------|------|--------------------|--------------------|
| 0-6 units | Collision | Repel (1.5) | Repel (1.5) |
| 6-7.5 units | Dead Zone | None | None |
| 7.5+ units | Attraction | Attract (0.05) | Repel (0.05) |

*Example assumes particle diameter = 15*

### Why This Works

**Eliminates force conflict**:
- The original problem: attraction forces were still pulling particles together even while they were overlapping
- This created a tug-of-war where collision tried to push apart while attraction pulled together
- Multiple neighbors' weak attraction (5 × 0.05) would overwhelm single collision force

**Dead zone creates equilibrium**:
- When particles get close enough (minAttractionDist), attraction **turns off completely**
- Particles naturally settle in the dead zone where no forces apply
- This creates stable, loose clusters without overlap

**Prevents oscillation**:
- Without the dead zone, particles would bounce back and forth between collision and attraction
- Dead zone provides a "resting state" where particles can stabilize
- Natural damping from friction (0.98) helps particles settle into this zone

## Tuning Parameters

Located in `sketch.js:99-106, 116`:

```javascript
const collisionDist = (bb.diameter + other.diameter) * 0.6;      // Line 99
const minAttractionDist = (bb.diameter + other.diameter) * 0.5;  // Line 102
const collisionForceMagnitude = 1.5;                             // Line 106
const attractionForceMagnitude = 0.05;                           // Line 116
```

### Adjustment Guide

**If particles still overlap too much**:
- Increase `collisionForceMagnitude` (1.5 → 2.0 or higher)
- Increase `collisionDist` multiplier (0.6 → 0.7) to trigger repulsion earlier
- Increase `minAttractionDist` multiplier (0.5 → 0.55) to create larger dead zone

**If particles won't cluster at all**:
- Increase `attractionForceMagnitude` (0.05 → 0.08)
- Decrease `minAttractionDist` multiplier (0.5 → 0.45) to allow closer attraction
- Decrease `collisionDist` multiplier (0.6 → 0.55) to allow tighter clustering

**If particles bounce too much**:
- Increase friction in `Mover.js:26` (0.98 → 0.95)
- Decrease velocity limit in `Mover.js:14` (2 → 1.5)
- Decrease `collisionForceMagnitude` (1.5 → 1.0)

## Trade-offs

### Benefits
- Prevents deep overlaps in dense clusters
- Handles variable particle sizes correctly
- Scales naturally with overlap depth
- No arbitrary force limits needed

### Considerations
- Slightly more expensive (2 extra calculations per collision)
- May cause temporary "jitter" when clusters form (particles pushing each other into equilibrium)
- Requires fine-tuning for different particle counts and attraction strengths

## Related Settings

This collision system works in conjunction with:

1. **Attraction force** (`sketch.js:120`): Controls clustering strength
2. **Friction** (`Mover.js:26`): Dampens oscillations
3. **Velocity limit** (`Mover.js:14`): Prevents explosive separations
4. **Collision multiplier** (`sketch.js:99`): Defines when "collision" starts (1.2x diameter)

Adjust these together to achieve desired clustering behavior.
