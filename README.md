# Multiverse Destroyer

**Offline 3D action dungeon crawler RPG with 100 floors, 350+ sound effects, full control customization, and complete anime-style features.**

## Play

Just open `index.html` in a modern browser (Chrome, Firefox, Edge). No build tools or server required.

## Features

### 100 Procedurally Generated Floors
- Unique dungeon layout every floor via seeded procedural generation
- 10 distinct visual themes (Stone Dungeon, Lava Cavern, Ice Caves, Dark Forest, Crystal Halls, Metal Fortress, Void Realm, Infernal Pit, Sunken Temple, Cosmic Rift)
- Boss battles every 10 floors
- Scaling difficulty throughout

### Combat System
- Real-time first-person melee combat with combo system
- Special magic attacks (Fire, Ice, Lightning, Dark) using MP
- Dodge/roll with invincibility frames
- Critical hits and damage numbers
- Enemy AI with patrol, chase, and attack behaviors
- 8 enemy types + 5 unique bosses

### RPG Progression
- Level up system with XP
- 4 core stats: STR, DEF, AGI, INT
- Equipment system (Weapon, Armor, Accessory)
- 5 item rarities: Common, Uncommon, Rare, Epic, Legendary
- Inventory management (25 slots) with quick-use item slots

### 350+ Sound Effects
- All sounds procedurally generated via Web Audio API
- Footsteps, sword attacks, magic spells, enemy sounds, UI feedback, environmental ambience, boss encounters, item pickups, level-ups, and more
- Randomized parameters create unique variations every time

### Full Control Customization
- All keyboard and mouse bindings rebindable
- Mouse sensitivity slider, invert Y option
- Settings saved to localStorage

### UI & HUD
- HP, MP, XP bars with minimap
- Damage numbers, notifications, enemy health display
- Full inventory and equipment screens
- Settings and controls menus

## Default Controls

| Action | Key |
|---|---|
| Move | WASD |
| Look | Mouse |
| Attack | Left Click |
| Special Attack | Right Click |
| Dodge | Space |
| Interact | E |
| Inventory | I |
| Pause | Escape |
| Quick Slots | 1-5 |

## Tech Stack

- **Three.js** (v0.160) — 3D rendering
- **Web Audio API** — Procedural sound generation
- **Vanilla JavaScript** — No build tools, no frameworks
