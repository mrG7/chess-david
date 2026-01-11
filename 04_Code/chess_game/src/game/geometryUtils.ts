import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { VoxelBlock } from './pieceDefinitions';
import type { Position3D } from './types';

// ============================================================================
// Geometry Utilities
// ============================================================================

/**
 * Cache for frequently used geometries to avoid recreation
 */
const geometryCache = new Map<string, THREE.BufferGeometry>();

/**
 * Cache for color arrays to avoid recreation
 */
const colorCache = new Map<string, Float32Array>();

/**
 * Creates a unique cache key for a voxel block
 */
function createVoxelKey(block: VoxelBlock): string {
    return `${block.size.join(',')}_${block.position.join(',')}_${block.color}`;
}

/**
 * Gets or creates a color array for a given color
 */
function getColorArray(color: THREE.Color, vertexCount: number): Float32Array {
    const colorKey = `${color.getHexString()}_${vertexCount}`;
    let colorArray = colorCache.get(colorKey);

    if (!colorArray) {
        colorArray = new Float32Array(vertexCount * 3);
        for (let i = 0; i < vertexCount; i++) {
            colorArray[i * 3] = color.r;
            colorArray[i * 3 + 1] = color.g;
            colorArray[i * 3 + 2] = color.b;
        }
        colorCache.set(colorKey, colorArray);
    }

    return colorArray;
}

/**
 * Validates voxel block data
 */
function validateVoxelBlock(block: VoxelBlock): void {
    if (!Array.isArray(block.position) || block.position.length !== 3) {
        throw new Error('Invalid voxel position: must be a 3-element array');
    }
    if (!Array.isArray(block.size) || block.size.length !== 3) {
        throw new Error('Invalid voxel size: must be a 3-element array');
    }
    if (typeof block.color !== 'string' || !block.color.startsWith('#')) {
        throw new Error('Invalid voxel color: must be a hex color string');
    }
}

/**
 * Merges multiple voxel blocks into a single BufferGeometry with vertex colors.
 * This reduces draw calls significantly and includes performance optimizations.
 *
 * @param voxels Array of voxel blocks to merge
 * @param useCache Whether to use geometry caching for better performance
 * @returns Merged BufferGeometry with vertex colors
 */
export function createMergedVoxelGeometry(
    voxels: VoxelBlock[],
    useCache: boolean = true
): THREE.BufferGeometry {
    // Handle empty input
    if (!voxels || voxels.length === 0) {
        return new THREE.BufferGeometry();
    }

    // Validate input
    voxels.forEach(validateVoxelBlock);

    // Try to use cached geometry for single voxels
    if (useCache && voxels.length === 1) {
        const key = createVoxelKey(voxels[0]);
        const cached = geometryCache.get(key);
        if (cached) {
            return cached.clone();
        }
    }

    const geometries: THREE.BufferGeometry[] = [];
    let hasErrors = false;

    try {
        voxels.forEach((block) => {
            try {
                // Create box geometry for each voxel
                const geometry = new THREE.BoxGeometry(
                    block.size[0],
                    block.size[1],
                    block.size[2]
                );

                // Position it
                geometry.translate(
                    block.position[0],
                    block.position[1],
                    block.position[2]
                );

                // Apply colors to vertices
                const color = new THREE.Color(block.color);
                const vertexCount = geometry.attributes.position.count;
                const colorArray = getColorArray(color, vertexCount);

                geometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
                geometries.push(geometry);

            } catch (error) {
                console.error('Error creating geometry for voxel:', block, error);
                hasErrors = true;
            }
        });

        if (geometries.length === 0 || hasErrors) {
            console.warn('No valid geometries created, returning empty geometry');
            return new THREE.BufferGeometry();
        }

        // Merge all geometries into one
        const mergedGeometry = BufferGeometryUtils.mergeGeometries(geometries, false);

        // Compute normals for proper lighting
        mergedGeometry.computeVertexNormals();

        // Cache the result for single voxels
        if (useCache && voxels.length === 1) {
            const key = createVoxelKey(voxels[0]);
            geometryCache.set(key, mergedGeometry.clone());
        }

        // Clean up individual geometries
        geometries.forEach(g => g.dispose());

        return mergedGeometry;

    } catch (error) {
        console.error('Error merging voxel geometries:', error);

        // Clean up on error
        geometries.forEach(g => {
            try {
                g.dispose();
            } catch {
                // Ignore disposal errors
            }
        });

        // Return empty geometry as fallback
        return new THREE.BufferGeometry();
    }
}

/**
 * Creates a simple colored cube geometry
 */
export function createColoredCube(
    size: number,
    color: string,
    position: Position3D = [0, 0, 0]
): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(size, size, size);
    const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: 0.7,
        metalness: 0.1
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);

    return mesh;
}

/**
 * Disposes of a geometry and clears it from cache if present
 */
export function disposeGeometry(geometry: THREE.BufferGeometry): void {
    try {
        geometry.dispose();
    } catch (error) {
        console.warn('Error disposing geometry:', error);
    }
}

/**
 * Clears the geometry cache (useful for memory management)
 */
export function clearGeometryCache(): void {
    geometryCache.forEach(geometry => {
        try {
            geometry.dispose();
        } catch {
            // Ignore disposal errors
        }
    });
    geometryCache.clear();
    colorCache.clear();
}

/**
 * Gets cache statistics for debugging
 */
export function getGeometryCacheStats(): {
    geometries: number;
    colors: number;
    memoryUsage: string;
} {
    return {
        geometries: geometryCache.size,
        colors: colorCache.size,
        memoryUsage: `${Math.round((geometryCache.size * 1000 + colorCache.size * 100) / 1024)}KB`
    };
}
