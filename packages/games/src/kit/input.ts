/** إدخال موحّد: الكيبورد + يد التحكم (Gamepad API) + الفأرة/اللمس */
export class Input {
  private keys = new Set<string>();
  private pressed = new Set<string>();
  axisX = 0;
  axisY = 0;
  aimX = 0;
  aimY = 0;
  fire = false;
  action = false;
  pointer = { x: 0, y: 0, down: false, active: false };
  gamepad = false;
  private padPrev: boolean[] = [];
  private cleanup: (() => void)[] = [];

  attach(el: HTMLElement, toLogical: (cx: number, cy: number) => { x: number; y: number }) {
    const kd = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    const ku = (e: KeyboardEvent) => this.keys.delete(e.code);
    const pm = (e: PointerEvent) => {
      const p = toLogical(e.clientX, e.clientY);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.active = true;
    };
    const pd = (e: PointerEvent) => {
      pm(e);
      this.pointer.down = true;
    };
    const pu = () => (this.pointer.down = false);
    const blur = () => this.keys.clear();
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blur);
    el.addEventListener('pointermove', pm);
    el.addEventListener('pointerdown', pd);
    window.addEventListener('pointerup', pu);
    this.cleanup.push(() => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
      el.removeEventListener('pointermove', pm);
      el.removeEventListener('pointerdown', pd);
      window.removeEventListener('pointerup', pu);
    });
  }

  detach() {
    this.cleanup.forEach((f) => f());
    this.cleanup = [];
  }

  down(...codes: string[]) {
    return codes.some((c) => this.keys.has(c));
  }

  /** ضغطة واحدة (حافة) — تُستهلك مرة واحدة في الإطار */
  hit(...codes: string[]) {
    return codes.some((c) => this.pressed.has(c));
  }

  /** يُستدعى مرة في كل خطوة تحديث */
  poll() {
    let ax = (this.down('ArrowRight', 'KeyD') ? 1 : 0) - (this.down('ArrowLeft', 'KeyA') ? 1 : 0);
    let ay = (this.down('ArrowDown', 'KeyS') ? 1 : 0) - (this.down('ArrowUp', 'KeyW') ? 1 : 0);
    let fire = this.down('Space', 'KeyJ') || this.pointer.down;
    let action = this.down('ShiftLeft', 'ShiftRight', 'KeyK');
    this.aimX = 0;
    this.aimY = 0;
    this.gamepad = false;
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      this.gamepad = true;
      const dz = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
      const b = (i: number) => !!p.buttons[i]?.pressed;
      ax += dz(p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
      ay += dz(p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      this.aimX = dz(p.axes[2] ?? 0);
      this.aimY = dz(p.axes[3] ?? 0);
      fire = fire || b(0) || b(7) || Math.hypot(this.aimX, this.aimY) > 0.5;
      action = action || b(1) || b(6);
      const now = p.buttons.map((x) => x.pressed);
      if (now[0] && !this.padPrev[0]) this.pressed.add('Space');
      if (now[9] && !this.padPrev[9]) this.pressed.add('Enter');
      if (now[8] && !this.padPrev[8]) this.pressed.add('KeyR');
      if (now[3] && !this.padPrev[3]) this.pressed.add('KeyP');
      this.padPrev = now;
      break;
    }
    this.axisX = Math.max(-1, Math.min(1, ax));
    this.axisY = Math.max(-1, Math.min(1, ay));
    this.fire = fire;
    this.action = action;
  }

  endFrame() {
    this.pressed.clear();
  }
}
