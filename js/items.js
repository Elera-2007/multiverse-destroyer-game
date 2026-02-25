// ============================================
// MULTIVERSE DESTROYER - Items & Equipment System
// ============================================

export const RARITY = {
    COMMON: 'common',
    UNCOMMON: 'uncommon',
    RARE: 'rare',
    EPIC: 'epic',
    LEGENDARY: 'legendary'
};

export const RARITY_COLORS = {
    common: '#aaaaaa',
    uncommon: '#4caf50',
    rare: '#2196f3',
    epic: '#9c27b0',
    legendary: '#ff9800'
};

export const RARITY_MULT = {
    common: 1,
    uncommon: 1.3,
    rare: 1.7,
    epic: 2.2,
    legendary: 3.0
};

export const ITEM_TYPE = {
    WEAPON: 'weapon',
    ARMOR: 'armor',
    ACCESSORY: 'accessory',
    POTION_HP: 'potion_hp',
    POTION_MP: 'potion_mp',
    SCROLL: 'scroll'
};

const WEAPON_TEMPLATES = [
    { name: 'Rusty Sword', icon: '🗡️', baseStr: 3, desc: 'A worn blade, still sharp enough.' },
    { name: 'Iron Blade', icon: '⚔️', baseStr: 6, desc: 'A reliable iron sword.' },
    { name: 'Crystal Saber', icon: '🔮', baseStr: 10, baseInt: 3, desc: 'Infused with arcane energy.' },
    { name: 'Shadow Katana', icon: '🌑', baseStr: 14, baseAgi: 4, desc: 'Cuts through dimensions.' },
    { name: 'Flame Edge', icon: '🔥', baseStr: 18, desc: 'Burns with eternal fire.' },
    { name: 'Void Cleaver', icon: '💀', baseStr: 24, baseInt: 6, desc: 'Forged in the void between worlds.' },
    { name: 'Thunder Blade', icon: '⚡', baseStr: 20, baseAgi: 5, desc: 'Strikes with lightning speed.' },
    { name: 'Frost Brand', icon: '❄️', baseStr: 16, baseDef: 3, desc: 'Coated in perpetual frost.' },
    { name: 'Demon Fang', icon: '👹', baseStr: 28, desc: 'Torn from a demon lord.' },
    { name: 'Multiverse Breaker', icon: '💫', baseStr: 40, baseInt: 10, baseAgi: 5, desc: 'The legendary weapon that shatters realities.' }
];

const ARMOR_TEMPLATES = [
    { name: 'Cloth Tunic', icon: '👕', baseDef: 2, desc: 'Basic cloth protection.' },
    { name: 'Leather Armor', icon: '🦺', baseDef: 5, desc: 'Sturdy leather armor.' },
    { name: 'Chain Mail', icon: '⛓️', baseDef: 8, baseStr: 1, desc: 'Linked metal rings.' },
    { name: 'Plate Armor', icon: '🛡️', baseDef: 13, desc: 'Heavy plate protection.' },
    { name: 'Mage Robe', icon: '🧥', baseDef: 6, baseInt: 5, desc: 'Enhances magical ability.' },
    { name: 'Shadow Cloak', icon: '🌫️', baseDef: 9, baseAgi: 6, desc: 'Makes the wearer hard to detect.' },
    { name: 'Dragon Scale', icon: '🐉', baseDef: 20, baseStr: 3, desc: 'Scales from an elder dragon.' },
    { name: 'Void Aegis', icon: '🌀', baseDef: 25, baseInt: 5, desc: 'Shields against dimensional attacks.' }
];

const ACCESSORY_TEMPLATES = [
    { name: 'Iron Ring', icon: '💍', baseStr: 2, desc: 'A simple ring of power.' },
    { name: 'Speed Charm', icon: '🏃', baseAgi: 4, desc: 'Increases movement speed.' },
    { name: 'Wisdom Pendant', icon: '📿', baseInt: 4, desc: 'Enhances magical power.' },
    { name: 'Guardian Amulet', icon: '🔰', baseDef: 4, desc: 'Provides extra defense.' },
    { name: 'Life Crystal', icon: '💎', desc: 'Grants bonus HP.', bonusHp: 30 },
    { name: 'Mana Stone', icon: '🔵', desc: 'Grants bonus MP.', bonusMp: 20, baseInt: 2 },
    { name: 'Berserker Band', icon: '🔴', baseStr: 8, desc: 'Power at a cost.', baseDef: -2 },
    { name: 'Dimensional Shard', icon: '✨', baseStr: 3, baseDef: 3, baseAgi: 3, baseInt: 3, desc: 'A fragment of the multiverse.' }
];

function pickRarity(floor) {
    const r = Math.random();
    const legendaryChance = Math.min(0.02 + floor * 0.002, 0.1);
    const epicChance = Math.min(0.05 + floor * 0.004, 0.15);
    const rareChance = Math.min(0.1 + floor * 0.006, 0.25);
    const uncommonChance = Math.min(0.2 + floor * 0.005, 0.35);

    if (r < legendaryChance) return RARITY.LEGENDARY;
    if (r < legendaryChance + epicChance) return RARITY.EPIC;
    if (r < legendaryChance + epicChance + rareChance) return RARITY.RARE;
    if (r < legendaryChance + epicChance + rareChance + uncommonChance) return RARITY.UNCOMMON;
    return RARITY.COMMON;
}

function pickTemplate(templates, floor) {
    const maxIdx = Math.min(templates.length, Math.floor(floor / 10) + 3);
    const idx = Math.floor(Math.random() * maxIdx);
    return { ...templates[idx] };
}

let nextItemId = 1;

export function generateItem(floor, forceType) {
    const type = forceType || [ITEM_TYPE.WEAPON, ITEM_TYPE.ARMOR, ITEM_TYPE.ACCESSORY, ITEM_TYPE.POTION_HP, ITEM_TYPE.POTION_MP][Math.floor(Math.random() * 5)];

    if (type === ITEM_TYPE.POTION_HP) {
        return {
            id: nextItemId++,
            type: ITEM_TYPE.POTION_HP,
            name: 'Health Potion',
            icon: '❤️',
            rarity: 'common',
            desc: 'Restores HP.',
            healAmount: 30 + floor * 2,
            stackable: true,
            count: 1
        };
    }

    if (type === ITEM_TYPE.POTION_MP) {
        return {
            id: nextItemId++,
            type: ITEM_TYPE.POTION_MP,
            name: 'Mana Potion',
            icon: '💙',
            rarity: 'common',
            desc: 'Restores MP.',
            manaAmount: 20 + floor,
            stackable: true,
            count: 1
        };
    }

    const rarity = pickRarity(floor);
    const mult = RARITY_MULT[rarity];
    let template;
    let itemType;

    if (type === ITEM_TYPE.WEAPON) {
        template = pickTemplate(WEAPON_TEMPLATES, floor);
        itemType = ITEM_TYPE.WEAPON;
    } else if (type === ITEM_TYPE.ARMOR) {
        template = pickTemplate(ARMOR_TEMPLATES, floor);
        itemType = ITEM_TYPE.ARMOR;
    } else {
        template = pickTemplate(ACCESSORY_TEMPLATES, floor);
        itemType = ITEM_TYPE.ACCESSORY;
    }

    const item = {
        id: nextItemId++,
        type: itemType,
        name: template.name,
        icon: template.icon,
        rarity: rarity,
        desc: template.desc,
        str: Math.floor((template.baseStr || 0) * mult),
        def: Math.floor((template.baseDef || 0) * mult),
        agi: Math.floor((template.baseAgi || 0) * mult),
        int: Math.floor((template.baseInt || 0) * mult),
        bonusHp: Math.floor((template.bonusHp || 0) * mult),
        bonusMp: Math.floor((template.bonusMp || 0) * mult),
        stackable: false,
        count: 1
    };

    if (rarity !== RARITY.COMMON) {
        const prefix = {
            uncommon: ['Fine', 'Sharp', 'Sturdy'],
            rare: ['Superior', 'Enchanted', 'Blessed'],
            epic: ['Mythical', 'Celestial', 'Ancient'],
            legendary: ['Divine', 'Cosmic', 'Transcendent']
        };
        const prefixes = prefix[rarity];
        item.name = prefixes[Math.floor(Math.random() * prefixes.length)] + ' ' + item.name;
    }

    return item;
}

export function generateDrops(floor, enemyType) {
    const drops = [];
    let dropChance = enemyType === 'boss' ? 1.0 : 0.35;
    let numDrops = enemyType === 'boss' ? 3 : 1;

    for (let i = 0; i < numDrops; i++) {
        if (Math.random() < dropChance) {
            drops.push(generateItem(floor));
        }
    }

    return drops;
}

export function getItemStatText(item) {
    const stats = [];
    if (item.str) stats.push(`STR +${item.str}`);
    if (item.def) stats.push(`DEF +${item.def}`);
    if (item.agi) stats.push(`AGI +${item.agi}`);
    if (item.int) stats.push(`INT +${item.int}`);
    if (item.bonusHp) stats.push(`HP +${item.bonusHp}`);
    if (item.bonusMp) stats.push(`MP +${item.bonusMp}`);
    if (item.healAmount) stats.push(`Heals ${item.healAmount} HP`);
    if (item.manaAmount) stats.push(`Restores ${item.manaAmount} MP`);
    return stats.join(', ');
}
