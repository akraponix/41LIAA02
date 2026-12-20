import {
    CARTE_CAFE,
    completeEstimations,
    createGame,
    getIncompleteProgress,
    resolveVoteRound,
} from "../engine/partie-core.js";
import { loadBacklog } from "../engine/backlog.js";

const playersList = document.getElementById("playersList");
const gameForm = document.getElementById("gameForm");
const gameMessage = document.getElementById("gameMessage");
const ruleSelect = document.getElementById("ruleSelect");
const setupSection = document.getElementById("setupSection");
const backlogForm = document.getElementById("backlogForm");
const backlogFile = document.getElementById("backlogFile");
const backlogMessage = document.getElementById("backlogMessage");
const gameSection = document.getElementById("gameSection");
const featureHeading = document.getElementById("featureHeading");
const gameProgress = document.getElementById("gameProgress");
const votePrompt = document.getElementById("votePrompt");
const cardChoices = document.getElementById("cardChoices");
const handoff = document.getElementById("handoff");
const handoffMessage = document.getElementById("handoffMessage");
const roundResult = document.getElementById("roundResult");
const revealedVotes = document.getElementById("revealedVotes");
const resultMessage = document.getElementById("resultMessage");
const finalSummary = document.getElementById("finalSummary");
const estimationsList = document.getElementById("estimationsList");
const downloadPauseExportButton = document.getElementById("downloadPauseExportButton");

const rules = [
    {"back": "strict", "label": "Stricte"},
    {"back": "majority_absolute", "label": "Majorité absolue"}
];
const cards = [1, 2, 3, 5, 8, 13, 20, 40, 100, CARTE_CAFE];
let importedBacklog = null;
let importedProgress = null;
let game = null;

for (const ruleOption of rules) {
    const option = document.createElement("option");
    option.value = ruleOption.back;
    option.textContent = ruleOption.label;
    ruleSelect.appendChild(option);
}

function addPlayer() {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    const input = document.createElement("input");
    input.type = "text";
    input.name = "playerName";
    input.placeholder = "Nom du joueur";
    input.setAttribute("aria-label", "Nom du joueur");
    cell.appendChild(input);
    row.appendChild(cell);
    playersList.appendChild(row);
}

document.getElementById("addPlayerBtn").addEventListener("click", addPlayer);
addPlayer(); addPlayer(); // Ajoute deux joueurs par défaut au chargement de la page

backlogForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    backlogMessage.textContent = "";
    backlogMessage.removeAttribute("role");
    importedBacklog = null;
    importedProgress = null;

    const file = backlogFile.files[0];
    if (!file) {
        backlogMessage.textContent = "Sélectionnez un fichier JSON.";
        backlogMessage.setAttribute("role", "alert");
        return;
    }

    try {
        const content = await file.text();
        let source;
        try {
            source = JSON.parse(content);
        } catch {
            throw new Error("Le fichier n'est pas un JSON valide.");
        }
        const importedFeatures = Array.isArray(source?.estimations)
            ? source.estimations
            : Array.isArray(source?.fonctionnalites) ? source.fonctionnalites : null;
        const isEstimationExport = Array.isArray(source?.estimations)
            || importedFeatures?.some((feature) =>
                feature && Object.prototype.hasOwnProperty.call(feature, "difficulte"));

        if (isEstimationExport) {
            if (!Array.isArray(importedFeatures)) {
                throw new Error("L'export ne contient pas de liste de fonctionnalités.");
            }
            const progress = getIncompleteProgress(importedFeatures);
            const backlog = loadBacklog(JSON.stringify({
                projet: source.projet,
                fonctionnalites: importedFeatures.map(({ id, titre }) => ({ id, titre })),
            }));

            if (source.regle && !rules.some((option) => option.back === source.regle)) {
                throw new Error("La règle de vote dans l'export est inconnue.");
            }
            importedProgress = { ...progress, rule: source.regle };
            importedBacklog = backlog;
            if (source.regle) {
                ruleSelect.value = source.regle;
            }
            const resumeFeature = importedBacklog.fonctionnalites[importedProgress.featureIndex];
            backlogMessage.textContent =
                `Export « ${importedBacklog.projet || "Sans nom"} » importé. Reprise à la fonctionnalité « ${resumeFeature.titre} ».`;
        } else {
            importedBacklog = loadBacklog(content);
            backlogMessage.textContent = `Backlog « ${importedBacklog.projet || "Sans nom"} » importé : ${importedBacklog.fonctionnalites.length} fonctionnalité(s).`;
        }
        backlogMessage.setAttribute("role", "status");
    } catch (error) {
        importedBacklog = null;
        importedProgress = null;
        backlogMessage.textContent = error.message;
        backlogMessage.setAttribute("role", "alert");
    }
});

function startRound() {
    const feature = game.backlog.fonctionnalites[game.featureIndex];
    game.currentPlayerIndex = 0;
    game.votes = [];
    featureHeading.textContent = feature.titre;
    gameProgress.textContent = `Fonctionnalité ${game.featureIndex + 1} sur ${game.backlog.fonctionnalites.length} · Tour ${game.turn}`;
    votePrompt.textContent = `Au tour de ${game.players[0]}. Choisissez une carte.`;
    handoff.hidden = true;
    roundResult.hidden = true;
    finalSummary.hidden = true;
    cardChoices.replaceChildren();
    for (const card of cards) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = card === CARTE_CAFE ? "Café" : String(card);
        button.addEventListener("click", () => submitVote(card));
        cardChoices.appendChild(button);
    }
    cardChoices.hidden = false;
}

function submitVote(card) {
    game.votes.push(card);
    game.currentPlayerIndex += 1;
    cardChoices.hidden = true;
    votePrompt.textContent = "";

    if (game.currentPlayerIndex < game.players.length) {
        const nextPlayer = game.players[game.currentPlayerIndex];
        handoffMessage.textContent = `Vote enregistré sans être révélé. Passez l'écran à ${nextPlayer}.`;
        document.getElementById("handoffButton").textContent = `Continuer avec ${nextPlayer}`;
        handoff.hidden = false;
        return;
    }

    revealVotes();
}

document.getElementById("handoffButton").addEventListener("click", () => {
    handoff.hidden = true;
    votePrompt.textContent = `Au tour de ${game.players[game.currentPlayerIndex]}. Choisissez une carte.`;
    cardChoices.hidden = false;
});

function revealVotes() {
    handoff.hidden = true;
    revealedVotes.replaceChildren();
    game.players.forEach((player, index) => {
        const item = document.createElement("li");
        const vote = game.votes[index] === CARTE_CAFE ? "Café" : game.votes[index];
        item.textContent = `${player} : ${vote}`;
        revealedVotes.appendChild(item);
    });

    const result = resolveVoteRound(game.votes, game.rule, game.turn);
    game.roundStatus = result.status;
    downloadPauseExportButton.hidden = result.status !== "pause";
    if (result.status === "pause") {
        resultMessage.textContent = "Tous les joueurs ont choisi Café. Vous pouvez télécharger l'export de la partie.";
        document.getElementById("continueGameButton").textContent = "Reprendre la partie";
    } else if (result.status === "retry") {
        resultMessage.textContent = "Pour faire une pause, tous les joueurs doivent choisir Café. Recommencez ce tour.";
        document.getElementById("continueGameButton").textContent = "Recommencer le tour";
    } else if (result.status === "revote") {
        resultMessage.textContent = "Aucun consensus : échangez puis revotez.";
        document.getElementById("continueGameButton").textContent = "Nouveau tour";
    } else {
        const feature = game.backlog.fonctionnalites[game.featureIndex];
        game.estimations.push({ id: feature.id, titre: feature.titre, difficulte: result.value });
        resultMessage.textContent = `Consensus atteint : difficulté ${result.value}.`;
        document.getElementById("continueGameButton").textContent =
            game.featureIndex + 1 < game.backlog.fonctionnalites.length
                ? "Fonctionnalité suivante"
                : "Terminer la partie";
    }

    roundResult.hidden = false;
}

function showFinalSummary() {
    featureHeading.textContent = "Partie terminée";
    gameProgress.textContent = "";
    votePrompt.textContent = "";
    cardChoices.hidden = true;
    handoff.hidden = true;
    roundResult.hidden = true;
    estimationsList.replaceChildren();
    for (const estimation of game.estimations) {
        const item = document.createElement("li");
        item.textContent = `${estimation.titre} : ${estimation.difficulte}`;
        estimationsList.appendChild(item);
    }
    finalSummary.hidden = false;
}

document.getElementById("continueGameButton").addEventListener("click", () => {
    if (game.roundStatus === "consensus") {
        game.featureIndex += 1;
        game.turn = 1;
        if (game.featureIndex === game.backlog.fonctionnalites.length) {
            showFinalSummary();
            return;
        }
    } else if (game.roundStatus === "revote") {
        game.turn += 1;
    } else if (game.roundStatus === "pause") {
        game.turn = 1;
    }
    startRound();
});

document.getElementById("backToSetupButton").addEventListener("click", () => {
    game = null;
    gameSection.hidden = true;
    setupSection.hidden = false;
    gameMessage.textContent = "";
    gameMessage.removeAttribute("role");
});

function downloadJsonExport(exportData) {
    const projectName = String(exportData.projet)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "projet";
    const file = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `estimations-${projectName}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.getElementById("downloadExportButton").addEventListener("click", () => {
    downloadJsonExport({
        projet: game.backlog.projet || "Sans nom",
        regle: game.rule,
        fonctionnalites: game.estimations.map((estimation) => ({ ...estimation })),
    });
});

downloadPauseExportButton.addEventListener("click", () => {
    downloadJsonExport({
        projet: game.backlog.projet || "Sans nom",
        regle: game.rule,
        fonctionnalites: completeEstimations(game.backlog, game.estimations),
    });
});

gameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    gameMessage.textContent = "";
    gameMessage.removeAttribute("role");

    if (!importedBacklog) {
        gameMessage.textContent = "Importez un backlog avant de lancer la partie.";
        gameMessage.setAttribute("role", "alert");
        return;
    }

    const pseudos = Array.from(gameForm.querySelectorAll('input[name="playerName"]'))
        .map((input) => input.value);

    try {
        const partie = createGame(pseudos.length, pseudos);
        game = {
            players: partie.pseudos,
            backlog: importedBacklog,
            rule: importedProgress?.rule ?? ruleSelect.value,
            featureIndex: importedProgress?.featureIndex ?? 0,
            turn: 1,
            votes: [],
            estimations: importedProgress?.estimations ?? [],
        };
        setupSection.hidden = true;
        gameSection.hidden = false;
        startRound();
    } catch (error) {
        gameMessage.textContent = error.message;
        gameMessage.setAttribute("role", "alert");
    }
});