'use client';

/**
 * Main Scene Component
 * Orchestrates the 3D chess game with proper separation of concerns
 */

import { Canvas } from '@react-three/fiber';
import { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { RENDERING } from '@/game/constants';
import { GameProvider, useGame } from '@/game/GameContext';
import { PieceStyleProvider } from '@/game/pieceStyleContext';
import { useMultiplayerGame } from '@/hooks/useMultiplayerGame';
import { ErrorBoundary } from './ErrorBoundary';
import SceneContent from './SceneContent';
import SceneHUD from './SceneHUD';
import SceneLobby from './SceneLobby';
import styles from '@/styles/Board.module.css';

/**
 * Multiplayer coordinator component
 * Syncs between multiplayer state and local game state
 */
function MultiplayerCoordinator() {
    const { fen, loadFen, setIsAiEnabled, isGameOver, isCheckmate, isDraw } = useGame();
    const multiplayer = useMultiplayerGame();
    const [showLobby, setShowLobby] = useState(true);

    // When multiplayer game starts, load the FEN and disable AI
    useEffect(() => {
        if (multiplayer.state.mode === 'playing') {
            setIsAiEnabled(false);
            loadFen(multiplayer.state.session.fen);
        }
    }, [multiplayer.state.mode === 'playing', setIsAiEnabled, loadFen]);

    // Sync FEN from database when opponent makes a move
    useEffect(() => {
        if (multiplayer.state.mode === 'playing') {
            const sessionFen = multiplayer.state.session.fen;
            // Only update if FEN changed and it wasn't our move
            if (sessionFen !== multiplayer.lastFenRef.current && sessionFen !== fen) {
                loadFen(sessionFen);
                multiplayer.lastFenRef.current = sessionFen;
            }
        }
    }, [multiplayer.state.mode === 'playing' ? multiplayer.state.session.fen : null, fen, loadFen]);

    // Push local FEN to database when we make a move
    useEffect(() => {
        if (multiplayer.state.mode === 'playing' && fen !== multiplayer.lastFenRef.current) {
            // Determine game status
            let status: 'active' | 'checkmate' | 'stalemate' | 'draw' = 'active';
            if (isCheckmate) status = 'checkmate';
            else if (isDraw) status = 'draw';
            else if (isGameOver) status = 'stalemate';

            multiplayer.updateGameFen(fen, status);
            multiplayer.lastFenRef.current = fen;
        }
    }, [fen, multiplayer.state.mode === 'playing', isGameOver, isCheckmate, isDraw]);

    const handlePlayLocal = useCallback(() => {
        setShowLobby(false);
    }, []);

    const handleLeaveGame = useCallback(() => {
        multiplayer.leaveGame();
        setShowLobby(true);
    }, [multiplayer]);

    // Show lobby when in idle, creating, joining, waiting, or error state
    if (showLobby && multiplayer.state.mode !== 'playing') {
        return (
            <SceneLobby
                multiplayerState={multiplayer.state}
                onCreateGame={multiplayer.createGame}
                onJoinGame={multiplayer.joinGame}
                onLeaveGame={multiplayer.leaveGame}
                onPlayLocal={handlePlayLocal}
                onReset={multiplayer.resetMultiplayer}
            />
        );
    }

    // Get invite code from session when playing
    const inviteCode = multiplayer.state.mode === 'playing'
        ? multiplayer.state.session.invite_code
        : undefined;

    return (
        <div className={styles.container}>
            <Canvas
                className={styles.canvas}
                shadows
                gl={{
                    antialias: RENDERING.CANVAS.ANTIALIAS,
                    powerPreference: RENDERING.CANVAS.POWER_PREFERENCE,
                    outputColorSpace: RENDERING.CANVAS.OUTPUT_COLOR_SPACE
                }}
                dpr={RENDERING.CANVAS.DPR}
            >
                <Suspense fallback={<SceneLoadingFallback />}>
                    <SceneContent
                        isMultiplayer={multiplayer.isMultiplayer}
                        playerColor={multiplayer.playerColor}
                        isMyTurn={multiplayer.isMyTurn}
                        onLeaveGame={handleLeaveGame}
                        inviteCode={inviteCode}
                    />
                </Suspense>
            </Canvas>

            <SceneHUD
                isMultiplayer={multiplayer.isMultiplayer}
                playerColor={multiplayer.playerColor}
                isMyTurn={multiplayer.isMyTurn}
                onLeaveGame={handleLeaveGame}
                inviteCode={inviteCode}
            />
        </div>
    );
}

/**
 * Loading fallback for 3D content
 */
function SceneLoadingFallback() {
    return (
        <mesh>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#888888" wireframe />
        </mesh>
    );
}

/**
 * Main Scene Component
 * Orchestrates the 3D chess game with proper error boundaries and providers
 */
export default function Scene() {
    return (
        <ErrorBoundary>
            <PieceStyleProvider>
                <GameProvider>
                    <MultiplayerCoordinator />
                </GameProvider>
            </PieceStyleProvider>
        </ErrorBoundary>
    );
}
