export const CARTE_CAFE = "cafe";

/**
 * Crée une partie avec un nombre de joueurs et leurs pseudos.
 * @param {number} nb
 * @param {Array.<string>} pseudos
 * @returns {Object} Partie contenant le nombre et les pseudos des joueurs.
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
    const uniques = new Set(pseudos.map((pseudo) => pseudo.trim().toLowerCase()));
    if (uniques.size !== pseudos.length) {
        throw new Error("Les pseudos doivent être uniques");
    }
    return { nb, pseudos };
}

/**
 * Valide un vote en fonction de la règle et du tour.
 * @param {Array.<(number|string)>} votes
 * @param {string} rule
 * @param {number} turn
 * @returns {number} La carte retenue ou -1 si aucun consensus n'est atteint.
 */
export function validateVote(votes, rule, turn) {
    if (turn < 1) {
        throw new Error("Le tour doit être supérieur ou égal à 1");
    }
    if (turn === 1 || rule === "strict") {
        return votes.every((vote) => vote === votes[0]) ? votes[0] : -1;
    }
    if (rule === "majority_absolute") {
        const counts = {};
        for (const vote of votes) {
            counts[vote] = (counts[vote] || 0) + 1;
        }
        const max = Math.max(...Object.values(counts));
        if (max > votes.length / 2) {
            return Number(Object.keys(counts).find((key) => counts[key] === max));
        }
        return -1;
    }
    return -1;
}

/**
 * Détermine l'issue d'un tour de vote, y compris les demandes de pause.
 * @param {Array.<(number|string)>} votes
 * @param {string} rule
 * @param {number} turn
 * @returns {Object} Résultat avec un statut et, en cas de consensus, la valeur retenue.
 */
export function resolveVoteRound(votes, rule, turn) {
    if (!Array.isArray(votes) || votes.length === 0) {
        throw new Error("Un tour doit contenir au moins un vote");
    }
    if (votes.every((vote) => vote === CARTE_CAFE)) {
        return { status: "pause" };
    }
    if (votes.includes(CARTE_CAFE)) {
        return { status: "retry" };
    }

    const result = validateVote(votes, rule, turn);
    return result === -1
        ? { status: "revote" }
        : { status: "consensus", value: result };
}

/**
 * Complète les estimations manquantes pour produire un export de backlog entier.
 * @param {Object} backlog Backlog contenant les fonctionnalités à estimer.
 * @param {Array.<Object>} estimations Estimations déjà validées.
 * @returns {Array.<Object>} Estimations complétées avec -1 pour les fonctionnalités non estimées.
 */
export function completeEstimations(backlog, estimations) {
    return backlog.fonctionnalites.map((feature, index) =>
        estimations[index] ?? {
            id: feature.id,
            titre: feature.titre,
            difficulte: -1,
        });
}

/**
 * Prépare la reprise d'un export incomplet à sa première fonctionnalité non estimée.
 * @param {Array.<Object>} fonctionnalites Fonctionnalités avec leur difficulté estimée.
 * @returns {Object} Index de la première estimation à -1 et estimations déjà validées.
 */
export function getIncompleteProgress(fonctionnalites) {
    if (!Array.isArray(fonctionnalites) || fonctionnalites.length === 0
        || fonctionnalites.some((feature) =>
            !feature || typeof feature.id !== "string"
            || typeof feature.titre !== "string"
            || !Number.isFinite(feature.difficulte))) {
        throw new Error("L'export doit contenir des fonctionnalités avec une estimation numérique.");
    }

    const featureIndex = fonctionnalites.findIndex((feature) => feature.difficulte === -1);
    if (featureIndex === -1) {
        throw new Error("Aucune fonctionnalité à reprendre : toutes les estimations sont renseignées.");
    }
    if (fonctionnalites.slice(featureIndex + 1).some((feature) => feature.difficulte !== -1)) {
        throw new Error("Les fonctionnalités estimées doivent précéder celles à reprendre.");
    }

    return {
        featureIndex,
        estimations: fonctionnalites.slice(0, featureIndex).map((feature) => ({
            id: feature.id,
            titre: feature.titre,
            difficulte: feature.difficulte,
        })),
    };
}
