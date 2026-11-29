/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { GameCanvas } from './components/GameCanvas';
import { SaveConflictModal } from './components/SaveConflictModal';
import {
  loadGame,
  hasSavedGame,
  syncSaveWithCloud,
  storeLocalSave,
  clearSavedGame,
  SavedGameData,
} from './game/saveLoad';
import { CloudStatus, loadGameFromCloud, saveGameToCloud, subscribeToCloudStatus } from './game/cloudSave';
import { RoomInfo, createRoom, joinRoom, describeRoomError } from './game/multiplayer';
import {
  AccountInfo,
  describeSignInError,
  getAccountInfo,
  signInWithGoogle,
  signOutOfAccount,
  subscribeToAccount,
} from './account';

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [seed, setSeed] = useState<number>(() => Math.floor(Math.random() * 899999 + 100000));
  const [savedData, setSavedData] = useState<SavedGameData | null>(null);
  const [hasSave, setHasSave] = useState<boolean>(false);
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [saveConflict, setSaveConflict] = useState<{ device: SavedGameData; account: SavedGameData } | null>(null);

  const [cloudStatus, setCloudStatus] = useState<CloudStatus>({ state: 'idle' });

  // Multiplayer realm (null = single-player)
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [mpBusy, setMpBusy] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);

  useEffect(() => subscribeToAccount(setAccount), []);
  useEffect(() => subscribeToCloudStatus(setCloudStatus), []);

  // Enter a shared realm with a fresh character (the world is the realm's, not a local save).
  const enterRealm = (info: RoomInfo) => {
    setRoom(info);
    setSeed(info.seed);
    setSavedData(null);
    setScreen('playing');
    document.body.dataset.state = 'playing';
  };

  const handleHostRealm = async (chosenSeed: number) => {
    setMpBusy(true);
    setMpError(null);
    try {
      enterRealm(await createRoom(chosenSeed));
    } catch (err) {
      setMpError(describeRoomError(err));
    } finally {
      setMpBusy(false);
    }
  };

  const handleJoinRealm = async (code: string) => {
    setMpBusy(true);
    setMpError(null);
    try {
      enterRealm(await joinRoom(code));
    } catch (err) {
      setMpError(describeRoomError(err));
    } finally {
      setMpBusy(false);
    }
  };

  const showSave = (data: SavedGameData | null) => {
    setSavedData(data);
    setHasSave(data !== null);
  };

  const handleSignIn = async () => {
    setAccountBusy(true);
    setAccountError(null);
    try {
      const deviceSave = loadGame();
      const result = await signInWithGoogle();
      setAccount(getAccountInfo());

      if (result === 'switched') {
        // This Google account was used before. If it has a different save
        // than this device, let the player pick one instead of guessing.
        const accountSave = await loadGameFromCloud();
        if (deviceSave && accountSave && deviceSave.timestamp !== accountSave.timestamp) {
          setSaveConflict({ device: deviceSave, account: accountSave });
          return;
        }
      }
      showSave(await syncSaveWithCloud());
    } catch (err) {
      setAccountError(describeSignInError(err));
    } finally {
      setAccountBusy(false);
    }
  };

  const handleKeepDeviceSave = async () => {
    if (!saveConflict) return;
    setAccountBusy(true);
    const ok = await saveGameToCloud(saveConflict.device);
    setAccountBusy(false);
    if (!ok) {
      setAccountError("Couldn't upload this device's realm. Check your connection and try again.");
      return;
    }
    showSave(saveConflict.device);
    setSaveConflict(null);
  };

  const handleKeepAccountSave = () => {
    if (!saveConflict) return;
    storeLocalSave(saveConflict.account);
    showSave(saveConflict.account);
    setSaveConflict(null);
  };

  const handleSignOut = async () => {
    setAccountBusy(true);
    setAccountError(null);
    try {
      // Make sure the latest progress is in the account before removing it from
      // this device, so the next person on this device starts fresh.
      const deviceSave = loadGame();
      if (deviceSave && !(await saveGameToCloud(deviceSave))) {
        setAccountError("Couldn't upload your latest progress, so you're still signed in. Try again when online.");
        return;
      }
      clearSavedGame();
      await signOutOfAccount();
      showSave(null);
    } catch (err) {
      console.error('Sign-out failed:', err);
      setAccountError('Sign-out failed. Please try again.');
    } finally {
      setAccountBusy(false);
    }
  };

  useEffect(() => {
    const exists = hasSavedGame();
    setHasSave(exists);
    if (exists) {
      setSavedData(loadGame());
    }

    // Pull in a newer cloud save (or push up a newer local one). Only apply it
    // while still on the title screen, so a running game is never swapped out.
    syncSaveWithCloud().then((data) => {
      if (data && screenRef.current === 'title') {
        setHasSave(true);
        setSavedData(data);
      }
    });

    // Ultra Mode testability requirement: ?autostart=1 skips title straight to playing
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setScreen('playing');
      document.body.dataset.state = 'playing';
    } else {
      document.body.dataset.state = 'title';
    }
  }, []);

  // Keyboard shortcut: Space or Enter on Title Screen starts immediately
  useEffect(() => {
    if (screen !== 'title') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (saveConflict) return;
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'button') return;

        e.preventDefault();
        setScreen('playing');
        document.body.dataset.state = 'playing';
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, saveConflict]);

  const handleStartGame = (chosenSeed: number, isNew: boolean) => {
    setRoom(null); // single-player
    setSeed(chosenSeed);
    if (isNew) {
      setSavedData(null);
    } else {
      const data = loadGame();
      setSavedData(data);
      if (data?.seed) {
        setSeed(data.seed);
      }
    }
    setScreen('playing');
    document.body.dataset.state = 'playing';
  };

  const handleNewWorld = () => {
    const newSeed = Math.floor(Math.random() * 899999 + 100000);
    setRoom(null); // "New World" from a realm drops back to single-player
    setSeed(newSeed);
    setSavedData(null);
    setScreen('playing');
    document.body.dataset.state = 'playing';
  };

  const handleQuitToTitle = () => {
    setRoom(null);
    setMpError(null);
    setHasSave(hasSavedGame());
    setScreen('title');
    document.body.dataset.state = 'title';
  };

  return (
    <main className="w-screen h-screen overflow-hidden bg-stone-950 font-sans select-none">
      {screen === 'title' ? (
        <>
          <TitleScreen
            onStartGame={handleStartGame}
            hasSavedRealm={hasSave}
            account={account}
            accountBusy={accountBusy}
            accountError={accountError}
            cloudStatus={cloudStatus}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onHostRealm={handleHostRealm}
            onJoinRealm={handleJoinRealm}
            mpBusy={mpBusy}
            mpError={mpError}
          />
          {saveConflict && (
            <SaveConflictModal
              deviceSave={saveConflict.device}
              accountSave={saveConflict.account}
              busy={accountBusy}
              onKeepDevice={handleKeepDeviceSave}
              onKeepAccount={handleKeepAccountSave}
            />
          )}
        </>
      ) : (
        <GameCanvas
          seed={seed}
          initialSaveData={savedData}
          room={room}
          onQuitToTitle={handleQuitToTitle}
          onNewWorld={handleNewWorld}
        />
      )}
    </main>
  );
}
