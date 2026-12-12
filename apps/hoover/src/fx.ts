/** جزيئات بمخزن ثابت (Object Pooling): غبار الشفط، الأوساخ المتساقطة، الشرر، القصاصات الاحتفالية */
import * as THREE from 'three';

const VS = `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
varying vec3 vColor; varying float vAlpha;
uniform float uScale;
void main() {
  vColor = aColor; vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(0.1, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
varying vec3 vColor; varying float vAlpha; uniform float uSquare;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float m = uSquare > 0.5 ? step(abs(p.x), 0.42) * step(abs(p.y), 0.26) : smoothstep(0.5, 0.18, length(p));
  if (m * vAlpha < 0.02) discard;
  gl_FragColor = vec4(vColor, m * vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Particles {
  readonly points: THREE.Points;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private alpha: Float32Array;
  private life: Float32Array;
  private max: Float32Array;
  private grav: Float32Array;
  private baseSize: Float32Array;
  private attract: Int32Array;
  private cursor = 0;
  private tmp = new THREE.Color();
  targets: { x: number; y: number; z: number }[] = [];
  constructor(
    scene: THREE.Object3D,
    private n: number,
    opts: { additive?: boolean; square?: boolean } = {},
  ) {
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n);
    this.alpha = new Float32Array(n);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n);
    this.grav = new Float32Array(n);
    this.baseSize = new Float32Array(n);
    this.attract = new Int32Array(n).fill(-1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VS,
      fragmentShader: FS,
      uniforms: { uScale: { value: 600 }, uSquare: { value: opts.square ? 1 : 0 } },
      transparent: true,
      depthWrite: false,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  setScale(h: number) {
    (this.points.material as THREE.ShaderMaterial).uniforms.uScale.value = h * 0.9;
  }
  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, color: string | THREE.Color, size: number, gravity = 0, attractTo = -1) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.n;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    this.tmp.set(color as THREE.ColorRepresentation);
    this.col.set([this.tmp.r, this.tmp.g, this.tmp.b], i * 3);
    this.life[i] = life;
    this.max[i] = life;
    this.grav[i] = gravity;
    this.baseSize[i] = size;
    this.size[i] = size;
    this.alpha[i] = 1;
    this.attract[i] = attractTo;
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) {
        if (this.alpha[i] !== 0) this.alpha[i] = 0;
        continue;
      }
      this.life[i] -= dt;
      const k = i * 3;
      const a = this.attract[i];
      if (a >= 0 && this.targets[a]) {
        const t = this.targets[a];
        const dx = t.x - this.pos[k], dy = t.y - this.pos[k + 1], dz = t.z - this.pos[k + 2];
        const d = Math.hypot(dx, dy, dz) + 0.001;
        const acc = 40 / Math.max(0.15, d);
        this.vel[k] += (dx / d) * acc * dt;
        this.vel[k + 1] += (dy / d) * acc * dt;
        this.vel[k + 2] += (dz / d) * acc * dt;
        this.vel[k] *= 0.9;
        this.vel[k + 1] *= 0.9;
        this.vel[k + 2] *= 0.9;
        if (d < 0.12) this.life[i] = 0;
      }
      this.vel[k + 1] -= this.grav[i] * dt;
      this.pos[k] += this.vel[k] * dt;
      this.pos[k + 1] += this.vel[k + 1] * dt;
      this.pos[k + 2] += this.vel[k + 2] * dt;
      if (this.pos[k + 1] < 0.01 && this.grav[i] > 0) {
        this.pos[k + 1] = 0.01;
        this.vel[k + 1] *= -0.3;
        this.vel[k] *= 0.6;
        this.vel[k + 2] *= 0.6;
      }
      const f = this.life[i] / this.max[i];
      this.alpha[i] = Math.min(1, f * 3);
      this.size[i] = this.baseSize[i] * (0.4 + 0.6 * f);
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aColor.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aAlpha.needsUpdate = true;
  }
  clear() {
    this.life.fill(0);
    this.alpha.fill(0);
  }
}
