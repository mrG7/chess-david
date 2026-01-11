/**
 * SoundManager: Generates 8-bit "Minecraft-style" sound effects using Web Audio API.
 * No external assets required. Includes comprehensive error handling and resource management.
 */

import { GAME_CONFIG } from './constants';

type OscillatorType = 'square' | 'sine' | 'sawtooth' | 'triangle';

interface SoundConfig {
    frequency: number;
    type: OscillatorType;
    duration: number;
    volume: number;
}

class SoundManager {
    private audioCtx: AudioContext | null = null;
    private isMuted: boolean = false;
    private isInitialized: boolean = false;
    private pendingSounds: SoundConfig[] = [];
    private activeNodes: Set<AudioNode> = new Set();
    private timeouts: Set<NodeJS.Timeout> = new Set();

    constructor() {
        this.bindMethods();
    }

    private bindMethods(): void {
        this.handleUserInteraction = this.handleUserInteraction.bind(this);
        this.resumeContext = this.resumeContext.bind(this);
    }

    /**
     * Safely gets or creates the audio context
     */
    private getContext(): AudioContext | null {
        if (typeof window === 'undefined') return null;

        try {
            if (!this.audioCtx) {
                // Handle both standard and webkit-prefixed AudioContext for browser compatibility
                const AudioContextClass = window.AudioContext ||
                    (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

                if (!AudioContextClass) {
                    console.warn('Web Audio API not supported in this browser');
                    return null;
                }

                this.audioCtx = new AudioContextClass();

                // Set up context state change handling
                if (this.audioCtx.state === 'suspended') {
                    this.setupUserInteractionHandler();
                }
            }

            return this.audioCtx;
        } catch (error) {
            console.error('Failed to create audio context:', error);
            return null;
        }
    }

    /**
     * Sets up user interaction handler for suspended audio contexts
     */
    private setupUserInteractionHandler(): void {
        if (typeof window === 'undefined') return;

        const events = ['click', 'touchstart', 'keydown', 'scroll'];
        const handler = () => {
            this.resumeContext();
            events.forEach(event => {
                window.removeEventListener(event, handler, { capture: true });
            });
        };

        events.forEach(event => {
            window.addEventListener(event, handler, {
                capture: true,
                once: true,
                passive: true
            });
        });
    }

    /**
     * Resumes suspended audio context
     */
    private async resumeContext(): Promise<void> {
        if (!this.audioCtx || this.audioCtx.state === 'running') return;

        try {
            await this.audioCtx.resume();
            console.log('Audio context resumed');

            // Play any pending sounds
            this.pendingSounds.forEach(sound => this.playTone(sound.frequency, sound.type, sound.duration, sound.volume));
            this.pendingSounds = [];

        } catch (error) {
            console.error('Failed to resume audio context:', error);
        }
    }

    /**
     * Safely disposes of audio nodes and clears timeouts
     */
    private cleanup(): void {
        // Clear timeouts
        this.timeouts.forEach(timeout => clearTimeout(timeout));
        this.timeouts.clear();

        // Disconnect and clean up audio nodes
        this.activeNodes.forEach(node => {
            try {
                if ('disconnect' in node) {
                    node.disconnect();
                }
            } catch {
                // Ignore disconnection errors
            }
        });
        this.activeNodes.clear();
    }

    /**
     * Plays a tone with comprehensive error handling
     */
    private playTone(
        freq: number,
        type: OscillatorType,
        duration: number,
        volume: number = GAME_CONFIG.AUDIO.VOLUME.MOVE
    ): void {
        const ctx = this.getContext();
        if (!ctx || this.isMuted) return;

        // If context is suspended, queue the sound
        if (ctx.state === 'suspended') {
            this.pendingSounds.push({ frequency: freq, type, duration, volume });
            return;
        }

        try {
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            // Track nodes for cleanup
            this.activeNodes.add(oscillator);
            this.activeNodes.add(gainNode);

            oscillator.type = type;
            oscillator.frequency.setValueAtTime(freq, ctx.currentTime);

            gainNode.gain.setValueAtTime(volume, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + duration);

            // Clean up after sound finishes
            const timeout = setTimeout(() => {
                this.activeNodes.delete(oscillator);
                this.activeNodes.delete(gainNode);
                this.timeouts.delete(timeout);
            }, (duration + 0.1) * 1000);

            this.timeouts.add(timeout);

        } catch (error) {
            console.error('Error playing tone:', error);
        }
    }

    /**
     * Plays noise with error handling
     */
    private playNoise(duration: number, volume: number = GAME_CONFIG.AUDIO.VOLUME.CAPTURE): void {
        const ctx = this.getContext();
        if (!ctx || this.isMuted) return;

        if (ctx.state === 'suspended') {
            // Can't generate noise when suspended, skip
            return;
        }

        try {
            const bufferSize = Math.floor(ctx.sampleRate * duration);
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);

            // Generate white noise
            for (let i = 0; i < bufferSize; i++) {
                data[i] = (Math.random() * 2 - 1) * 0.5;
            }

            const noise = ctx.createBufferSource();
            const gainNode = ctx.createGain();

            this.activeNodes.add(noise);
            this.activeNodes.add(gainNode);

            noise.buffer = buffer;
            gainNode.gain.setValueAtTime(volume, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

            noise.connect(gainNode);
            gainNode.connect(ctx.destination);
            noise.start(ctx.currentTime);

            // Clean up after sound finishes
            const timeout = setTimeout(() => {
                this.activeNodes.delete(noise);
                this.activeNodes.delete(gainNode);
                this.timeouts.delete(timeout);
            }, (duration + 0.1) * 1000);

            this.timeouts.add(timeout);

        } catch (error) {
            console.error('Error playing noise:', error);
        }
    }

    /**
     * Handles user interaction to initialize audio
     */
    private handleUserInteraction(): void {
        if (!this.isInitialized) {
            this.resumeContext();
            this.isInitialized = true;
        }
    }

    // ============================================================================
    // Public API
    // ============================================================================

    public playMove(): void {
        if (!GAME_CONFIG.AUDIO.ENABLED) return;
        this.playTone(300, 'square', 0.1, GAME_CONFIG.AUDIO.VOLUME.MOVE);
    }

    public playCapture(): void {
        if (!GAME_CONFIG.AUDIO.ENABLED) return;
        this.playNoise(0.15, GAME_CONFIG.AUDIO.VOLUME.CAPTURE);
        setTimeout(() => this.playTone(100, 'sawtooth', 0.1, GAME_CONFIG.AUDIO.VOLUME.CAPTURE), 50);
    }

    public playCheck(): void {
        if (!GAME_CONFIG.AUDIO.ENABLED) return;
        this.playTone(800, 'sine', 0.1, GAME_CONFIG.AUDIO.VOLUME.CHECK);
        const timeout = setTimeout(() => this.playTone(600, 'sine', 0.2, GAME_CONFIG.AUDIO.VOLUME.CHECK), 100);
        this.timeouts.add(timeout);
    }

    public playCastle(): void {
        if (!GAME_CONFIG.AUDIO.ENABLED) return;
        this.playTone(200, 'square', 0.1, GAME_CONFIG.AUDIO.VOLUME.CASTLE);
        const timeout = setTimeout(() => this.playTone(250, 'square', 0.1, GAME_CONFIG.AUDIO.VOLUME.CASTLE), 150);
        this.timeouts.add(timeout);
    }

    public playPromote(): void {
        if (!GAME_CONFIG.AUDIO.ENABLED) return;
        this.playTone(400, 'square', 0.1, GAME_CONFIG.AUDIO.VOLUME.PROMOTE);
        const timeouts = [
            setTimeout(() => this.playTone(500, 'square', 0.1, GAME_CONFIG.AUDIO.VOLUME.PROMOTE), 100),
            setTimeout(() => this.playTone(600, 'square', 0.2, GAME_CONFIG.AUDIO.VOLUME.PROMOTE), 200)
        ];
        timeouts.forEach(timeout => this.timeouts.add(timeout));
    }

    public toggleMute(): boolean {
        this.isMuted = !this.isMuted;
        return this.isMuted;
    }

    public isAudioEnabled(): boolean {
        return GAME_CONFIG.AUDIO.ENABLED && !this.isMuted;
    }

    public getAudioContextState(): AudioContextState | null {
        return this.audioCtx?.state ?? null;
    }

    /**
     * Cleanup method for proper resource disposal
     */
    public dispose(): void {
        this.cleanup();
        if (this.audioCtx) {
            try {
                this.audioCtx.close();
            } catch (error) {
                console.warn('Error closing audio context:', error);
            }
            this.audioCtx = null;
        }
        this.isInitialized = false;
        this.pendingSounds = [];
    }
}

// Export singleton instance
export const soundManager = new SoundManager();

// Cleanup on page unload
if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => {
        soundManager.dispose();
    });
}
