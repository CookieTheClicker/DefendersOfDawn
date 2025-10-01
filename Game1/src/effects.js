class FloatingText {
    constructor(text, position, color = "#7be0a6") {
        this.text = text;
        this.position = { ...position };
        this.color = color;
        this.lifetime = 1.2;
        this.elapsed = 0;
        this.velocity = { x: (Math.random() - 0.5) * 20, y: -60 };
        this.alpha = 1;
    }

    update(delta) {
        this.elapsed += delta;
        this.position.x += this.velocity.x * delta;
        this.position.y += this.velocity.y * delta;
        this.alpha = Math.max(0, 1 - this.elapsed / this.lifetime);
        return this.elapsed < this.lifetime;
    }

    draw(ctx, camera) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.font = "18px Segoe UI";
        ctx.textAlign = "center";
        ctx.fillText(this.text, this.position.x - camera.x, this.position.y - camera.y);
        ctx.restore();
    }
}

class PulseCircle {
    constructor(position, startRadius, endRadius, color = "rgba(123, 224, 166, 0.4)") {
        this.position = { ...position };
        this.startRadius = startRadius;
        this.endRadius = endRadius;
        this.color = color;
        this.lifetime = 0.6;
        this.elapsed = 0;
    }

    update(delta) {
        this.elapsed += delta;
        return this.elapsed < this.lifetime;
    }

    draw(ctx, camera) {
        const t = Math.min(1, this.elapsed / this.lifetime);
        const radius = this.startRadius + (this.endRadius - this.startRadius) * t;
        const alpha = 1 - t;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.position.x - camera.x, this.position.y - camera.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

export class EffectManager {
    constructor() {
        this.effects = [];
    }

    spawnFloatingText(options) {
        this.effects.push(new FloatingText(options.text, options.position, options.color));
    }

    spawnPulse(options) {
        this.effects.push(new PulseCircle(options.position, options.startRadius, options.endRadius, options.color));
    }

    update(delta) {
        this.effects = this.effects.filter((effect) => effect.update(delta));
    }

    draw(ctx, camera) {
        for (const effect of this.effects) {
            effect.draw(ctx, camera);
        }
    }

    clear() {
        this.effects.length = 0;
    }
}