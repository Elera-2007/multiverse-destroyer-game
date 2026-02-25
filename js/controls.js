// ============================================
// MULTIVERSE DESTROYER - Input & Controls System
// Full control customization with persistence
// ============================================

export const DEFAULT_BINDINGS = {
    moveForward: 'KeyW',
    moveBack: 'KeyS',
    moveLeft: 'KeyA',
    moveRight: 'KeyD',
    attack: 'Mouse0',
    specialAttack: 'Mouse2',
    dodge: 'Space',
    interact: 'KeyE',
    inventory: 'KeyI',
    pause: 'Escape',
    slot1: 'Digit1',
    slot2: 'Digit2',
    slot3: 'Digit3',
    slot4: 'Digit4',
    slot5: 'Digit5',
    map: 'Tab'
};

export const ACTION_LABELS = {
    moveForward: 'Move Forward',
    moveBack: 'Move Back',
    moveLeft: 'Move Left',
    moveRight: 'Move Right',
    attack: 'Attack',
    specialAttack: 'Special Attack',
    dodge: 'Dodge / Roll',
    interact: 'Interact',
    inventory: 'Inventory',
    pause: 'Pause',
    slot1: 'Quick Slot 1',
    slot2: 'Quick Slot 2',
    slot3: 'Quick Slot 3',
    slot4: 'Quick Slot 4',
    slot5: 'Quick Slot 5',
    map: 'Toggle Map'
};

export function getKeyDisplayName(code) {
    if (!code) return '???';
    if (code === 'Mouse0') return 'LMB';
    if (code === 'Mouse1') return 'MMB';
    if (code === 'Mouse2') return 'RMB';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code === 'Space') return 'SPACE';
    if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
    if (code === 'ControlLeft' || code === 'ControlRight') return 'CTRL';
    if (code === 'AltLeft' || code === 'AltRight') return 'ALT';
    if (code === 'Escape') return 'ESC';
    if (code === 'Tab') return 'TAB';
    if (code.startsWith('Arrow')) return code.slice(5).toUpperCase();
    return code;
}

export class InputManager {
    constructor() {
        this.bindings = { ...DEFAULT_BINDINGS };
        this.keys = {};
        this.mouseButtons = {};
        this.mouseDX = 0;
        this.mouseDY = 0;
        this.sensitivity = 5;
        this.invertY = false;
        this.pointerLocked = false;

        this._actionStates = {};
        this._actionJustPressed = {};
        this._prevActionStates = {};

        this.loadBindings();
        this._setupListeners();
    }

    _setupListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'Tab') e.preventDefault();
        });
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        document.addEventListener('mousedown', (e) => {
            this.mouseButtons['Mouse' + e.button] = true;
        });
        document.addEventListener('mouseup', (e) => {
            this.mouseButtons['Mouse' + e.button] = false;
        });
        document.addEventListener('mousemove', (e) => {
            if (this.pointerLocked) {
                this.mouseDX += e.movementX;
                this.mouseDY += e.movementY;
            }
        });

        document.addEventListener('pointerlockchange', () => {
            this.pointerLocked = !!document.pointerLockElement;
        });
    }

    requestPointerLock(element) {
        element.requestPointerLock();
    }

    exitPointerLock() {
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }
    }

    update() {
        for (const action in this.bindings) {
            const code = this.bindings[action];
            const prev = this._actionStates[action] || false;
            let current = false;
            if (code.startsWith('Mouse')) {
                current = !!this.mouseButtons[code];
            } else {
                current = !!this.keys[code];
            }
            this._prevActionStates[action] = prev;
            this._actionStates[action] = current;
            this._actionJustPressed[action] = current && !prev;
        }
    }

    isDown(action) {
        return !!this._actionStates[action];
    }

    justPressed(action) {
        return !!this._actionJustPressed[action];
    }

    getMouseDelta() {
        const dx = this.mouseDX * this.sensitivity * 0.002;
        const dy = this.mouseDY * this.sensitivity * 0.002 * (this.invertY ? -1 : 1);
        this.mouseDX = 0;
        this.mouseDY = 0;
        return { dx, dy };
    }

    saveBindings() {
        localStorage.setItem('mvd_bindings', JSON.stringify(this.bindings));
        localStorage.setItem('mvd_sensitivity', this.sensitivity.toString());
        localStorage.setItem('mvd_invertY', this.invertY.toString());
    }

    loadBindings() {
        const saved = localStorage.getItem('mvd_bindings');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                this.bindings = { ...DEFAULT_BINDINGS, ...parsed };
            } catch (e) {
                this.bindings = { ...DEFAULT_BINDINGS };
            }
        }
        const sens = localStorage.getItem('mvd_sensitivity');
        if (sens) this.sensitivity = parseFloat(sens);
        const inv = localStorage.getItem('mvd_invertY');
        if (inv) this.invertY = inv === 'true';
    }

    resetBindings() {
        this.bindings = { ...DEFAULT_BINDINGS };
        this.sensitivity = 5;
        this.invertY = false;
        this.saveBindings();
    }

    clearFrame() {
        // Called at end of frame to clear one-shot states
    }
}
