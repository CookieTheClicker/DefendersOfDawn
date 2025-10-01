export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 896;
export const MAP_WIDTH = 2560;
export const MAP_HEIGHT = 1920;
export const DAY_LENGTH_SECONDS = 75;
export const NIGHT_LENGTH_SECONDS = 52;
export const HOUSE_START_HP = 120;
export const PLAYER_SPEED = 180;
export const PLAYER_MELEE_DAMAGE = 22;
export const PLAYER_MELEE_COOLDOWN = 0.45;


export const INVENTORY_ITEM_CAPACITY = 24;

export const RESOURCE_TYPES = {
    wood: { name: "Wood", color: "#3b873e" },
    stone: { name: "Stone", color: "#b1b1b1" },
    metal: { name: "Metal", color: "#a6c5ff" }
};

export const STRUCTURE_TYPES = {
    barricade: {
        key: "barricade",
        cost: { wood: 14, stone: 6, metal: 0 },
        maxHp: 190,
        size: 52,
        color: "#6b4f31"
    },
    spike: {
        key: "spike",
        cost: { wood: 10, stone: 5, metal: 0 },
        maxHp: 90,
        size: 40,
        color: "#9b2e1f",
        damagePerSecond: 34
    },
    turret: {
        key: "turret",
        cost: { wood: 8, stone: 12, metal: 14 },
        maxHp: 140,
        size: 46,
        color: "#506773",
        range: 240,
        fireRate: 1.25,
        damage: 14
    }
};

export const ENEMY_STATS = {
    baseSpeed: 54,
    baseHealth: 70,
    baseDamage: 7,
    damageInterval: 1.05
};

export const WORLD_SETTINGS = {
    housePosition: { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 },
    resourceRadius: 520,
    resourceNodesPerType: 11
};
