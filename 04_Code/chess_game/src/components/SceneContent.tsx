'use client';

/**
 * SceneContent Component
 * Handles the 3D canvas content with proper error handling
 */

import { useMemo } from 'react';
import { OrbitControls, OrthographicCamera } from '@react-three/drei';
import { RENDERING } from '@/game/constants';
import ChessBoard from './ChessBoard';
import PromotionModal from './PromotionModal';
import GameOverModal from './GameOverModal';
import { useGame } from '@/game/GameContext';
import type { ChessColor } from '@/game/types';

interface SceneContentProps {
    isMultiplayer: boolean;
    playerColor: ChessColor | null;
    isMyTurn: boolean;
    onLeaveGame: () => void;
    inviteCode?: string;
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
 * Main 3D scene content
 */
export default function SceneContent({
    isMultiplayer,
    playerColor,
    isMyTurn,
    onLeaveGame,
    inviteCode
}: SceneContentProps) {
    const { isGameOver } = useGame();

    // Memoize camera props to prevent unnecessary re-renders
    const cameraProps = useMemo(() => ({
        makeDefault: true,
        position: RENDERING.CAMERA.POSITION,
        zoom: RENDERING.CAMERA.ORTHO_ZOOM,
        near: RENDERING.CAMERA.NEAR,
        far: RENDERING.CAMERA.FAR,
    }), []);

    // Memoize lighting props
    const lightingProps = useMemo(() => ({
        intensity: RENDERING.LIGHTING.AMBIENT_INTENSITY,
        position: RENDERING.LIGHTING.DIRECTIONAL_POSITION,
        castShadow: true,
        shadowMapSize: RENDERING.LIGHTING.SHADOW_MAP_SIZE,
        shadowCamera: {
            left: -RENDERING.LIGHTING.SHADOW_CAMERA_SIZE,
            right: RENDERING.LIGHTING.SHADOW_CAMERA_SIZE,
            top: RENDERING.LIGHTING.SHADOW_CAMERA_SIZE,
            bottom: -RENDERING.LIGHTING.SHADOW_CAMERA_SIZE,
        },
    }), []);

    // Memoize controls props
    const controlsProps = useMemo(() => ({
        enableDamping: RENDERING.CONTROLS.ENABLE_DAMPING,
        dampingFactor: RENDERING.CONTROLS.DAMPING_FACTOR,
        minDistance: RENDERING.CONTROLS.MIN_DISTANCE,
        maxDistance: RENDERING.CONTROLS.MAX_DISTANCE,
        maxPolarAngle: RENDERING.CONTROLS.MAX_POLAR_ANGLE,
        target: [0, 0, 0] as [number, number, number],
        enableZoom: RENDERING.CONTROLS.ENABLE_ZOOM,
    }), []);

    return (
        <>
            {/* Camera Setup */}
            <OrthographicCamera {...cameraProps} />

            {/* Lighting */}
            <ambientLight intensity={lightingProps.intensity} />
            <directionalLight
                position={lightingProps.position}
                intensity={RENDERING.LIGHTING.DIRECTIONAL_INTENSITY}
                castShadow={lightingProps.castShadow}
                shadow-mapSize-width={lightingProps.shadowMapSize}
                shadow-mapSize-height={lightingProps.shadowMapSize}
                shadow-camera-left={lightingProps.shadowCamera.left}
                shadow-camera-right={lightingProps.shadowCamera.right}
                shadow-camera-top={lightingProps.shadowCamera.top}
                shadow-camera-bottom={lightingProps.shadowCamera.bottom}
            />

            {/* Chess Board */}
            <ChessBoard disableMoves={isMultiplayer && !isMyTurn} />

            {/* Camera Controls */}
            <OrbitControls {...controlsProps} />

            {/* Sky Background */}
            <color attach="background" args={['#87ceeb']} />

            {/* Game Modals */}
            <PromotionModal />
            <GameOverModal />
        </>
    );
}

SceneContent.displayName = 'SceneContent';
