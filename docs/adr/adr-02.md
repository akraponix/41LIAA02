# ADR-02 : décisions sur les règles de validation

- **Date** : 2026-12-20
- **Auteurs** : Hugo BENA, Raphaël LE BARBIER

## Contexte

Il fallait inventer si besoin des règles de validation de votes pour le jeu du planning poker.

## Options envisagées

1. **Présence d'une carte “?” entraîne un revote** 

## Décision

On a choisi d'entraîner un revote à la moindre présence d'une carte “?” car cela permet de mettre le jeu en pause, que ce soit pour qu'un joueur dise explicitement qu'il souhaite une pause ou qu'il n'ait pas compris la question ou qu'il ait besoin de plus de temps pour réfléchir à sa réponse.

## Conséquences

- Positives : Très clair dans ses intentions
- **Négatives** (ce que l'on accepte de perdre) : Ralonge le jeu car il se joue sur un même ordinateur
- Ce qui nous ferait revenir sur cette décision : L'introduction d'une option de pause explicite dans le jeu.
