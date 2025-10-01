import { PLAYER_SPEED, PLAYER_MELEE_DAMAGE, PLAYER_MELEE_COOLDOWN, MAP_WIDTH, MAP_HEIGHT } from "./constants.js";
import { clamp, distance } from "./utils.js";
import { getAsset } from "./assets.js";

export class Player {
    constructor(x, y) {
        this.position = { x, y };
        this.size = 28;
        this.speed = PLAYER_SPEED;
        this.meleeCooldown = 0;
    }

    update(deltaSeconds, input) {
        let vx = 0;
        let vy = 0;
        if (input.up) vy -= 1;
        if (input.down) vy += 1;
        if (input.left) vx -= 1;
        if (input.right) vx += 1;

        const length = Math.hypot(vx, vy);
        if (length > 0) {
            vx /= length;
            vy /= length;
        }

        this.position.x += vx * this.speed * deltaSeconds;
        this.position.y += vy * this.speed * deltaSeconds;

        this.position.x = clamp(this.position.x, this.size / 2, MAP_WIDTH - this.size / 2);
        this.position.y = clamp(this.position.y, this.size / 2, MAP_HEIGHT - this.size / 2);

        this.meleeCooldown = Math.max(0, this.meleeCooldown - deltaSeconds);
    }

    canAttack() {
        return this.meleeCooldown <= 0;
    }

    performAttack(enemies) {
        if (!this.canAttack()) return [];
        const range = 54;
        const hits = [];
        for (const enemy of enemies) {
            if (!enemy.alive) continue;
            if (distance(this.position, enemy.position) <= range) {
                const killed = enemy.takeDamage(PLAYER_MELEE_DAMAGE);
                hits.push({ enemy, killed });
            }
        }
        if (hits.length > 0) {
            this.meleeCooldown = PLAYER_MELEE_COOLDOWN;
        }
        return hits;
    }

    draw(ctx, camera) {
        const asset = getAsset("player");
        const drawX = this.position.x - camera.x;
        const drawY = this.position.y - camera.y;
        if (asset?.loaded) {
            const drawSize = 42;
            const aspect = asset.image.width / asset.image.height;
            const width = drawSize;
            const height = width / aspect;
            ctx.drawImage(asset.image, drawX - width / 2, drawY - height / 2, width, height);
        } else {
            ctx.fillStyle = "#5bc0de";
            ctx.beginPath();
            ctx.arc(drawX, drawY, this.size / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
