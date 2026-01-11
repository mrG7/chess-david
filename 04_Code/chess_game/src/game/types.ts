/**
 * TypeScript Type Definitions
 * Comprehensive type safety for chess game components
 */

import { Vector3 } from 'three';
import type { Move, Square, Piece } from 'chess.js';

// ============================================================================
// Core Chess Types
// ============================================================================

// Chess.js compatible color representation
export type ChessColor = 'w' | 'b';

// Display-friendly color representation
export type PieceColor = 'white' | 'black';

// Standard chess piece types
export type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

// Chess square notation (e.g., 'e4', 'a1')
export type SquareNotation = string;

// ============================================================================
// 3D Rendering Types
// ============================================================================

// 3D position tuple for Three.js compatibility
export type Position3D = [number, number, number];

// 3D position object
export interface Position3DObject {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}

// Chess square in 3D space
export interface ChessSquare3D {
    readonly file: string; // 'a'-'h'
    readonly rank: number; // 1-8
    readonly color: 'light' | 'dark';
    readonly position3D: Position3D;
    readonly squareNotation: SquareNotation;
}

// ============================================================================
// Game State Types
// ============================================================================

// Chess piece with 3D rendering information
export interface ChessPiece {
    readonly type: PieceType;
    readonly color: PieceColor;
    readonly square: SquareNotation;
}

// Piece instance for persistent animation tracking
export interface PieceInstance {
    readonly id: string;
    readonly type: PieceType;
    readonly color: ChessColor;
    readonly square: SquareNotation;
}

// Board state snapshot
export interface BoardState {
    readonly pieces: readonly ChessPiece[];
    readonly selectedSquare: SquareNotation | null;
    readonly validMoves: readonly SquareNotation[];
    readonly currentTurn: ChessColor;
    readonly isCheck: boolean;
    readonly isCheckmate: boolean;
    readonly isDraw: boolean;
    readonly isGameOver: boolean;
}

// Game move representation
export interface GameMove {
    readonly from: SquareNotation;
    readonly to: SquareNotation;
    readonly piece: PieceType;
    readonly color: ChessColor;
    readonly captured?: PieceType;
    readonly promotion?: PieceType;
    readonly flags: string;
    readonly san: string;
    readonly lan: string;
}

// ============================================================================
// UI State Types
// ============================================================================

// Piece style variants
export enum PieceStyle {
    SIMPLE = 'simple',
    ADVANCED = 'advanced',
    DOGS = 'dogs',
}

// AI difficulty levels
export type AiDifficulty = 'easy' | 'medium' | 'hard';

// Game mode
export type GameMode = 'singleplayer' | 'multiplayer';

// ============================================================================
// Utility Functions with Better Type Safety
// ============================================================================

/**
 * Converts a 3D position tuple to a Three.js Vector3
 */
export const toVector3 = (position: Position3D): Vector3 => {
    return new Vector3(position[0], position[1], position[2]);
};

/**
 * Validates if a string is a valid chess square notation
 */
export const isValidSquare = (square: string): square is SquareNotation => {
    return /^[a-h][1-8]$/.test(square);
};

/**
 * Gets the square index (0-63) from file and rank
 */
export const getSquareIndex = (file: string, rank: number): number => {
    if (file < 'a' || file > 'h' || rank < 1 || rank > 8) {
        throw new Error(`Invalid square coordinates: ${file}${rank}`);
    }
    const fileIndex = file.charCodeAt(0) - 'a'.charCodeAt(0);
    return (rank - 1) * 8 + fileIndex;
};

/**
 * Parses a square notation into file and rank components
 */
export const parseSquare = (square: string): { file: string; rank: number } => {
    if (!isValidSquare(square)) {
        throw new Error(`Invalid square notation: ${square}`);
    }
    return {
        file: square[0],
        rank: parseInt(square[1], 10),
    };
};

/**
 * Converts file/rank indices to square notation
 */
export const indexToSquare = (file: number, rank: number): SquareNotation => {
    if (file < 0 || file > 7 || rank < 0 || rank > 7) {
        throw new Error(`Invalid square indices: file=${file}, rank=${rank}`);
    }
    const fileChar = String.fromCharCode('a'.charCodeAt(0) + file);
    const rankChar = (rank + 1).toString();
    return `${fileChar}${rankChar}` as SquareNotation;
};

/**
 * Determines if a square is light or dark colored
 */
export const getSquareColor = (file: number, rank: number): 'light' | 'dark' => {
    return (file + rank) % 2 === 0 ? 'dark' : 'light';
};

/**
 * Converts chess.js Piece to our PieceType
 */
export const chessJsPieceToPieceType = (piece: string): PieceType => {
    const typeMap: Record<string, PieceType> = {
        'p': 'pawn',
        'r': 'rook',
        'n': 'knight',
        'b': 'bishop',
        'q': 'queen',
        'k': 'king'
    };

    const pieceType = typeMap[piece.toLowerCase()];
    if (!pieceType) {
        throw new Error(`Unknown piece type: ${piece}`);
    }
    return pieceType;
};

/**
 * Converts PieceColor to ChessColor
 */
export const pieceColorToChessColor = (color: PieceColor): ChessColor => {
    return color === 'white' ? 'w' : 'b';
};

/**
 * Converts ChessColor to PieceColor
 */
export const chessColorToPieceColor = (color: ChessColor): PieceColor => {
    return color === 'w' ? 'white' : 'black';
};

/**
 * Type guard for chess.js Move objects
 */
export const isChessMove = (move: unknown): move is Move => {
    return Boolean(move &&
           typeof move === 'object' &&
           move !== null &&
           'from' in move &&
           'to' in move &&
           'piece' in move &&
           typeof (move as any).from === 'string' &&
           typeof (move as any).to === 'string' &&
           typeof (move as any).piece === 'string');
};
