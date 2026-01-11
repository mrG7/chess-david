'use client';

/**
 * SceneLobby Component
 * Handles the game lobby interface with multiplayer setup
 */

import { useState, useCallback } from 'react';
import Lobby from './Lobby';
import OpeningTutorial from './OpeningTutorial';
import TacticsTutorial from './TacticsTutorial';
import EndgameTutorial from './EndgameTutorial';
import styles from '@/styles/Board.module.css';
import type { MultiplayerState } from '@/hooks/useMultiplayerGame';

interface SceneLobbyProps {
    multiplayerState: MultiplayerState;
    onCreateGame: () => void;
    onJoinGame: (code: string) => void;
    onLeaveGame: () => void;
    onPlayLocal: () => void;
    onReset: () => void;
}

/**
 * Lobby wrapper with tutorial functionality
 */
export default function SceneLobby({
    multiplayerState,
    onCreateGame,
    onJoinGame,
    onLeaveGame,
    onPlayLocal,
    onReset
}: SceneLobbyProps) {
    const [tutorialOpen, setTutorialOpen] = useState(false);
    const [tacticsOpen, setTacticsOpen] = useState(false);
    const [endgameOpen, setEndgameOpen] = useState(false);

    // Tutorial handlers
    const openTutorial = useCallback(() => setTutorialOpen(true), []);
    const closeTutorial = useCallback(() => setTutorialOpen(false), []);

    const openTactics = useCallback(() => setTacticsOpen(true), []);
    const closeTactics = useCallback(() => setTacticsOpen(false), []);

    const openEndgame = useCallback(() => setEndgameOpen(true), []);
    const closeEndgame = useCallback(() => setEndgameOpen(false), []);

    return (
        <>
            {/* Main Lobby */}
            <Lobby
                state={multiplayerState}
                onCreateGame={onCreateGame}
                onJoinGame={onJoinGame}
                onLeaveGame={onLeaveGame}
                onPlayLocal={onPlayLocal}
                onReset={onReset}
            />

            {/* Tutorial Buttons */}
            <div className={styles.tutorials}>
                <button
                    className={styles.tutorialButton}
                    onClick={openTutorial}
                    title="Learn opening principles"
                >
                    📖 Openings
                </button>
                <button
                    className={styles.tutorialButton}
                    onClick={openTactics}
                    title="Learn basic tactics"
                >
                    ⚔️ Tactics
                </button>
                <button
                    className={styles.tutorialButton}
                    onClick={openEndgame}
                    title="Learn endgame basics"
                >
                    👑 Endgame
                </button>
            </div>

            {/* Tutorial Modals */}
            <OpeningTutorial
                isOpen={tutorialOpen}
                onClose={closeTutorial}
            />
            <TacticsTutorial
                isOpen={tacticsOpen}
                onClose={closeTactics}
            />
            <EndgameTutorial
                isOpen={endgameOpen}
                onClose={closeEndgame}
            />
        </>
    );
}

SceneLobby.displayName = 'SceneLobby';
