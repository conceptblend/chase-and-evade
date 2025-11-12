class Mover {
  static nextId = 0;

  constructor(x, y, vx, vy, diameter = 5, type = "cohesive") {
    this.id = Mover.nextId++;
    this.type = type; // Type string references PARTICLE_TYPES config
    this.position = createVector(x, y);
    this.velocity = createVector(vx, vy);
    this.acceleration = createVector(0, 0);
    this.diameter = diameter;
  }

  getTypeConfig() {
    return PARTICLE_TYPES[this.type];
  }
  update() {
    this.velocity.add(this.acceleration);
    this.velocity.limit(1.5);

    // Wrap around edges
    this.position.set((this.position.x + width) % width, (this.position.y + height) % height);
    this.position.add(this.velocity);

    // Reset acceleration each frame
    this.acceleration.mult(0);
    // Apply friction
    this.velocity.mult(0.96);
  }
  applyForce(fx, fy) {
    this.acceleration.add(createVector(fx, fy));
  }
  draw() {
    const config = this.getTypeConfig();

    // Type-specific rendering
    switch (this.type) {
      case "xenophilic":
        this.drawXenophilic(config);
        break;
      case "cohesive":
        this.drawCohesive(config);
        break;
      case "repeller":
        this.drawRepeller(config);
        break;
      default:
        // Fallback to simple circle
        fill(config.color.r, config.color.g, config.color.b);
        if (config.strokeColor) {
          stroke(config.strokeColor.r, config.strokeColor.g, config.strokeColor.b);
          strokeWeight(1);
        } else {
          noStroke();
        }
        circle(this.position.x, this.position.y, this.diameter);
    }
  }

  drawXenophilic(config) {
    push();
    stroke(config.strokeColor.r, config.strokeColor.g, config.strokeColor.b);
    strokeWeight(2); // Thicker for visibility
    noFill();

    // Move to particle position and rotate to face velocity
    translate(this.position.x, this.position.y);
    rotate(this.velocity.heading());

    // Draw cross (centered at origin)
    const halfD = this.diameter / 2;
    line(-halfD, 0, halfD, 0); // Horizontal (aligned with velocity)
    line(0, -halfD, 0, halfD); // Vertical (perpendicular)

    pop();
  }

  drawCohesive(config) {
    push();
    noFill(); // Hollow circles
    stroke(config.strokeColor.r, config.strokeColor.g, config.strokeColor.b);
    strokeWeight(1);

    // Draw 3 concentric circles
    circle(this.position.x, this.position.y, this.diameter); // Outer
    circle(this.position.x, this.position.y, this.diameter * 0.66); // Middle
    circle(this.position.x, this.position.y, this.diameter * 0.33); // Inner

    pop();
  }

  drawRepeller(config) {
    push();
    fill(config.color.r, config.color.g, config.color.b);
    stroke(config.strokeColor.r, config.strokeColor.g, config.strokeColor.b);
    strokeWeight(1);

    translate(this.position.x, this.position.y);
    rotate(this.velocity.heading());

    // Draw 6 triangular spikes radiating outward
    const innerRadius = this.diameter * 0.3;
    const outerRadius = this.diameter * 0.5;

    for (let i = 0; i < 6; i++) {
      const angle = (TWO_PI / 6) * i;
      const x1 = cos(angle) * innerRadius;
      const y1 = sin(angle) * innerRadius;
      const x2 = cos(angle) * outerRadius;
      const y2 = sin(angle) * outerRadius;

      // Triangle spike
      const perpAngle = angle + HALF_PI;
      const baseWidth = this.diameter * 0.08;
      const bx1 = x1 + cos(perpAngle) * baseWidth;
      const by1 = y1 + sin(perpAngle) * baseWidth;
      const bx2 = x1 - cos(perpAngle) * baseWidth;
      const by2 = y1 - sin(perpAngle) * baseWidth;

      triangle(bx1, by1, bx2, by2, x2, y2);
    }

    pop();
  }
}
