export class Spring {
  value: number;
  velocity = 0;
  target: number;
  private stiffness = 0;
  private friction = 0;

  constructor(value: number, response: number, damping: number) {
    this.value = value;
    this.target = value;
    this.configure(response, damping);
  }

  configure(response: number, damping: number) {
    const omega = (2 * Math.PI) / response;
    this.stiffness = omega * omega;
    this.friction = 2 * damping * omega;
  }

  step(dt: number) {
    let remaining = dt;
    while (remaining > 1e-9) {
      const h = Math.min(remaining, 1 / 480);
      const accel = -this.stiffness * (this.value - this.target) - this.friction * this.velocity;
      this.velocity += accel * h;
      this.value += this.velocity * h;
      remaining -= h;
    }
  }

  snap(value: number) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  settled(epsilon: number) {
    return Math.abs(this.value - this.target) < epsilon && Math.abs(this.velocity) < epsilon * 20;
  }
}

export function rubberBand(distance: number, limit: number) {
  const sign = Math.sign(distance);
  const d = Math.abs(distance);
  return sign * (1 - 1 / ((d * 0.55) / limit + 1)) * limit;
}
