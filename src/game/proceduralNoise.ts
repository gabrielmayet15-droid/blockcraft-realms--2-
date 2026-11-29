/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Seeded pseudo-random number generator (Mulberry32).
 */
export function createPRNG(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 2D Gradient Noise Generator with seed support.
 */
export class SimplexNoise {
  private p: number[] = [];

  constructor(seed: number = 1337) {
    const prng = createPRNG(seed);
    const perm: number[] = [];
    for (let i = 0; i < 256; i++) {
      perm[i] = i;
    }
    // Fisher-Yates shuffle
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(prng() * (i + 1));
      const tmp = perm[i];
      perm[i] = perm[j];
      perm[j] = tmp;
    }
    // Duplicate for wrapping
    this.p = new Array(512);
    for (let i = 0; i < 512; i++) {
      this.p[i] = perm[i & 255];
    }
  }

  private fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private lerp(t: number, a: number, b: number): number {
    return a + t * (b - a);
  }

  private grad2d(hash: number, x: number, y: number): number {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  /**
   * Returns Perlin 2D noise in range [-1, 1].
   */
  public noise2D(x: number, y: number): number {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;

    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = this.fade(xf);
    const v = this.fade(yf);

    const A = this.p[X] + Y;
    const B = this.p[X + 1] + Y;

    const g00 = this.grad2d(this.p[A], xf, yf);
    const g10 = this.grad2d(this.p[B], xf - 1, yf);
    const g01 = this.grad2d(this.p[A + 1], xf, yf - 1);
    const g11 = this.grad2d(this.p[B + 1], xf - 1, yf - 1);

    const x1 = this.lerp(u, g00, g10);
    const x2 = this.lerp(u, g01, g11);

    return this.lerp(v, x1, x2);
  }

  /**
   * 1D Noise helper (evaluates 2D at y = 0.5)
   */
  public noise1D(x: number): number {
    return this.noise2D(x, 0.5);
  }

  /**
   * Fractal Brownian Motion (FBM) with multiple octaves
   */
  public fbm2D(x: number, y: number, octaves = 4, persistence = 0.5, lacunarity = 2.0): number {
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      total += this.noise2D(x * frequency, y * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
    }

    return total / maxValue;
  }

  public fbm1D(x: number, octaves = 4, persistence = 0.5, lacunarity = 2.0): number {
    return this.fbm2D(x, 0.5, octaves, persistence, lacunarity);
  }
}
