// ============================================
// MULTIVERSE DESTROYER - UI Manager
// HUD, menus, inventory, settings, controls
// ============================================

import { ACTION_LABELS, DEFAULT_BINDINGS, getKeyDisplayName } from './controls.js';
import { getItemStatText, RARITY_COLORS } from './items.js';

export class UIManager {
    constructor(game) {
        this.game = game;
        this.currentScreen = 'main-menu';
        this.selectedItem = null;
        this.listeningControl = null;

        this._setupMenuButtons();
        this._setupSettings();
        this._setupControls();
    }

    _setupMenuButtons() {
        const $ = (id) => document.getElementById(id);

        // Main menu
        $('btn-new-game').onclick = () => {
            this.game.audio.init();
            this.game.audio.resume();
            this.game.audio.playUIClick();
            this.game.startNewGame();
        };

        $('btn-settings-main').onclick = () => {
            this.game.audio.init();
            this.game.audio.playUIOpen();
            this.showScreen('settings-screen');
        };

        $('btn-controls-main').onclick = () => {
            this.game.audio.init();
            this.game.audio.playUIOpen();
            this.showScreen('controls-screen');
            this._renderControlBindings();
        };

        // Pause menu
        $('btn-resume').onclick = () => {
            this.game.audio.playUIClick();
            this.game.resumeGame();
        };

        $('btn-inventory').onclick = () => {
            this.game.audio.playUIOpen();
            this.showScreen('inventory-screen');
            this._renderInventory();
        };

        $('btn-settings-pause').onclick = () => {
            this.game.audio.playUIOpen();
            this.showScreen('settings-screen');
        };

        $('btn-controls-pause').onclick = () => {
            this.game.audio.playUIOpen();
            this.showScreen('controls-screen');
            this._renderControlBindings();
        };

        $('btn-quit').onclick = () => {
            this.game.audio.playUIClick();
            this.game.quitToMenu();
        };

        // Inventory
        $('btn-close-inventory').onclick = () => {
            this.game.audio.playUIClose();
            this.showScreen('pause-menu');
        };

        // Settings
        $('btn-close-settings').onclick = () => {
            this.game.audio.playUIClose();
            this._saveSettings();
            if (this.game.state === 'playing' || this.game.state === 'paused') {
                this.showScreen('pause-menu');
            } else {
                this.showScreen('main-menu');
            }
        };

        // Controls
        $('btn-reset-controls').onclick = () => {
            this.game.audio.playUIClick();
            this.game.input.resetBindings();
            this._renderControlBindings();
        };

        $('btn-close-controls').onclick = () => {
            this.game.audio.playUIClose();
            this.game.input.saveBindings();
            if (this.game.state === 'playing' || this.game.state === 'paused') {
                this.showScreen('pause-menu');
            } else {
                this.showScreen('main-menu');
            }
        };

        // Game over
        $('btn-retry').onclick = () => {
            this.game.audio.playUIClick();
            this.game.startNewGame();
        };

        $('btn-go-menu').onclick = () => {
            this.game.audio.playUIClick();
            this.game.quitToMenu();
        };

        // Victory
        $('btn-vic-menu').onclick = () => {
            this.game.audio.playUIClick();
            this.game.quitToMenu();
        };
    }

    _setupSettings() {
        const sliders = [
            { id: 'setting-master-vol', valId: 'val-master-vol', suffix: '%', fn: (v) => this.game.audio.setMasterVolume(v / 100) },
            { id: 'setting-sfx-vol', valId: 'val-sfx-vol', suffix: '%', fn: (v) => this.game.audio.setSfxVolume(v / 100) },
            { id: 'setting-music-vol', valId: 'val-music-vol', suffix: '%', fn: (v) => this.game.audio.setMusicVolume(v / 100) },
            { id: 'setting-sensitivity', valId: 'val-sensitivity', suffix: '', fn: (v) => { this.game.input.sensitivity = v; } }
        ];

        for (const s of sliders) {
            const el = document.getElementById(s.id);
            const val = document.getElementById(s.valId);
            el.addEventListener('input', () => {
                val.textContent = el.value + s.suffix;
                s.fn(parseFloat(el.value));
            });
        }

        document.getElementById('setting-invert-y').addEventListener('change', (e) => {
            this.game.input.invertY = e.target.checked;
        });

        document.getElementById('setting-show-fps').addEventListener('change', (e) => {
            document.getElementById('fps-counter').style.display = e.target.checked ? 'block' : 'none';
        });

        document.getElementById('setting-particles').addEventListener('change', (e) => {
            if (this.game.effects) {
                this.game.effects.setParticleLevel(e.target.value);
            }
        });
    }

    _saveSettings() {
        const settings = {
            masterVol: document.getElementById('setting-master-vol').value,
            sfxVol: document.getElementById('setting-sfx-vol').value,
            musicVol: document.getElementById('setting-music-vol').value,
            sensitivity: document.getElementById('setting-sensitivity').value,
            invertY: document.getElementById('setting-invert-y').checked,
            showFps: document.getElementById('setting-show-fps').checked,
            particles: document.getElementById('setting-particles').value
        };
        localStorage.setItem('mvd_settings', JSON.stringify(settings));
        this.game.input.saveBindings();
    }

    loadSettings() {
        const saved = localStorage.getItem('mvd_settings');
        if (saved) {
            try {
                const s = JSON.parse(saved);
                document.getElementById('setting-master-vol').value = s.masterVol;
                document.getElementById('val-master-vol').textContent = s.masterVol + '%';
                document.getElementById('setting-sfx-vol').value = s.sfxVol;
                document.getElementById('val-sfx-vol').textContent = s.sfxVol + '%';
                document.getElementById('setting-music-vol').value = s.musicVol;
                document.getElementById('val-music-vol').textContent = s.musicVol + '%';
                document.getElementById('setting-sensitivity').value = s.sensitivity;
                document.getElementById('val-sensitivity').textContent = s.sensitivity;
                document.getElementById('setting-invert-y').checked = s.invertY;
                document.getElementById('setting-show-fps').checked = s.showFps;
                document.getElementById('setting-particles').value = s.particles || 'medium';
                document.getElementById('fps-counter').style.display = s.showFps ? 'block' : 'none';

                this.game.input.sensitivity = parseFloat(s.sensitivity);
                this.game.input.invertY = s.invertY;
            } catch (e) { /* ignore */ }
        }
    }

    _setupControls() {
        document.addEventListener('keydown', (e) => {
            if (this.listeningControl) {
                e.preventDefault();
                this.game.input.bindings[this.listeningControl] = e.code;
                this.listeningControl = null;
                this._renderControlBindings();
                this.game.audio.playUIClick();
            }
        });

        document.addEventListener('mousedown', (e) => {
            if (this.listeningControl) {
                e.preventDefault();
                this.game.input.bindings[this.listeningControl] = 'Mouse' + e.button;
                this.listeningControl = null;
                this._renderControlBindings();
                this.game.audio.playUIClick();
            }
        });
    }

    _renderControlBindings() {
        const grid = document.getElementById('controls-grid');
        grid.innerHTML = '';

        for (const action in ACTION_LABELS) {
            const row = document.createElement('div');
            row.className = 'control-row';

            const label = document.createElement('span');
            label.className = 'control-action';
            label.textContent = ACTION_LABELS[action];

            const keyBtn = document.createElement('span');
            keyBtn.className = 'control-key';
            keyBtn.textContent = getKeyDisplayName(this.game.input.bindings[action]);

            keyBtn.onclick = () => {
                // Remove previous listening state
                const prev = grid.querySelector('.listening');
                if (prev) prev.classList.remove('listening');

                this.listeningControl = action;
                keyBtn.classList.add('listening');
                keyBtn.textContent = '...';
                this.game.audio.playUIHover();
            };

            row.appendChild(label);
            row.appendChild(keyBtn);
            grid.appendChild(row);
        }
    }

    _renderInventory() {
        const player = this.game.player;
        if (!player) return;

        // Update equipment display
        document.getElementById('equip-weapon-item').textContent =
            player.equipment.weapon ? `${player.equipment.weapon.icon} ${player.equipment.weapon.name}` : 'Empty';
        document.getElementById('equip-armor-item').textContent =
            player.equipment.armor ? `${player.equipment.armor.icon} ${player.equipment.armor.name}` : 'Empty';
        document.getElementById('equip-accessory-item').textContent =
            player.equipment.accessory ? `${player.equipment.accessory.icon} ${player.equipment.accessory.name}` : 'Empty';

        // Update stats
        const stats = player.getTotalStats();
        document.getElementById('stat-str').textContent = stats.str;
        document.getElementById('stat-def').textContent = stats.def;
        document.getElementById('stat-agi').textContent = stats.agi;
        document.getElementById('stat-int').textContent = stats.int;

        // Render items grid
        const grid = document.getElementById('items-grid');
        grid.innerHTML = '';

        for (const item of player.inventory) {
            const div = document.createElement('div');
            div.className = `inventory-item item-rarity-${item.rarity}`;
            div.innerHTML = `<span>${item.icon}</span>${item.stackable && item.count > 1 ? `<span class="item-count">${item.count}</span>` : ''}`;

            div.onclick = () => {
                grid.querySelectorAll('.inventory-item').forEach(el => el.classList.remove('selected'));
                div.classList.add('selected');
                this.selectedItem = item;
                this._renderItemDetails(item);
                this.game.audio.playUIClick();
            };

            grid.appendChild(div);
        }

        // Clear details if no selection
        if (!this.selectedItem || !player.inventory.find(i => i.id === this.selectedItem.id)) {
            document.getElementById('item-detail-content').textContent = 'Select an item';
            this.selectedItem = null;
        }

        // Equipment slot click handlers
        document.querySelectorAll('.equip-slot').forEach(slot => {
            slot.onclick = () => {
                const slotType = slot.dataset.slot;
                const equipped = player.equipment[slotType];
                if (equipped) {
                    player.unequip(slotType);
                    this.game.audio.playItemEquip();
                    this._renderInventory();
                }
            };
        });
    }

    _renderItemDetails(item) {
        const container = document.getElementById('item-detail-content');
        const rarityColor = RARITY_COLORS[item.rarity] || '#aaa';
        const statsText = getItemStatText(item);

        container.innerHTML = `
            <div class="detail-name" style="color:${rarityColor}">${item.icon} ${item.name}</div>
            <div class="detail-type">${item.rarity.toUpperCase()} ${item.type.replace('_', ' ').toUpperCase()}</div>
            ${statsText ? `<div class="detail-stats">${statsText}</div>` : ''}
            <div class="detail-desc">${item.desc}</div>
            <div class="detail-actions" id="item-actions"></div>
        `;

        const actions = document.getElementById('item-actions');

        if (item.type === 'weapon' || item.type === 'armor' || item.type === 'accessory') {
            const equipBtn = document.createElement('button');
            equipBtn.className = 'detail-btn';
            equipBtn.textContent = 'EQUIP';
            equipBtn.onclick = () => {
                this.game.player.equip(item);
                this.game.audio.playItemEquip();
                this._renderInventory();
            };
            actions.appendChild(equipBtn);
        }

        if (item.type === 'potion_hp' || item.type === 'potion_mp') {
            const useBtn = document.createElement('button');
            useBtn.className = 'detail-btn';
            useBtn.textContent = 'USE';
            useBtn.onclick = () => {
                this.game.player.useItem(item);
                this.game.audio.playPotionUse();
                this.selectedItem = null;
                this._renderInventory();
            };
            actions.appendChild(useBtn);
        }

        const dropBtn = document.createElement('button');
        dropBtn.className = 'detail-btn danger';
        dropBtn.textContent = 'DROP';
        dropBtn.onclick = () => {
            this.game.player.removeItem(item.id);
            this.game.audio.playItemDrop();
            this.selectedItem = null;
            this._renderInventory();
        };
        actions.appendChild(dropBtn);
    }

    showScreen(screenId) {
        const screens = ['main-menu', 'hud', 'pause-menu', 'inventory-screen',
            'settings-screen', 'controls-screen', 'game-over-screen',
            'victory-screen', 'loading-screen'];

        for (const id of screens) {
            document.getElementById(id).style.display = 'none';
        }

        document.getElementById(screenId).style.display = '';
        this.currentScreen = screenId;
    }

    showHUD() {
        this.showScreen('hud');
    }

    updateHUD(player, floor) {
        if (!player) return;

        const stats = player.getTotalStats();
        const hpPct = (player.hp / player.maxHp) * 100;
        const mpPct = (player.mp / player.maxMp) * 100;
        const xpPct = (player.xp / player.xpToNext) * 100;

        document.getElementById('hp-bar').style.width = hpPct + '%';
        document.getElementById('hp-text').textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
        document.getElementById('mp-bar').style.width = mpPct + '%';
        document.getElementById('mp-text').textContent = `${Math.ceil(player.mp)}/${player.maxMp}`;
        document.getElementById('xp-bar').style.width = xpPct + '%';
        document.getElementById('xp-text').textContent = `${player.xp}/${player.xpToNext}`;

        document.getElementById('floor-num').textContent = floor;
        document.getElementById('level-num').textContent = player.level;

        // Low HP warning pulse
        const hpBar = document.getElementById('hp-bar');
        if (hpPct < 25) {
            hpBar.style.animation = 'pulse 0.5s ease-in-out infinite';
        } else {
            hpBar.style.animation = '';
        }
    }

    showEnemyInfo(name, hpPct) {
        const el = document.getElementById('enemy-info');
        el.style.display = '';
        document.getElementById('enemy-name').textContent = name;
        document.getElementById('enemy-hp-bar').style.width = (hpPct * 100) + '%';
    }

    hideEnemyInfo() {
        document.getElementById('enemy-info').style.display = 'none';
    }

    showInteraction(text) {
        const el = document.getElementById('interaction-prompt');
        el.style.display = '';
        document.getElementById('interact-text').textContent = text;
        document.getElementById('interact-key').textContent =
            getKeyDisplayName(this.game.input.bindings.interact);
    }

    hideInteraction() {
        document.getElementById('interaction-prompt').style.display = 'none';
    }

    spawnDamageNumber(x, y, amount, type) {
        const container = document.getElementById('damage-numbers');
        const el = document.createElement('div');
        el.className = `damage-number ${type || ''}`;
        el.textContent = type === 'heal' ? `+${amount}` : amount;
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        container.appendChild(el);
        setTimeout(() => el.remove(), 1000);
    }

    notify(text, type) {
        const container = document.getElementById('notifications');
        const el = document.createElement('div');
        el.className = `notification ${type || ''}`;
        el.textContent = text;
        container.appendChild(el);
        setTimeout(() => el.remove(), 3000);
    }

    showLoading(floor, progress) {
        this.showScreen('loading-screen');
        document.getElementById('loading-bar').style.width = (progress * 100) + '%';
        document.getElementById('loading-text').textContent = `Generating Floor ${floor}...`;
    }

    showGameOver(floor, level, kills) {
        this.showScreen('game-over-screen');
        document.getElementById('go-floor').textContent = floor;
        document.getElementById('go-level').textContent = level;
        document.getElementById('go-kills').textContent = kills;
    }

    showVictory(level, kills) {
        this.showScreen('victory-screen');
        document.getElementById('vic-level').textContent = level;
        document.getElementById('vic-kills').textContent = kills;
    }

    updateFPS(fps) {
        document.getElementById('fps-counter').textContent = `FPS: ${fps}`;
    }

    updateQuickSlots(player) {
        for (let i = 1; i <= 5; i++) {
            const slot = document.getElementById(`slot-${i}`);
            const item = player.quickSlots[i - 1];
            const itemSpan = slot.querySelector('.slot-item');
            itemSpan.textContent = item ? item.icon : '';
        }
    }
}
