// ============================================
// MULTIVERSE DESTROYER - Main Game Module
// Game initialization, loop, and state management
// ============================================

import * as THREE from 'three';
import { AudioSystem } from './audio.js';
import { InputManager } from './controls.js';
import { Player } from './player.js';
import { generateDungeonGrid, buildDungeonMesh, getSpawnPosition, isWalkable, getTileAt, drawMinimap, getThemeForFloor, TILE, TILE_SIZE } from './dungeon.js';
import { spawnEnemies } from './enemies.js';
import { generateItem, generateDrops } from './items.js';
import { EffectsManager } from './effects.js';
import { UIManager } from './ui.js';

class Game {
    constructor() {
        this.state = 'menu'; // menu, loading, playing, paused, gameover, victory
        this.currentFloor = 1;
        this.player = null;
        this.enemies = [];
        this.dungeonData = null;
        this.dungeonMesh = null;
        this.interactTarget = null;

        // Three.js
        this.canvas = document.getElementById('game-canvas');
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.5;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050510);
        this.scene.fog = new THREE.Fog(0x050510, 5, 40);

        this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);

        // Systems
        this.audio = new AudioSystem();
        this.input = new InputManager();
        this.effects = null;
        this.ui = new UIManager(this);
        this.minimapCtx = document.getElementById('minimap').getContext('2d');

        // FPS tracking
        this.frameCount = 0;
        this.fpsTimer = 0;
        this.lastTime = performance.now();

        // Ambient light
        this.ambientLight = new THREE.AmbientLight(0x666688, 1.2);
        this.scene.add(this.ambientLight);

        // Hemisphere light for better fill
        this.hemiLight = new THREE.HemisphereLight(0x8888bb, 0x444466, 0.8);
        this.scene.add(this.hemiLight);

        // Player light (follows player)
        this.playerLight = new THREE.PointLight(0xffeedd, 2.5, 25);
        this.playerLight.castShadow = true;
        this.playerLight.shadow.mapSize.set(512, 512);
        this.scene.add(this.playerLight);

        this._setupResize();
        this.ui.loadSettings();

        // Start render loop
        this._loop();
    }

    _setupResize() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    startNewGame() {
        this.currentFloor = 1;
        this.player = new Player();
        this.player.setupCamera(this.camera);

        // Give starter items
        const starterSword = generateItem(1, 'weapon');
        this.player.addItem(starterSword);
        this.player.equip(starterSword);

        const hpPotion = generateItem(1, 'potion_hp');
        hpPotion.count = 3;
        this.player.addItem(hpPotion);
        this.player.assignQuickSlot(0, hpPotion);

        const mpPotion = generateItem(1, 'potion_mp');
        mpPotion.count = 2;
        this.player.addItem(mpPotion);
        this.player.assignQuickSlot(1, mpPotion);

        this.effects = new EffectsManager(this.scene);
        this.audio.startAmbientLoop(1);

        this._loadFloor(this.currentFloor);
    }

    _loadFloor(floor) {
        this.state = 'loading';
        this.ui.showLoading(floor, 0);

        // Clean up previous floor
        this._cleanupFloor();

        // Simulate loading with progress
        let progress = 0;
        const loadStep = () => {
            progress += 0.2;
            this.ui.showLoading(floor, Math.min(progress, 1));

            if (progress >= 1) {
                this._generateFloor(floor);
                this.state = 'playing';
                this.ui.showHUD();
                this.input.requestPointerLock(this.canvas);
                this.audio.playStairsDescend();
                this.ui.notify(`Floor ${floor}`, 'warning');

                if (this.dungeonData.isBossFloor) {
                    setTimeout(() => {
                        this.ui.notify('BOSS FLOOR!', 'warning');
                        this.audio.playBossRoar();
                    }, 1000);
                }
            } else {
                setTimeout(loadStep, 100);
            }
        };
        setTimeout(loadStep, 100);
    }

    _generateFloor(floor) {
        const theme = getThemeForFloor(floor);

        // Update fog and background based on theme
        this.scene.background = new THREE.Color(theme.ceilColor);
        this.scene.fog = new THREE.Fog(theme.ceilColor, 8, 35 + floor * 0.1);

        // Generate dungeon
        this.dungeonData = generateDungeonGrid(floor);
        this.dungeonMesh = buildDungeonMesh(this.dungeonData, theme);
        this.scene.add(this.dungeonMesh);

        // Spawn player
        const spawn = getSpawnPosition(this.dungeonData);
        this.player.position.set(spawn.x, 1.6, spawn.z);
        this.player.rotation.x = 0;
        this.player.rotation.y = 0;
        this.camera.position.copy(this.player.position);

        // Spawn enemies
        this.enemies = spawnEnemies(this.dungeonData, floor, this.scene);

        this.currentFloor = floor;
        this.currentTheme = theme;
    }

    _cleanupFloor() {
        if (this.dungeonMesh) {
            this.scene.remove(this.dungeonMesh);
            this.dungeonMesh = null;
        }
        for (const enemy of this.enemies) {
            this.scene.remove(enemy.mesh);
        }
        this.enemies = [];
        if (this.effects) {
            this.effects.cleanup();
        }
    }

    resumeGame() {
        this.state = 'playing';
        this.ui.showHUD();
        this.input.requestPointerLock(this.canvas);
    }

    pauseGame() {
        this.state = 'paused';
        this.ui.showScreen('pause-menu');
        this.input.exitPointerLock();
    }

    quitToMenu() {
        this.state = 'menu';
        this._cleanupFloor();
        this.audio.stopAmbientLoop();
        this.ui.showScreen('main-menu');
        this.input.exitPointerLock();
        this.player = null;
    }

    _loop() {
        requestAnimationFrame(() => this._loop());

        const now = performance.now();
        const dt = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;

        // FPS counter
        this.frameCount++;
        this.fpsTimer += dt;
        if (this.fpsTimer >= 1) {
            this.ui.updateFPS(this.frameCount);
            this.frameCount = 0;
            this.fpsTimer = 0;
        }

        this.input.update();

        if (this.state === 'playing') {
            this._updateGameplay(dt);
        }

        this.renderer.render(this.scene, this.camera);
    }

    _updateGameplay(dt) {
        if (!this.player || !this.dungeonData) return;

        // Check for pause
        if (this.input.justPressed('pause')) {
            this.pauseGame();
            this.audio.playUIOpen();
            return;
        }

        // Check for inventory
        if (this.input.justPressed('inventory')) {
            this.pauseGame();
            this.ui.showScreen('inventory-screen');
            this.ui._renderInventory();
            this.audio.playUIOpen();
            return;
        }

        // Mouse look
        const mouse = this.input.getMouseDelta();
        this.player.rotation.y -= mouse.dx;
        this.player.rotation.x -= mouse.dy;
        this.player.rotation.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.player.rotation.x));

        // Movement
        const speed = 6 + this.player.getTotalStats().agi * 0.2;
        const moveDir = new THREE.Vector3();

        if (this.input.isDown('moveForward')) moveDir.z -= 1;
        if (this.input.isDown('moveBack')) moveDir.z += 1;
        if (this.input.isDown('moveLeft')) moveDir.x -= 1;
        if (this.input.isDown('moveRight')) moveDir.x += 1;

        if (moveDir.lengthSq() > 0) {
            moveDir.normalize();
            moveDir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.rotation.y);

            const newX = this.player.position.x + moveDir.x * speed * dt;
            const newZ = this.player.position.z + moveDir.z * speed * dt;

            // Collision check
            const margin = 0.4;
            if (isWalkable(this.dungeonData, newX + margin, newZ) &&
                isWalkable(this.dungeonData, newX - margin, newZ) &&
                isWalkable(this.dungeonData, newX, newZ + margin) &&
                isWalkable(this.dungeonData, newX, newZ - margin)) {
                this.player.position.x = newX;
                this.player.position.z = newZ;
            } else if (isWalkable(this.dungeonData, newX, this.player.position.z + margin) &&
                       isWalkable(this.dungeonData, newX, this.player.position.z - margin)) {
                this.player.position.x = newX;
            } else if (isWalkable(this.dungeonData, this.player.position.x + margin, newZ) &&
                       isWalkable(this.dungeonData, this.player.position.x - margin, newZ)) {
                this.player.position.z = newZ;
            }

            // Footstep sounds
            if (!this._footstepTimer || this._footstepTimer <= 0) {
                this.audio.playFootstep(this.currentTheme.surface);
                this._footstepTimer = 0.35;
            }
        }

        if (this._footstepTimer > 0) this._footstepTimer -= dt;

        // Dodge
        if (this.input.justPressed('dodge') && this.player.dodgeCooldown <= 0) {
            this.player.dodgeCooldown = 1.0;
            this.player.invincible = 0.4;
            this.audio.playDodge();

            // Dash in movement direction
            const dashDir = moveDir.lengthSq() > 0 ? moveDir.clone() : new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.rotation.y);
            const dashDist = 3;
            const dashX = this.player.position.x + dashDir.x * dashDist;
            const dashZ = this.player.position.z + dashDir.z * dashDist;
            if (isWalkable(this.dungeonData, dashX, dashZ)) {
                this.player.position.x = dashX;
                this.player.position.z = dashZ;
            }
        }

        // Attack
        if (this.input.isDown('attack') && this.player.attackCooldown <= 0) {
            this._performAttack();
        }

        // Special attack
        if (this.input.justPressed('specialAttack') && this.player.specialCooldown <= 0 && this.player.mp >= 15) {
            this._performSpecialAttack();
        }

        // Quick slots
        for (let i = 0; i < 5; i++) {
            if (this.input.justPressed('slot' + (i + 1))) {
                if (this.player.useQuickSlot(i)) {
                    this.audio.playPotionUse();
                    this.effects.spawnHealEffect(this.player.position);
                    this.ui.notify('Used item!', 'item-pickup');
                    this.ui.updateQuickSlots(this.player);
                }
            }
        }

        // Update camera
        this.camera.position.copy(this.player.position);
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.player.rotation.y;
        this.camera.rotation.x = this.player.rotation.x;

        // Player light follows camera
        this.playerLight.position.copy(this.player.position);
        this.playerLight.position.y += 0.5;

        // Update player
        this.player.update(dt);

        // Update enemies
        let closestEnemy = null;
        let closestDist = Infinity;
        const playerPos = this.player.position;

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(dt, playerPos, (x, z) => isWalkable(this.dungeonData, x, z));

            if (!enemy.dead) {
                const dx = enemy.mesh.position.x - playerPos.x;
                const dz = enemy.mesh.position.z - playerPos.z;
                const dist = Math.sqrt(dx * dx + dz * dz);

                if (dist < closestDist) {
                    closestDist = dist;
                    closestEnemy = enemy;
                }

                // Enemy attacks player
                if (dist < enemy.attackRange) {
                    const dmg = enemy.tryAttack();
                    if (dmg > 0) {
                        const actualDmg = this.player.takeDamage(dmg);
                        if (actualDmg > 0) {
                            this.audio.playPlayerHurt();
                            this.effects.spawnImpact(this.player.position.clone(), 0xff0000, 5);

                            const cx = window.innerWidth / 2 + (Math.random() - 0.5) * 100;
                            const cy = window.innerHeight / 2 + (Math.random() - 0.5) * 60;
                            this.ui.spawnDamageNumber(cx, cy, actualDmg, '');

                            if (this.player.hp <= 0) {
                                this._gameOver();
                                return;
                            }
                        }
                    }
                }
            }

            // Remove dead enemies after animation
            if (enemy.isRemovable()) {
                this.scene.remove(enemy.mesh);
                this.enemies.splice(i, 1);
            }
        }

        // Show enemy info for closest enemy in range
        if (closestEnemy && closestDist < 15 && !closestEnemy.dead) {
            this.ui.showEnemyInfo(closestEnemy.name, closestEnemy.hp / closestEnemy.maxHp);
        } else {
            this.ui.hideEnemyInfo();
        }

        // Interaction check
        this._checkInteractions();

        // Update effects
        if (this.effects) this.effects.update(dt);

        // Update HUD
        this.ui.updateHUD(this.player, this.currentFloor);
        this.ui.updateQuickSlots(this.player);

        // Update minimap
        drawMinimap(this.minimapCtx, this.dungeonData, this.player.position.x, this.player.position.z, this.player.rotation.y);
    }

    _performAttack() {
        this.player.attackCooldown = 0.35;
        this.player.weaponSwing = 1;
        this.player.comboCount++;
        this.player.comboTimer = 1.5;

        const { damage, isCrit } = this.player.getAttackDamage();

        this.audio.playSwordSwing(1 + this.player.comboCount * 0.1);

        if (this.player.comboCount > 1) {
            this.audio.playCombo(this.player.comboCount);
        }

        // Slash effect
        this.effects.spawnSlashEffect(
            this.player.position.clone(),
            this.player.rotation.y,
            isCrit ? 0xffea00 : 0xffffff
        );

        // Raycast for hit detection
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.rotation.y);

        const attackRange = 3.5;
        const attackAngle = Math.PI / 3; // 60 degree cone

        for (const enemy of this.enemies) {
            if (enemy.dead) continue;

            const toEnemy = new THREE.Vector3(
                enemy.mesh.position.x - this.player.position.x,
                0,
                enemy.mesh.position.z - this.player.position.z
            );
            const dist = toEnemy.length();

            if (dist > attackRange) continue;

            toEnemy.normalize();
            const angle = Math.acos(dir.dot(toEnemy));

            if (angle < attackAngle) {
                const finalDamage = damage + this.player.comboCount * 2;
                const killed = enemy.takeDamage(finalDamage);

                this.audio.playSwordHit();
                if (isCrit) this.audio.playCriticalHit();

                this.effects.spawnDamageSparkles(enemy.mesh.position.clone(), isCrit);
                this.effects.spawnImpact(enemy.mesh.position.clone(), enemy.mesh.children[0]?.material?.color?.getHex() || 0xff4444, 5);

                // Screen damage number
                const screenPos = this._worldToScreen(enemy.mesh.position);
                if (screenPos) {
                    this.ui.spawnDamageNumber(
                        screenPos.x + (Math.random() - 0.5) * 40,
                        screenPos.y - 20,
                        finalDamage,
                        isCrit ? 'crit' : ''
                    );
                }

                if (killed) {
                    this._onEnemyKilled(enemy);
                } else {
                    this.audio.playEnemyHurt(enemy.type);
                }
            }
        }
    }

    _performSpecialAttack() {
        this.player.specialCooldown = 1.5;
        this.player.mp -= 15;
        this.player.weaponSwing = 1;

        const damage = this.player.getSpecialDamage();
        const element = ['fire', 'ice', 'lightning', 'dark'][Math.floor(Math.random() * 4)];

        this.audio.playMagicCast(element);

        // AoE damage in front of player
        const dir = new THREE.Vector3(0, 0, -1);
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.rotation.y);

        const range = 6;

        for (const enemy of this.enemies) {
            if (enemy.dead) continue;

            const toEnemy = new THREE.Vector3(
                enemy.mesh.position.x - this.player.position.x,
                0,
                enemy.mesh.position.z - this.player.position.z
            );
            const dist = toEnemy.length();

            if (dist > range) continue;

            toEnemy.normalize();
            const angle = Math.acos(dir.dot(toEnemy));

            if (angle < Math.PI / 2.5) {
                const killed = enemy.takeDamage(damage);

                this.audio.playMagicImpact(element);
                this.effects.spawnImpact(enemy.mesh.position.clone(), 0x4488ff, 10);

                const screenPos = this._worldToScreen(enemy.mesh.position);
                if (screenPos) {
                    this.ui.spawnDamageNumber(screenPos.x, screenPos.y - 20, damage, 'crit');
                }

                if (killed) {
                    this._onEnemyKilled(enemy);
                } else {
                    this.audio.playEnemyHurt(enemy.type);
                }
            }
        }
    }

    _onEnemyKilled(enemy) {
        this.player.kills++;
        this.audio.playEnemyDeath(enemy.type);

        if (enemy.type === 'boss') {
            this.effects.spawnBossDeathEffect(enemy.mesh.position.clone());
            this.audio.playBossDeath();
            this.ui.notify('BOSS DEFEATED!', 'level-up');
        } else {
            this.effects.spawnDeathEffect(enemy.mesh.position.clone());
        }

        // XP gain
        const leveled = this.player.gainXP(enemy.xp);
        this.audio.playXPGain();
        this.ui.notify(`+${enemy.xp} XP`, '');

        if (leveled) {
            this.audio.playLevelUp();
            this.effects.spawnLevelUpEffect(this.player.position.clone());
            this.ui.notify(`LEVEL UP! Lv.${this.player.level}`, 'level-up');
        }

        // Item drops
        const drops = generateDrops(this.currentFloor, enemy.type);
        for (const item of drops) {
            if (this.player.addItem(item)) {
                this.audio.playItemPickup(item.rarity);
                this.ui.notify(`${item.icon} ${item.name}`, 'item-pickup');

                // Auto-assign potions to quick slots
                if (item.type === 'potion_hp' || item.type === 'potion_mp') {
                    for (let i = 0; i < 5; i++) {
                        if (!this.player.quickSlots[i]) {
                            this.player.assignQuickSlot(i, item);
                            break;
                        }
                    }
                }
            } else {
                this.ui.notify('Inventory full!', 'warning');
            }
        }
    }

    _checkInteractions() {
        const tile = getTileAt(this.dungeonData, this.player.position.x, this.player.position.z);

        this.interactTarget = null;

        if (tile === TILE.STAIRS_DOWN) {
            this.ui.showInteraction('Descend to next floor');
            this.interactTarget = 'stairs';
        } else if (tile === TILE.CHEST) {
            // Check if chest is opened
            const gx = Math.round(this.player.position.x / TILE_SIZE);
            const gy = Math.round(this.player.position.z / TILE_SIZE);
            const chestMesh = this._findChestAt(gx, gy);
            if (chestMesh && !chestMesh.userData.opened) {
                this.ui.showInteraction('Open chest');
                this.interactTarget = 'chest';
            } else {
                this.ui.hideInteraction();
            }
        } else {
            this.ui.hideInteraction();
        }

        if (this.input.justPressed('interact') && this.interactTarget) {
            if (this.interactTarget === 'stairs') {
                this._descendFloor();
            } else if (this.interactTarget === 'chest') {
                this._openChest();
            }
        }
    }

    _findChestAt(gx, gy) {
        if (!this.dungeonMesh) return null;
        for (const child of this.dungeonMesh.children) {
            if (child.userData.type === 'chest' &&
                child.userData.gridX === gx &&
                child.userData.gridY === gy) {
                return child;
            }
        }
        return null;
    }

    _openChest() {
        const gx = Math.round(this.player.position.x / TILE_SIZE);
        const gy = Math.round(this.player.position.z / TILE_SIZE);
        const chestMesh = this._findChestAt(gx, gy);
        if (!chestMesh || chestMesh.userData.opened) return;

        chestMesh.userData.opened = true;
        chestMesh.rotation.x = -0.5; // Open lid animation
        chestMesh.material.color.setHex(0x665522);

        this.audio.playChestOpen();
        this.effects.spawnChestSparkle(chestMesh.position.clone());

        // Generate 1-2 items
        const numItems = 1 + Math.floor(Math.random() * 2);
        for (let i = 0; i < numItems; i++) {
            const item = generateItem(this.currentFloor);
            if (this.player.addItem(item)) {
                this.audio.playItemPickup(item.rarity);
                this.ui.notify(`${item.icon} ${item.name}`, 'item-pickup');
            } else {
                this.ui.notify('Inventory full!', 'warning');
            }
        }
    }

    _descendFloor() {
        if (this.currentFloor >= 100) {
            this._victory();
            return;
        }

        // Check if boss is alive on boss floors
        if (this.dungeonData.isBossFloor) {
            const bossAlive = this.enemies.some(e => e.type === 'boss' && !e.dead);
            if (bossAlive) {
                this.ui.notify('Defeat the boss first!', 'warning');
                this.audio.playUIError();
                return;
            }
        }

        this.audio.playFloorClear();
        this.ui.notify(`Floor ${this.currentFloor} cleared!`, 'level-up');

        // Small heal between floors
        this.player.heal(Math.floor(this.player.maxHp * 0.2));
        this.player.restoreMana(Math.floor(this.player.maxMp * 0.3));

        this.input.exitPointerLock();
        this._loadFloor(this.currentFloor + 1);
    }

    _gameOver() {
        this.state = 'gameover';
        this.input.exitPointerLock();
        this.audio.stopAmbientLoop();
        this.audio.playPlayerDeath();
        this.audio.playDefeatSound();
        this.ui.showGameOver(this.currentFloor, this.player.level, this.player.kills);
    }

    _victory() {
        this.state = 'victory';
        this.input.exitPointerLock();
        this.audio.stopAmbientLoop();
        this.audio.playVictoryFanfare();
        this.ui.showVictory(this.player.level, this.player.kills);
    }

    _worldToScreen(worldPos) {
        const vec = worldPos.clone();
        vec.project(this.camera);

        if (vec.z > 1) return null; // Behind camera

        return {
            x: (vec.x * 0.5 + 0.5) * window.innerWidth,
            y: (-vec.y * 0.5 + 0.5) * window.innerHeight
        };
    }
}

// Start the game
const game = new Game();
