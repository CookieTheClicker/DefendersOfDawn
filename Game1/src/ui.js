import { STRUCTURE_TYPES } from "./constants.js";

const DEFAULT_BUILD_MESSAGE = "No build selected. Press 1-3 to choose a structure.";

function capitalize(word) {
    if (!word) return "";
    return word.charAt(0).toUpperCase() + word.slice(1);
}

function formatStructureName(key) {
    return capitalize(key.replace(/-/g, " "));
}

function formatResourceName(key) {
    return capitalize(key);
}

export class UIManager {
    constructor() {
        this.elements = {
            wood: document.getElementById("hud-wood"),
            stone: document.getElementById("hud-stone"),
            metal: document.getElementById("hud-metal"),
            health: document.getElementById("hud-health"),
            day: document.getElementById("hud-day"),
            time: document.getElementById("hud-time"),
            message: document.getElementById("hud-message"),
            inventoryPanel: document.getElementById("inventory-panel"),
            inventoryResources: document.getElementById("inventory-resources"),
            inventoryItems: document.getElementById("inventory-items"),
            buildStatus: document.getElementById("build-status")
        };
    }

    updateResources(resources) {
        this.elements.wood.textContent = `Wood: ${resources.wood}`;
        this.elements.stone.textContent = `Stone: ${resources.stone}`;
        this.elements.metal.textContent = `Metal: ${resources.metal}`;
    }

    updateHouse(house) {
        this.elements.health.textContent = `House HP: ${Math.max(0, Math.round(house.hp))}`;
    }

    updatePhase(dayNumber, phase, metric) {
        this.elements.day.textContent = `Day ${dayNumber}`;
        if (phase === "day") {
            this.elements.time.textContent = `Daytime - ${Math.max(0, Math.ceil(metric))}s left`;
        } else if (phase === "night") {
            this.elements.time.textContent = `Night - ${Math.max(0, Math.ceil(metric))} enemies remaining`;
        } else {
            this.elements.time.textContent = phase;
        }
    }

    showMessage(text, duration = 2, color = "#f0c674") {
        this.elements.message.textContent = text;
        this.elements.message.style.color = color;
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
        this.messageTimeout = setTimeout(() => {
            this.elements.message.textContent = "";
        }, duration * 1000);
    }

    setInventoryData(resources, items, capacity) {
        const resourceMarkup = Object.entries(resources)
            .map(([key, value]) => `<span><strong>${capitalize(key)}:</strong> ${value}</span>`)
            .join("");
        this.elements.inventoryResources.innerHTML = resourceMarkup || "<span>No resources</span>";

        const slots = [];
        for (let i = 0; i < capacity; i++) {
            const item = items[i];
            if (item) {
                const title = item.description || item.name;
                const icon = item.icon || item.name;
                slots.push(`<div class="inventory-slot" title="${title}">${icon}</div>`);
            } else {
                slots.push('<div class="inventory-slot">-</div>');
            }
        }
        this.elements.inventoryItems.innerHTML = slots.join("");
    }

    updateBuildSelection(selectionKey, resources = {}) {
        const element = this.elements.buildStatus;
        if (!element) {
            return;
        }

        if (!selectionKey) {
            element.textContent = DEFAULT_BUILD_MESSAGE;
            element.classList.remove("warning");
            return;
        }

        const blueprint = STRUCTURE_TYPES[selectionKey];
        if (!blueprint) {
            element.textContent = "Unknown structure";
            element.classList.add("warning");
            return;
        }

        const costEntries = Object.entries(blueprint.cost || {}).filter(([, amount]) => amount > 0);
        if (costEntries.length === 0) {
            element.textContent = `${formatStructureName(selectionKey)} — Cost: Free`;
            element.classList.remove("warning");
            return;
        }

        let affordable = true;
        const parts = costEntries.map(([resource, amount]) => {
            const available = resources[resource] ?? 0;
            const canAfford = available >= amount;
            if (!canAfford) {
                affordable = false;
            }
            const className = canAfford ? "cost" : "cost unaffordable";
            const label = `${formatResourceName(resource)} ${amount}/${available}`;
            return `<span class="${className}">${label}</span>`;
        });

        element.innerHTML = `<strong>${formatStructureName(selectionKey)}</strong> — Cost: ${parts.join(" ")}`;
        element.classList.toggle("warning", !affordable);
    }

    toggleInventory(show) {
        if (show) {
            this.elements.inventoryPanel.classList.add("active");
        } else {
            this.elements.inventoryPanel.classList.remove("active");
        }
    }
}
