import { describe, it, expect } from 'vitest';
import { validateVote, resolveVoteRound } from '../src/engine/partie.js';
import { completeEstimations, getIncompleteProgress } from '../src/engine/partie-core.js';

describe('Valider un vote', () => {
    it('test_CA_02_01_strict_tour_1', () => {
        const rule = "strict";
        const turn = 1;
        const votes = [5,5,5];

        const result = validateVote(votes, rule, turn);

        expect(result).toBe(5);
    });

    it('test_CA_03_01_strict_tour_2', () => {
        const rule = "strict";
        const turn = 2;
        const votes = [5,5,8];

        const result = validateVote(votes, rule, turn);

        expect(result).toBe(-1);
    });

    it('test_CA_02_01_majorite_nette_sans_unanimite', () => {
        const rule = "majority_absolute";
        const turn = 1;
        const votes = [5,8,8,8];

        const result = validateVote(votes, rule, turn);

        expect(result).toBe(-1);
    });

    it('test_CA_02_01_majorite_nette_avec_unanimite', () => {
        const rule = "majority_absolute";
        const turn = 1;
        const votes = [8,8,8,8];

        const result = validateVote(votes, rule, turn);

        expect(result).toBe(8);
    });

    it('test_CA_07_01_majorite_nette_consensus_tour_2', () => {
        const rule = "majority_absolute";
        const turn = 2;
        const votes = [5,8,8,8];

        const result = validateVote(votes, rule, turn);

        expect(result).toBe(8);
    });

    it('test_CA_07_01_majorite_nette_egalite_tour_2', () => {
        const rule = "majority_absolute";
        const turn = 2;
        const votes = [5,5,8,8];

        const result = validateVote(votes, rule, turn);

        expect(result).toBe(-1);
    });
});

describe('Déterminer le résultat d’un tour', () => {
    it('met la partie en pause si tous les joueurs choisissent café', () => {
        expect(resolveVoteRound(["cafe", "cafe"], "strict", 1))
            .toEqual({ status: "pause" });
    });

    it('recommence le tour si seul un joueur choisit café', () => {
        expect(resolveVoteRound([5, "cafe"], "strict", 1))
            .toEqual({ status: "retry" });
    });

    it('retourne la difficulté consensuelle', () => {
        expect(resolveVoteRound([5, 8, 8, 8], "majority_absolute", 2))
            .toEqual({ status: "consensus", value: 8 });
    });
});

describe('Compléter les estimations pour l’export', () => {
    it('marque les fonctionnalités non estimées à -1', () => {
        const backlog = {
            fonctionnalites: [
                { id: "F1", titre: "Déjà estimée" },
                { id: "F2", titre: "En pause" },
            ],
        };
        const estimations = [
            { id: "F1", titre: "Déjà estimée", difficulte: 5 },
        ];

        expect(completeEstimations(backlog, estimations)).toEqual([
            { id: "F1", titre: "Déjà estimée", difficulte: 5 },
            { id: "F2", titre: "En pause", difficulte: -1 },
        ]);
    });
});

describe('Reprendre un export incomplet', () => {
    it('reprend à la première fonctionnalité estimée à -1', () => {
        const features = [
            { id: "F1", titre: "Terminée", difficulte: 5 },
            { id: "F2", titre: "À reprendre", difficulte: -1 },
            { id: "F3", titre: "À venir", difficulte: -1 },
        ];

        expect(getIncompleteProgress(features)).toEqual({
            featureIndex: 1,
            estimations: [
                { id: "F1", titre: "Terminée", difficulte: 5 },
            ],
        });
    });
});