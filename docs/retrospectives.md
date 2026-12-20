# Rétrospective

## Partie A : rétrospective de sprint (séance 3, une demi-page)

### Faits

| US prévues | US terminées | Points prévus | Points réalisés (vélocité) |
|---|---|---|---|
| US-01 (3), US-06 (20) | aucune | 23 | 0 |

Aucune des deux US ne passe notre DoD : pour US-01, le vote s'affiche dans le terminal donc il n'est pas vraiment caché et pour US-06, le nombre de joueurs et la règle sont écrits en dur dans `app.js`, l'organisateur ne peut pas les choisir. Par contre on a avancé sur le sprint 2 : US-02 (5), US-03 (8) et US-04 (8) sont codées et testées, soit 21 points faits.

### Start / Stop / Continue

| Start (commencer à faire) | Stop (arrêter de faire) | Continue (continuer à faire) |
|---|---|---|
| Écrire un test pour chaque US du sprint, pas seulement pour les règles de vote (US-06 n'en a aucun) | Commencer les US du sprint suivant alors que celles du sprint en cours ne sont pas finies | Écrire les tests avant le code et vérifier que la CI passe au vert avant de fusionner |

### Actions pour le sprint suivant (2 maximum)

| # | Action concrète et vérifiable | Comment saura-t-on qu'elle a été faite ? |
|---|---|---|
| 1 | Aucune US n'est fusionnée sur main sans au moins un test nommé (`test_CA_xx`) | Chaque US du sprint 2 a son test dans `tests/` et la CI de sa PR est verte |
| 2 | On termine US-01 et US-06 (vote masqué, choix des joueurs et de la règle) avant de prendre une nouvelle US | À la rétrospective de la séance 4, US-01 et US-06 sont comptées comme terminées et leurs commits passent avant ceux des nouvelles US dans l'historique Git |

### Réponses aux issues reçues

| Issue | Réponse (traitée, planifiée, ou refusée et pourquoi) |
|---|---|
| | |

On a pas eu d'autre binome...

### Intégration continue

Run de CI avec l'étape de documentation : <lien du run>

---

## Partie B : rétrospective de fin de projet (séance 4, 3 questions)

### 1. Estimation et réalité (3 US)

| US | Estimation (points) | Temps réel passé | Commentaire |
|---|---|---|---|
| | | | |

Conclusion sur l'estimation en difficulté (2 lignes) :

### 2. Une pratique

Parmi la programmation par paires, les tests écrits avant le code, l'intégration continue et la revue croisée : **laquelle vous a été la plus utile, laquelle vous a le plus gênés ?** Pourquoi, avec un exemple précis de votre projet (3 lignes) :

### 3. L'IA

- Tâches où elle a fait gagner du temps, et tâches où elle en a fait perdre (d'après `AI_LOG.md`) :
- Nombre de propositions rejetées ou corrigées :
- Ce que nous ferions différemment :
