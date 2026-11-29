/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles, Play, Plus, Compass } from 'lucide-react';
import { soundManager } from '../game/audio';
import { AccountPanel } from './AccountPanel';
import { MultiplayerPanel } from './MultiplayerPanel';
import type { AccountInfo } from '../account';
import type { CloudStatus } from '../game/cloudSave';

interface TitleScreenProps {
  onStartGame: (seed: number, isNew: boolean) => void;
  hasSavedRealm: boolean;
  account: AccountInfo | null;
  accountBusy: boolean;
  accountError: string | null;
  cloudStatus: CloudStatus;
  onSignIn: () => void;
  onSignOut: () => void;
  onHostRealm: (seed: number) => void;
  onJoinRealm: (code: string) => void;
  mpBusy: boolean;
  mpError: string | null;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartGame,
  hasSavedRealm,
  account,
  accountBusy,
  accountError,
  cloudStatus,
  onSignIn,
  onSignOut,
  onHostRealm,
  onJoinRealm,
  mpBusy,
  mpError,
}) => {
  const [seedInput, setSeedInput] = useState<string>(() => String(Math.floor(Math.random() * 899999 + 100000)));
  const [soundOn, setSoundOn] = useState<boolean>(() => soundManager.isEnabled());

  const handleToggleSound = () => {
    const next = !soundOn;
    soundManager.setEnabled(next);
    setSoundOn(next);
  };

  // Turn the seed box (a number or any text) into a numeric seed.
  const parseSeed = (): number => {
    const asNumber = parseInt(seedInput.trim(), 10);
    if (!isNaN(asNumber)) return asNumber;
    let hash = 0;
    for (let i = 0; i < seedInput.length; i++) {
      hash = (hash << 5) - hash + seedInput.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  };

  const handleStart = (isNew: boolean) => {
    onStartGame(parseSeed(), isNew);
  };

  const handleRandomizeSeed = () => {
    setSeedInput(String(Math.floor(Math.random() * 899999 + 100000)));
  };

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-between p-6 select-none overflow-hidden bg-gradient-to-b from-sky-800 via-sky-600 to-amber-900 text-amber-50 font-mono">
      {/* Background Mountain Silhouette Decor */}
      <div className="absolute inset-0 pointer-events-none opacity-30 flex items-end">
        <svg viewBox="0 0 1440 320" className="w-full text-slate-950 fill-current" preserveAspectRatio="none">
          <path d="M0,192L48,181.3C96,171,192,149,288,160C384,171,480,213,576,213.3C672,213,768,171,864,170.7C960,171,1056,213,1152,208C1248,203,1344,149,1392,122.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
        </svg>
      </div>

      {/* Top Bar Utilities */}
      <div className="w-full max-w-4xl flex justify-between items-center z-10">
        <div className="flex items-center gap-2 text-xs text-amber-200/80 bg-stone-900/60 px-3 py-1.5 border border-amber-500/20 shadow-md">
          <Compass className="w-4 h-4 text-amber-400" />
          <span>v1.0 Sandbox Edition · Procedural Engine</span>
        </div>
        <button
          onClick={handleToggleSound}
          className="flex items-center gap-2 text-xs bg-stone-900/70 hover:bg-stone-800 text-amber-200 px-3 py-1.5 border border-amber-500/30 transition-colors shadow-md"
          title="Toggle Audio"
          aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
        >
          {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-rose-400" />}
          <span>{soundOn ? 'SFX ON' : 'MUTED'}</span>
        </button>
      </div>

      {/* Hero Title Lockup */}
      <div className="z-10 flex flex-col items-center text-center my-auto max-w-xl">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
          <span className="text-amber-300 text-xs tracking-widest uppercase font-bold">2D Pixel Sandbox Adventure</span>
          <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-wider text-amber-100 drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)] border-b-4 border-amber-500 pb-2 mb-4">
          BLOCKCRAFT
          <span className="block text-2xl sm:text-4xl text-amber-400 font-extrabold mt-1 tracking-widest">
            REALMS
          </span>
        </h1>

        <p className="text-sm sm:text-base text-amber-100/90 max-w-md drop-shadow mb-8 leading-relaxed">
          Mine deep cavern ores, craft tools and building blocks, illuminate caves with torches, and shape infinite procedural worlds.
        </p>

        {/* Seed Input Card */}
        <div className="w-full bg-stone-950/80 border-2 border-amber-700/60 p-4 shadow-2xl mb-6">
          <label htmlFor="seed-input" className="block text-left text-xs text-amber-300/90 font-bold mb-1 uppercase tracking-wider">
            Realm Generation Seed:
          </label>
          <div className="flex gap-2">
            <input
              id="seed-input"
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="e.g. 1337 or EmeraldRealm"
              className="flex-1 bg-stone-900 border border-stone-700 px-3 py-2 text-sm text-amber-100 focus:outline-none focus:border-amber-400 font-mono"
            />
            <button
              onClick={handleRandomizeSeed}
              type="button"
              className="bg-stone-800 hover:bg-stone-700 text-amber-300 px-3 py-2 text-xs border border-stone-600 transition-colors"
              title="Generate Random Seed"
            >
              Random
            </button>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="w-full flex flex-col sm:flex-row gap-3">
          {hasSavedRealm && (
            <button
              onClick={() => handleStart(false)}
              className="flex-1 bg-emerald-700 hover:bg-emerald-600 active:bg-emerald-800 text-white font-bold py-3.5 px-6 border-b-4 border-emerald-950 shadow-lg flex items-center justify-center gap-2 text-base transition-transform active:translate-y-0.5"
            >
              <Play className="w-5 h-5 fill-current" />
              Continue Saved Realm
            </button>
          )}

          <button
            data-start="true"
            onClick={() => handleStart(true)}
            className="flex-1 bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-stone-950 font-black py-3.5 px-6 border-b-4 border-amber-950 shadow-lg flex items-center justify-center gap-2 text-base transition-transform active:translate-y-0.5"
          >
            <Plus className="w-5 h-5" />
            Enter New Realm
          </button>
        </div>

        <MultiplayerPanel
          onHost={() => onHostRealm(parseSeed())}
          onJoin={onJoinRealm}
          busy={mpBusy}
          error={mpError}
        />

        <AccountPanel
          account={account}
          busy={accountBusy}
          error={accountError}
          cloudStatus={cloudStatus}
          onSignIn={onSignIn}
          onSignOut={onSignOut}
        />
      </div>

      {/* Bottom Hint */}
      <div className="z-10 text-center text-xs text-amber-200/80 bg-stone-950/60 px-4 py-2 border border-stone-800">
        <span>Controls: </span>
        <span className="text-amber-300 font-semibold">A / D</span> Move ·{' '}
        <span className="text-amber-300 font-semibold">W / Space</span> Jump ·{' '}
        <span className="text-amber-300 font-semibold">Shift</span> Sprint ·{' '}
        <span className="text-amber-300 font-semibold">Left Click</span> Mine ·{' '}
        <span className="text-amber-300 font-semibold">Right Click</span> Place / Eat ·{' '}
        <span className="text-amber-300 font-semibold">E</span> Inventory/Craft ·{' '}
        <span className="text-amber-300 font-semibold">C</span> Creative Mode ·{' '}
        <span className="text-amber-300 font-semibold">Esc</span> Pause
      </div>
    </div>
  );
};
