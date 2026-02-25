// ============================================
// MULTIVERSE DESTROYER - Enemy System
// Enemy types, AI, and spawning
// ============================================

import * as THREE from 'three';

const ENEMY_TYPES = {
    slime: {
        name: 'Slime',
        color: 0x44cc44,
        hp: 20,
        damage: 5,
        speed: 1.5,
        xp: 10,
        size: 0.6,
        attackRange: 1.8,
        detectRange: 10,
        attackCooldown: 1.5,
        type: 'normal'
    },
    skeleton: {
        name: 'Skeleton',
        color: 0xccccaa,
        hp: 35,
        damage: 8,
        speed: 2.0,
        xp: 20,
        size: 0.8,
        attackRange: 2.2,
        detectRange: 14,
        attackCooldown: 1.2,
        type: 'normal'
    },
    ghost: {
        name: 'Ghost',
        color: 0x8888ff,
        hp: 25,
        damage: 12,
        speed: 2.5,
        xp: 25,
        size: 0.7,
        attackRange: 2.0,
        detectRange: 16,
        attackCooldown: 1.0,
        type: 'normal'
    },
    demon: {
        name: 'Demon',
        color: 0xff3333,
        hp: 60,
        damage: 15,
        speed: 2.2,
        xp: 40,
        size: 1.0,
        attackRange: 2.5,
        detectRange: 15,
        attackCooldown: 1.3,
        type: 'large'
    },
    golem: {
        name: 'Golem',
        color: 0x886644,
        hp: 100,
        damage: 20,
        speed: 1.0,
        xp: 50,
        size: 1.3,
        attackRange: 3.0,
        detectRange: 10,
        attackCooldown: 2.0,
        type: 'large'
    },
    wraith: {
        name: 'Wraith',
        color: 0x6622aa,
        hp: 45,
        damage: 18,
        speed: 3.0,
        xp: 35,
        size: 0.9,
        attackRange: 2.2,
        detectRange: 18,
        attackCooldown: 0.8,
        type: 'normal'
    },
    dragon_whelp: {
        name: 'Dragon Whelp',
        color: 0xff8800,
        hp: 80,
        damage: 22,
        speed: 2.5,
        xp: 60,
        size: 1.2,
        attackRange: 3.0,
        detectRange: 16,
        attackCooldown: 1.5,
        type: 'large'
    },
    void_walker: {
        name: 'Void Walker',
        color: 0x330066,
        hp: 70,
        damage: 25,
        speed: 2.8,
        xp: 55,
        size: 1.1,
        attackRange: 2.5,
        detectRange: 20,
        attackCooldown: 1.0,
        type: 'normal'
    }
};

const BOSS_TYPES = {
    slime_king: {
        name: 'Slime King',
        color: 0x22ff22,
        hp: 300,
        damage: 15,
        speed: 1.5,
        xp: 200,
        size: 2.5,
        attackRange: 4.0,
        detectRange: 25,
        attackCooldown: 2.0,
        type: 'boss'
    },
    skeleton_lord: {
        name: 'Skeleton Lord',
        color: 0xffffcc,
        hp: 500,
        damage: 25,
        speed: 2.0,
        xp: 400,
        size: 2.2,
        attackRange: 3.5,
        detectRange: 25,
        attackCooldown: 1.5,
        type: 'boss'
    },
    frost_titan: {
        name: 'Frost Titan',
        color: 0x66aaff,
        hp: 700,
        damage: 30,
        speed: 1.2,
        xp: 600,
        size: 3.0,
        attackRange: 5.0,
        detectRange: 25,
        attackCooldown: 2.5,
        type: 'boss'
    },
    shadow_dragon: {
        name: 'Shadow Dragon',
        color: 0x440066,
        hp: 1000,
        damage: 40,
        speed: 2.5,
        xp: 1000,
        size: 3.5,
        attackRange: 5.0,
        detectRange: 30,
        attackCooldown: 1.8,
        type: 'boss'
    },
    void_emperor: {
        name: 'Void Emperor',
        color: 0x110033,
        hp: 2000,
        damage: 50,
        speed: 2.0,
        xp: 2000,
        size: 4.0,
        attackRange: 6.0,
        detectRange: 35,
        attackCooldown: 1.5,
        type: 'boss'
    }
};

function getEnemyTypeForFloor(floor) {
    const types = Object.keys(ENEMY_TYPES);
    const maxIdx = Math.min(types.length, Math.floor(floor / 8) + 2);
    return types[Math.floor(Math.random() * maxIdx)];
}

function getBossForFloor(floor) {
    const bossIdx = Math.floor(floor / 10) - 1;
    const bossKeys = Object.keys(BOSS_TYPES);
    const key = bossKeys[Math.min(bossIdx, bossKeys.length - 1)];
    return BOSS_TYPES[key];
}

function scaleStats(base, floor) {
    const mult = 1 + (floor - 1) * 0.08;
    return {
        ...base,
        hp: Math.floor(base.hp * mult),
        damage: Math.floor(base.damage * mult),
        xp: Math.floor(base.xp * mult),
        speed: base.speed * (1 + floor * 0.005)
    };
}

export function createEnemyMesh(template) {
    const group = new THREE.Group();

    const bodySize = template.size;
    const bodyColor = template.color;

    if (template.type === 'boss') {
        // Boss: large menacing body
        const bodyGeo = new THREE.SphereGeometry(bodySize * 0.6, 8, 8);
        const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = bodySize * 0.6;
        body.castShadow = true;
        group.add(body);

        // Horns
        const hornGeo = new THREE.ConeGeometry(0.15, 0.8, 5);
        const hornMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
        const horn1 = new THREE.Mesh(hornGeo, hornMat);
        horn1.position.set(-0.4, bodySize * 1.1, -0.1);
        horn1.rotation.z = -0.3;
        group.add(horn1);
        const horn2 = new THREE.Mesh(hornGeo, hornMat);
        horn2.position.set(0.4, bodySize * 1.1, -0.1);
        horn2.rotation.z = 0.3;
        group.add(horn2);

        // Eyes
        const eyeGeo = new THREE.SphereGeometry(0.12, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
        eye1.position.set(-0.3, bodySize * 0.8, bodySize * 0.5);
        group.add(eye1);
        const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
        eye2.position.set(0.3, bodySize * 0.8, bodySize * 0.5);
        group.add(eye2);

        // Glow
        const glow = new THREE.PointLight(bodyColor, 1, 8);
        glow.position.set(0, bodySize, 0);
        group.add(glow);
    } else {
        // Regular enemies
        const bodyGeo = new THREE.CapsuleGeometry(bodySize * 0.35, bodySize * 0.5, 4, 8);
        const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = bodySize * 0.7;
        body.castShadow = true;
        group.add(body);

        // Eyes
        const eyeGeo = new THREE.SphereGeometry(0.06, 6, 6);
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3333 });
        const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
        eye1.position.set(-0.15, bodySize * 0.85, bodySize * 0.3);
        group.add(eye1);
        const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
        eye2.position.set(0.15, bodySize * 0.85, bodySize * 0.3);
        group.add(eye2);
    }

    return group;
}

export const AI_STATE = {
    IDLE: 'idle',
    PATROL: 'patrol',
    CHASE: 'chase',
    ATTACK: 'attack',
    HURT: 'hurt',
    DEAD: 'dead'
};

export class Enemy {
    constructor(template, x, z, floor) {
        const stats = scaleStats(template, floor);
        this.name = stats.name;
        this.type = stats.type;
        this.maxHp = stats.hp;
        this.hp = stats.hp;
        this.damage = stats.damage;
        this.speed = stats.speed;
        this.xp = stats.xp;
        this.size = stats.size;
        this.attackRange = stats.attackRange;
        this.detectRange = stats.detectRange;
        this.attackCooldown = stats.attackCooldown;

        this.mesh = createEnemyMesh(stats);
        this.mesh.position.set(x, 0, z);
        this.mesh.userData.enemy = this;

        this.state = AI_STATE.IDLE;
        this.attackTimer = 0;
        this.hurtTimer = 0;
        this.patrolTarget = null;
        this.patrolTimer = 0;
        this.homeX = x;
        this.homeZ = z;
        this.dead = false;
        this.deathTimer = 0;
    }

    update(dt, playerPos, isWalkableFn) {
        if (this.dead) {
            this.deathTimer += dt;
            const scale = Math.max(0, 1 - this.deathTimer * 2);
            this.mesh.scale.set(scale, scale, scale);
            this.mesh.position.y = -this.deathTimer * 2;
            return;
        }

        if (this.hurtTimer > 0) {
            this.hurtTimer -= dt;
            // Flash effect
            this.mesh.children.forEach(c => {
                if (c.material && c.material.emissive) {
                    c.material.emissive.setHex(this.hurtTimer > 0 ? 0xff0000 : 0x000000);
                }
            });
            return;
        }

        this.attackTimer -= dt;

        const dx = playerPos.x - this.mesh.position.x;
        const dz = playerPos.z - this.mesh.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < this.attackRange && this.attackTimer <= 0) {
            this.state = AI_STATE.ATTACK;
        } else if (dist < this.detectRange) {
            this.state = AI_STATE.CHASE;
        } else {
            this.state = AI_STATE.PATROL;
        }

        switch (this.state) {
            case AI_STATE.CHASE: {
                const angle = Math.atan2(dx, dz);
                this.mesh.rotation.y = angle;
                const moveX = Math.sin(angle) * this.speed * dt;
                const moveZ = Math.cos(angle) * this.speed * dt;
                const newX = this.mesh.position.x + moveX;
                const newZ = this.mesh.position.z + moveZ;
                if (isWalkableFn(newX, newZ)) {
                    this.mesh.position.x = newX;
                    this.mesh.position.z = newZ;
                }
                // Bob animation
                this.mesh.position.y = Math.sin(Date.now() * 0.005) * 0.1;
                break;
            }
            case AI_STATE.PATROL: {
                this.patrolTimer -= dt;
                if (this.patrolTimer <= 0 || !this.patrolTarget) {
                    this.patrolTarget = {
                        x: this.homeX + (Math.random() - 0.5) * 8,
                        z: this.homeZ + (Math.random() - 0.5) * 8
                    };
                    this.patrolTimer = 3 + Math.random() * 4;
                }
                const pdx = this.patrolTarget.x - this.mesh.position.x;
                const pdz = this.patrolTarget.z - this.mesh.position.z;
                const pDist = Math.sqrt(pdx * pdx + pdz * pdz);
                if (pDist > 0.5) {
                    const angle = Math.atan2(pdx, pdz);
                    this.mesh.rotation.y = angle;
                    const moveX = Math.sin(angle) * this.speed * 0.3 * dt;
                    const moveZ = Math.cos(angle) * this.speed * 0.3 * dt;
                    const newX = this.mesh.position.x + moveX;
                    const newZ = this.mesh.position.z + moveZ;
                    if (isWalkableFn(newX, newZ)) {
                        this.mesh.position.x = newX;
                        this.mesh.position.z = newZ;
                    }
                }
                this.mesh.position.y = Math.sin(Date.now() * 0.003) * 0.05;
                break;
            }
            case AI_STATE.ATTACK: {
                const angle = Math.atan2(dx, dz);
                this.mesh.rotation.y = angle;
                break;
            }
        }
    }

    tryAttack() {
        if (this.attackTimer <= 0 && !this.dead && this.state === AI_STATE.ATTACK) {
            this.attackTimer = this.attackCooldown;
            return this.damage;
        }
        return 0;
    }

    takeDamage(amount) {
        if (this.dead) return false;
        this.hp -= amount;
        this.hurtTimer = 0.15;

        if (this.hp <= 0) {
            this.hp = 0;
            this.dead = true;
            this.state = AI_STATE.DEAD;
            return true; // died
        }
        return false;
    }

    isRemovable() {
        return this.dead && this.deathTimer > 1.5;
    }
}

export function spawnEnemies(dungeonData, floor, scene) {
    const enemies = [];

    for (const spawn of dungeonData.enemySpawns) {
        const typeKey = getEnemyTypeForFloor(floor);
        const template = ENEMY_TYPES[typeKey];
        const enemy = new Enemy(
            template,
            spawn.x * 4, // TILE_SIZE
            spawn.y * 4,
            floor
        );
        enemies.push(enemy);
        scene.add(enemy.mesh);
    }

    // Boss
    if (dungeonData.isBossFloor) {
        const bossTemplate = getBossForFloor(floor);
        // Find boss spawn point
        for (let y = 0; y < dungeonData.gridSize; y++) {
            for (let x = 0; x < dungeonData.gridSize; x++) {
                if (dungeonData.grid[y][x] === 8) { // BOSS_SPAWN
                    const boss = new Enemy(bossTemplate, x * 4, y * 4, floor);
                    enemies.push(boss);
                    scene.add(boss.mesh);
                }
            }
        }
    }

    return enemies;
}
