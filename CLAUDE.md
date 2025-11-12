# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a p5.js-based particle simulation featuring attraction/repulsion dynamics between movers. The simulation creates 1000 particles that interact with each other based on collision detection and attraction properties.

## Running the Project

This is a client-side JavaScript application. To run:

```bash
./run.sh
```

This will start a local server on port 8000 and open the app in your browser.

Alternatively, you can:
1. Open `index.html` directly in a web browser, or
2. Manually start a development server: `python3 -m http.server 8000`

No build process or package manager is required.

## Architecture

### Core Components

**sketch.js** (main entry point)
- Contains p5.js lifecycle functions (`setup()`, `draw()`)
- Manages the particle array `b` (contains Mover instances)
- Implements collision detection between particles in the draw loop (sketch.js:54-69)
- Collision logic applies forces based on `attracted` property: same-type particles attract, different types repel

**Mover.js** (particle class)
- Represents individual particles with position, velocity, acceleration
- Key properties:
  - `attracted` (boolean): determines interaction behavior and visual appearance
  - `size`: particle radius (Gaussian distribution centered at 5)
- Physics model uses velocity limiting (max 2), friction (0.98), and edge wrapping
- Visual distinction: attracted particles are reddish-brown (128,64,64), repelled particles are green (32,128,32)

**utils.js**
- `randGaussDistro()`: Box-Muller transform implementation for Gaussian-distributed random values
- Used in particle initialization for velocity and size distribution

### Particle Initialization

Particles are initialized in `setup()` with:
- Random positions across canvas
- Gaussian-distributed velocities (mean=0, σ=0.015)
- Gaussian-distributed sizes (mean=5, σ=1)
- 80% attracted, 20% repelled (determined by `Math.random() > 0.8`)

### Physics System

The simulation uses a force-based physics model:
- Forces accumulate in `acceleration` during each frame
- Velocity is updated from acceleration, then clamped to max speed
- Position updated from velocity with edge wrapping
- Acceleration reset each frame, friction applied to velocity

### Commented-Out Features

The codebase contains commented-out code for an "anomaly" feature (sketch.js:6-10, 40-41, 74-78) that would have applied forces based on a moving circular pattern. This appears to be experimental/unused functionality.
