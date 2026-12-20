# ADR-01 : choix du langage et de l'organisation du code

> 8 à 12 lignes suffisent. ADR-01 : choix du langage et de l'organisation du code. ADR-02 : décisions sur les règles de validation.

- **Date** : 2026-12-20
- **Auteurs** : Hugo BENA, Raphaël LE BARBIER

## Contexte

Il fallait choisir un langage de programmation pour implémenter le jeu de planning poker.

## Options envisagées

1. **JavaScript** : interface web / mise en place avec les nodes_modules et absence de typage
2. **Python** : Plus simple d'utilisation / Déploiement d el'interface moins simple

## Décision

On a rapidement choisi JavaScript car l'interface web nous est plus simple du fait de notre parcours, et on maitrise tout autant JavaScript que Python.

## Conséquences

- Positives : Très simple d'utilisation
- **Négatives** (ce que l'on accepte de perdre) : Car on a pas utilisé TypeScript, on perd la vérification de type à la compilation, mais on a pas eu de problème de ce genre sur ce projet.
- Ce qui nous ferait revenir sur cette décision : Pas grand chose à part un scope de projet beaucoup plus large que prévu.
