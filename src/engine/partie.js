import { loadBacklog } from "./backlog.js";
import { readFileSync } from "fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { CARTE_CAFE, createSaveState, saveGame, loadGame } from "./sauvegarde.js";
import { createGame, resolveVoteRound, validateVote } from "./partie-core.js";

export { createGame, resolveVoteRound, validateVote };

export const DEFAULT_SAVE_PATH = "sauvegarde.json";

/**
 * Convertit la réponse d'un joueur en carte numérique ou en carte café.
 * @param {string} answer Réponse saisie par le joueur.
 * @returns La valeur numérique saisie.
 */
export function parseCard(answer) {
    const text = answer.trim().toLowerCase();
    if (text === "cafe" || text === "café") {
        return CARTE_CAFE;
    }
    return Number(text);
}

/**
 * Initialise un vote avec une valeur nulle pour chaque joueur.
 * @param {string[]} players Pseudos des joueurs qui participent au vote.
 * @returns Votes indexés par pseudo.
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
 * Demande à chaque joueur de voter sans révéler les votes avant la fin du tour.
 * @param {string} prompt Texte affiché avant la saisie des votes.
 * @param {Record<string, null|number|string>} votes Votes initialisés par pseudo.
 * @param {(number|string)[]} allowedCards Cartes autorisées pour cette partie.
 * @returns Votes saisis, indexés par pseudo.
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
 * Charge un backlog et lance son estimation avec les joueurs et les règles indiqués.
 * La partie est sauvegardée si tous les joueurs choisissent la carte café.
 * @param {string} backlog Chemin du fichier JSON contenant le backlog.
 * @param {string[]} players Pseudos des joueurs.
 * @param {(number|string)[]} cards Cartes autorisées pendant la partie.
 * @param {string} rule Règle de validation des votes.
 * @param {string} [savePath=DEFAULT_SAVE_PATH] Chemin de sauvegarde en cas de pause.
 * @returns Résultat de la partie et estimations validées.
 */
export async function gameLoop(backlog, players, cards, rule, savePath = DEFAULT_SAVE_PATH) {
    const loaded_backlog = loadBacklog(readFileSync(backlog));
    const loaded_players = createGame(players.length, players).pseudos;
    const state = createSaveState(loaded_players, rule, cards, loaded_backlog, [], 0);
    return playFeatures(state, savePath);
}

/**
 * Charge la sauvegarde existante et reprend l'estimation des fonctionnalités restantes.
 * @param {string} [savePath=DEFAULT_SAVE_PATH] Chemin du fichier de sauvegarde.
 * @returns Résultat de la reprise et estimations validées.
 */
export async function resumeGame(savePath = DEFAULT_SAVE_PATH) {
    const state = loadGame(savePath);
    console.log(`Reprise de la partie sauvegardée dans ${savePath}`);
    return playFeatures(state, savePath);
}

/**
 * Exécute les votes pour chaque fonctionnalité restante du backlog.
 * Une pause sauvegarde l'index courant; un consensus ajoute l'estimation et poursuit.
 * @param {{joueurs: string[], regle: string, cartes: (number|string)[], backlog: {projet?: string, fonctionnalites: {id: string, titre: string}[]}, estimations: {id: string, titre: string, difficulte: number}[], indexCourant: number}} state État courant de la partie.
 * @param {string} savePath Chemin utilisé pour enregistrer la partie en pause.
 * @returns Résultat de la partie et estimations validées.
 */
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
            const result = resolveVoteRound(Object.values(votes), regle, turn);
            if (result.status === "pause") {
                const saved = createSaveState(joueurs, regle, cartes, backlog, estimations, index);
                saveGame(saved, savePath);
                console.log(`\tTout le monde a joué café : partie sauvegardée dans ${savePath}. À plus tard !\n`);
                return { statut: "pause", estimations };
            }
            if (result.status === "retry") {
                console.log(`\tTous les joueurs doivent jouer café pour faire une pause : on revote.\n`);
                continue;
            }
            agreed = result.status === "consensus";
            if (result.status === "revote") {
                console.log(`\tAucun consensus n'a été atteint.\n`);
            } else {
                console.log(`\tLe consensus est atteint avec la valeur : ${result.value}\n`);
                estimations.push({ id: feature.id, titre: feature.titre, difficulte: result.value });
            }
            turn++;
        }
    }
    return { statut: "terminee", estimations };
}