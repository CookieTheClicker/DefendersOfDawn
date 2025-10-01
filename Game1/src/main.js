import {
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    MAP_WIDTH,
    MAP_HEIGHT,
    DAY_LENGTH_SECONDS,
    NIGHT_LENGTH_SECONDS,
    STRUCTURE_TYPES,
    PLAYER_MELEE_DAMAGE
} from "./constants.js";
import { Player } from "./player.js";
import { ResourceManager } from "./resources.js";
import { StructureManager } from "./buildings.js";
import { EnemyWaveManager } from "./enemies.js";
import { World } from "./world.js";
import { initializeInput } from "./input.js";
import { UIManager } from "./ui.js";
import { Inventory } from "./inventory.js";
import { EffectManager } from "./effects.js";
import { loadAssets } from "./assets.js";
import { clamp } from "./utils.js";

(async function init() {
    await loadAssets();

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;

    const world = new World();
    const player = new Player(world.house.position.x + 20, world.house.position.y + 40);
    const inventory = new Inventory();
    const resources = new ResourceManager(inventory);
    const structures = new StructureManager();
    const enemyWaves = new EnemyWaveManager();
    const ui = new UIManager();
    const effects = new EffectManager();
    const input = initializeInput(canvas);

    const gameState = {
        phase: "day",
        dayNumber: 1,
        phaseTimer: DAY_LENGTH_SECONDS,
        placementRotation: 0,
        currentBuildSelection: null,
        rotateLatch: false,
        inventoryOpen: false,
        camera: { x: 0, y: 0 },
        gameOver: false
    };


    const minimapConfig = {
        width: 220,
        height: 160,
        margin: 18,
        backgroundDay: "rgba(18, 26, 36, 0.9)",
        backgroundNight: "rgba(8, 12, 20, 0.9)",
        border: "rgba(86, 112, 149, 0.85)",
        enemyColor: "#ff6b81",
        playerColor: "#7be0a6",
        houseColor: "#f4d160",
        cameraStroke: "rgba(255, 255, 255, 0.55)",
        resourceColors: {
            wood: "#5fa364",
            stone: "#b9bdc4",
            metal: "#8aa8ff"
        },
        structureColors: {
            barricade: "#c49b66",
            spike: "#d36b5f",
            turret: "#84b6ff"
        }
    };

    resources.onDayStart(gameState.dayNumber);
    const initialResources = inventory.getResources();
    ui.updateHouse(world.house);
    ui.updatePhase(gameState.dayNumber, gameState.phase, gameState.phaseTimer);
    ui.setInventoryData(initialResources, inventory.getItems(), inventory.getCapacity());
    refreshResourceUI(initialResources);
    ui.showMessage("Gather resources with E, build with 1-3, defend at night.", 4);

    launchIntroPulse();

    let lastTimestamp = performance.now();

    function launchIntroPulse() {
        effects.spawnPulse({
            position: { ...world.house.position },
            startRadius: 40,
            endRadius: 160,
            color: "rgba(128, 199, 255, 0.35)"
        });
    }


    function refreshResourceUI(resourcesSnapshot) {
        const snapshot = resourcesSnapshot ?? inventory.getResources();
        ui.updateResources(snapshot);

        const selection = input.buildSelection || null;
        if (gameState.currentBuildSelection !== selection) {
            gameState.currentBuildSelection = selection;
        }
        ui.updateBuildSelection(gameState.currentBuildSelection, snapshot);

        if (gameState.inventoryOpen) {
            ui.setInventoryData(snapshot, inventory.getItems(), inventory.getCapacity());
        }
    }

    function updateCamera() {
        const targetX = player.position.x - CANVAS_WIDTH / 2;
        const targetY = player.position.y - CANVAS_HEIGHT / 2;
        gameState.camera.x = clamp(targetX, 0, Math.max(0, MAP_WIDTH - CANVAS_WIDTH));
        gameState.camera.y = clamp(targetY, 0, Math.max(0, MAP_HEIGHT - CANVAS_HEIGHT));
        input.mouse.worldX = input.mouse.x + gameState.camera.x;
        input.mouse.worldY = input.mouse.y + gameState.camera.y;
    }

    function startNightPhase() {
        gameState.phase = "night";
        gameState.phaseTimer = NIGHT_LENGTH_SECONDS;
        enemyWaves.startWave(gameState.dayNumber);
        ui.showMessage(`Night ${gameState.dayNumber}: Enemies incoming!`, 3, "#ff6774");
        effects.spawnPulse({
            position: { ...world.house.position },
            startRadius: 30,
            endRadius: 260,
            color: "rgba(255, 102, 133, 0.35)"
        });
    }

    function startDayPhase() {
        gameState.dayNumber += 1;
        gameState.phase = "day";
        gameState.phaseTimer = DAY_LENGTH_SECONDS;
        resources.onDayStart(gameState.dayNumber);
        ui.showMessage(`Day ${gameState.dayNumber}: Gather, build, prepare.`, 3, "#7be0a6");
        effects.spawnPulse({
            position: { ...world.house.position },
            startRadius: 30,
            endRadius: 220,
            color: "rgba(123, 224, 166, 0.35)"
        });
    }

    function toggleInventory() {
        gameState.inventoryOpen = !gameState.inventoryOpen;
        ui.toggleInventory(gameState.inventoryOpen);
        refreshResourceUI();
    }


    function handleInput(deltaSeconds) {
        if (input.inventoryToggle) {
            toggleInventory();
            input.inventoryToggle = false;
        }

        if (gameState.gameOver) {
            player.update(0, input);
            return;
        }

        player.update(deltaSeconds, input);

        if (input.interact) {
            const gathered = resources.attemptGather(player);
            if (gathered) {
                ui.showMessage(`+${gathered.amount} ${gathered.type}`, 1.2, "#7be0a6");
                refreshResourceUI();
                effects.spawnFloatingText({
                    text: `+${gathered.amount} ${gathered.type}`,
                    position: { x: gathered.position.x, y: gathered.position.y - 28 },
                    color: "#7be0a6"
                });
                effects.spawnPulse({
                    position: gathered.position,
                    startRadius: 10,
                    endRadius: 48,
                    color: "rgba(123, 224, 166, 0.4)"
                });
            } else {
                ui.showMessage("Nothing to gather here.", 1.2, "#ff8888");
            }
            input.interact = false;
        }

        if (input.upgrade) {
            const target = structures.findStructureNear(player.position);
            if (target) {
                const result = structures.attemptUpgrade(target, inventory);
                if (result.success) {
                    ui.showMessage(`${target.typeKey} upgraded to Lv.${target.level}`, 2, "#84b6ff");
                    refreshResourceUI();
                    effects.spawnPulse({
                        position: { ...target.position },
                        startRadius: 16,
                        endRadius: 64,
                        color: "rgba(132, 182, 255, 0.4)"
                    });
                } else if (result.reason) {
                    ui.showMessage(result.reason, 2, "#ff8888");
                }
            } else {
                ui.showMessage("No structure nearby to upgrade.", 1.5, "#ff8888");
            }
            input.upgrade = false;
        }


        if (input.attack && player.canAttack()) {
            const hits = player.performAttack(enemyWaves.enemies);
            if (hits.length > 0) {
                hits.forEach((hit) => {
                    effects.spawnFloatingText({
                        text: `-${PLAYER_MELEE_DAMAGE}`,
                        position: { ...hit.enemy.position },
                        color: "#ffd166"
                    });
                    if (hit.killed) {
                        effects.spawnFloatingText({
                            text: "Down!",
                            position: { x: hit.enemy.position.x, y: hit.enemy.position.y - 26 },
                            color: "#ff8ba7"
                        });
                    }
                });
                ui.showMessage(`Hit ${hits.length} enemy`, 1, "#ffd166");
            }
            input.attack = false;
        }

        if (input.rotatePlacement && !gameState.rotateLatch) {
            gameState.placementRotation += Math.PI / 2;
            gameState.rotateLatch = true;
        }
        if (!input.rotatePlacement) {
            gameState.rotateLatch = false;
        }

        if (input.buildSelection && input.mouse.clicked && !gameState.inventoryOpen) {
            const typeKey = input.buildSelection;
            const blueprint = STRUCTURE_TYPES[typeKey];
            if (blueprint) {
                const position = { x: input.mouse.worldX, y: input.mouse.worldY };
                const result = structures.attemptPlacement(typeKey, position, inventory, gameState.placementRotation);
                if (result.success) {
                    ui.showMessage(`${typeKey} placed`, 1.5, "#7be0a6");
                    refreshResourceUI();
                    effects.spawnPulse({
                        position,
                        startRadius: 12,
                        endRadius: 72,
                        color: "rgba(123, 224, 166, 0.5)"
                    });
                } else if (result.reason) {
                    ui.showMessage(result.reason, 1.5, "#ff8888");
                }
            }
            input.mouse.clicked = false;
        }
    }

    function updateGame(deltaSeconds) {
        updateCamera();

        if (gameState.gameOver) {
            effects.update(deltaSeconds);
            return;
        }

        handleInput(deltaSeconds);
        updateCamera();

        gameState.phaseTimer = Math.max(0, gameState.phaseTimer - deltaSeconds);

        if (gameState.phase === "day" && gameState.phaseTimer <= 0) {
            startNightPhase();
        }

        enemyWaves.update(deltaSeconds, world, structures, inventory, effects);
        structures.update(deltaSeconds, enemyWaves.enemies, effects);
        effects.update(deltaSeconds);

        if (gameState.phase === "night" && !enemyWaves.active) {
            startDayPhase();
        }

        if (world.house.hp <= 0 && !gameState.gameOver) {
            gameState.gameOver = true;
            ui.showMessage("House destroyed! Refresh to restart.", 6, "#ff4d6d");
            gameState.inventoryOpen = false;
            ui.toggleInventory(false);
        }

        ui.updateHouse(world.house);
        refreshResourceUI();

        const phaseMetric = gameState.phase === "day"
            ? Math.max(0, gameState.phaseTimer)
            : enemyWaves.toSpawn + enemyWaves.enemies.length;
        ui.updatePhase(gameState.dayNumber, gameState.phase, phaseMetric);
    }

    function drawBuildGhost() {
        if (!input.buildSelection || gameState.inventoryOpen) return;
        const blueprint = STRUCTURE_TYPES[input.buildSelection];
        if (!blueprint) return;
        const position = { x: input.mouse.worldX, y: input.mouse.worldY };
        const canAfford = inventory.canAfford(blueprint.cost);
        const validSpot = structures.isPlacementValid(input.buildSelection, position);
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = canAfford && validSpot ? "#8be78b" : "#ff6b6b";
        ctx.translate(position.x - gameState.camera.x, position.y - gameState.camera.y);
        if (input.buildSelection === "turret") {
            ctx.rotate(gameState.placementRotation);
        }
        ctx.fillRect(-blueprint.size / 2, -blueprint.size / 2, blueprint.size, blueprint.size);
        ctx.restore();
    }


    function drawMinimap() {
        const config = minimapConfig;
        const width = config.width;
        const height = config.height;
        const x = CANVAS_WIDTH - width - config.margin;
        const y = CANVAS_HEIGHT - height - config.margin;
        const scaleX = width / MAP_WIDTH;
        const scaleY = height / MAP_HEIGHT;
        const minPlotX = x + 3;
        const maxPlotX = x + width - 3;
        const minPlotY = y + 3;
        const maxPlotY = y + height - 3;

        const projectX = (value) => Math.min(maxPlotX, Math.max(minPlotX, x + value * scaleX));
        const projectY = (value) => Math.min(maxPlotY, Math.max(minPlotY, y + value * scaleY));

        ctx.save();
        ctx.fillStyle = gameState.phase === "night" ? config.backgroundNight : config.backgroundDay;
        ctx.fillRect(x, y, width, height);

        ctx.strokeStyle = config.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);

        for (const node of resources.nodes) {
            const px = projectX(node.position.x);
            const py = projectY(node.position.y);
            const color = config.resourceColors[node.type] || "#cbd5e1";
            ctx.fillStyle = node.amount > 0 ? color : "rgba(90, 100, 110, 0.4)";
            ctx.fillRect(px - 2, py - 2, 4, 4);
        }

        for (const structure of structures.structures) {
            const px = projectX(structure.position.x);
            const py = projectY(structure.position.y);
            const color = config.structureColors[structure.typeKey] || "#9fb6cc";
            const size = structure.typeKey === "turret" ? 5 : 4;
            ctx.fillStyle = color;
            ctx.fillRect(px - size / 2, py - size / 2, size, size);
        }

        for (const enemy of enemyWaves.enemies) {
            if (!enemy.alive) continue;
            const px = projectX(enemy.position.x);
            const py = projectY(enemy.position.y);
            ctx.fillStyle = config.enemyColor;
            ctx.fillRect(px - 2, py - 2, 3, 3);
        }

        const houseX = projectX(world.house.position.x);
        const houseY = projectY(world.house.position.y);
        ctx.fillStyle = config.houseColor;
        ctx.beginPath();
        ctx.arc(houseX, houseY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        const playerX = projectX(player.position.x);
        const playerY = projectY(player.position.y);
        ctx.fillStyle = config.playerColor;
        ctx.beginPath();
        ctx.arc(playerX, playerY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(17, 25, 35, 0.85)";
        ctx.lineWidth = 1;
        ctx.stroke();

        const viewWidth = CANVAS_WIDTH * scaleX;
        const viewHeight = CANVAS_HEIGHT * scaleY;
        const camX = Math.min(x + width - viewWidth - 3, Math.max(x + 3, x + gameState.camera.x * scaleX));
        const camY = Math.min(y + height - viewHeight - 3, Math.max(y + 3, y + gameState.camera.y * scaleY));
        ctx.strokeStyle = config.cameraStroke;
        ctx.lineWidth = 1;
        ctx.strokeRect(camX, camY, viewWidth, viewHeight);

        ctx.fillStyle = "#d4dde8";
        ctx.font = "10px Segoe UI";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(`Day ${gameState.dayNumber}`, x + 8, y + 6);
        const status = gameState.phase === "night"
            ? `Night: ${Math.max(0, enemyWaves.enemies.length + enemyWaves.toSpawn)}`
            : `Day: ${Math.max(0, Math.ceil(gameState.phaseTimer))}s`;
        ctx.fillText(status, x + 8, y + 18);
        ctx.textBaseline = "bottom";
        ctx.fillText(`House HP ${Math.max(0, Math.round(world.house.hp))}`, x + 8, y + height - 6);

        ctx.restore();
    }


    function renderGame() {
        world.drawGround(ctx, gameState.phase, gameState.camera);
        resources.drawNodes(ctx, gameState.camera);
        world.drawHouse(ctx, gameState.camera);
        structures.draw(ctx, gameState.camera);
        for (const enemy of enemyWaves.enemies) {
            enemy.draw(ctx, gameState.camera);
        }
        player.draw(ctx, gameState.camera);
        effects.draw(ctx, gameState.camera);

        if (gameState.phase === "night") {
            ctx.fillStyle = "rgba(10, 10, 25, 0.22)";
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        }

        drawBuildGhost();
        drawMinimap();

        if (gameState.gameOver) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.fillStyle = "#ff4d6d";
            ctx.font = "36px Segoe UI";
            ctx.textAlign = "center";
            ctx.fillText("Game Over", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
            ctx.font = "20px Segoe UI";
            ctx.fillStyle = "#f5f5f5";
            ctx.fillText("Refresh the page to try again.", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 32);
        }
    }

    function gameLoop(timestamp) {
        const deltaSeconds = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
        lastTimestamp = timestamp;

        updateGame(deltaSeconds);
        renderGame();

        requestAnimationFrame(gameLoop);
    }

    requestAnimationFrame(gameLoop);
})();


