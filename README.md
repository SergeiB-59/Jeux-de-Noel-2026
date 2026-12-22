# Minuit moins une

Le grand jeu de Noël : le PC affiche la partie sur la télé, chaque joueur joue avec son téléphone. De 2 à 8 joueurs, rien à installer sur les téléphones.

## Jouer

1. Télécharge le ZIP du jeu, clic droit, **Extraire tout**.
2. Branche le PC à la télé et connecte-le au Wi-Fi de la maison.
3. Double-clique sur **Lancer le jeu**. Une fenêtre noire s'ouvre (garde-la ouverte), puis l'écran de jeu apparaît dans le navigateur.
4. Au premier lancement, Windows peut demander d'autoriser l'accès au réseau : coche **les deux cases** (privé et public) et clique sur **Autoriser**. Sans cela, les téléphones ne peuvent pas se connecter.
5. Clique sur **Allumer le village**, puis chacun scanne le QR code avec son téléphone, sur le **même Wi-Fi** que le PC.

Le premier téléphone connecté est le **meneur** : il peut lancer, mettre en pause et passer les explications.
Au clavier du PC : `Entrée` lance ou passe, `Espace` met en pause, `F` passe en plein écran.

Sans fichier ZIP (Mac, Linux ou développeurs) : installe [Node.js](https://nodejs.org) 18 ou plus récent, puis `npm install --omit=dev` et `npm start`.

## Les modes

| Mode | Principe |
|---|---|
| La grande soirée | 12 épreuves, une étoile à six éclats, des cadeaux pour se venger, une finale à mises secrètes |
| Tour du monde | Monuments et silhouettes de pays à placer sur la carte |
| Logo mystère | Un logo se dévoile, le premier qui buzze répond |
| Arcade des lutins | Les cinq mini-jeux d'action à la suite |
| Dernière carte | On suit la couleur ou le symbole, avec +2, +4, jokers et contre |
| Douze flocons | Douze cartes cachées, le plus petit total gagne |

Le classement général et la liste des questions déjà vues sont gardés dans ton dossier personnel (sous Windows : `%APPDATA%\Minuit moins une`). Ils suivent tout seuls quand tu changes de version du jeu.

## Si un téléphone ne se connecte pas

- Il doit être sur le même Wi-Fi que le PC, pas en 4G ni sur un Wi-Fi « invité ».
- Sur la télé, clique sur « Essayer une autre adresse » si le bouton apparaît.
- Pare-feu Windows : cherche « Autoriser une application via le Pare-feu Windows », puis coche les deux cases pour **Node.js**.
- En dernier recours, active le partage de connexion d'un téléphone et connectes-y le PC et les autres téléphones.

Si un téléphone se verrouille ou se ferme, il retrouve sa place et son score en rouvrant la page.

## Ajouter ses propres questions

Ouvre `serveur/contenu/questions.js` avec le Bloc-notes et copie une ligne :

```js
['Quel est le plat raté de Mamie en 2019 ?', 'La bûche', ['La dinde', 'Le gratin', 'Les huîtres'], 'On en parle encore.'],
```

## Développement

- `npm test` fait jouer des parties complètes par l'ordinateur, en accéléré, dans tous les modes.
- `node outils/preparer-ressources.js` régénère la carte, les pays, les drapeaux et les logos.
- `node outils/fabriquer-zip.js` fabrique le ZIP Windows dans `dist/`.

Cartes : Natural Earth (domaine public). Drapeaux : country-flag-icons (MIT). Logos : Simple Icons (CC0) ; les marques appartiennent à leurs propriétaires. Polices : Grenze Gotisch et Bricolage Grotesque (OFL). QR code : qrcode-generator (MIT). Veille de l'écran : NoSleep.js (MIT).
