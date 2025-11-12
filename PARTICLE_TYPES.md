# Particle Type System Documentation

## Overview

The simulation now uses a **flexible, configuration-driven particle type system** that supports complex multi-type interactions through an interaction matrix. Types are defined in a single configuration object, making it easy to add new behaviors without touching the core simulation logic.

## Architecture

### Configuration Object: `PARTICLE_TYPES`

**Location**: `sketch.js` (lines 4-42)

All particle types are defined in this object with their visual properties, spawn weights, and interaction behaviors.

## Type Structure

Each type in `PARTICLE_TYPES` has the following properties:

```javascript
typeName: {
  name: "Display Name",           // Human-readable name
  color: { r, g, b },              // Fill color (0-255 RGB)
  strokeColor: { r, g, b } | null, // Stroke color or null for no stroke
  weight: 0.0-1.0,                 // Spawn probability weight
  separationStrength: 0.5-2.0,     // Personal space multiplier
  forces: {                        // Interaction matrix
    typeA: 0.03,                   // Force toward/away from typeA
    typeB: -0.02,                  // Negative = repulsion
    typeC: 0.0                     // Zero = neutral
  }
}
```

## Built-in Types

### 1. Cohesive Type (Brown, No Stroke)

```javascript
cohesive: {
  weight: 0.5,                    // 50% of particles
  separationStrength: 1.0,        // Normal personal space
  forces: {
    cohesive: 0.03,               // Attracted to same type (forms clusters)
    xenophilic: 0.0,              // Neutral to xenophilic
    repeller: 0.0                 // Neutral to repellers
  }
}
```

**Behavior**: Classic flocking - cohesive particles form loose groups with other cohesive particles while maintaining separation distance.

**Visual**: Brown (128, 64, 64) with no stroke

### 2. Xenophilic Type (Blue, White Stroke)

```javascript
xenophilic: {
  weight: 0.3,                    // 30% of particles
  separationStrength: 1.0,        // Normal personal space
  forces: {
    cohesive: 0.04,               // Strongly attracted to cohesive
    xenophilic: -0.01,            // Repelled by same type
    repeller: 0.02                // Attracted even to repellers!
  }
}
```

**Behavior**: "Stranger seeker" - attracted to OTHER types, avoids its own kind. Creates interesting chase/orbit dynamics.

**Visual**: Blue (64, 128, 200) with white (255, 255, 255) stroke

### 3. Repeller Type (Green, Black Stroke)

```javascript
repeller: {
  weight: 0.2,                    // 20% of particles
  separationStrength: 1.5,        // 50% larger personal space
  forces: {
    cohesive: -0.02,              // Actively avoid cohesive
    xenophilic: -0.02,            // Actively avoid xenophilic
    repeller: -0.01               // Even avoid other repellers
  }
}
```

**Behavior**: "Loner" - avoids everything, spreads out maximally. Enhanced personal space makes them extra-repulsive.

**Visual**: Green (32, 128, 32) with black (0, 0, 0) stroke

## Interaction Matrix Explained

### How It Works

The `forces` object creates an **interaction matrix** defining how each type responds to every other type:

```
          Encounters →
From ↓    cohesive  xenophilic  repeller
cohesive    +0.03      0.00       0.00
xenophilic  +0.04     -0.01      +0.02
repeller    -0.02     -0.02      -0.01
```

**Force Values**:
- **Positive (+)**: Attraction (move toward)
- **Negative (-)**: Repulsion (move away)
- **Zero (0)**: Neutral (no interaction beyond universal separation)

**Asymmetry Support**:
The matrix is **non-symmetric** - Type A's response to Type B can differ from Type B's response to Type A. This enables predator-prey, chase-evade, and other complex dynamics.

### Reading the Matrix

Example: Xenophilic particle encounters a Cohesive particle
- Look up `PARTICLE_TYPES.xenophilic.forces.cohesive`
- Value: `+0.04`
- Effect: Xenophilic particle is **strongly attracted** to the cohesive particle

Example: Cohesive particle encounters a Xenophilic particle
- Look up `PARTICLE_TYPES.cohesive.forces.xenophilic`
- Value: `0.0`
- Effect: Cohesive particle is **neutral** to the xenophilic particle

**Result**: Xenophilic chases Cohesive, but Cohesive ignores Xenophilic!

## Visual Differentiation

### Color Coding
Each type has a unique fill color defined in the `color` property.

### Stroke Indicators
The `strokeColor` property adds an outline to particles for additional visual distinction:
- `null`: No stroke (clean filled circle)
- `{r, g, b}`: Colored outline (1px stroke weight)

**Usage**: Makes types distinguishable even for colorblind users or at small sizes.

## Spawn Distribution

### Weighted Random Selection

Particles are assigned types based on **weighted probabilities**:

```javascript
cohesive:    weight: 0.5  (50%)
xenophilic:  weight: 0.3  (30%)
repeller:    weight: 0.2  (20%)
```

**Implementation**: `getRandomParticleType()` function (sketch.js:55-73)

The function uses cumulative weights for efficient O(n) selection:
1. Sum all weights: 0.5 + 0.3 + 0.2 = 1.0
2. Generate random number: 0.0-1.0
3. Find first cumulative weight >= random
4. Return corresponding type

**Adjusting Distribution**:
Change the `weight` values to adjust spawn rates. Weights don't need to sum to 1.0 (they're normalized automatically).

## Separation Strength

The `separationStrength` property modulates personal space for each type:

- `1.0`: Normal separation (default)
- `< 1.0`: Smaller personal space (tolerates crowding)
- `> 1.0`: Larger personal space (stays farther from others)

**Implementation** (sketch.js:158):
```javascript
const sepStrength = (bbConfig.separationStrength + otherConfig.separationStrength) / 2;
```

When two particles interact, their separation strengths are **averaged**, creating emergent middle-ground spacing.

**Example**:
- Repeller (1.5) + Cohesive (1.0) = 1.25 effective separation
- Repellers maintain more space even when near cohesive particles

## Adding New Particle Types

### Step 1: Add Type to Configuration

Add a new entry to `PARTICLE_TYPES` in sketch.js:

```javascript
const PARTICLE_TYPES = {
  // ... existing types ...

  predator: {
    name: "Predator",
    color: { r: 200, g: 0, b: 0 },       // Red
    strokeColor: { r: 100, g: 0, b: 0 }, // Dark red stroke
    weight: 0.1,                          // 10% spawn rate
    separationStrength: 0.8,              // Tolerates crowding (for hunting)
    forces: {
      cohesive: 0.06,    // Strongly chases cohesive
      xenophilic: 0.04,  // Chases xenophilic
      repeller: 0.02,    // Chases repellers (though they flee)
      predator: -0.03    // Avoids other predators (territorial)
    }
  }
};
```

### Step 2: Update Existing Type Interactions

Add the new type to ALL existing types' force matrices:

```javascript
cohesive: {
  forces: {
    cohesive: 0.03,
    xenophilic: 0.0,
    repeller: 0.0,
    predator: -0.04  // ← Add this: flee from predators!
  }
}
```

**Important**: Every type must have an entry for every other type in its forces object, even if the value is `0.0`.

### Step 3: Test

Run the simulation and verify:
- New type spawns at expected rate
- Visual appearance is distinct
- Interactions work as configured
- No console errors

## Force Tuning Guide

### Interaction Force Strengths

**Typical ranges**:
- Strong attraction: `0.04` to `0.08`
- Moderate attraction: `0.02` to `0.04`
- Weak attraction: `0.01` to `0.02`
- Neutral: `0.0`
- Weak repulsion: `-0.01` to `-0.02`
- Moderate repulsion: `-0.02` to `-0.04`
- Strong repulsion: `-0.04` to `-0.08`

**Balance consideration**:
- Multiple weak forces can compound (5 neighbors × 0.02 = 0.10 total)
- Separation force base strength is `0.8` (sketch.js:187)
- Interaction forces compete with separation at close range

### Separation Strength Modulation

**Recommended ranges**:
- Social types: `0.8` to `1.0` (comfortable with neighbors)
- Neutral types: `1.0` to `1.2` (moderate personal space)
- Solitary types: `1.2` to `1.5` (large personal space)
- Extreme loners: `1.5` to `2.0` (very large bubble)

**Warning**: Values above `2.0` may cause particles to excessively avoid each other, preventing any grouping.

### Interaction Range

**Hardcoded values** (currently not type-specific):
- Maximum interaction range: `100px` (sketch.js:145)
- Interaction force range: `80px` (sketch.js:166)
- Separation range: Dynamic based on particle diameters × 0.7 (sketch.js:152)

**To make range type-specific**:
Add `interactionRange: 100` property to type configs and use `bbConfig.interactionRange` in the code.

## Advanced Behaviors

### Predator-Prey Dynamics

```javascript
predator: {
  forces: {
    prey: 0.06,      // Chase prey
    predator: -0.03  // Avoid other predators
  }
},
prey: {
  forces: {
    predator: -0.06, // Flee from predators
    prey: 0.02       // Group for safety
  }
}
```

### Symbiotic Relationships

```javascript
cleaner: {
  forces: {
    host: 0.04,     // Attracted to host
    cleaner: 0.0    // Ignore other cleaners
  }
},
host: {
  forces: {
    cleaner: 0.01,  // Slight attraction (accepts cleaning)
    host: -0.01     // Avoid other hosts (spacing)
  }
}
```

### Indifferent/Ignoring

```javascript
passive: {
  forces: {
    // All zeros - never seeks or flees anyone
    aggressive: 0.0,
    passive: 0.0
  }
}
```

### Swarming

```javascript
swarmBot: {
  separationStrength: 0.7,  // Tolerates crowding
  forces: {
    swarmBot: 0.05,  // Strong attraction to same type
    other: 0.0       // Ignore everything else
  }
}
```

## Code References

### Type System Files
- **Configuration**: `sketch.js:4-42` - PARTICLE_TYPES object
- **Type Selection**: `sketch.js:55-73` - getRandomParticleType()
- **Mover Class**: `Mover.js:4-6` - type property and getTypeConfig()
- **Visual Rendering**: `Mover.js:35-50` - draw() method
- **Force Calculations**: `sketch.js:114-208` - Interaction matrix application

### Key Functions

**getTypeConfig()** (Mover.js:13-15):
Returns the configuration object for this particle's type.

**getRandomParticleType()** (sketch.js:56-72):
Selects a random type based on weighted probabilities.

**Force Application Loop** (sketch.js:131-176):
Accumulates forces based on interaction matrix values.

## Performance Considerations

### Spatial Hashing Maintained

The previous spatial hash optimization (SpatialHash.js) is still active, ensuring O(n) neighbor queries regardless of particle type complexity.

### Configuration Lookup

Type configurations are accessed via `getTypeConfig()`, which does a simple object lookup. This is O(1) and adds negligible overhead.

### Force Matrix Evaluation

Each particle evaluates its force matrix for each neighbor within range. With spatial hashing limiting neighbors to ~10-30 particles, this remains performant even with many types.

**Complexity**: O(n × avgNeighbors × typeCount) ≈ O(n) for reasonable type counts

## Troubleshooting

### Particles of Type X Don't Interact

**Check**:
1. Does Type X have an entry in its `forces` object for the other type?
2. Is the force value non-zero?
3. Are particles within 80px range? (Current interaction distance)

### Type Visually Indistinguishable

**Solutions**:
1. Increase color contrast between types
2. Add or change `strokeColor`
3. Consider different particle sizes per type (future enhancement)

### Type Spawning Too Rarely/Frequently

**Adjust**: Change the `weight` value for that type in `PARTICLE_TYPES`.

Example: Increase from `0.1` to `0.3` to triple spawn rate.

### Particles Overlap Despite Separation

**Check**:
1. `separationStrength` may be too low (< 0.5)
2. Attraction forces may be too strong (> 0.08)
3. Too many particles for available space

**Solution**: Increase global separation force at sketch.js:187 or reduce particle count.

## Future Enhancements

### Potential Additions to Type Config

- `maxSpeed`: Type-specific velocity limits
- `sizeRange`: [min, max] diameter range per type
- `alignmentStrength`: Velocity matching with neighbors (third boids force)
- `interactionRange`: Per-type interaction distance
- `perceptionRadius`: How far particles "see" neighbors
- `perceptionAngle`: Field of view (front-facing vs. 360°)

### Behavior State Machines

Types could have multiple behavioral states:
```javascript
cohesive: {
  states: {
    wandering: { forces: {...} },
    fleeing: { forces: {...} },
    grouping: { forces: {...} }
  },
  switchConditions: {...}
}
```

### External Configuration

Move `PARTICLE_TYPES` to a separate JSON file that can be loaded at runtime, allowing configuration changes without code edits.
