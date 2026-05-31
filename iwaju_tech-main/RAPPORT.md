# Rapport Technique - IWAJU Platform

## 1. Architecture des projets originaux

### IWAJU Keyboard Master
Application React + Vite avec React Router. La route `/` affiche `TVDisplay`, qui cree une session Supabase dans la table `sessions`, genere un code de salle et ecoute les mises a jour Realtime sur `last_keypress`. La route `/remote` affiche `RemoteControl`, puis `Keyboard`, qui envoie les touches du clavier virtuel et du D-pad vers Supabase.

### IWAJU Board
Application React + Vite centree sur un canvas plein ecran. `App.jsx` gere la vue TV et `MobileDrawer.jsx` gere la vue mobile via `?mode=mobile&session=...`. La synchronisation utilise Supabase Realtime Broadcast sur un channel `board-{sessionId}`. `QRPanel.jsx` affiche le QR code de connexion mobile.

## 2. Points communs entre les deux projets
- React + Vite.
- Interfaces plein ecran avec controle mobile.
- Supabase comme couche temps reel.
- Interaction principale deportee depuis un smartphone vers une vue TV.
- Besoin de focus visible, gros boutons et navigation clavier/telecommande.

## 3. Differences
- Keyboard Master persiste les sessions dans une table Supabase et transmet les touches par `postgres_changes`.
- IWAJU Board utilise des broadcasts Realtime sans table metier pour les traits de dessin.
- Keyboard Master utilise React Router; Board utilisait les query params pour separer TV/mobile.
- Board manipule un canvas et des evenements pointer/touch, Keyboard manipule surtout des boutons et du texte.

## 4. Problemes identifies pour Smart TV

### Problemes de navigation
- Plusieurs elements cliquables n'avaient pas de strategie D-pad claire. Solution: boutons focusables, `tabIndex`, styles `:focus` visibles, gestion globale de `Enter`, `Escape`, `Backspace`, `f/F`.
- Des interactions etaient pensees souris/tactile. Solution: boutons larges, focus visible et commandes alternatives clavier.

### Problemes de compatibilite navigateur
- `ResizeObserver` dans Board pouvait poser probleme sur certains navigateurs TV. Solution: remplacement par `window.resize`.
- Les metas TV manquaient. Solution: ajout de `X-UA-Compatible` et viewport `width=1920`.
- La plateforme fusionnee evite le crash Supabase quand les variables d'environnement sont vides en utilisant des placeholders valides.

### Problemes de responsive
- Les tailles originales etaient parfois trop petites pour TV. Solution: CSS global avec police minimale, controles de 60px minimum et layout 1920x1080.
- Le focus pouvait deplacer ou masquer des controles. Solution: dimensions fixes et outlines externes.

### Problemes WebSocket/Supabase Realtime
- Les erreurs de connexion n'etaient pas toujours visibles. Solution: logs sur creation de session, connexion channel, reception de touches et actions de dessin.
- Les deux projets utilisent des strategies Realtime differentes. Solution: clients Supabase separes et prefixes d'environnement distincts dans `iwaju-platform`.

## 5. Systeme de logging
Un logger maison a ete ajoute dans les deux projets originaux et dans `iwaju-platform`. Il conserve les entrees en memoire, logue dans la console, capture `window.onerror` et `window.onunhandledrejection`, expose `getLogs()` et telecharge un JSON. Un bouton `Logs` ouvre une modal avec les entrees courantes et un bouton de telechargement.

## 6. Architecture de la plateforme fusionnee
`iwaju-platform` est une nouvelle application React + Vite avec React Router v6:
- `/` affiche `HomeMenu`.
- `/keyboard-master` affiche la vue TV du jeu de frappe.
- `/keyboard-master/remote` affiche le controle mobile.
- `/board` affiche la vue TV du tableau.
- `/board/remote` affiche la vue mobile de dessin.

Les modules sont ranges dans `src/modules/keyboard-master` et `src/modules/board`. Les styles Smart TV globaux sont dans `src/styles/tv.css`. Les variables Supabase sont separees entre `VITE_KEYBOARD_*` et `VITE_BOARD_*`.

## 7. Limites restantes
- Tests reels sur Smart TV physique non effectues, environnement non disponible.
- Les valeurs Supabase ne sont pas presentes dans les fichiers visibles; `.env` contient donc des emplacements a remplir.
- Les schemas Supabase attendus restent ceux des projets originaux: table `sessions` pour Keyboard Master et Realtime Broadcast actif pour Board.

## 8. Instructions d'installation

```bash
cd iwaju-platform
npm install
# Remplir les variables dans .env
npm run dev
```

Pour le build production :

```bash
npm run build
```
