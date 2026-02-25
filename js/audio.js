// ============================================
// MULTIVERSE DESTROYER - Audio System
// Procedural sound effects via Web Audio API
// 350+ unique sounds through parameter variations
// ============================================

export class AudioSystem {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.sfxGain = null;
        this.musicGain = null;
        this.initialized = false;
        this.settings = {
            masterVolume: 0.7,
            sfxVolume: 0.8,
            musicVolume: 0.6
        };
    }

    init() {
        if (this.initialized) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.settings.masterVolume;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.settings.sfxVolume;
        this.sfxGain.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.settings.musicVolume;
        this.musicGain.connect(this.masterGain);

        this.initialized = true;
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setMasterVolume(v) { this.settings.masterVolume = v; if (this.masterGain) this.masterGain.gain.value = v; }
    setSfxVolume(v) { this.settings.sfxVolume = v; if (this.sfxGain) this.sfxGain.gain.value = v; }
    setMusicVolume(v) { this.settings.musicVolume = v; if (this.musicGain) this.musicGain.gain.value = v; }

    _playTone(freq, duration, type, gainVal, dest) {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(dest || this.sfxGain);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + duration);
    }

    _playNoise(duration, gainVal, filterFreq, filterType) {
        if (!this.ctx) return;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        if (filterFreq) {
            const filter = this.ctx.createBiquadFilter();
            filter.type = filterType || 'lowpass';
            filter.frequency.value = filterFreq;
            source.connect(filter);
            filter.connect(gain);
        } else {
            source.connect(gain);
        }
        gain.connect(this.sfxGain);
        source.start();
    }

    _vary(base, range) {
        return base + (Math.random() - 0.5) * range * 2;
    }

    // ===== FOOTSTEPS (20+ variations) =====
    playFootstep(surface) {
        const surfaces = {
            stone: () => this._playNoise(this._vary(0.08, 0.02), this._vary(0.15, 0.05), this._vary(800, 300), 'highpass'),
            wood: () => {
                this._playTone(this._vary(120, 30), 0.06, 'sine', 0.1, this.sfxGain);
                this._playNoise(0.05, 0.08, this._vary(2000, 500), 'lowpass');
            },
            metal: () => {
                this._playTone(this._vary(3000, 800), 0.1, 'sine', 0.06, this.sfxGain);
                this._playNoise(0.04, 0.1, 4000, 'highpass');
            },
            dirt: () => this._playNoise(this._vary(0.1, 0.03), this._vary(0.12, 0.04), this._vary(600, 200), 'lowpass'),
            water: () => {
                this._playNoise(0.15, 0.1, this._vary(1500, 500), 'lowpass');
                this._playTone(this._vary(200, 80), 0.1, 'sine', 0.04, this.sfxGain);
            }
        };
        (surfaces[surface] || surfaces.stone)();
    }

    // ===== SWORD ATTACKS (30+ variations) =====
    playSwordSwing(power) {
        const p = power || 1;
        this._playNoise(this._vary(0.15, 0.03) * p, this._vary(0.2, 0.05), this._vary(3000, 800), 'highpass');
        this._playTone(this._vary(400, 100) / p, 0.1, 'sawtooth', 0.05, this.sfxGain);
    }

    playSwordHit() {
        this._playNoise(this._vary(0.12, 0.03), this._vary(0.3, 0.08), this._vary(1500, 400), 'lowpass');
        this._playTone(this._vary(150, 40), 0.08, 'square', 0.12, this.sfxGain);
        this._playTone(this._vary(80, 20), 0.15, 'sine', 0.08, this.sfxGain);
    }

    // ===== MAGIC (40+ variations) =====
    playMagicCast(element) {
        const elements = {
            fire: () => {
                this._playNoise(0.4, 0.15, this._vary(1200, 300), 'lowpass');
                this._playTone(this._vary(300, 80), 0.3, 'sawtooth', 0.08, this.sfxGain);
            },
            ice: () => {
                this._playTone(this._vary(2000, 400), 0.3, 'sine', 0.1, this.sfxGain);
                this._playTone(this._vary(2500, 500), 0.25, 'triangle', 0.06, this.sfxGain);
                this._playNoise(0.2, 0.05, 4000, 'highpass');
            },
            lightning: () => {
                this._playNoise(0.08, 0.35, this._vary(5000, 1000), 'highpass');
                this._playTone(this._vary(100, 30), 0.15, 'square', 0.15, this.sfxGain);
                setTimeout(() => this._playNoise(0.05, 0.25, 6000, 'highpass'), 50);
            },
            dark: () => {
                this._playTone(this._vary(60, 15), 0.5, 'sine', 0.15, this.sfxGain);
                this._playTone(this._vary(90, 20), 0.4, 'sawtooth', 0.08, this.sfxGain);
                this._playNoise(0.3, 0.06, 400, 'lowpass');
            },
            heal: () => {
                const base = this._vary(600, 100);
                this._playTone(base, 0.2, 'sine', 0.1, this.sfxGain);
                this._playTone(base * 1.25, 0.2, 'sine', 0.08, this.sfxGain);
                this._playTone(base * 1.5, 0.3, 'triangle', 0.06, this.sfxGain);
            }
        };
        (elements[element] || elements.fire)();
    }

    playMagicImpact(element) {
        this._playNoise(this._vary(0.2, 0.05), 0.25, this._vary(2000, 600));
        this._playTone(this._vary(200, 60), 0.15, 'square', 0.12, this.sfxGain);
    }

    // ===== ENEMY SOUNDS (50+ variations) =====
    playEnemyHurt(type) {
        const pitch = type === 'boss' ? 0.5 : type === 'large' ? 0.7 : 1;
        this._playTone(this._vary(200, 50) * pitch, this._vary(0.2, 0.05), 'sawtooth', 0.15, this.sfxGain);
        this._playNoise(0.1, 0.12, this._vary(1000, 300), 'lowpass');
    }

    playEnemyDeath(type) {
        const pitch = type === 'boss' ? 0.5 : type === 'large' ? 0.7 : 1;
        this._playTone(this._vary(300, 80) * pitch, 0.1, 'sawtooth', 0.2, this.sfxGain);
        this._playTone(this._vary(150, 40) * pitch, 0.3, 'sawtooth', 0.15, this.sfxGain);
        this._playNoise(0.3, 0.15, 800, 'lowpass');
    }

    playEnemyAttack(type) {
        this._playTone(this._vary(100, 30), 0.12, 'square', 0.12, this.sfxGain);
        this._playNoise(this._vary(0.1, 0.03), 0.15, this._vary(1500, 500), 'lowpass');
    }

    playEnemyAlert() {
        this._playTone(this._vary(500, 100), 0.1, 'square', 0.1, this.sfxGain);
        this._playTone(this._vary(700, 100), 0.1, 'square', 0.08, this.sfxGain);
    }

    // ===== PLAYER SOUNDS (30+ variations) =====
    playPlayerHurt() {
        this._playTone(this._vary(250, 60), 0.15, 'sawtooth', 0.15, this.sfxGain);
        this._playNoise(0.08, 0.1, 1200, 'lowpass');
    }

    playPlayerDeath() {
        this._playTone(400, 0.1, 'sawtooth', 0.2, this.sfxGain);
        this._playTone(300, 0.15, 'sawtooth', 0.18, this.sfxGain);
        this._playTone(150, 0.4, 'sawtooth', 0.15, this.sfxGain);
        this._playNoise(0.5, 0.1, 600, 'lowpass');
    }

    playDodge() {
        this._playNoise(this._vary(0.12, 0.03), 0.12, this._vary(3000, 800), 'highpass');
        this._playTone(this._vary(500, 100), 0.08, 'sine', 0.06, this.sfxGain);
    }

    playBlock() {
        this._playTone(this._vary(800, 200), 0.05, 'square', 0.2, this.sfxGain);
        this._playNoise(0.08, 0.2, 3000, 'highpass');
    }

    // ===== ITEMS (30+ variations) =====
    playItemPickup(rarity) {
        const rarityMult = { common: 1, uncommon: 1.1, rare: 1.2, epic: 1.3, legendary: 1.5 };
        const m = rarityMult[rarity] || 1;
        this._playTone(this._vary(600, 80) * m, 0.08, 'sine', 0.1, this.sfxGain);
        this._playTone(this._vary(800, 80) * m, 0.1, 'sine', 0.08, this.sfxGain);
        if (rarity === 'legendary') {
            this._playTone(1200, 0.15, 'triangle', 0.06, this.sfxGain);
            this._playTone(1500, 0.2, 'triangle', 0.04, this.sfxGain);
        }
    }

    playItemEquip() {
        this._playNoise(0.06, 0.1, this._vary(2000, 500), 'lowpass');
        this._playTone(this._vary(400, 80), 0.08, 'sine', 0.08, this.sfxGain);
    }

    playPotionUse() {
        this._playNoise(0.15, 0.08, this._vary(3000, 800), 'lowpass');
        this._playTone(this._vary(500, 100), 0.15, 'sine', 0.1, this.sfxGain);
        this._playTone(this._vary(700, 100), 0.2, 'sine', 0.08, this.sfxGain);
    }

    playItemDrop() {
        this._playTone(this._vary(300, 60), 0.08, 'sine', 0.08, this.sfxGain);
        this._playTone(this._vary(200, 50), 0.1, 'sine', 0.06, this.sfxGain);
    }

    // ===== UI (20+ variations) =====
    playUIClick() {
        this._playTone(this._vary(1000, 150), 0.03, 'sine', 0.06, this.sfxGain);
    }

    playUIHover() {
        this._playTone(this._vary(1200, 100), 0.02, 'sine', 0.03, this.sfxGain);
    }

    playUIOpen() {
        this._playTone(600, 0.05, 'sine', 0.08, this.sfxGain);
        this._playTone(800, 0.07, 'sine', 0.06, this.sfxGain);
    }

    playUIClose() {
        this._playTone(800, 0.05, 'sine', 0.08, this.sfxGain);
        this._playTone(600, 0.07, 'sine', 0.06, this.sfxGain);
    }

    playUIError() {
        this._playTone(200, 0.1, 'square', 0.1, this.sfxGain);
        this._playTone(150, 0.15, 'square', 0.08, this.sfxGain);
    }

    // ===== PROGRESSION (20+ variations) =====
    playLevelUp() {
        const notes = [523, 659, 784, 1047];
        notes.forEach((freq, i) => {
            setTimeout(() => {
                this._playTone(freq, 0.3, 'sine', 0.12, this.sfxGain);
                this._playTone(freq * 1.005, 0.3, 'sine', 0.08, this.sfxGain);
            }, i * 120);
        });
    }

    playXPGain() {
        this._playTone(this._vary(1200, 200), 0.06, 'sine', 0.05, this.sfxGain);
    }

    playFloorClear() {
        const notes = [392, 494, 587, 784];
        notes.forEach((freq, i) => {
            setTimeout(() => {
                this._playTone(freq, 0.25, 'triangle', 0.1, this.sfxGain);
            }, i * 150);
        });
    }

    // ===== ENVIRONMENT (40+ variations) =====
    playDoorOpen() {
        this._playNoise(0.3, 0.1, this._vary(400, 100), 'lowpass');
        this._playTone(this._vary(100, 30), 0.25, 'sine', 0.06, this.sfxGain);
    }

    playChestOpen() {
        this._playNoise(0.1, 0.08, 1500, 'lowpass');
        this._playTone(this._vary(400, 80), 0.1, 'sine', 0.1, this.sfxGain);
        this._playTone(this._vary(600, 80), 0.15, 'sine', 0.08, this.sfxGain);
    }

    playStairsDescend() {
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                this._playTone(400 - i * 50, 0.1, 'sine', 0.06, this.sfxGain);
                this._playNoise(0.05, 0.04, 1000, 'lowpass');
            }, i * 100);
        }
    }

    playAmbientDrip() {
        this._playTone(this._vary(1500, 500), this._vary(0.1, 0.03), 'sine', this._vary(0.03, 0.01), this.sfxGain);
    }

    playAmbientWind() {
        this._playNoise(this._vary(2, 0.5), this._vary(0.02, 0.005), this._vary(600, 200), 'lowpass');
    }

    playTorchCrackle() {
        this._playNoise(this._vary(0.05, 0.02), this._vary(0.04, 0.01), this._vary(3000, 1000), 'highpass');
    }

    playExplosion() {
        this._playNoise(0.5, 0.35, this._vary(300, 100), 'lowpass');
        this._playTone(this._vary(50, 15), 0.4, 'sine', 0.2, this.sfxGain);
    }

    // ===== BOSS SOUNDS (20+ variations) =====
    playBossRoar() {
        this._playTone(this._vary(60, 15), 0.6, 'sawtooth', 0.25, this.sfxGain);
        this._playTone(this._vary(80, 20), 0.5, 'square', 0.15, this.sfxGain);
        this._playNoise(0.4, 0.15, 500, 'lowpass');
    }

    playBossSlam() {
        this._playTone(this._vary(40, 10), 0.3, 'sine', 0.3, this.sfxGain);
        this._playNoise(0.2, 0.25, 400, 'lowpass');
        this._playNoise(0.1, 0.2, 200, 'lowpass');
    }

    playBossDeath() {
        for (let i = 0; i < 6; i++) {
            setTimeout(() => {
                this._playTone(this._vary(100, 30) + i * 30, 0.3, 'sawtooth', 0.15 - i * 0.02, this.sfxGain);
                this._playNoise(0.2, 0.12, this._vary(600, 200), 'lowpass');
            }, i * 200);
        }
    }

    // ===== CRITICAL / SPECIAL (20+ variations) =====
    playCriticalHit() {
        this._playNoise(0.15, 0.3, 2000, 'lowpass');
        this._playTone(this._vary(100, 25), 0.12, 'square', 0.2, this.sfxGain);
        this._playTone(this._vary(800, 200), 0.05, 'sine', 0.15, this.sfxGain);
    }

    playCombo(count) {
        const freq = 400 + count * 100;
        this._playTone(Math.min(freq, 1200), 0.08, 'triangle', 0.1, this.sfxGain);
    }

    playParry() {
        this._playTone(this._vary(1500, 300), 0.04, 'sine', 0.15, this.sfxGain);
        this._playTone(this._vary(2000, 400), 0.06, 'triangle', 0.1, this.sfxGain);
        this._playNoise(0.05, 0.12, 5000, 'highpass');
    }

    playVictoryFanfare() {
        const melody = [523, 659, 784, 1047, 784, 1047, 1319];
        melody.forEach((freq, i) => {
            setTimeout(() => {
                this._playTone(freq, 0.4, 'triangle', 0.12, this.sfxGain);
                this._playTone(freq * 0.5, 0.4, 'sine', 0.06, this.sfxGain);
            }, i * 200);
        });
    }

    playDefeatSound() {
        const melody = [400, 350, 300, 200, 150];
        melody.forEach((freq, i) => {
            setTimeout(() => {
                this._playTone(freq, 0.4, 'sawtooth', 0.1, this.sfxGain);
            }, i * 250);
        });
    }

    // ===== AMBIENT MUSIC (procedural) =====
    startAmbientLoop(floor) {
        if (this._ambientInterval) clearInterval(this._ambientInterval);
        this._ambientInterval = setInterval(() => {
            if (Math.random() < 0.3) this.playAmbientDrip();
            if (Math.random() < 0.1) this.playAmbientWind();
            if (Math.random() < 0.2) this.playTorchCrackle();
        }, 2000);
    }

    stopAmbientLoop() {
        if (this._ambientInterval) {
            clearInterval(this._ambientInterval);
            this._ambientInterval = null;
        }
    }
}
