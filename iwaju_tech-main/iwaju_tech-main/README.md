# IWAJU Platform

Plateforme React + Vite qui fusionne deux experiences IWAJU adaptees pour telephone, PC et Smart TV :

- **Maitre du clavier** : un jeu de frappe affiche sur l'ecran principal, controle depuis un telephone.
- **Tableau IWAJU** : un tableau de dessin plein ecran synchronise en temps reel avec une telecommande mobile.

L'application finale se trouve dans le dossier `iwaju-platform/`.

## Apercu

![Menu IWAJU Platform](./land.png)

![Maitre du clavier](./keyboard.png)

![Tableau IWAJU](./dessin.png)

## Fonctionnalites

- Menu principal responsive pour choisir le module.
- Routes separees pour les vues TV et les controles mobiles.
- Interface utilisable sur telephone, ordinateur et Smart TV.
- Navigation clavier / telecommande avec focus visible.
- Mode plein ecran via le bouton dedie ou la touche `F`.
- Synchronisation temps reel avec Supabase.
- Panneau de journaux techniques exportable en JSON.

## Structure

```text
.
+-- iwaju-platform/          # Application fusionnee principale
+-- Iwaju-Keyboard-Master/   # Projet source Keyboard Master
+-- iwaju-board/             # Projet source IWAJU Board
+-- land.png                 # Image du menu principal
+-- keyboard.png             # Image du module clavier
+-- dessin.png               # Image du module tableau
+-- RAPPORT.md               # Rapport technique detaille
```

## Routes principales

```text
/                       Menu d'accueil
/keyboard-master        Vue TV du jeu de frappe
/keyboard-master/remote Telecommande mobile du jeu de frappe
/board                  Vue TV du tableau
/board/remote           Controle mobile du tableau
```

## Installation

```bash
cd iwaju-platform
npm install
npm run dev
```

Par defaut, Vite lance l'application sur :

```text
http://localhost:5173/
```

Pour tester depuis un telephone ou une Smart TV connectes au meme reseau, lancer :

```bash
npm run dev -- --host 0.0.0.0
```

Puis ouvrir l'URL reseau affichee par Vite.

## Configuration Supabase

Le fichier `.env` de `iwaju-platform/` doit contenir les variables suivantes :

```env
VITE_KEYBOARD_SUPABASE_URL=
VITE_KEYBOARD_SUPABASE_ANON_KEY=
VITE_BOARD_SUPABASE_URL=
VITE_BOARD_SUPABASE_ANON_KEY=
```

Le module clavier utilise une table `sessions`. Le module tableau utilise Supabase Realtime Broadcast pour synchroniser les traits de dessin.

Un fichier SQL d'aide est disponible ici :

```text
iwaju-platform/SUPABASE_SETUP.sql
```

## Build production

```bash
cd iwaju-platform
npm run build
```

Pour previsualiser le build :

```bash
npm run preview
```

## Verification

Les commandes suivantes ont ete utilisees pour verifier la plateforme :

```bash
npm run lint
npm run build
```

## Notes Smart TV et responsive

L'interface a ete ajustee pour :

- eviter le rendu mobile en miniature ;
- adapter les grilles et les barres d'outils aux petits ecrans ;
- agrandir les controles sur grands ecrans et Smart TV ;
- conserver des zones tactiles confortables ;
- garder les textes lisibles sans debordement.

Le rapport complet du travail technique est disponible dans `RAPPORT.md`.


L'app est dispo sur:

```Netlify
https://challenge-tech-iwaju-tech.netlify.app/
```