/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Cloud, CloudOff, LogIn, LogOut, UserRound } from 'lucide-react';
import type { AccountInfo } from '../account';
import type { CloudStatus } from '../game/cloudSave';

interface AccountPanelProps {
  account: AccountInfo | null;
  busy: boolean;
  error: string | null;
  cloudStatus: CloudStatus;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const AccountPanel: React.FC<AccountPanelProps> = ({ account, busy, error, cloudStatus, onSignIn, onSignOut }) => {
  const signedIn = account && !account.isGuest;

  return (
    <div className="w-full mt-4 bg-stone-950/80 border border-stone-700 px-3 py-2.5 text-left text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {signedIn ? (
          <>
            {account.photoURL ? (
              <img
                src={account.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="w-7 h-7 border border-amber-500/40"
              />
            ) : (
              <UserRound className="w-6 h-6 text-amber-300" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span>Saving to your account</span>
              </div>
              <div className="text-amber-100/70 truncate">{account.displayName || account.email}</div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              disabled={busy}
              className="flex items-center gap-1.5 bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-amber-200 px-3 py-1.5 border border-stone-600"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </>
        ) : (
          <>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
                {account ? <Cloud className="w-3.5 h-3.5 shrink-0" /> : <CloudOff className="w-3.5 h-3.5 shrink-0" />}
                <span>Playing as guest</span>
              </div>
              <div className="text-amber-100/70">Sign in to keep your realm on any device.</div>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              disabled={busy}
              className="flex items-center gap-1.5 bg-white hover:bg-amber-50 disabled:opacity-50 disabled:cursor-wait text-stone-900 font-semibold px-3 py-1.5 border border-stone-300"
            >
              <LogIn className="w-3.5 h-3.5" />
              {busy ? 'Signing in…' : 'Sign in with Google'}
            </button>
          </>
        )}
      </div>
      {cloudStatus.state === 'saved' && (
        <p className="mt-2 text-amber-100/60">
          Last cloud save: {new Date(cloudStatus.at).toLocaleTimeString(undefined, { timeStyle: 'short' })}
        </p>
      )}
      {cloudStatus.state === 'error' && (
        <p className="mt-2 text-amber-300">{cloudStatus.message}</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
};
