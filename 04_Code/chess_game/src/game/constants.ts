/**
 * Game Constants
 * Centralized configuration with type safety
 */

import type { Position3D } from './types';

// ============================================================================
// Board Configuration
// ============================================================================

export const BOARD_CONFIG = {
    SIZE: 8 as const,
    SQUARE_SIZE: 1 as const, // Size of each square in 3D units
    PIECE_HEIGHT: 0.3 as const, // Height above board for pieces
    HITBOX_HEIGHT: 0.2 as const, // Height of click detection hitboxes
} as const;

// ============================================================================
// Color Palette
// ============================================================================

export const COLORS = {
    // Light squares (grass-themed)
    GRASS_LIGHT: '#7cbd6b',
    GRASS_DARK: '#6aad5a',

    // Dark squares (dirt-themed)
    DIRT_LIGHT: '#8b6e4e',
    DIRT_DARK: '#7a5d3d',

    // Accent colors
    STONE: '#7f7f7f',
    WOOD: '#9c7853',
    SKY: '#87ceeb',

    // UI colors
    HIGHLIGHT: '#ffd700', // Gold for valid moves
    SELECTED: '#ff6b6b',  // Red for selected piece
    CHECK: '#ff4757',     // Bright red for check
    SUCCESS: '#2ecc71',   // Green for success states
    WARNING: '#f39c12',   // Orange for warnings
    ERROR: '#e74c3c',     // Red for errors
} as const;

// ============================================================================
// 3D Rendering Configuration
// ============================================================================

export const RENDERING = {
    // Camera settings
    CAMERA: {
        FOV: 50 as const,
        NEAR: 0.1 as const,
        FAR: 1000 as const,
        POSITION: [12, 12, 12] as Position3D,
        LOOK_AT: [0, 0, 0] as Position3D,
        ORTHO_ZOOM: 70 as const, // Increased zoom for orthographic view
    },

    // Lighting configuration
    LIGHTING: {
        AMBIENT_INTENSITY: 0.6 as const,
        DIRECTIONAL_INTENSITY: 0.8 as const,
        DIRECTIONAL_POSITION: [5, 10, 7] as Position3D,
        SHADOW_MAP_SIZE: 1024 as const,
        SHADOW_CAMERA_SIZE: 10 as const,
    },

    // Canvas/WebGL settings
    CANVAS: {
        ANTIALIAS: true as const,
        POWER_PREFERENCE: 'high-performance' as const,
        DPR: [1, 2] as [number, number],
        OUTPUT_COLOR_SPACE: 'srgb' as const,
    },

    // Orbit controls limits
    CONTROLS: {
        MIN_DISTANCE: 5 as const,
        MAX_DISTANCE: 100 as const,
        MAX_POLAR_ANGLE: Math.PI / 2.1,
        ENABLE_DAMPING: true as const,
        DAMPING_FACTOR: 0.05 as const,
        ENABLE_ZOOM: true as const,
    },
} as const;

// ============================================================================
// Animation Configuration
// ============================================================================

export const ANIMATION = {
    PIECE_MOVE_DURATION: 0.3 as const, // seconds
    PIECE_MOVE_LERP_FACTOR: 0.15 as const, // Smooth movement interpolation
    EASING: 'easeInOutCubic' as const,
    FRAME_RATE: 60 as const,
} as const;

// ============================================================================
// Game Logic Configuration
// ============================================================================

export const GAME_CONFIG = {
    // AI settings
    AI: {
        DEFAULT_DIFFICULTY: 'easy' as const,
        SEARCH_DEPTH: {
            easy: 2 as const,
            medium: 3 as const,
            hard: 4 as const,
        },
        RANDOMIZATION_FACTOR: 0.15 as const, // Add randomness to AI moves
    },

    // Audio settings
    AUDIO: {
        ENABLED: true as const,
        VOLUME: {
            MASTER: 0.5 as const,
            MOVE: 0.05 as const,
            CAPTURE: 0.1 as const,
            PROMOTE: 0.08 as const,
            CHECK: 0.05 as const,
            CASTLE: 0.07 as const,
        },
    },

    // UI settings
    UI: {
        TUTORIAL_DELAY: 500 as const, // ms
        STATUS_MESSAGE_DURATION: 3000 as const, // ms
        KEYBOARD_SHORTCUTS: {
            UNDO: ['ctrl+z', 'meta+z'] as readonly string[],
            RESET: ['r'] as readonly string[],
            STYLE_TOGGLE: ['p'] as readonly string[],
        } as const,
    },

    // Multiplayer settings
    MULTIPLAYER: {
        PING_INTERVAL: 30000 as const, // ms
        RECONNECT_ATTEMPTS: 3 as const,
        RECONNECT_DELAY: 2000 as const, // ms
        GAME_TIMEOUT: 3600000 as const, // 1 hour in ms
    },
} as const;

// ============================================================================
// Computed Constants (derived from base config)
// ============================================================================

export const BOARD_SIZE = BOARD_CONFIG.SIZE;
export const SQUARE_SIZE = BOARD_CONFIG.SQUARE_SIZE;

// Legacy exports for backward compatibility
export const CAMERA = RENDERING.CAMERA;
export const LIGHTING = RENDERING.LIGHTING;
