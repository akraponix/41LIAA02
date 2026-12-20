import { readFileSync, writeFileSync } from "fs";
import { CARTE_CAFE } from "./partie-core.js";

export function isCoffeeBreak(votes) {
    const values = Object.values(votes);
    return values.length > 0 && values.every((vote) => vote === CARTE_CAFE);
}

export function createSaveState(players, rule, cards, backlog, estimations, currentIndex) {
    return {
        joueurs: [...players],
        regle: rule,
        cartes: [...cards],
        backlog: backlog,
        estimations: estimations.map((e) => ({ ...e })),
        fonctionnaliteCourante: backlog.fonctionnalites[currentIndex]?.id ?? null,
        indexCourant: currentIndex,
    };
}

export function serializeGame(state) {
    return JSON.stringify(state, null, 2);
}

export function deserializeGame(text) {
    let state;
    try {
        state = JSON.parse(text);
    } catch {
        throw new Error("La sauvegarde n'est pas un JSON valide");
    }
    if (!Array.isArray(state.joueurs) || state.joueurs.length < 2) {
        throw new Error("La sauvegarde doit contenir au moins 2 joueurs");
    }
    if (typeof state.regle !== "string") {
        throw new Error("La sauvegarde doit contenir une règle de vote");
    }
    if (!state.backlog || !Array.isArray(state.backlog.fonctionnalites)) {
        throw new Error("La sauvegarde doit contenir un backlog");
    }
    if (!Array.isArray(state.estimations)) {
        throw new Error("La sauvegarde doit contenir les estimations déjà faites");
    }
    const nbFeatures = state.backlog.fonctionnalites.length;
    if (!Number.isInteger(state.indexCourant) || state.indexCourant < 0 || state.indexCourant > nbFeatures) {
        throw new Error("La fonctionnalité courante de la sauvegarde est invalide");
    }
    return state;
}

export function saveGame(state, path) {
    writeFileSync(path, serializeGame(state), "utf-8");
}

export function loadGame(path) {
    return deserializeGame(readFileSync(path, "utf-8"));
}
