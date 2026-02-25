// ============================================
// MULTIVERSE DESTROYER - Procedural Dungeon Generator
// Generates 100 unique floors with scaling difficulty
// ============================================

import * as THREE from 'three';

// Seeded random for reproducible floors
class SeededRandom {
    constructor(seed) {
        this.seed = seed;
    }
    next() {
        this.seed = (this.seed * 16807 + 0) % 2147483647;
        return this.seed / 2147483647;
    }
    nextInt(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }
}

const TILE = {
    VOID: 0,
    FLOOR: 1,
    WALL: 2,
    DOOR: 3,
    STAIRS_DOWN: 4,
    STAIRS_UP: 5,
    CHEST: 6,
    SPAWN: 7,
    BOSS_SPAWN: 8
};

const TILE_SIZE = 4;

const FLOOR_THEMES = [
    { name: 'Stone Dungeon', wallColor: 0x667788, floorColor: 0x445566, ceilColor: 0x2a2a3a, surface: 'stone' },
    { name: 'Lava Cavern', wallColor: 0x886644, floorColor: 0x553322, ceilColor: 0x2a1a0a, surface: 'stone' },
    { name: 'Ice Caves', wallColor: 0x6699cc, floorColor: 0x446688, ceilColor: 0x2a3355, surface: 'stone' },
    { name: 'Dark Forest', wallColor: 0x447744, floorColor: 0x335533, ceilColor: 0x1a2a1a, surface: 'dirt' },
    { name: 'Crystal Halls', wallColor: 0x8866aa, floorColor: 0x554477, ceilColor: 0x332244, surface: 'stone' },
    { name: 'Metal Fortress', wallColor: 0x778899, floorColor: 0x556677, ceilColor: 0x334455, surface: 'metal' },
    { name: 'Void Realm', wallColor: 0x443366, floorColor: 0x332255, ceilColor: 0x1a1133, surface: 'stone' },
    { name: 'Infernal Pit', wallColor: 0x993333, floorColor: 0x662222, ceilColor: 0x331111, surface: 'stone' },
    { name: 'Sunken Temple', wallColor: 0x447777, floorColor: 0x335555, ceilColor: 0x1a3333, surface: 'water' },
    { name: 'Cosmic Rift', wallColor: 0x334477, floorColor: 0x223355, ceilColor: 0x111a33, surface: 'stone' }
];

export function getThemeForFloor(floor) {
    const idx = Math.floor((floor - 1) / 10) % FLOOR_THEMES.length;
    return FLOOR_THEMES[idx];
}

export function generateDungeonGrid(floor) {
    const rng = new SeededRandom(floor * 9973 + 42);
    const isBossFloor = floor % 10 === 0;

    const baseSize = 30;
    const sizeBonus = Math.floor(floor / 10) * 3;
    const gridSize = Math.min(baseSize + sizeBonus, 60);
    const numRooms = isBossFloor ? 5 : Math.min(6 + Math.floor(floor / 8), 15);

    const grid = [];
    for (let y = 0; y < gridSize; y++) {
        grid[y] = [];
        for (let x = 0; x < gridSize; x++) {
            grid[y][x] = TILE.VOID;
        }
    }

    const rooms = [];

    // Place rooms
    for (let attempt = 0; attempt < numRooms * 20; attempt++) {
        if (rooms.length >= numRooms) break;

        const w = rng.nextInt(4, isBossFloor ? 12 : 8);
        const h = rng.nextInt(4, isBossFloor ? 12 : 8);
        const x = rng.nextInt(2, gridSize - w - 2);
        const y = rng.nextInt(2, gridSize - h - 2);

        let overlaps = false;
        for (const room of rooms) {
            if (x < room.x + room.w + 2 && x + w + 2 > room.x &&
                y < room.y + room.h + 2 && y + h + 2 > room.y) {
                overlaps = true;
                break;
            }
        }

        if (!overlaps) {
            rooms.push({ x, y, w, h, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2) });
            for (let ry = y; ry < y + h; ry++) {
                for (let rx = x; rx < x + w; rx++) {
                    grid[ry][rx] = TILE.FLOOR;
                }
            }
        }
    }

    // Connect rooms with corridors
    for (let i = 1; i < rooms.length; i++) {
        const a = rooms[i - 1];
        const b = rooms[i];

        let cx = a.cx;
        let cy = a.cy;

        while (cx !== b.cx) {
            if (cy >= 0 && cy < gridSize && cx >= 0 && cx < gridSize) {
                grid[cy][cx] = grid[cy][cx] === TILE.VOID ? TILE.FLOOR : grid[cy][cx];
            }
            cx += cx < b.cx ? 1 : -1;
        }
        while (cy !== b.cy) {
            if (cy >= 0 && cy < gridSize && cx >= 0 && cx < gridSize) {
                grid[cy][cx] = grid[cy][cx] === TILE.VOID ? TILE.FLOOR : grid[cy][cx];
            }
            cy += cy < b.cy ? 1 : -1;
        }
    }

    // Add walls around floors
    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
            if (grid[y][x] === TILE.FLOOR) {
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        const ny = y + dy;
                        const nx = x + dx;
                        if (ny >= 0 && ny < gridSize && nx >= 0 && nx < gridSize) {
                            if (grid[ny][nx] === TILE.VOID) {
                                grid[ny][nx] = TILE.WALL;
                            }
                        }
                    }
                }
            }
        }
    }

    // Place spawn in first room
    if (rooms.length > 0) {
        grid[rooms[0].cy][rooms[0].cx] = TILE.SPAWN;
    }

    // Place stairs in last room
    if (rooms.length > 1) {
        const lastRoom = rooms[rooms.length - 1];
        grid[lastRoom.cy][lastRoom.cx] = TILE.STAIRS_DOWN;
    }

    // Place chests
    const numChests = rng.nextInt(1, Math.min(3 + Math.floor(floor / 10), 6));
    for (let i = 0; i < numChests; i++) {
        const roomIdx = rng.nextInt(1, rooms.length - 1);
        if (roomIdx < rooms.length) {
            const room = rooms[roomIdx];
            const cx = rng.nextInt(room.x + 1, room.x + room.w - 2);
            const cy = rng.nextInt(room.y + 1, room.y + room.h - 2);
            if (grid[cy][cx] === TILE.FLOOR) {
                grid[cy][cx] = TILE.CHEST;
            }
        }
    }

    // Boss spawn on boss floors
    if (isBossFloor && rooms.length > 2) {
        const bossRoom = rooms[Math.floor(rooms.length / 2)];
        grid[bossRoom.cy][bossRoom.cx] = TILE.BOSS_SPAWN;
    }

    // Enemy spawn points
    const enemySpawns = [];
    const numEnemies = Math.min(3 + floor, 25);
    for (let i = 0; i < numEnemies; i++) {
        const roomIdx = rng.nextInt(1, rooms.length - 1);
        if (roomIdx < rooms.length) {
            const room = rooms[roomIdx];
            const ex = rng.nextInt(room.x + 1, room.x + room.w - 2);
            const ey = rng.nextInt(room.y + 1, room.y + room.h - 2);
            if (grid[ey][ex] === TILE.FLOOR) {
                enemySpawns.push({ x: ex, y: ey });
            }
        }
    }

    return { grid, gridSize, rooms, enemySpawns, isBossFloor };
}

export function buildDungeonMesh(dungeonData, theme) {
    const { grid, gridSize } = dungeonData;
    const group = new THREE.Group();

    const wallMat = new THREE.MeshLambertMaterial({ color: theme.wallColor });
    const floorMat = new THREE.MeshLambertMaterial({ color: theme.floorColor });
    const ceilMat = new THREE.MeshLambertMaterial({ color: theme.ceilColor });
    const stairsMat = new THREE.MeshLambertMaterial({ color: 0xffaa00 });
    const chestMat = new THREE.MeshLambertMaterial({ color: 0xccaa33 });
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x886633 });

    // Merge geometry for performance
    const wallGeo = new THREE.BoxGeometry(TILE_SIZE, TILE_SIZE * 1.5, TILE_SIZE);
    const floorGeo = new THREE.BoxGeometry(TILE_SIZE, 0.2, TILE_SIZE);
    const ceilGeo = new THREE.BoxGeometry(TILE_SIZE, 0.2, TILE_SIZE);

    const wallMeshes = [];
    const floorMeshes = [];

    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
            const tile = grid[y][x];
            const wx = x * TILE_SIZE;
            const wz = y * TILE_SIZE;

            if (tile === TILE.WALL) {
                const wall = new THREE.Mesh(wallGeo, wallMat);
                wall.position.set(wx, TILE_SIZE * 0.75, wz);
                wall.castShadow = true;
                wall.receiveShadow = true;
                group.add(wall);
            } else if (tile !== TILE.VOID) {
                // Floor tile
                const floor = new THREE.Mesh(floorGeo, floorMat);
                floor.position.set(wx, 0, wz);
                floor.receiveShadow = true;
                group.add(floor);

                // Ceiling
                const ceil = new THREE.Mesh(ceilGeo, ceilMat);
                ceil.position.set(wx, TILE_SIZE * 1.5, wz);
                group.add(ceil);

                if (tile === TILE.STAIRS_DOWN) {
                    const stairs = new THREE.Mesh(
                        new THREE.CylinderGeometry(0.8, 1.2, 0.5, 8),
                        stairsMat
                    );
                    stairs.position.set(wx, 0.35, wz);
                    stairs.userData.type = 'stairs';
                    group.add(stairs);

                    // Glow effect
                    const glow = new THREE.PointLight(0xffaa00, 1, 8);
                    glow.position.set(wx, 1.5, wz);
                    group.add(glow);
                }

                if (tile === TILE.CHEST) {
                    const chest = new THREE.Mesh(
                        new THREE.BoxGeometry(1.2, 0.8, 0.8),
                        chestMat
                    );
                    chest.position.set(wx, 0.5, wz);
                    chest.userData.type = 'chest';
                    chest.userData.opened = false;
                    chest.userData.gridX = x;
                    chest.userData.gridY = y;
                    group.add(chest);
                }
            }
        }
    }

    // Add torches in rooms
    const torchGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.6, 6);
    const torchMat = new THREE.MeshLambertMaterial({ color: 0x553311 });

    for (const room of dungeonData.rooms) {
        const corners = [
            { x: room.x, y: room.y },
            { x: room.x + room.w - 1, y: room.y },
            { x: room.x, y: room.y + room.h - 1 },
            { x: room.x + room.w - 1, y: room.y + room.h - 1 }
        ];

        for (const corner of corners) {
            if (Math.random() > 0.4) continue;
            const wx = corner.x * TILE_SIZE;
            const wz = corner.y * TILE_SIZE;

            const torch = new THREE.Mesh(torchGeo, torchMat);
            torch.position.set(wx, TILE_SIZE * 0.9, wz);
            group.add(torch);

            const light = new THREE.PointLight(0xff6622, 0.8, TILE_SIZE * 3);
            light.position.set(wx, TILE_SIZE * 1.1, wz);
            group.add(light);
        }
    }

    return group;
}

export function getSpawnPosition(dungeonData) {
    const { grid, gridSize } = dungeonData;
    for (let y = 0; y < gridSize; y++) {
        for (let x = 0; x < gridSize; x++) {
            if (grid[y][x] === TILE.SPAWN) {
                return { x: x * TILE_SIZE, z: y * TILE_SIZE };
            }
        }
    }
    // Fallback: first room center
    if (dungeonData.rooms.length > 0) {
        const r = dungeonData.rooms[0];
        return { x: r.cx * TILE_SIZE, z: r.cy * TILE_SIZE };
    }
    return { x: TILE_SIZE * 5, z: TILE_SIZE * 5 };
}

export function isWalkable(dungeonData, worldX, worldZ) {
    const gx = Math.round(worldX / TILE_SIZE);
    const gy = Math.round(worldZ / TILE_SIZE);
    if (gx < 0 || gx >= dungeonData.gridSize || gy < 0 || gy >= dungeonData.gridSize) return false;
    const tile = dungeonData.grid[gy][gx];
    return tile !== TILE.VOID && tile !== TILE.WALL;
}

export function getTileAt(dungeonData, worldX, worldZ) {
    const gx = Math.round(worldX / TILE_SIZE);
    const gy = Math.round(worldZ / TILE_SIZE);
    if (gx < 0 || gx >= dungeonData.gridSize || gy < 0 || gy >= dungeonData.gridSize) return TILE.VOID;
    return dungeonData.grid[gy][gx];
}

export function drawMinimap(ctx, dungeonData, playerX, playerZ, playerRot) {
    const { grid, gridSize } = dungeonData;
    const mapSize = 180;
    const viewRadius = 15;
    const cellSize = mapSize / (viewRadius * 2);

    const pgx = Math.round(playerX / TILE_SIZE);
    const pgy = Math.round(playerZ / TILE_SIZE);

    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, mapSize, mapSize);

    for (let dy = -viewRadius; dy <= viewRadius; dy++) {
        for (let dx = -viewRadius; dx <= viewRadius; dx++) {
            const gx = pgx + dx;
            const gy = pgy + dy;
            if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) continue;

            const tile = grid[gy][gx];
            const sx = (dx + viewRadius) * cellSize;
            const sy = (dy + viewRadius) * cellSize;

            if (tile === TILE.WALL) {
                ctx.fillStyle = '#445';
            } else if (tile === TILE.FLOOR || tile === TILE.SPAWN) {
                ctx.fillStyle = '#223';
            } else if (tile === TILE.STAIRS_DOWN) {
                ctx.fillStyle = '#fa0';
            } else if (tile === TILE.CHEST) {
                ctx.fillStyle = '#cc3';
            } else if (tile === TILE.BOSS_SPAWN) {
                ctx.fillStyle = '#f22';
            } else {
                continue;
            }

            ctx.fillRect(sx, sy, cellSize + 0.5, cellSize + 0.5);
        }
    }

    // Player arrow
    const centerX = mapSize / 2;
    const centerY = mapSize / 2;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(playerRot);
    ctx.fillStyle = '#0ef';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(-3, 4);
    ctx.lineTo(3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

export { TILE, TILE_SIZE };
