/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BlockType } from '../types/game';

class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled: boolean = true;
  private volume: number = 0.5;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public getVolume(): number {
    return this.volume;
  }

  /**
   * Generates a noise buffer for crunch and splash sounds.
   */
  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Sound when breaking/mining a block.
   */
  public playBreakSound(blockId: BlockType): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.12;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';

    // Tailor frequencies by block material
    let freq = 600;
    let q = 3.0;
    if (blockId === BlockType.WOOD_LOG || blockId === BlockType.PLANKS) {
      freq = 420;
      q = 2.0;
    } else if (blockId === BlockType.STONE || blockId === BlockType.COBBLESTONE || blockId >= BlockType.COAL_ORE) {
      freq = 950;
      q = 4.0;
    } else if (blockId === BlockType.GLASS) {
      freq = 2400;
      q = 5.0;
    } else if (blockId === BlockType.LEAVES) {
      freq = 1400;
      q = 1.5;
    }

    // Pitch randomness ±8%
    freq *= 0.92 + Math.random() * 0.16;
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.volume * 0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + dur);
  }

  /**
   * Sound when placing a block.
   */
  public playPlaceSound(blockId: BlockType): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    let startFreq = 220;
    if (blockId === BlockType.STONE || blockId === BlockType.COBBLESTONE) {
      startFreq = 340;
    } else if (blockId === BlockType.WOOD_LOG || blockId === BlockType.PLANKS) {
      startFreq = 180;
    } else if (blockId === BlockType.GLASS) {
      startFreq = 620;
    }

    startFreq *= 0.95 + Math.random() * 0.1;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.5, now + 0.08);

    gain.gain.setValueAtTime(this.volume * 0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * Sound on player jumping.
   */
  public playJumpSound(): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);

    gain.gain.setValueAtTime(this.volume * 0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Splash sound when entering water.
   */
  public playSplashSound(): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = 0.22;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.volume * 0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + dur);
  }

  /**
   * Melodic two-tone chime when crafting an item.
   */
  public playCraftSound(): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const playTone = (freq: number, startTime: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(this.volume * 0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + dur);
    };

    playTone(523.25, now, 0.1); // C5
    playTone(659.25, now + 0.08, 0.16); // E5
    playTone(783.99, now + 0.16, 0.22); // G5
  }

  /** Weapon whoosh. */
  public playSwingSound(): void {
    this.playSweep('triangle', 420, 140, 0.09, 0.3);
  }

  /** A blow landing on a monster. */
  public playHitSound(): void {
    this.playSweep('square', 190, 70, 0.1, 0.35);
  }

  /** A monster collapsing. */
  public playDefeatSound(): void {
    this.playSweep('sawtooth', 320, 45, 0.45, 0.35);
  }

  /** Short sweep for a quick sound effect. */
  private playSweep(type: OscillatorType, from: number, to: number, dur: number, gainScale: number): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + dur);
    gain.gain.setValueAtTime(this.volume * gainScale, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  /** Low thud when the player takes damage. */
  public playHurtSound(): void {
    this.playSweep('square', 220, 70, 0.18, 0.25);
  }

  /** Crunchy bite when eating. */
  public playEatSound(): void {
    this.playSweep('triangle', 420, 180, 0.12, 0.3);
  }

  /** Sharp snap when a tool breaks. */
  public playToolBreakSound(): void {
    this.playSweep('sawtooth', 900, 120, 0.25, 0.2);
  }

  /** Soft pop when an item is picked up. */
  public playPickupSound(): void {
    this.playSweep('sine', 600, 1000, 0.07, 0.15);
  }

  /**
   * Subtle footstep tap.
   */
  public playFootstepSound(): void {
    if (!this.enabled || this.volume <= 0) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(90 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.04);

    gain.gain.setValueAtTime(this.volume * 0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  }
}

export const soundManager = new SoundManager();
