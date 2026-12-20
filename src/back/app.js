import { existsSync } from "fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { gameLoop, resumeGame, DEFAULT_SAVE_PATH } from "../engine/partie.js";
import { CARTE_CAFE } from "../engine/partie-core.js";

const cards = [1, 2, 3, 5, 8, 13, 20, 40, 100, CARTE_CAFE];
const rule = "strict";
const players = ["Alice", "Bob", "Charlie"];

async function askMenu() {
    const rl = createInterface({ input: stdin, output: stdout });
    try {
        console.log("1. Nouvelle partie");
        console.log("2. Reprendre la partie sauvegardée");
        while (true) {
            const answer = (await rl.question("Votre choix : ")).trim();
            if (answer === "1" || answer === "2") {
                return answer;
            }
        }
    } finally {
        rl.close();
    }
}

const choice = await askMenu();
if (choice === "2") {
    if (existsSync(DEFAULT_SAVE_PATH)) {
        await resumeGame(DEFAULT_SAVE_PATH);
    } else {
        console.log(`Aucune sauvegarde trouvée (${DEFAULT_SAVE_PATH}) : nouvelle partie.\n`);
        await gameLoop("exemples/exemple_backlog.json", players, cards, rule);
    }
} else {
    await gameLoop("exemples/exemple_backlog.json", players, cards, rule);
}
