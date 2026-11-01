import { Spring, rubberBand } from "./spring";

export const BAR_HEIGHT = 60;
export const PILL_WIDTH = 95;
export const PILL_HEIGHT = 48;
export const PILL_INSET = 4;
export const TAB_SPACING = 80;
export const LENS_WIDTH = 116.5;
export const LENS_HEIGHT = 71.5;
export const PRESS_SCALE = 1.05;
export const LENS_ITEM_SCALE = 1.16;

export const FIRST_TAB_CENTER = PILL_INSET + PILL_WIDTH / 2;

export function barWidth(count: number) {
  return 2 * FIRST_TAB_CENTER + TAB_SPACING * Math.max(0, count - 1);
}

export function tabCenters(width: number, count: number) {
  const span = width - 2 * FIRST_TAB_CENTER;
  return Array.from({ length: count }, (_, i) => (count === 1 ? width / 2 : FIRST_TAB_CENTER + (span * i) / (count - 1)));
}

export type MotionFrame = {
  active: boolean;
  bar: { tx: number; ty: number; sx: number; sy: number };
  lens: { cx: number; cy: number; hw: number; hh: number; r: number };
  lift: number;
  itemScale: number;
  bright: number;
  glow: { x: number; y: number; intensity: number };
};

type Phase = "idle" | "pressed" | "releasing";

export class TabBarMotion {
  private width = 0;
  private centers: number[] = [];
  private limits: [number, number] = [0, 0];
  private phase: Phase = "idle";
  private selected: number;

  private press = new Spring(1, 0.34, 0.68);
  private liftW = new Spring(0, 0.32, 0.78);
  private liftH = new Spring(0, 0.315, 1);
  private lensX: Spring;
  private deform = new Spring(0, 0.4, 0.3);
  private shiftX = new Spring(0, 0.25, 0.82);
  private shiftY = new Spring(0, 0.25, 0.82);
  private stretchX = new Spring(1, 0.25, 0.82);
  private stretchY = new Spring(1, 0.25, 0.82);
  private bright = new Spring(0, 0.3, 1);
  private glow = new Spring(0, 0.25, 1);

  private finger = { x: 0, y: 0 };
  private touch = { x: 0, y: 0 };
  private startedOnSelected = false;
  private leftStart = false;
  private hover = 0;
  private releaseIndex = 0;
  private autoRelease = 0;

  constructor(width: number, count: number, selected: number) {
    this.selected = selected;
    this.hover = selected;
    this.lensX = new Spring(0, 0.18, 0.88);
    this.setLayout(width, count);
    this.lensX.snap(this.centers[selected]);
  }

  get isActive() {
    return this.phase !== "idle";
  }

  setLayout(width: number, count: number) {
    this.width = width;
    this.centers = tabCenters(width, count);
    const pressedX = (x: number) => width / 2 + PRESS_SCALE * (x - width / 2);
    this.limits = [
      pressedX(this.centers[0]) - LENS_WIDTH / 2 - 1,
      pressedX(this.centers[count - 1]) + LENS_WIDTH / 2 + 1,
    ];
    if (this.phase === "idle") this.lensX.snap(this.centers[this.selected] ?? 0);
  }

  setSelected(index: number, animate: boolean) {
    if (index === this.selected) return;
    const from = this.selected;
    this.selected = index;
    if (!animate || this.phase === "pressed") {
      if (this.phase === "idle") this.lensX.snap(this.centers[index]);
      return;
    }
    if (this.phase === "idle") this.lensX.snap(this.centers[from]);
    this.phase = "releasing";
    this.releaseIndex = index;
    this.hover = index;
    this.autoRelease = 0.09;
    this.lensX.configure(0.34, 0.78);
  }

  pointerDown(x: number, y: number) {
    if (this.phase === "idle") {
      this.lensX.snap(this.centers[this.selected]);
      this.hover = this.selected;
    }
    this.phase = "pressed";
    this.autoRelease = 0;
    this.finger = { x, y };
    this.touch = { x, y };
    this.startedOnSelected = this.nearestTab(this.toLocalX(x)) === this.selected;
    this.leftStart = false;
    this.lensX.configure(0.18, 0.88);
    this.liftW.configure(0.32, 0.78);
    this.liftH.configure(0.315, 1);
  }

  pointerMove(x: number, y: number) {
    if (this.phase !== "pressed") return;
    this.finger = { x, y };
  }

  pointerUp(cancelled = false) {
    if (this.phase !== "pressed") return this.selected;
    const index = cancelled ? this.selected : this.nearestTab(this.toLocalX(this.finger.x));
    this.phase = "releasing";
    this.releaseIndex = index;
    this.selected = index;
    this.lensX.configure(0.34, 0.78);
    this.liftW.configure(0.34, 0.72);
    this.liftH.configure(0.3, 0.9);
    return index;
  }

  private tabX(index: number, sx: number, tx: number) {
    return this.width / 2 + tx + sx * (this.centers[index] - this.width / 2);
  }

  private toLocalX(x: number) {
    const sx = this.press.value * this.stretchX.value;
    return this.width / 2 + (x - this.width / 2 - this.shiftX.value) / sx;
  }

  private nearestTab(localX: number) {
    let best = 0;
    for (let i = 1; i < this.centers.length; i++) {
      if (Math.abs(localX - this.centers[i]) < Math.abs(localX - this.centers[best])) best = i;
    }
    return best;
  }

  step(dt: number): MotionFrame {
    const pressed = this.phase === "pressed";
    const last = this.centers.length - 1;

    if (this.autoRelease > 0) this.autoRelease -= dt;
    const lifting = pressed || this.autoRelease > 0;

    this.press.target = pressed ? PRESS_SCALE : 1;
    if (pressed) {
      const dx = this.finger.x - this.touch.x;
      const dy = this.finger.y - this.touch.y;
      const pullY = 1 - 1 / (Math.abs(dy) / 70 + 1);
      this.shiftX.target = 0.0143 * dx;
      this.shiftY.target = Math.sign(dy) * 3.2 * pullY;
      this.stretchY.target = 1 + 0.045 * pullY;
      this.stretchX.target = (1 + (0.0122 * Math.abs(dx)) / this.width) / (1 + 0.045 * pullY);
    } else {
      this.shiftX.target = 0;
      this.shiftY.target = 0;
      this.stretchX.target = 1;
      this.stretchY.target = 1;
    }

    const sx = this.press.value * this.stretchX.value;
    const first = this.tabX(0, sx, this.shiftX.value);
    const end = this.tabX(last, sx, this.shiftX.value);

    if (pressed) {
      const f = this.finger.x;
      if (f < first) this.lensX.target = first - Math.abs(rubberBand(first - f, 12));
      else if (f > end) this.lensX.target = end + Math.abs(rubberBand(f - end, 12));
      else this.lensX.target = f;
    } else {
      this.lensX.target = this.tabX(this.releaseIndex, sx, this.shiftX.value);
    }

    this.liftW.target = lifting ? 1 : 0;
    this.liftH.target = lifting ? 1 : 0;

    const spacing = last > 0 ? Math.abs(this.tabX(1, sx, 0) - this.tabX(0, sx, 0)) : 1;
    const nearest = this.nearestTab(this.toLocalX(this.lensX.value));
    if (nearest !== this.hover && Math.abs(this.lensX.value - this.tabX(this.hover, sx, this.shiftX.value)) > 0.6 * spacing) {
      this.hover = nearest;
    }
    if (!pressed) this.hover = this.releaseIndex;
    if (pressed && this.hover !== this.selected) this.leftStart = true;

    this.bright.target = pressed && this.startedOnSelected && !this.leftStart ? 1 : 0;
    this.glow.target = pressed ? 1 : 0;

    const speed = Math.abs(this.lensX.velocity) / 500;
    this.deform.target = Math.tanh(speed * speed);

    for (const s of [
      this.press,
      this.liftW,
      this.liftH,
      this.lensX,
      this.deform,
      this.shiftX,
      this.shiftY,
      this.stretchX,
      this.stretchY,
      this.bright,
      this.glow,
    ]) {
      s.step(dt);
    }

    if (this.phase === "releasing" && this.autoRelease <= 0 && this.isSettled()) {
      this.phase = "idle";
      this.selected = this.releaseIndex;
      this.press.snap(1);
      this.liftW.snap(0);
      this.liftH.snap(0);
      this.lensX.snap(this.centers[this.selected]);
      this.deform.snap(0);
      this.shiftX.snap(0);
      this.shiftY.snap(0);
      this.stretchX.snap(1);
      this.stretchY.snap(1);
      this.bright.snap(0);
      this.glow.snap(0);
    }

    return this.frame();
  }

  private isSettled() {
    return (
      this.liftW.settled(0.002) &&
      this.liftH.settled(0.002) &&
      this.lensX.settled(0.05) &&
      this.press.settled(0.0005) &&
      this.deform.settled(0.003) &&
      this.shiftX.settled(0.02) &&
      this.shiftY.settled(0.02) &&
      this.stretchX.settled(0.0005) &&
      this.stretchY.settled(0.0005) &&
      this.glow.settled(0.01)
    );
  }

  frame(): MotionFrame {
    const p = this.press.value;
    const barSx = p * this.stretchX.value;
    const barSy = p * this.stretchY.value;
    const tx = this.shiftX.value;
    const ty = (BAR_HEIGHT * p) / 2 + this.shiftY.value - BAR_HEIGHT / 2;

    const lw = Math.max(0, this.liftW.value);
    const lh = Math.max(0, this.liftH.value);
    const a = this.deform.value * Math.min(1, lw);
    const w = (PILL_WIDTH + (LENS_WIDTH - PILL_WIDTH) * lw) * (1 + 0.081 * a);
    let h = (PILL_HEIGHT + (LENS_HEIGHT - PILL_HEIGHT) * lh) * (1 - 0.157 * a);

    const [minX, maxX] = this.limits;
    let left = this.lensX.value - w / 2;
    let lensW = w;
    if (left < minX || left + w > maxX) {
      const clampLeft = left < minX;
      lensW = Math.max(Math.min(left + w, maxX) - Math.max(left, minX), w * 0.6);
      h *= 1 + 0.85 * (1 - lensW / w);
      left = clampLeft ? minX : maxX - lensW;
    }

    return {
      active: this.phase !== "idle",
      bar: { tx, ty, sx: barSx, sy: barSy },
      lens: {
        cx: left + lensW / 2,
        cy: BAR_HEIGHT / 2 + ty,
        hw: lensW / 2,
        hh: h / 2,
        r: Math.min(lensW, h) / 2,
      },
      lift: Math.min(1.2, lw),
      itemScale: 1 + (LENS_ITEM_SCALE - 1) * Math.min(1.1, lw),
      bright: Math.max(0, this.bright.value),
      glow: { x: this.finger.x, y: this.finger.y, intensity: Math.max(0, this.glow.value) },
    };
  }
}
