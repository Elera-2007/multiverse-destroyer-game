// ============================================
// MULTIVERSE DESTROYER - Player System
// Stats, leveling, inventory, equipment
// ============================================

import * as THREE from 'three';

export class Player {
    constructor() {
        this.level = 1;
        this.xp = 0;
        this.xpToNext = 100;

        // Base stats
        this.baseStr = 10;
        this.baseDef = 5;
        this.baseAgi = 5;
        this.baseInt = 5;

        this.maxHp = 100;
        this.hp = 100;
        this.maxMp = 50;
        this.mp = 50;

        this.equipment = {
            weapon: null,
            armor: null,
            accessory: null
        };

        this.inventory = [];
        this.maxInventory = 25;
        this.quickSlots = [null, null, null, null, null];

        this.kills = 0;
        this.attackCooldown = 0;
        this.specialCooldown = 0;
        this.dodgeCooldown = 0;
        this.invincible = 0;
        this.comboCount = 0;
        this.comboTimer = 0;

        // 3D representation
        this.camera = null;
        this.position = new THREE.Vector3(0, 1.6, 0);
        this.rotation = { x: 0, y: 0 };
        this.velocity = new THREE.Vector3();

        // Weapon mesh (visible in first person)
        this.weaponGroup = new THREE.Group();
        this.weaponSwing = 0;
        this._buildWeaponModel();
    }

    _buildWeaponModel() {
        // Sword blade
        const bladeGeo = new THREE.BoxGeometry(0.06, 0.8, 0.02);
        const bladeMat = new THREE.MeshLambertMaterial({ color: 0xccccdd });
        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        blade.position.set(0, 0.4, 0);
        this.weaponGroup.add(blade);

        // Handle
        const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6);
        const handleMat = new THREE.MeshLambertMaterial({ color: 0x553311 });
        const handle = new THREE.Mesh(handleGeo, handleMat);
        handle.position.set(0, -0.05, 0);
        this.weaponGroup.add(handle);

        // Guard
        const guardGeo = new THREE.BoxGeometry(0.15, 0.03, 0.06);
        const guardMat = new THREE.MeshLambertMaterial({ color: 0xaa8833 });
        const guard = new THREE.Mesh(guardGeo, guardMat);
        guard.position.set(0, 0.05, 0);
        this.weaponGroup.add(guard);
    }

    setupCamera(camera) {
        this.camera = camera;
        camera.add(this.weaponGroup);
        this.weaponGroup.position.set(0.35, -0.35, -0.5);
        this.weaponGroup.rotation.set(0, 0, -0.3);
    }

    getTotalStats() {
        let str = this.baseStr;
        let def = this.baseDef;
        let agi = this.baseAgi;
        let int = this.baseInt;

        for (const slot in this.equipment) {
            const item = this.equipment[slot];
            if (item) {
                str += item.str || 0;
                def += item.def || 0;
                agi += item.agi || 0;
                int += item.int || 0;
            }
        }

        return { str, def, agi, int };
    }

    getAttackDamage() {
        const stats = this.getTotalStats();
        const base = 5 + stats.str * 1.5;
        const variance = base * 0.2;
        const isCrit = Math.random() < 0.05 + stats.agi * 0.005;
        let damage = base + (Math.random() - 0.5) * variance;
        if (isCrit) damage *= 2;
        return { damage: Math.floor(damage), isCrit };
    }

    getSpecialDamage() {
        const stats = this.getTotalStats();
        const base = 10 + stats.int * 2.5;
        return Math.floor(base + (Math.random() - 0.5) * base * 0.3);
    }

    takeDamage(amount) {
        if (this.invincible > 0) return 0;
        const stats = this.getTotalStats();
        const reduction = stats.def * 0.5;
        const finalDmg = Math.max(1, Math.floor(amount - reduction));
        this.hp -= finalDmg;
        if (this.hp < 0) this.hp = 0;
        this.invincible = 0.3; // brief invincibility
        return finalDmg;
    }

    heal(amount) {
        this.hp = Math.min(this.hp + amount, this.maxHp);
    }

    restoreMana(amount) {
        this.mp = Math.min(this.mp + amount, this.maxMp);
    }

    gainXP(amount) {
        this.xp += amount;
        let leveled = false;
        while (this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level++;
            this.xpToNext = Math.floor(100 * Math.pow(1.15, this.level - 1));

            // Stat increases
            this.baseStr += 2;
            this.baseDef += 1;
            this.baseAgi += 1;
            this.baseInt += 1;
            this.maxHp += 10;
            this.maxMp += 5;
            this.hp = this.maxHp;
            this.mp = this.maxMp;
            leveled = true;
        }
        return leveled;
    }

    addItem(item) {
        if (item.stackable) {
            const existing = this.inventory.find(i => i.name === item.name && i.stackable);
            if (existing) {
                existing.count += item.count;
                return true;
            }
        }
        if (this.inventory.length >= this.maxInventory) return false;
        this.inventory.push(item);
        return true;
    }

    removeItem(itemId) {
        const idx = this.inventory.findIndex(i => i.id === itemId);
        if (idx >= 0) {
            const item = this.inventory[idx];
            if (item.stackable && item.count > 1) {
                item.count--;
            } else {
                this.inventory.splice(idx, 1);
            }
            // Remove from quick slots if present
            for (let i = 0; i < this.quickSlots.length; i++) {
                if (this.quickSlots[i] && this.quickSlots[i].id === itemId) {
                    if (!item.stackable || item.count <= 0) {
                        this.quickSlots[i] = null;
                    }
                }
            }
            return true;
        }
        return false;
    }

    equip(item) {
        if (!['weapon', 'armor', 'accessory'].includes(item.type)) return;
        // Unequip current
        const current = this.equipment[item.type];
        if (current) {
            this.inventory.push(current);
        }
        // Remove from inventory and equip
        const idx = this.inventory.findIndex(i => i.id === item.id);
        if (idx >= 0) {
            this.inventory.splice(idx, 1);
        }
        this.equipment[item.type] = item;

        // Update weapon color
        if (item.type === 'weapon') {
            const colorMap = {
                common: 0xccccdd,
                uncommon: 0x66dd66,
                rare: 0x4488ff,
                epic: 0xbb44ff,
                legendary: 0xffaa00
            };
            const blade = this.weaponGroup.children[0];
            if (blade && blade.material) {
                blade.material.color.setHex(colorMap[item.rarity] || 0xccccdd);
            }
        }

        // Recalculate HP/MP bonuses
        this._recalcBonuses();
    }

    unequip(slot) {
        const item = this.equipment[slot];
        if (item) {
            if (this.inventory.length < this.maxInventory) {
                this.inventory.push(item);
                this.equipment[slot] = null;
                this._recalcBonuses();
                return true;
            }
        }
        return false;
    }

    _recalcBonuses() {
        let bonusHp = 0;
        let bonusMp = 0;
        for (const slot in this.equipment) {
            const item = this.equipment[slot];
            if (item) {
                bonusHp += item.bonusHp || 0;
                bonusMp += item.bonusMp || 0;
            }
        }
        this.maxHp = 100 + (this.level - 1) * 10 + bonusHp;
        this.maxMp = 50 + (this.level - 1) * 5 + bonusMp;
        this.hp = Math.min(this.hp, this.maxHp);
        this.mp = Math.min(this.mp, this.maxMp);
    }

    useItem(item) {
        if (item.type === 'potion_hp') {
            this.heal(item.healAmount);
            this.removeItem(item.id);
            return true;
        }
        if (item.type === 'potion_mp') {
            this.restoreMana(item.manaAmount);
            this.removeItem(item.id);
            return true;
        }
        return false;
    }

    assignQuickSlot(slotIndex, item) {
        if (slotIndex >= 0 && slotIndex < 5) {
            this.quickSlots[slotIndex] = item;
        }
    }

    useQuickSlot(slotIndex) {
        const item = this.quickSlots[slotIndex];
        if (item) {
            const inInventory = this.inventory.find(i => i.id === item.id);
            if (inInventory) {
                return this.useItem(inInventory);
            } else {
                this.quickSlots[slotIndex] = null;
            }
        }
        return false;
    }

    update(dt) {
        if (this.attackCooldown > 0) this.attackCooldown -= dt;
        if (this.specialCooldown > 0) this.specialCooldown -= dt;
        if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
        if (this.invincible > 0) this.invincible -= dt;

        // Combo timer
        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.comboCount = 0;
            }
        }

        // Weapon swing animation
        if (this.weaponSwing > 0) {
            this.weaponSwing -= dt * 5;
            const swing = Math.sin(this.weaponSwing * Math.PI) * 1.2;
            this.weaponGroup.rotation.x = swing;
            this.weaponGroup.rotation.z = -0.3 - swing * 0.3;
        } else {
            // Idle bob
            const bob = Math.sin(Date.now() * 0.002) * 0.01;
            this.weaponGroup.position.y = -0.35 + bob;
            this.weaponGroup.rotation.x = 0;
            this.weaponGroup.rotation.z = -0.3;
        }

        // Mana regen
        this.mp = Math.min(this.mp + 0.5 * dt, this.maxMp);
    }
}
