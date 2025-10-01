import { WORLD_SETTINGS, RESOURCE_TYPES, MAP_WIDTH, MAP_HEIGHT } from "./constants.js";
import { randomInCircle, distance, clamp } from "./utils.js";
import { getAsset } from "./assets.js";

const GATHER_AMOUNT = {
    wood: 4,
    stone: 3,
    metal: 2
};

const NODE_CAPACITY = {
    wood: 60,
    stone: 48,
    metal: 36
};

const NODE_DRAW_SIZE = {
    wood: 84,
    stone: 72,
    metal: 64
};

export class ResourceManager {
    constructor(inventory, worldSettings = WORLD_SETTINGS) {
        this.inventory = inventory;
        this.worldSettings = worldSettings;
        this.nodes = [];
        this.initialized = false;
        this.lastRegrowDay = 1;
    }

    onDayStart(dayNumber = 1) {
        if (!this.initialized) {
            this.generateNodes();
            this.initialized = true;
            this.lastRegrowDay = dayNumber;
            return;
        }

        if (dayNumber > this.lastRegrowDay && (dayNumber - 1) % 5 === 0) {
            for (const node of this.nodes) {
                node.amount = node.capacity;
            }
            this.lastRegrowDay = dayNumber;
        }
    }

    generateNodes() {
        this.nodes.length = 0;
        const types = Object.keys(RESOURCE_TYPES);
        const { housePosition, resourceNodesPerType, resourceRadius } = this.worldSettings;
        const margin = 140;

        for (const type of types) {
            const totalNodes = resourceNodesPerType;
            const nearHouseNodes = Math.max(2, Math.floor(totalNodes / 3));

            for (let i = 0; i < totalNodes; i++) {
                let position;
                if (i < nearHouseNodes) {
                    const offset = randomInCircle(resourceRadius);
                    position = {
                        x: housePosition.x + offset.x,
                        y: housePosition.y + offset.y
                    };
                } else {
                    position = {
                        x: margin + Math.random() * (MAP_WIDTH - margin * 2),
                        y: margin + Math.random() * (MAP_HEIGHT - margin * 2)
                    };
                }

                position.x = clamp(position.x, margin, MAP_WIDTH - margin);
                position.y = clamp(position.y, margin, MAP_HEIGHT - margin);

                const capacity = NODE_CAPACITY[type] || 30;
                this.nodes.push({
                    id: `${type}-${i}-${Date.now()}-${Math.random()}`,
                    type,
                    capacity,
                    amount: capacity,
                    position
                });
            }
        }
    }

    attemptGather(player) {
        const range = 56;
        for (const node of this.nodes) {
            if (node.amount <= 0) continue;
            if (distance(player.position, node.position) <= range) {
                const type = node.type;
                const amount = Math.min(GATHER_AMOUNT[type], node.amount);
                node.amount -= amount;
                const total = this.inventory.addResource(type, amount);
                return {
                    type,
                    amount,
                    remaining: node.amount,
                    total,
                    position: { ...node.position }
                };
            }
        }
        return null;
    }

    drawNodes(ctx, camera) {
        for (const node of this.nodes) {
            const spriteKey = node.type === "wood"
                ? "tree"
                : node.type === "stone"
                    ? "rock"
                    : "metal";
            const asset = getAsset(spriteKey);
            const drawSize = NODE_DRAW_SIZE[node.type] || 64;
            const drawX = node.position.x - camera.x;
            const drawY = node.position.y - camera.y;
            const depleted = node.amount <= 0;

            if (asset?.loaded) {
                const aspect = asset.image.width / asset.image.height;
                const width = drawSize;
                const height = width / aspect;
                ctx.save();
                if (depleted) {
                    ctx.globalAlpha = 0.25;
                }
                ctx.drawImage(
                    asset.image,
                    drawX - width / 2,
                    drawY - height / 2,
                    width,
                    height
                );
                ctx.restore();
            } else {
                ctx.fillStyle = depleted ? "#2c2c2c" : (node.type === "wood" ? "#2f6f35" : node.type === "stone" ? "#6f6f6f" : "#3f6f9f");
                ctx.beginPath();
                ctx.arc(drawX, drawY, drawSize / 2.4, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(drawX - 24, drawY + drawSize / 2 - 6, 48, 5);
            if (!depleted) {
                ctx.fillStyle = "rgba(220, 220, 220, 0.8)";
                const ratio = node.amount / node.capacity;
                ctx.fillRect(drawX - 24, drawY + drawSize / 2 - 6, 48 * ratio, 5);
            }
        }
    }
}
