// Asset loading helpers for optional sprite props dropped into assets/props.
export const PROP_REGISTRY = {
    player: "assets/props/player.png",
    enemy: "assets/props/enemy.png",
    house: "assets/props/house.png",
    tree: "assets/props/tree.png",
    rock: "assets/props/rock.png",
    metal: "assets/props/metal.png",
    barricade: "assets/props/barricade.png",
    spike: "assets/props/spike.png",
    turret: "assets/props/turret.png"
};

const assetCache = new Map();

function loadImage(path) {
    return new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve({ loaded: true, image });
        image.onerror = () => resolve({ loaded: false, image: null });
        image.src = path;
    });
}

export async function loadAssets(keys = Object.keys(PROP_REGISTRY)) {
    const entries = await Promise.all(
        keys.map(async (key) => {
            const path = PROP_REGISTRY[key];
            const result = await loadImage(path);
            const record = { key, path, ...result };
            assetCache.set(key, record);
            return record;
        })
    );
    return entries;
}

export function getAsset(key) {
    return assetCache.get(key) || null;
}

export function createImagePlaceholders(keys = Object.keys(PROP_REGISTRY)) {
    const images = new Map();
    for (const key of keys) {
        images.set(key, assetCache.get(key) || {
            key,
            path: PROP_REGISTRY[key],
            loaded: false,
            image: null
        });
    }
    return images;
}
