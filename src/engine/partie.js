import { loadBacklog } from "./backlog.js";
import { readFileSync } from "fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { CARTE_CAFE, isCoffeeBreak, createSaveState, saveGame, loadGame } from "./sauvegarde.js";

export const DEFAULT_SAVE_PATH = "sauvegarde.json";

export function parseCard(answer) {
    const text = answer.trim().toLowerCase();
    if (text === "cafe" || text === "café") {
        return CARTE_CAFE;
    }
    return Number(text);
}

/**
 * Crée une partie avec un nombre de joueurs et leurs pseudos.
 * @param {int} nb 
 * @param {string[]} pseudos 
 * @returns le nombre de joueurs et leurs pseudos
 */
export function createGame(nb, pseudos) {
    if (pseudos.length !== nb) {
        throw new Error("Le nombre de pseudos ne correspond pas au nombre de joueurs");
    }
    if (nb < 2) {
        throw new Error("Il faut au moins 2 joueurs pour créer une partie");
    }
    for (const pseudo of pseudos) {
        if (typeof pseudo !== "string" || pseudo.trim() === "") {
            throw new Error("Chaque pseudo doit être une chaîne de caractères non vide");
        }
    }
    const uniques = new Set(pseudos.map((p) => p.trim().toLowerCase()));
    if (uniques.size !== pseudos.length) {
        throw new Error("Les pseudos doivent être uniques");
    }
    return { nb, pseudos };
}

/**
 * Valide un vote en fonction de la règle et du tour.
 * Table de décision :
 * - strict : validé, voire ligne 1
 * - strict : revote, voire ligne 2
 * - majorité nette : revote, voire ligne 3
 * - majorité nette : validé, voire ligne 4
 * - majorité nette : validé, voire ligne 5
 * - majorité nette : revote, voire ligne 6
 * @param {number[]} votes 
 * @param {string} rule 
 * @param {int} turn 
 * @returns le résultat du vote ou -1 si aucun consensus n'est atteint
 */
export function validateVote(votes, rule, turn) {
    if (turn < 1) {
        throw new Error("Le tour doit être supérieur ou égal à 1");
    }
    if (turn === 1) {
        if (votes.every( (val, i, arr) => val === arr[0] )) {
            return votes[0];
        }
        return -1;
    }
    if (rule === "strict") {
        if (votes.every( (val, i, arr) => val === arr[0] )) {
            return votes[0];
        }
        return -1;
    }
    if (rule === "majority_absolute") {
        const counts = {};
        for (const vote of votes) {
            counts[vote] = (counts[vote] || 0) + 1;
        }
        const max = Math.max(...Object.values(counts));
        if (max > votes.length / 2) {
            return parseInt(Object.keys(counts).find((key) => counts[key] === max));
        }
        return -1;
    }
}

/**
 * Crée un vote pour les joueurs donnés.
 * @param {string[]} players 
 * @returns l'objet votes avec les pseudos des joueurs comme clés et null comme valeur initiale
 */
export function createVote(players){
    if (!Array.isArray(players) || players.length < 2) {
        throw new Error("Il faut au moins 2 joueurs pour créer un vote");
    }
    const votes = {}
    for (const player of players) {
        votes[player] = null;
    }
    return votes;
}

/**
 * Soumet un vote caché pour chaque joueur.
 * @param {string} prompt 
 * @param {Object} votes 
 * @param {number[]} allowedCards 
 */
export async function submitHiddenVote(prompt, votes, allowedCards) {
    console.log(`Prompt: ${prompt}`);
    const rl = createInterface({
        input: stdin,
        output: stdout
    });
    try {
        for (const player of Object.keys(votes)) {
            let vote;

            while (true) {
                const answer = await rl.question(
                    `Joueur ${player}, saisissez votre vote : `
                );
                vote = parseCard(answer);
                if (allowedCards.includes(vote)) {
                    break;
                };
            }
            votes[player] = vote;
        }
        return votes;
    } finally {
        rl.close();
    }
}

/**
 * Boucle de jeu principale pour estimer les fonctionnalités.
 * Table de décision :
 * - strict : revote, voire ligne 2
 * - majorité nette : revote, voire ligne 3
 * - majorité nette : revote, voire ligne 6
 * @param {string} backlog 
 * @param {string[]} players 
 * @param {number[]} cards
 * @param {string} rule
 * @param {string} [savePath] fichier de sauvegarde écrit si tous les joueurs jouent café
 * @returns {Promise<{statut: string, estimations: Object[]}>} "terminee" ou "pause", et les estimations validées
 */
export async function gameLoop(backlog, players, cards, rule, savePath = DEFAULT_SAVE_PATH) {
    const loaded_backlog = loadBacklog(readFileSync(backlog));
    const loaded_players = createGame(players.length, players).pseudos;
    const state = createSaveState(loaded_players, rule, cards, loaded_backlog, [], 0);
    return playFeatures(state, savePath);
}

export async function resumeGame(savePath = DEFAULT_SAVE_PATH) {
    const state = loadGame(savePath);
    console.log(`Reprise de la partie sauvegardée dans ${savePath}`);
    return playFeatures(state, savePath);
}

async function playFeatures(state, savePath) {
    const { joueurs, regle, cartes, backlog } = state;
    const estimations = state.estimations.map((e) => ({ ...e }));
    console.log(`Planning Poker pour le projet : ${backlog.projet}`);
    console.log(`Règle de vote : ${regle}`);
    console.log(`Joueurs : ${joueurs.join(", ")}`);
    console.log(`Cartes disponibles : ${cartes.join(", ")}`);
    console.log(`Nombre de fonctionnalités à estimer : ${backlog.fonctionnalites.length}`);
    console.log(`Déjà estimées : ${estimations.length}\n`);
    for (let index = state.indexCourant; index < backlog.fonctionnalites.length; index++) {
        const feature = backlog.fonctionnalites[index];
        let turn = 1;
        let agreed = false;
        while (!agreed) {
            console.log(`Tour ${turn}: Estimation de la fonctionnalité "${feature.titre}" (ID: ${feature.id})`);
            let votes = createVote(joueurs);
            const prompt = `Estimation pour la fonctionnalité "${feature.titre}" (ID: ${feature.id})`;
            votes = await submitHiddenVote(prompt, votes, cartes);
            console.log("Votes:",JSON.stringify(votes));
            if (isCoffeeBreak(votes)) {
                const saved = createSaveState(joueurs, regle, cartes, backlog, estimations, index);
                saveGame(saved, savePath);
                console.log(`\tTout le monde a joué café : partie sauvegardée dans ${savePath}. À plus tard !\n`);
                return { statut: "pause", estimations };
            }
            if (Object.values(votes).includes(CARTE_CAFE)) {
                console.log(`\tTous les joueurs doivent jouer café pour faire une pause : on revote.\n`);
                continue;
            }
            const result = validateVote(Object.values(votes), regle, turn);
            agreed = result !== -1;
            if (result === -1) {
                console.log(`\tAucun consensus n'a été atteint.\n`);
            } else {
                console.log(`\tLe consensus est atteint avec la valeur : ${result}\n`);
                estimations.push({ id: feature.id, titre: feature.titre, difficulte: result });
            }
            turn++;
        }
    }
    return { statut: "terminee", estimations };
}