<p align="center"><img src="branding/icone.svg" alt="Hune" width="112" height="112"></p>

<h1 align="center">Hune</h1>

<p align="center"><strong>Suivez vos cryptos et vos actions sur un seul écran, en local, sans compte ni abonnement.</strong><br>
<em>A free, local, read-only desktop app to track crypto and stocks: charts, indicators, alerts, portfolio.</em></p>

<p align="center">
  <a href="https://github.com/nestyxx/hune/releases/latest"><img alt="Dernière version" src="https://img.shields.io/github/v/release/nestyxx/hune?label=version&color=4f7fe0"></a>
  <a href="https://github.com/nestyxx/hune/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/nestyxx/hune/ci.yml?branch=main&label=tests"></a>
  <a href="LICENSE"><img alt="Licence MIT" src="https://img.shields.io/badge/licence-MIT-4f7fe0"></a>
  <img alt="Windows" src="https://img.shields.io/badge/Windows-10%20%2F%2011-4f7fe0">
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/graphique-sombre.png">
    <img alt="Graphique en chandeliers avec SMA, RSI et MACD, alertes tracées sur le cours" src="docs/captures/graphique-clair.png" width="900">
  </picture>
</p>

> *La hune : la plateforme en haut du mât d'un navire, d'où l'on guette l'horizon.*

## Pourquoi Hune ?

Hune réunit ce qui sert au quotidien (graphiques, indicateurs, alertes, portefeuille) dans une petite application Windows **gratuite, légère et privée** :

- **Lecture seule** : aucune fonction de trading, aucun accès à un compte de courtier, aucune clé API obligatoire (les clés des notifications et de l'IA, facultatives, restent dans le coffre de Windows).
- **Tout reste chez vous** : watchlist, positions et alertes sont dans un fichier local. Pas de compte, pas de serveur, pas de télémétrie.
- **Ça tourne en arrière-plan** : fermez la fenêtre, Hune continue de surveiller vos alertes depuis la zone de notification et vous prévient par une notification Windows, et si vous le voulez sur votre téléphone : **ntfy, e-mail (SMTP), SMS (Brevo, OVH), Telegram, Discord ou webhook**, avec un **récap quotidien** (matin et/ou soir) et une **analyse du marché par IA** (OpenRouter), ainsi qu'une **analyse technique** par actif (niveaux, signaux de retournement, scénarios d'étude), le tout configuré dans Réglages.

## Ce qu'elle sait faire

### Graphiques et indicateurs

Chandeliers de **15 min à 1 mois** (15 min, 1 h, 4 h, 1 j, 1 sem, 1 mois), Heikin-Ashi, ligne ou aire. SMA, EMA, bandes de Bollinger, RSI, MACD, stochastique et volume, tous **paramétrables**, avec échelle logarithmique, légende OHLC et recentrage en un geste (vue par défaut : journalier, 6 mois, volume + SMA + EMA + RSI). Cryptos en temps réel via Binance, actions via Yahoo Finance (données différées).

**Analyse** : les **valeurs des plus hauts et plus bas dominants** sont écrites sur le graphique (bouton « Hauts / bas », nombre d'étiquettes adapté au zoom).

**Outils de tracé** : ligne horizontale, ligne de tendance, rayon, retracement de **Fibonacci** et gomme. Les tracés sont mémorisés par actif, suivent le zoom et **se déplacent à la souris** (par le corps ou par une extrémité). Un **aimant** (bouton en forme d'aimant, activé par défaut) cale les tracés, les alertes que l'on déplace et le niveau « Alerter si… » du clic droit sur l'ouverture, le plus haut, le plus bas ou la clôture de la bougie voisine, comme sur TradingView. **Votre portefeuille sur le graphique** : PAMP, objectif (TP), stop loss et repères d'achat/vente de vos transactions importées.

**Historique long** : à partir du journalier, choisissez la profondeur *Standard*, *5 ans* ou *Max*, ou **dézoomez simplement** : au-delà de la première bougie, Hune charge la profondeur suivante. Binance remonte jusqu'au début de la cotation de la paire (BTC/USDC : 2018, BTC/USDT : 2017) ; Yahoo remonte jusqu'à l'introduction en bourse (Microsoft : 1986) ou à la création de la crypto (BTC : 2014). Aucune clé n'est nécessaire. En intraday, les sources limitent elles-mêmes la profondeur.

### Alertes

Prix, variation en %, RSI, cours qui franchit une moyenne mobile, croisement MACD/signal, croisement de moyennes (golden / death cross). Une alerte se déclenche **une seule fois** puis se réarme d'un clic. Elles sont **tracées sur le graphique**, un **clic droit** sur le cours crée une alerte à ce niveau, et le bouton crayon permet de **modifier** une alerte existante. Sur le graphique, une alerte de prix se **déplace à la souris** (glisser la ligne) ou s'édite d'un double-clic.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/alertes-sombre.png">
    <img alt="Liste des alertes armées et déclenchées" src="docs/captures/alertes-clair.png" width="900">
  </picture>
</p>

### Portefeuille

Saisissez vos lots (quantité, prix d'achat moyen, objectif, stop loss, plateforme) : Hune calcule la **valeur en euros ou en dollars** (bascule d'un clic, choix mémorisé, conversion des devises), le **P&L latent**, le poids de chaque ligne, la distance à l'objectif et la répartition par catégorie et par plateforme. Chaque objectif crée tout seul son alerte « prix ≥ objectif », et chaque stop loss son alerte « prix ≤ stop » (elles suivent le niveau si vous le modifiez), et Hune crée au lancement celles des niveaux déjà saisis (supprimez une alerte, elle ne revient pas). Sous chaque niveau, Hune indique **ce que vaudrait la position** s'il était atteint, et la carte de valeur totale ce que vaudrait le portefeuille aux objectifs et aux stops. Une pastille rouge signale les alertes et objectifs atteints. Le PAMP et l'objectif se notent en euros ou en dollars, quelle que soit la devise de cotation de l'actif : la devise choisie est mémorisée par lot et Hune fait les conversions partout. Vous avez un historique d'achats et de ventes (export CoinMarketCap, courtier, exchange) ? **Importez le CSV** : Hune reconstitue quantités et prix d'achat moyens, et vous montre le résultat avant d'écrire quoi que ce soit.

Un **graphique de l'évolution de la valeur** (24 h à tout l'historique, reconstitué localement à partir de vos transactions et des cours), la variation du jour, la **base de coût**, la meilleure et la moins bonne performance, un **filtre par plateforme** (Ledger, PEA, exchange…) et un onglet **Transactions** (avec le **gain réalisé** de chaque vente) complètent la vue ; répartition en **camembert**, et **export CSV** des positions et des transactions pour Excel. Les cryptos s'affichent avec leur **icône**, embarquée dans l'application : aucune image n'est téléchargée, donc rien ne révèle ce que vous suivez.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/portefeuille-sombre.png">
    <img alt="Portefeuille valorisé en euros avec P&L et répartition" src="docs/captures/portefeuille-clair.png" width="900">
  </picture>
</p>

### Vue d'ensemble du marché

Une carte thermique de votre watchlist par catégorie, les plus fortes hausses et baisses du moment, et l'indice crypto *Fear & Greed*. Sous les cartes, la **capitalisation du marché crypto** : dominance du Bitcoin, capitalisation totale, total sans Bitcoin (TOTAL2) et sans Bitcoin ni Ethereum (TOTAL3), avec variation sur 24 h (les valeurs diffèrent de quelques pour cent de celles de TradingView, qui s'arrête aux 125 premiers jetons).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/marche-sombre.png">
    <img alt="Carte thermique de la watchlist et indice Fear and Greed" src="docs/captures/marche-clair.png" width="900">
  </picture>
</p>

### Un affichage qui s'adapte

Barre de titre intégrée, navigation latérale que l'on peut **réduire aux seules icônes**, liste d'actifs que l'on **classe à la main par glisser-déposer** (« Mon ordre », y compris d'une catégorie à l'autre ; les catégories se déplacent aussi, et un nouveau symbole arrive dans « Non classé »), avec le **logo** des actions et ETF, masquable (`L`) affichable **sur une ligne par actif** pour en voir davantage, avec des **mini-courbes de 7 jours**, **mode compact** (une petite fenêtre qui ne montre que la liste et les prix, idéale à côté d'un autre travail) et option **garder au premier plan**. Trois thèmes : clair, sombre ou automatique.

<table>
  <tr>
    <td width="75%" valign="top"><img alt="Navigation réduite aux icônes, fenêtre en grand" src="docs/captures/menu-reduit-clair.png" width="100%"></td>
    <td width="25%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/captures/compact-sombre.png">
        <img alt="Mode compact : la liste et les prix dans une petite fenêtre" src="docs/captures/compact-clair.png" width="100%">
      </picture>
    </td>
  </tr>
</table>

### Synchronisation entre appareils

Vous avez plusieurs ordinateurs ? Dans **Réglages › Synchronisation**, choisissez un dossier que vous synchronisez déjà (OneDrive, iCloud Drive, Google Drive, Synology Drive, Syncthing…) : Hune y garde un seul fichier, `hune-sync.json`, et le fusionne avec ses données au démarrage, après chaque modification et chaque minute. **Aucun serveur, aucun compte** : c'est votre Drive qui transporte le fichier. La liste, le portefeuille, les alertes et les tracés sont synchronisés ; thème, fenêtre et indicateurs restent propres à chaque appareil. Chaque côté est comparé au dernier état synchronisé : une modification d'un appareil n'écrase jamais celle d'un autre (en cas de désaccord sur un même élément, la plus récente gagne, et une modification l'emporte sur une suppression). Un mot de passe facultatif **chiffre** le fichier (AES-256), et la version précédente est gardée à côté.

### Et aussi

Recherche par **symbole, nom ou ISIN** · **noms lisibles** (« OVHcloud » et non « OVH.PA », avec la place de cotation) et **ISIN** en tête du graphique · **catégories** personnalisables · raccourcis clavier (`Ctrl+K`, `↑`/`↓`, `1`-`6`, `R`, `L`…) · démarrage avec Windows ou macOS · **sauvegarde** par export/import JSON, **copie automatique quotidienne**, **copie juste avant chaque mise à jour** et restauration en un clic (proposée d'elle-même si la liste est vide) · **mises à jour automatiques** signées.

> Les captures ci-dessus utilisent un portefeuille **fictif**.

## Installer

1. Téléchargez `Hune_X.Y.Z_x64-setup.exe` depuis la [dernière release](https://github.com/nestyxx/hune/releases/latest).
2. Lancez-le : l'installation se fait pour votre utilisateur, sans droits administrateur.
3. L'installeur n'est pas signé par un certificat de signature de code : **Windows SmartScreen** peut afficher « Windows a protégé votre ordinateur ». Cliquez sur *Informations complémentaires* puis *Exécuter quand même*. Le code source est ici, vous pouvez le relire ou compiler vous-même (voir [CONTRIBUTING.md](CONTRIBUTING.md)).

Prérequis : Windows 10 ou 11 (WebView2, déjà présent sur Windows 11). Hune se met ensuite à jour toute seule : une bannière vous propose l'installation, rien n'est installé sans votre clic.

### Sur Mac

Téléchargez `Hune_X.Y.Z_macOS_universel.dmg` depuis la [dernière release](https://github.com/nestyxx/hune/releases/latest) (un seul fichier pour les Mac Apple Silicon et Intel, macOS 11 ou plus récent), ouvrez-le et glissez Hune dans *Applications*. L'application n'est **pas signée par Apple** (pas de compte développeur) : au premier lancement, faites un clic droit sur Hune › *Ouvrir* › *Ouvrir*, ou, si macOS la déclare « endommagée », `xattr -dr com.apple.quarantine /Applications/Hune.app` dans le Terminal. Sur Mac, fermer la fenêtre garde Hune dans la barre de menus (icône en haut) pour surveiller les alertes ; Cmd+Q quitte. Les mises à jour automatiques ne sont pas encore proposées sur Mac : téléchargez la nouvelle version à chaque release. Cette version est récente et peu testée : les retours sont les bienvenus.

## Premiers pas

1. Tapez un symbole, un nom ou un ISIN dans la recherche (`Ctrl+K`) : `BTC`, `AAPL`, `LVMH`, `FR0000121014`… puis `Entrée`.
2. Ouvrez l'onglet **Alertes** ou faites un clic droit sur le graphique pour être prévenu à un niveau de prix.
3. Dans **Portefeuille**, ajoutez vos positions pour suivre votre valeur en euros.
4. Dans **Réglages › Sauvegarde**, exportez de temps en temps un fichier JSON : c'est aussi le moyen de changer de poste.

Vous avez déjà vos positions dans un tableur ? Voir [`scripts/importer-excel.py`](scripts/importer-excel.py).

## Confidentialité et réseau

Hune ne contacte que des services publics de données, **sans jamais leur envoyer d'information vous concernant** : Binance (prix crypto), Yahoo Finance (actions et devises), alternative.me (indice Fear & Greed), Financial Modeling Prep (logos des actions et ETF suivis, désactivable dans Réglages), CoinGecko (capitalisation du marché crypto, noms de jetons), Wikidata (ISIN des titres suivis, mis en mémoire) et GitHub (recherche de mises à jour). Les boutons **Actualités** et **Fiche** (sources au choix dans Réglages : Yahoo Finance en français par défaut, CoinMarketCap, Boursorama, Cryptoast…) au-dessus du graphique n'envoient rien d'eux-mêmes : ils ouvrent la page de l'actif (Yahoo Finance, CoinMarketCap, CoinGecko) dans votre navigateur, seulement quand vous cliquez, avec le symbole pour seule information. Un bouton « Actualités » rouge, avec le nombre d'articles, signale ceux de moins de 24 h que vous n'avez pas ouverts : Hune lit pour cela les titres via la recherche Yahoo Finance (actif affiché seulement). Les vrais noms des cryptos (Bitcoin, Ethereum…) sont lus une fois par jeton via la même recherche. Si vous activez la synchronisation, le fichier `hune-sync.json` est écrit dans le dossier que vous avez choisi et transporté par votre propre Drive ; Hune ne l'envoie nulle part. Vos données sont dans `%APPDATA%\io.github.nestyxx.hune\hune.json`. Détails dans [SECURITY.md](SECURITY.md).

## Limites à connaître

- **Variation des cryptos** : par défaut sur 24 h glissantes (valeur de Binance) ; Réglages permet de choisir « depuis 00:00 UTC », la définition de TradingView. Les deux ne coïncident pas (la seconde repart de zéro chaque nuit).
- **Actions : données différées** (souvent ~15 min). La source est un **endpoint Yahoo Finance non officiel** : il peut changer, être limité ou bloqué sans préavis. L'interface indique « Données différées » ; les cryptos Binance sont en temps réel. Côté Yahoo, la recherche trouve aussi les **indices** (« CAC 40 » → `^FCHI`, « S&P 500 » → `^GSPC`), les **matières premières** (or `GC=F`, argent, pétrole : contrats à terme « continus » dont le prix peut sauter au changement de contrat) et les **devises** (`EURUSD=X`) ; un indice n'a ni ISIN ni volume.
- Les **alertes ne tournent que si Hune est lancée** (fenêtre fermée dans la zone de notification, oui ; application quittée ou Windows en veille, non). Seul l'état courant est évalué.
- Le **4 h** des actions est reconstruit à partir du 1 h, par paquets UTC qui ne suivent pas les horaires de séance.
- **Profondeur d'historique** : *5 ans* et *Max* ne s'appliquent qu'aux intervalles journalier, hebdomadaire et mensuel. En intraday : environ 500 bougies pour les cryptos (≈ 5 jours en 15 min), 1 mois en 15 min et 6 mois en 1 h pour les actions. Une paire récente (ex. un token coté depuis peu) n'a évidemment pas d'historique plus ancien.
- **Portefeuille** : PAMP et objectifs sont dans la devise de cotation de l'actif. Une quantité déduite d'un simple montant en euros est **estimée** (marquée « ≈ ») et n'a pas de P&L.
- L'API publique de Binance est inaccessible depuis certains pays (par exemple les États-Unis).
- Seul Windows est pris en charge pour l'instant.

## Avertissement

Hune est un outil d'information et ne fournit **aucun conseil en investissement**. Les cours peuvent être différés, incomplets ou erronés ; le logiciel est fourni « tel quel », sans garantie (voir la [licence](LICENSE)). Vérifiez toujours vos décisions auprès de votre courtier. Hune n'est affilié ni à Binance, ni à Yahoo, ni à TradingView ; ces noms appartiennent à leurs propriétaires.

## Contribuer

Les idées, retours et contributions sont les bienvenus : ouvrez un ticket pour discuter d'une évolution ou signaler un problème. Pour développer, tester et publier une version, voir [CONTRIBUTING.md](CONTRIBUTING.md). L'historique des versions est dans le [CHANGELOG](CHANGELOG.md).

## Licence et remerciements

[MIT](LICENSE). Hune s'appuie sur [Tauri](https://tauri.app), [React](https://react.dev), [Vite](https://vite.dev) et [Tailwind CSS](https://tailwindcss.com).

Icônes des cryptomonnaies : [web3icons](https://github.com/0xa3k5/web3icons) (licence MIT, voir [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)).

Graphiques : [TradingView Lightweight Charts™](https://www.tradingview.com/lightweight-charts/) (licence Apache 2.0). Le logo d'attribution TradingView affiché sur les graphiques est exigé par cette licence.
