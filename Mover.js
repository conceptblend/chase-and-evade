class Mover {
  static nextId = 0;

  constructor(x, y, vx, vy, diameter = 5, attracted = true) {
    this.id = Mover.nextId++;
    this.position = createVector(x, y);
    this.velocity = createVector(vx, vy);
    this.acceleration = createVector(0, 0);
    this.diameter = diameter;
    this.attracted = attracted;
  }
  update() {
    this.velocity.add(this.acceleration);
    this.velocity.limit(2);
    // Bound off edges
    // if (this.position.x >= width-this.size || this.position.x+this.size <= 0) this.velocity.mult(-1, 1);
    // if (this.position.y >= height-this.size || this.position.y+this.size <= 0) this.velocity.mult(1, -1);
    // Wrap around edges
    this.position.set((this.position.x + width) % width, (this.position.y + height) % height);

    this.position.add(this.velocity);

    // Reset acceleration each frame
    this.acceleration.mult(0);
    // Apply friction
    this.velocity.mult(0.98);
  }
  applyForce(fx, fy) {
    this.acceleration.add(createVector(fx, fy));
  }
  draw() {
    if (this.attracted) {
      fill(128, 64, 64);
    } else {
      fill(32, 128, 32);
    }
    circle(this.position.x, this.position.y, this.diameter);
  }
}
