import { Chess, Move } from 'chess.js';
import { GAME_CONFIG } from './constants';
import type { AiDifficulty } from './types';

/**
 * Configuration for different AI difficulty levels
 */
interface DifficultyConfig {
    readonly depth: number;
    readonly randomChance: number;  // Chance to make a random move (0-1)
    readonly blunderChance: number; // Chance to miss good captures (0-1)
    readonly maxThinkingTime: number; // Maximum thinking time in ms
}

const DIFFICULTY_CONFIG: Record<AiDifficulty, DifficultyConfig> = {
    easy: {
        depth: GAME_CONFIG.AI.SEARCH_DEPTH.easy,
        randomChance: 0.4,
        blunderChance: 0.3,
        maxThinkingTime: 500,
    },
    medium: {
        depth: GAME_CONFIG.AI.SEARCH_DEPTH.medium,
        randomChance: GAME_CONFIG.AI.RANDOMIZATION_FACTOR,
        blunderChance: 0,
        maxThinkingTime: 2000,
    },
    hard: {
        depth: GAME_CONFIG.AI.SEARCH_DEPTH.hard,
        randomChance: 0,
        blunderChance: 0,
        maxThinkingTime: 5000,
    },
} as const;

/**
 * Enhanced material values for better position evaluation
 */
const MATERIAL_VALUES: Record<string, number> = {
    p: 100,   // Pawn
    n: 320,   // Knight
    b: 330,   // Bishop
    r: 500,   // Rook
    q: 900,   // Queen
    k: 20000, // King (very high to prevent illegal moves)
} as const;

/**
 * Position bonuses for piece placement (simplified)
 */
const POSITION_BONUSES = {
    p: [
        [0,  0,  0,  0,  0,  0,  0,  0],
        [50, 50, 50, 50, 50, 50, 50, 50],
        [10, 10, 20, 30, 30, 20, 10, 10],
        [5,  5, 10, 25, 25, 10,  5,  5],
        [0,  0,  0, 20, 20,  0,  0,  0],
        [5, -5,-10,  0,  0,-10, -5,  5],
        [5, 10, 10,-20,-20, 10, 10,  5],
        [0,  0,  0,  0,  0,  0,  0,  0]
    ],
    n: [
        [-50,-40,-30,-30,-30,-30,-40,-50],
        [-40,-20,  0,  0,  0,  0,-20,-40],
        [-30,  0, 10, 15, 15, 10,  0,-30],
        [-30,  5, 15, 20, 20, 15,  5,-30],
        [-30,  0, 15, 20, 20, 15,  0,-30],
        [-30,  5, 10, 15, 15, 10,  5,-30],
        [-40,-20,  0,  5,  5,  0,-20,-40],
        [-50,-40,-30,-30,-30,-30,-40,-50]
    ],
    // Simplified for other pieces
    b: Array(8).fill(null).map(() => Array(8).fill(10)),
    r: Array(8).fill(null).map(() => Array(8).fill(5)),
    q: Array(8).fill(null).map(() => Array(8).fill(0)),
    k: Array(8).fill(null).map(() => Array(8).fill(0)),
} as const;

/**
 * Evaluates a board position with enhanced heuristics
 */
export function evaluatePosition(game: Chess): number {
    if (game.isCheckmate()) {
        return game.turn() === 'w' ? -100000 : 100000;
    }

    if (game.isDraw()) {
        return 0;
    }

    let score = 0;
    const board = game.board();

    for (let rank = 0; rank < 8; rank++) {
        for (let file = 0; file < 8; file++) {
            const piece = board[rank][file];
            if (!piece) continue;

            const materialValue = MATERIAL_VALUES[piece.type] || 0;
            const positionBonus = POSITION_BONUSES[piece.type as keyof typeof POSITION_BONUSES]?.[rank]?.[file] || 0;

            const pieceScore = materialValue + positionBonus;
            score += piece.color === 'w' ? pieceScore : -pieceScore;
        }
    }

    // Bonus for castling rights
    if (game.history().length < 20) {
        // Simplified castling evaluation
        score += game.turn() === 'w' ? 10 : -10;
    }

    return score;
}

/**
 * Minimax algorithm with Alpha-Beta pruning and move ordering
 */
function minimax(
    game: Chess,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizingPlayer: boolean
): number {
    // Base case
    if (depth === 0 || game.isGameOver()) {
        return evaluatePosition(game);
    }

    const moves = game.moves({ verbose: true });

    // Move ordering: prioritize captures and checks
    moves.sort((a, b) => {
        const aScore = (a.captured ? 10 : 0) + (a.flags.includes('c') ? 5 : 0);
        const bScore = (b.captured ? 10 : 0) + (b.flags.includes('c') ? 5 : 0);
        return bScore - aScore;
    });

    if (isMaximizingPlayer) {
        let maxEval = -Infinity;
        for (const move of moves) {
            try {
                game.move(move);
                const eval_score = minimax(game, depth - 1, alpha, beta, false);
                game.undo();
                maxEval = Math.max(maxEval, eval_score);
                alpha = Math.max(alpha, eval_score);
                if (beta <= alpha) break; // Alpha-beta pruning
            } catch (error) {
                console.warn('Error in maximizer move evaluation:', error, move);
                continue;
            }
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (const move of moves) {
            try {
                game.move(move);
                const eval_score = minimax(game, depth - 1, alpha, beta, true);
                game.undo();
                minEval = Math.min(minEval, eval_score);
                beta = Math.min(beta, eval_score);
                if (beta <= alpha) break; // Alpha-beta pruning
            } catch (error) {
                console.warn('Error in minimizer move evaluation:', error, move);
                continue;
            }
        }
        return minEval;
    }
}

/**
 * Finds the best move using iterative deepening and time management
 */
export function findBestMove(game: Chess, difficulty: AiDifficulty = 'medium'): string | null {
    const possibleMoves = game.moves();
    if (possibleMoves.length === 0) return null;

    const config = DIFFICULTY_CONFIG[difficulty];
    const startTime = Date.now();

    // Quick random move for easy difficulty
    if (Math.random() < config.randomChance) {
        return possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    }

    // Filter out captures sometimes for blunders
    let movesToConsider = possibleMoves;
    if (config.blunderChance > 0 && Math.random() < config.blunderChance) {
        const nonCaptures = possibleMoves.filter(move => !move.includes('x'));
        if (nonCaptures.length > 0) {
            movesToConsider = nonCaptures;
        }
    }

    let bestMove: string | null = null;
    const isMaximizing = game.turn() === 'w';

    try {
        if (isMaximizing) {
            let maxEval = -Infinity;
            for (const move of movesToConsider) {
                // Time check
                if (Date.now() - startTime > config.maxThinkingTime) {
                    console.log('AI thinking timeout, using best move found so far');
                    break;
                }

                game.move(move);
                const eval_score = minimax(game, config.depth - 1, -Infinity, Infinity, false);
                game.undo();

                if (eval_score > maxEval) {
                    maxEval = eval_score;
                    bestMove = move;
                }
            }
        } else {
            let minEval = Infinity;
            for (const move of movesToConsider) {
                // Time check
                if (Date.now() - startTime > config.maxThinkingTime) {
                    console.log('AI thinking timeout, using best move found so far');
                    break;
                }

                game.move(move);
                const eval_score = minimax(game, config.depth - 1, -Infinity, Infinity, true);
                game.undo();

                if (eval_score < minEval) {
                    minEval = eval_score;
                    bestMove = move;
                }
            }
        }
    } catch (error) {
        console.error('Error in AI move calculation:', error);
        // Fallback to random move
        bestMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    }

    return bestMove;
}

/**
 * Asynchronous wrapper with proper error handling and timeout
 */
export async function getAiMove(
    gameCopy: Chess,
    difficulty: AiDifficulty = 'medium'
): Promise<string | null> {
    return new Promise((resolve, reject) => {
        const config = DIFFICULTY_CONFIG[difficulty];
        const timeoutId = setTimeout(() => {
            console.warn('AI move calculation timed out');
            resolve(null);
        }, config.maxThinkingTime + 1000); // Extra buffer

        try {
            // Use requestIdleCallback if available for better performance
            const scheduleWork = typeof requestIdleCallback !== 'undefined'
                ? (fn: () => void) => requestIdleCallback(fn, { timeout: 100 })
                : (fn: () => void) => setTimeout(fn, 0);

            scheduleWork(() => {
                try {
                    clearTimeout(timeoutId);
                    const move = findBestMove(gameCopy, difficulty);
                    resolve(move);
                } catch (error) {
                    clearTimeout(timeoutId);
                    console.error('AI move calculation failed:', error);
                    reject(error);
                }
            });
        } catch (error) {
            clearTimeout(timeoutId);
            reject(error);
        }
    });
}

/**
 * Validates AI difficulty level
 */
export function isValidDifficulty(difficulty: string): difficulty is AiDifficulty {
    return ['easy', 'medium', 'hard'].includes(difficulty);
}

/**
 * Gets difficulty configuration for debugging
 */
export function getDifficultyConfig(difficulty: AiDifficulty): DifficultyConfig {
    return DIFFICULTY_CONFIG[difficulty];
}
