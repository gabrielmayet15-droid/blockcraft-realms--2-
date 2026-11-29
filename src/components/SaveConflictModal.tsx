/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Cloud, Monitor } from 'lucide-react';
import type { SavedGameData } from '../game/saveLoad';

interface SaveConflictModalProps {
  deviceSave: SavedGameData;
  accountSave: SavedGameData;
  busy: boolean;
  onKeepDevice: () => void;
  onKeepAccount: () => void;
}

function formatSavedAt(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

const SaveCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  save: SavedGameData;
  buttonLabel: string;
  busy: boolean;
  onChoose: () => void;
}> = ({ icon, title, save, buttonLabel, busy, onChoose }) => (
  <div className="flex-1 flex flex-col gap-3 bg-stone-900 border border-stone-700 p-4">
    <div className="flex items-center gap-2 text-amber-300 font-bold text-sm uppercase tracking-wider">
      {icon}
      {title}
    </div>
    <dl className="text-xs text-amber-100/90 space-y-1">
      <div className="flex justify-between gap-4">
        <dt className="text-amber-200/60">Seed</dt>
        <dd>{save.seed}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-amber-200/60">Last saved</dt>
        <dd>{formatSavedAt(save.timestamp)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-amber-200/60">Mode</dt>
        <dd>{save.player.isCreative ? 'Creative' : 'Survival'}</dd>
      </div>
    </dl>
    <button
      type="button"
      onClick={onChoose}
      disabled={busy}
      className="mt-auto bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-wait text-stone-950 font-bold py-2 px-4 border-b-4 border-amber-950 text-sm"
    >
      {buttonLabel}
    </button>
  </div>
);

export const SaveConflictModal: React.FC<SaveConflictModalProps> = ({
  deviceSave,
  accountSave,
  busy,
  onKeepDevice,
  onKeepAccount,
}) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 font-mono"
    role="dialog"
    aria-modal="true"
    aria-labelledby="save-conflict-title"
  >
    <div className="w-full max-w-2xl bg-stone-950 border-2 border-amber-700/60 p-5 shadow-2xl text-amber-50">
      <h2 id="save-conflict-title" className="text-lg font-black text-amber-200 mb-1">
        Which realm do you want to keep?
      </h2>
      <p className="text-xs text-amber-100/80 mb-4 leading-relaxed">
        Your account already has a saved realm, and this device has a different one. Only one can be kept;
        the other will be replaced.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <SaveCard
          icon={<Monitor className="w-4 h-4" />}
          title="This device"
          save={deviceSave}
          buttonLabel="Keep this device's realm"
          busy={busy}
          onChoose={onKeepDevice}
        />
        <SaveCard
          icon={<Cloud className="w-4 h-4" />}
          title="Your account"
          save={accountSave}
          buttonLabel="Keep account's realm"
          busy={busy}
          onChoose={onKeepAccount}
        />
      </div>
    </div>
  </div>
);
