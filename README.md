# Alien’s Aliens Invaders

[**Jouer sur GitHub Pages**](https://speccy88.github.io/aliens-aliens-invaders/)

Ce jeu de tir en pixel art reprend le [projet original sur p5.js](https://editor.p5js.org/speccy88/sketches/hUoQ8AmcZ). Appuie sur **Générer** ou sur la touche **G** pour créer une formation. **Jouer** lance le combat contre les aliens affichés. Sélectionne un alien sur l’écran d’accueil pour l’adopter.

## Commandes

| Action | Écran tactile | Clavier ou souris |
| --- | --- | --- |
| Déplacer le vaisseau | Glisser sur le terrain ou maintenir une flèche | Flèches gauche et droite, A et D |
| Viser et tirer | Glisser le doigt sur le terrain | Maintenir le clic et déplacer la souris |
| Tirer en continu | Maintenir **TIR** ou activer **AUTO** | Maintenir Espace ou activer le tir automatique dans les réglages |
| Suspendre et reprendre | Bouton de pause et **Reprendre** | P ou Échap |

La partie se met en pause quand la fenêtre perd le focus. Pour reprendre sur un autre format d’écran, le jeu adapte la taille du terrain en conservant les positions des adversaires.

## Progression

- Les réglages proposent sept tailles de formation, de 18 à 40 aliens. Le style **Rétro**, actif par défaut, génère des aliens symétriques de 15 × 15 pixels. Le corps, les antennes, les bras, les pattes et les yeux sont tirés séparément. Le jeu vérifie les silhouettes indépendamment des couleurs pour éviter les répétitions dans une vague et d’une vague à la suivante.
- Dans **Réglages → Couleurs**, le mode **Multicolore** associe à chaque alien une couleur principale et deux couleurs contrastantes pour les motifs, les pinces et les pattes. **Par rangée** donne aux aliens d’une même ligne une couleur principale commune. **Une par alien** et **Vert** conservent les teintes de la version 2.1.
- Le style **Illustré** combine 24 silhouettes avec des variations de forme et de couleur. **Original** reprend la génération symétrique de sprites de 6 à 8 pixels. **Mixte** alterne les deux styles.
- Les trois niveaux de difficulté modifient la vitesse de la formation, la fréquence des tirs et la résistance du boss. Il est possible de désactiver le boss.
- Les abris arrêtent les tirs ennemis et se dégradent sous les impacts. Les tirs du joueur peuvent les traverser et intercepter des projectiles. Si la formation atteint la ligne pointillée ou que le joueur perd sa dernière vie, la vague est perdue.
- Un OVNI doré transporte l’une des 22 armes temporaires. Les éliminations rapprochées augmentent le multiplicateur de points jusqu’à cinq fois.
- Une victoire permet de passer à la vague suivante avec le score acquis et une vie supplémentaire, sans dépasser trois vies. **Réessayer** rétablit la formation, le score et les vies du début de la vague.

## Collection et sauvegarde

La collection, le record et les préférences sont enregistrés dans le stockage local du navigateur. Dans **Collection**, sélectionne un alien pour le renommer, copier son code ou en faire ton ailier. L’ailier tire une impulsion supplémentaire toutes les six salves.

Les codes d’adoption à 14 caractères respectent la casse. Pour récupérer un alien de l’éditeur p5.js, copie son code et entre-le dans **Collection**. Le code conserve les couleurs et les deux poses de l’alien, y compris pour les adoptions des versions précédentes. Les noms personnalisés restent sur l’appareil. L’éditeur p5.js et GitHub Pages ont des espaces de stockage distincts.

## Exécution locale

Le jeu utilise Canvas 2D, les événements de pointeur et Web Audio. Les images et les polices sont incluses. Aucun gestionnaire de paquets ni service externe n’est nécessaire pour la nouvelle version.

Depuis la racine du dépôt, lancer un serveur statique avec Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir [le jeu sur le serveur local](http://127.0.0.1:8000/). Les [fichiers d’origine](original/) restent disponibles dans une [version p5.js jouable](https://speccy88.github.io/aliens-aliens-invaders/original/) qui charge p5.js 1.11.12 depuis jsDelivr.

## Code et tests

- `aliens.js` génère les formations, encode les aliens et conserve les poses déjà dessinées.
- `combat.js` simule le combat à 60 pas par seconde, indépendamment de la fréquence de rafraîchissement.
- `game.js` gère les entrées, les effets sonores, les menus, la collection et la sauvegarde.
- `tests/arcade.test.cjs` vérifie la variété des silhouettes, les poses animées et la réimportation des codes.
- `tests/colors.test.cjs` vérifie les palettes, la stabilité des couleurs et la compatibilité avec les adoptions de la version 2.1.
- `tests/game.test.cjs` vérifie les codes, les grilles, les combats sur les deux formats de terrain et les tirs de l’ailier.

Exécuter les tests avec Node.js 20 ou une version plus récente.

```sh
node --test
```

Les polices [Jersey 10](assets/Jersey10-OFL.txt) et [IBM Plex Mono](assets/IBMPlexMono-OFL.txt) sont distribuées sous licence SIL Open Font License 1.1.
