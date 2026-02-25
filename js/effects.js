// ============================================
// MULTIVERSE DESTROYER - Visual Effects System
// Anime-style particles and screen effects
// ============================================

import * as THREE from 'three';

export class EffectsManager {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.slashEffects = [];
        this.maxParticles = 200;
    }

    setParticleLevel(level) {
        const limits = { high: 200, medium: 100, low: 50, off: 0 };
        this.maxParticles = limits[level] || 100;
    }

    update(dt) {
        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.particles.splice(i, 1);
                continue;
            }

            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.vy += p.gravity * dt;

            const alpha = p.life / p.maxLife;
            p.mesh.material.opacity = alpha;
            const scale = p.startScale * (0.5 + alpha * 0.5);
            p.mesh.scale.set(scale, scale, scale);
        }

        // Update slash effects
        for (let i = this.slashEffects.length - 1; i >= 0; i--) {
            const s = this.slashEffects[i];
            s.life -= dt;
            if (s.life <= 0) {
                this.scene.remove(s.mesh);
                this.slashEffects.splice(i, 1);
                continue;
            }
            const alpha = s.life / s.maxLife;
            s.mesh.material.opacity = alpha;
            s.mesh.scale.x = 1 + (1 - alpha) * 0.5;
            s.mesh.scale.y = 1 + (1 - alpha) * 0.3;
        }
    }

    // Anime slash arc effect
    spawnSlashEffect(position, direction, color) {
        if (this.particles.length >= this.maxParticles) return;

        const geo = new THREE.RingGeometry(0.3, 1.2, 8, 1, 0, Math.PI);
        const mat = new THREE.MeshBasicMaterial({
            color: color || 0xffffff,
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.position.y += 1.0;
        mesh.rotation.y = direction;
        mesh.rotation.x = (Math.random() - 0.5) * 0.5;
        this.scene.add(mesh);

        this.slashEffects.push({
            mesh,
            life: 0.3,
            maxLife: 0.3
        });
    }

    // Impact burst
    spawnImpact(position, color, count) {
        const num = Math.min(count || 8, this.maxParticles - this.particles.length);
        const geo = new THREE.SphereGeometry(0.08, 4, 4);

        for (let i = 0; i < num; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: color || 0xff4444,
                transparent: true,
                opacity: 1,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 0.5 + Math.random();
            this.scene.add(mesh);

            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 4;
            this.particles.push({
                mesh,
                vx: Math.cos(angle) * speed,
                vy: 1 + Math.random() * 3,
                vz: Math.sin(angle) * speed,
                gravity: -8,
                life: 0.4 + Math.random() * 0.3,
                maxLife: 0.7,
                startScale: 0.5 + Math.random() * 0.5
            });
        }
    }

    // Floating damage sparkles
    spawnDamageSparkles(position, isCrit) {
        const num = Math.min(isCrit ? 12 : 5, this.maxParticles - this.particles.length);
        const geo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
        const color = isCrit ? 0xffea00 : 0xff2d55;

        for (let i = 0; i < num; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: color,
                transparent: true,
                opacity: 1,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 0.5 + Math.random() * 1.5;
            mesh.position.x += (Math.random() - 0.5) * 0.5;
            mesh.position.z += (Math.random() - 0.5) * 0.5;
            this.scene.add(mesh);

            this.particles.push({
                mesh,
                vx: (Math.random() - 0.5) * 2,
                vy: 2 + Math.random() * 2,
                vz: (Math.random() - 0.5) * 2,
                gravity: -3,
                life: 0.5 + Math.random() * 0.5,
                maxLife: 1,
                startScale: 1 + Math.random()
            });
        }
    }

    // Heal effect
    spawnHealEffect(position) {
        const num = Math.min(10, this.maxParticles - this.particles.length);
        const geo = new THREE.SphereGeometry(0.06, 4, 4);

        for (let i = 0; i < num; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: 0x00e676,
                transparent: true,
                opacity: 1,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.x += (Math.random() - 0.5) * 1;
            mesh.position.z += (Math.random() - 0.5) * 1;
            this.scene.add(mesh);

            this.particles.push({
                mesh,
                vx: (Math.random() - 0.5) * 0.5,
                vy: 1 + Math.random() * 2,
                vz: (Math.random() - 0.5) * 0.5,
                gravity: 0,
                life: 0.8 + Math.random() * 0.4,
                maxLife: 1.2,
                startScale: 0.8 + Math.random() * 0.4
            });
        }
    }

    // Level up burst
    spawnLevelUpEffect(position) {
        const num = Math.min(20, this.maxParticles - this.particles.length);
        const geo = new THREE.SphereGeometry(0.1, 6, 6);
        const colors = [0xffea00, 0xffffff, 0x00e5ff];

        for (let i = 0; i < num; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: colors[i % colors.length],
                transparent: true,
                opacity: 1,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            this.scene.add(mesh);

            const angle = (i / num) * Math.PI * 2;
            const speed = 3 + Math.random() * 2;
            this.particles.push({
                mesh,
                vx: Math.cos(angle) * speed,
                vy: 3 + Math.random() * 3,
                vz: Math.sin(angle) * speed,
                gravity: -4,
                life: 0.8 + Math.random() * 0.5,
                maxLife: 1.3,
                startScale: 1
            });
        }
    }

    // Chest open sparkle
    spawnChestSparkle(position) {
        const num = Math.min(8, this.maxParticles - this.particles.length);
        const geo = new THREE.BoxGeometry(0.06, 0.06, 0.06);

        for (let i = 0; i < num; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: 0xffd700,
                transparent: true,
                opacity: 1,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.copy(position);
            mesh.position.y += 0.8;
            this.scene.add(mesh);

            this.particles.push({
                mesh,
                vx: (Math.random() - 0.5) * 3,
                vy: 2 + Math.random() * 2,
                vz: (Math.random() - 0.5) * 3,
                gravity: -2,
                life: 0.6 + Math.random() * 0.4,
                maxLife: 1,
                startScale: 1
            });
        }
    }

    // Death explosion
    spawnDeathEffect(position, color) {
        this.spawnImpact(position, color || 0x880000, 15);
    }

    // Boss death - big explosion
    spawnBossDeathEffect(position) {
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                const offset = new THREE.Vector3(
                    (Math.random() - 0.5) * 2,
                    Math.random(),
                    (Math.random() - 0.5) * 2
                );
                this.spawnImpact(position.clone().add(offset), 0xff4400, 12);
            }, i * 200);
        }
    }

    cleanup() {
        for (const p of this.particles) {
            this.scene.remove(p.mesh);
        }
        for (const s of this.slashEffects) {
            this.scene.remove(s.mesh);
        }
        this.particles = [];
        this.slashEffects = [];
    }
}
