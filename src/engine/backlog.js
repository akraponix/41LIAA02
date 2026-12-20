/**
 * Charge un backlog à partir d'une chaîne de caractères JSON.
 * @param {string} backlog 
 * @returns l'objet backlog chargé
 */
export function loadBacklog(backlog) {
    let json;
    try {
        json = JSON.parse(backlog);
    } catch {
        throw new Error("Le backlog n'est pas un JSON valide");
    }
    //backlog vide
    if (!json || typeof json !== "object" || Array.isArray(json)
        || !Array.isArray(json.fonctionnalites) || json.fonctionnalites.length === 0) {
        throw new Error("Le backlog est vide");
    }
    //on doit vérifier que chaque fonctionnalité a un id et un titre
    for (const f of json.fonctionnalites) {
        if (!f || typeof f !== "object"
            || typeof f.id !== "string" || typeof f.titre !== "string") {
            throw new Error("Chaque fonctionnalité doit avoir un id et un titre");
        }
    }
    return json;
}