import { INVENTORY_ITEM_CAPACITY, RESOURCE_TYPES } from "./constants.js";

export class Inventory {
    constructor(initialResources = { wood: 24, stone: 16, metal: 10 }) {
        this.resources = { ...initialResources };
        this.capacity = INVENTORY_ITEM_CAPACITY;
        this.items = [];
    }

    addResource(type, amount) {
        if (!Object.prototype.hasOwnProperty.call(this.resources, type)) {
            this.resources[type] = 0;
        }
        this.resources[type] += amount;
        return this.resources[type];
    }

    canAfford(cost) {
        for (const [key, value] of Object.entries(cost)) {
            if ((this.resources[key] ?? 0) < value) {
                return false;
            }
        }
        return true;
    }

    spendResources(cost) {
        if (!this.canAfford(cost)) return false;
        for (const [key, value] of Object.entries(cost)) {
            this.resources[key] -= value;
        }
        return true;
    }

    refundResources(cost) {
        for (const [key, value] of Object.entries(cost)) {
            this.addResource(key, value);
        }
    }

    getResources() {
        return { ...this.resources };
    }

    addItem(item) {
        if (this.items.length >= this.capacity) {
            return false;
        }
        this.items.push({ ...item });
        return true;
    }

    removeItem(predicate) {
        const index = this.items.findIndex(predicate);
        if (index >= 0) {
            return this.items.splice(index, 1)[0];
        }
        return null;
    }

    getItems() {
        return this.items.map((item) => ({ ...item }));
    }

    getCapacity() {
        return this.capacity;
    }
}

export function resourceDisplayName(type) {
    return RESOURCE_TYPES[type]?.name ?? type;
}