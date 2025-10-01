export function initializeInput(canvas) {
    const inputState = {
        up: false,
        down: false,
        left: false,
        right: false,
        interact: false,
        attack: false,
        upgrade: false,
        buildSelection: null,
        rotatePlacement: false,
        inventoryToggle: false,
        mouse: {
            x: 0,
            y: 0,
            worldX: 0,
            worldY: 0,
            clicked: false
        }
    };

    const keyMap = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right",
        e: "interact",
        E: "interact",
        f: "upgrade",
        F: "upgrade",
        " ": "attack",
        i: "inventory",
        I: "inventory"
    };

    const buildKeyMap = {
        1: "barricade",
        2: "spike",
        3: "turret"
    };

    window.addEventListener("keydown", (event) => {
        if (event.repeat) return;
        const mapped = keyMap[event.key];
        if (mapped === "inventory") {
            inputState.inventoryToggle = true;
            return;
        }
        if (mapped) {
            inputState[mapped] = true;
        }
        if (buildKeyMap[event.key]) {
            inputState.buildSelection = buildKeyMap[event.key];
        }
        if (event.key === "Escape") {
            inputState.buildSelection = null;
        }
        if (event.key === "r" || event.key === "R") {
            inputState.rotatePlacement = true;
        }
    });

    window.addEventListener("keyup", (event) => {
        const mapped = keyMap[event.key];
        if (mapped && mapped !== "inventory") {
            inputState[mapped] = false;
        }
        if (event.key === "r" || event.key === "R") {
            inputState.rotatePlacement = false;
        }
    });

    canvas.addEventListener("mousemove", (event) => {
        const rect = canvas.getBoundingClientRect();
        // Scale mouse coordinates to match canvas resolution when CSS resizes.
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        inputState.mouse.x = (event.clientX - rect.left) * scaleX;
        inputState.mouse.y = (event.clientY - rect.top) * scaleY;
        inputState.mouse.worldX = inputState.mouse.x;
        inputState.mouse.worldY = inputState.mouse.y;
    });

    canvas.addEventListener("mousedown", () => {
        inputState.mouse.clicked = true;
    });

    canvas.addEventListener("mouseup", () => {
        inputState.mouse.clicked = false;
    });

    return inputState;
}

