'use client';

/**
 * SceneHUD Component
 * Handles the heads-up display with game status and controls
 */

import { useEffect, useCallback, useMemo } from 'react';
import { useGame } from '@/game/GameContext';
import { usePieceStyle, PieceStyle } from '@/game/pieceStyleContext';
import { GAME_CONFIG } from '@/game/constants';
import MoveHistory from './MoveHistory';
import CapturedPieces from './CapturedPieces';
import OpeningTutorial from './OpeningTutorial';
import TacticsTutorial from './TacticsTutorial';
import EndgameTutorial from './EndgameTutorial';
import styles from '@/styles/Board.module.css';
import type { ChessColor } from '@/game/types';

interface SceneHUDProps {
    isMultiplayer?: boolean;
    playerColor?: ChessColor | null;
    isMyTurn?: boolean;
    onLeaveGame?: () => void;
    inviteCode?: string;
}

/**
 * HUD Component to display game status and controls
 */
export default function SceneHUD({
    isMultiplayer,
    playerColor,
    isMyTurn,
    onLeaveGame,
    inviteCode
}: SceneHUDProps) {
    const {
        turn,
        isCheck,
        isCheckmate,
        isDraw,
        isGameOver,
        resetGame,
        undoMove,
        isAiEnabled,
        isAiThinking,
        setIsAiEnabled,
        aiDifficulty,
        setAiDifficulty
    } = useGame();

    const { style, toggleStyle } = usePieceStyle();

    // Memoized difficulty cycling
    const toggleDifficulty = useCallback(() => {
        const levels: readonly ['easy', 'medium', 'hard'] = ['easy', 'medium', 'hard'];
        const currentIndex = levels.indexOf(aiDifficulty);
        const nextIndex = (currentIndex + 1) % levels.length;
        setAiDifficulty(levels[nextIndex]);
    }, [aiDifficulty, setAiDifficulty]);

    // Memoized difficulty label
    const getDifficultyLabel = useCallback(() => {
        switch (aiDifficulty) {
            case 'easy': return '🌱 Easy';
            case 'medium': return '⚔️ Medium';
            case 'hard': return '🔥 Hard';
            default: return '⚔️ Medium';
        }
    }, [aiDifficulty]);

    // Memoized status message
    const statusMessage = useMemo(() => {
        if (isMultiplayer && !isMyTurn && !isGameOver) return "Waiting for opponent...";
        if (isAiThinking) return "🤖 AI is thinking...";
        if (isCheckmate) return `CHECKMATE! ${turn === 'w' ? 'Black' : 'White'} Wins!`;
        if (isDraw) return "Draw Game!";
        if (isGameOver) return "Game Over!";
        if (isCheck) return "⚠️ CHECK!";
        if (isMultiplayer && isMyTurn) return "Your turn!";
        return null;
    }, [isMultiplayer, isMyTurn, isGameOver, isAiThinking, isCheckmate, isDraw, isCheck, turn]);

    // Keyboard shortcuts handler
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const key = e.key.toLowerCase();

            // Style toggle
            if (key === 'p') {
                toggleStyle();
                return;
            }

            // Single-player only shortcuts
            if (!isMultiplayer) {
                const shortcuts = GAME_CONFIG.UI.KEYBOARD_SHORTCUTS;

                // Undo (Ctrl+Z or Cmd+Z)
                if ((e.ctrlKey || e.metaKey) && key === 'z') {
                    e.preventDefault();
                    undoMove();
                    return;
                }

                // Reset (R key)
                if (key === 'r') {
                    resetGame();
                    return;
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [toggleStyle, undoMove, resetGame, isMultiplayer]);

    // Player labels
    const whiteLabel = useMemo(() => {
        if (isMultiplayer) {
            return playerColor === 'w' ? 'You (Grass)' : 'Opponent (Grass)';
        }
        return 'You (Grass)';
    }, [isMultiplayer, playerColor]);

    const blackLabel = useMemo(() => {
        if (isMultiplayer) {
            return playerColor === 'b' ? 'You (Dirt)' : 'Opponent (Dirt)';
        }
        return isAiEnabled ? 'AI (Dirt)' : 'Human (Dirt)';
    }, [isMultiplayer, playerColor, isAiEnabled]);

    return (
        <>
            {/* Main Status Display */}
            <div className={styles.status}>
                <h2 className={styles.title}>Minecraft Chess</h2>
                {isMultiplayer && (
                    <p style={{
                        color: '#5b8dd9',
                        fontSize: '12px',
                        margin: '0 0 8px 0'
                    }}>
                        🌐 Online Game {inviteCode && <span style={{ color: '#ffcc00', marginLeft: '8px' }}>Code: {inviteCode}</span>}
                    </p>
                )}
                <div className={styles.gameInfo}>
                    <p className={turn === 'w' ? styles.activeTurn : ''}>
                        White: <strong>{whiteLabel}</strong>
                    </p>
                    <p className={turn === 'b' ? styles.activeTurn : ''}>
                        Black: <strong>{blackLabel}</strong>
                    </p>
                    {statusMessage && (
                        <p className={[
                            styles.gameOver,
                            isCheck && styles.checkWarning,
                            isAiThinking && styles.aiThinking,
                            (isMultiplayer && !isMyTurn) && styles.waiting
                        ].filter(Boolean).join(' ')}>
                            {statusMessage}
                        </p>
                    )}
                </div>
                <hr className={styles.divider} />
                <p className={styles.controls}>🎮 Drag to rotate | Scroll to zoom</p>
                <p className={styles.controls}>⌨️ P: Style | {!isMultiplayer && 'Ctrl+Z: Undo | R: Reset'}</p>
            </div>

            {/* Game Controls */}
            <div className={styles.actions}>
                {!isMultiplayer && (
                    <>
                        <button
                            className={`${styles.actionButton} ${isAiEnabled ? styles.aiActive : ''}`}
                            onClick={() => setIsAiEnabled(!isAiEnabled)}
                            title="Toggle AI opponent"
                        >
                            {isAiEnabled ? '🤖 AI: ON' : '👤 AI: OFF'}
                        </button>
                        {isAiEnabled && (
                            <button
                                className={styles.actionButton}
                                onClick={toggleDifficulty}
                                title="Toggle AI difficulty"
                            >
                                {getDifficultyLabel()}
                            </button>
                        )}
                        <button
                            className={styles.actionButton}
                            onClick={() => undoMove()}
                            title="Undo last turn (Player + AI if active)"
                        >
                            ↩️ Undo
                        </button>
                        <button
                            className={`${styles.actionButton} ${isGameOver ? styles.newGameButton : ''}`}
                            onClick={resetGame}
                            title="Reset game (R)"
                        >
                            {isGameOver ? '✨ New Game' : '🔄 Reset'}
                        </button>
                    </>
                )}
                {isMultiplayer && onLeaveGame && (
                    <button
                        className={styles.actionButton}
                        onClick={onLeaveGame}
                        title="Leave game"
                    >
                        🚪 Leave Game
                    </button>
                )}
                <button
                    className={styles.actionButton}
                    onClick={toggleStyle}
                    title="Cycle piece styles"
                >
                    {style === PieceStyle.SIMPLE ? '🎨 Simple' :
                     style === PieceStyle.ADVANCED ? '🎮 Advanced' : '🐕 vs 🐈'}
                </button>
            </div>

            {/* Side Panels */}
            <CapturedPieces player="white" />
            <CapturedPieces player="black" />
            <MoveHistory />
        </>
    );
}

SceneHUD.displayName = 'SceneHUD';
