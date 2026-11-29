/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Users, Globe, LogIn } from 'lucide-react';
import { normalizeCode } from '../game/multiplayer';

interface MultiplayerPanelProps {
  /** Host a new realm using the seed currently entered above. */
  onHost: () => void;
  /** Join an existing realm by code. */
  onJoin: (code: string) => void;
  busy: boolean;
  error: string | null;
}

export const MultiplayerPanel: React.FC<MultiplayerPanelProps> = ({ onHost, onJoin, busy, error }) => {
  const [code, setCode] = useState('');
  const canJoin = code.length >= 4 && !busy;

  return (
    <div className="w-full mt-3 bg-stone-950/80 border border-emerald-800/50 p-3 text-left">
      <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 uppercase tracking-wider mb-2">
        <Users className="w-4 h-4" />
        <span>Play Together</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={onHost}
          disabled={busy}
          className="flex-1 flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 active:bg-emerald-800 disabled:opacity-50 disabled:cursor-wait text-white font-bold py-2.5 px-4 border-b-4 border-emerald-950 text-sm transition-transform active:translate-y-0.5"
          title="Create a shared realm from the seed above and invite friends"
        >
          <Globe className="w-4 h-4" />
          {busy ? 'Working…' : 'Host Realm'}
        </button>

        <form
          className="flex-1 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (canJoin) onJoin(code);
          }}
        >
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            placeholder="CODE"
            aria-label="Realm code"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="w-24 bg-stone-900 border border-stone-700 px-3 py-2 text-sm text-amber-100 tracking-[0.3em] uppercase focus:outline-none focus:border-emerald-400 font-mono"
          />
          <button
            type="submit"
            disabled={!canJoin}
            className="flex-1 flex items-center justify-center gap-1.5 bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed text-emerald-200 font-bold py-2.5 px-3 border border-stone-600 text-sm transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Join
          </button>
        </form>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs text-rose-300">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[11px] text-stone-400">
          Hosting makes a 4-letter code. Share it so friends can join your world and build together.
        </p>
      )}
    </div>
  );
};
