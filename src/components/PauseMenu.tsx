/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Play, Save, RotateCcw, Volume2, VolumeX, Feather, HelpCircle, ArrowLeft, Check, Skull } from 'lucide-react';
import { soundManager } from '../game/audio';

interface PauseMenuProps {
  onResume: () => void;
  onSave: () => void;
  onNewWorld: () => void;
  onQuitToTitle: () => void;
  isCreative: boolean;
  onToggleCreative: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  monstersEnabled: boolean;
  onToggleMonsters: () => void;
  /** Playing in a shared realm, where monsters are off. */
  inRealm: boolean;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  onResume,
  onSave,
  onNewWorld,
  onQuitToTitle,
  isCreative,
  onToggleCreative,
  soundEnabled,
  onToggleSound,
  monstersEnabled,
  onToggleMonsters,
  inRealm,
}) => {
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const handleSaveClick = () => {
    onSave();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 select-none font-mono">
      <div className="relative w-full max-w-md max-h-[96vh] overflow-y-auto bg-stone-900 border-2 border-amber-800/80 p-6 shadow-2xl flex flex-col items-center text-amber-100">
        <h2 className="text-2xl font-black text-amber-300 tracking-widest uppercase mb-1 drop-shadow">
          GAME PAUSED
        </h2>
        <div className="w-16 h-1 bg-amber-500 mb-6" />

        {showControls ? (
          <div className="w-full flex flex-col gap-3 mb-6 bg-stone-950 p-4 border border-stone-800 text-xs text-stone-300">
            <h3 className="font-bold text-amber-300 mb-1 uppercase tracking-wider">
              Keyboard & Mouse Bindings
            </h3>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">A / D · Left / Right</span>
              <span>Walk Left / Right</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">W / Space / Up</span>
              <span>Jump / Swim Up</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">Left Click (Hold)</span>
              <span>Mine Block / Attack Monster</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">F</span>
              <span>Attack Nearest Monster</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">Right Click</span>
              <span>Place Selected Block</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">1 - 9 / Mouse Wheel</span>
              <span>Select Hotbar Slot</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">E</span>
              <span>Inventory & Crafting</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">C</span>
              <span>Toggle Creative Mode</span>
            </div>
            <div className="flex justify-between py-1 border-b border-stone-800">
              <span className="font-bold text-amber-200">F3</span>
              <span>Toggle FPS & Diagnostics</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="font-bold text-amber-200">Esc</span>
              <span>Pause / Resume</span>
            </div>

            <button
              onClick={() => setShowControls(false)}
              className="mt-3 w-full py-2 bg-stone-800 hover:bg-stone-700 text-amber-200 font-bold border border-stone-600 transition-colors"
            >
              Back to Menu
            </button>
          </div>
        ) : (
          <div className="w-full flex flex-col gap-2.5">
            {/* Resume Button */}
            <button
              onClick={onResume}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-600 text-white font-bold border-b-4 border-emerald-950 flex items-center justify-center gap-2 transition-transform active:translate-y-0.5"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume Realm
            </button>

            {/* Save Button */}
            <button
              onClick={handleSaveClick}
              className={`w-full py-2.5 font-bold border-b-4 flex items-center justify-center gap-2 transition-transform active:translate-y-0.5 ${
                savedFeedback
                  ? 'bg-amber-600 text-stone-950 border-amber-950'
                  : 'bg-stone-800 hover:bg-stone-700 text-amber-200 border-stone-950'
              }`}
            >
              {savedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-stone-950 stroke-[3]" />
                  <span>Realm Saved to Local Storage!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Realm Now</span>
                </>
              )}
            </button>

            {/* Creative Mode Toggle */}
            <button
              onClick={onToggleCreative}
              className={`w-full py-2.5 border-b-4 font-bold flex items-center justify-center gap-2 transition-all active:translate-y-0.5 ${
                isCreative
                  ? 'bg-sky-700 hover:bg-sky-600 text-white border-sky-950'
                  : 'bg-stone-800 hover:bg-stone-700 text-stone-300 border-stone-950'
              }`}
            >
              <Feather className="w-4 h-4 text-sky-300" />
              <span>Creative Mode: {isCreative ? 'ENABLED (Flying ON)' : 'DISABLED (Survival)'}</span>
            </button>

            {/* Monsters Toggle */}
            <button
              onClick={onToggleMonsters}
              disabled={inRealm}
              className="w-full py-2.5 bg-stone-800 enabled:hover:bg-stone-700 text-amber-200 disabled:text-stone-500 font-bold border-b-4 border-stone-950 flex items-center justify-center gap-2 transition-colors active:translate-y-0.5"
            >
              <Skull className={`w-4 h-4 ${monstersEnabled && !inRealm ? 'text-rose-400' : 'text-stone-500'}`} />
              <span>{inRealm ? 'Monsters: OFF in shared realms' : `Monsters: ${monstersEnabled ? 'ON' : 'OFF (Peaceful)'}`}</span>
            </button>

            {/* Audio Toggle */}
            <button
              onClick={onToggleSound}
              className="w-full py-2.5 bg-stone-800 hover:bg-stone-700 text-amber-200 font-bold border-b-4 border-stone-950 flex items-center justify-center gap-2 transition-colors active:translate-y-0.5"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  <span>Sound SFX: ON</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Sound SFX: MUTED</span>
                </>
              )}
            </button>

            {/* Controls Help */}
            <button
              onClick={() => setShowControls(true)}
              className="w-full py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 font-bold border-b-4 border-stone-950 flex items-center justify-center gap-2 transition-colors active:translate-y-0.5"
            >
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span>Controls & Shortcuts Guide</span>
            </button>

            {/* New World */}
            <button
              onClick={onNewWorld}
              className="w-full py-2.5 bg-stone-800 hover:bg-amber-900/60 text-amber-300 font-bold border-b-4 border-stone-950 flex items-center justify-center gap-2 transition-colors active:translate-y-0.5 mt-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Generate New World</span>
            </button>

            {/* Quit to Title */}
            <button
              onClick={onQuitToTitle}
              className="w-full py-2.5 bg-rose-950/70 hover:bg-rose-900 text-rose-200 font-bold border-b-4 border-stone-950 flex items-center justify-center gap-2 transition-colors active:translate-y-0.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quit to Title Screen</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
