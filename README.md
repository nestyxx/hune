<p align="center"><img src="branding/icone.svg" alt="Hune" width="112" height="112"></p>

<h1 align="center">Hune</h1>

<p align="center"><strong>Suivez vos cryptos et vos actions sur un seul écran, en local, sans compte ni abonnement.</strong><br>
<em>A free, local, read-only desktop app to track crypto and stocks: charts, technical analysis, alerts, portfolio, optional AI and phone notifications. French interface.</em></p>

<p align="center">
  <a href="https://github.com/nestyxx/hune/releases/latest"><img alt="Dernière version" src="https://img.shields.io/github/v/release/nestyxx/hune?label=version&color=4f7fe0"></a>
  <a href="https://github.com/nestyxx/hune/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/nestyxx/hune/ci.yml?branch=main&label=tests"></a>
  <a href="LICENSE"><img alt="Licence MIT" src="https://img.shields.io/badge/licence-MIT-4f7fe0"></a>
  <img alt="Windows" src="https://img.shields.io/badge/Windows-10%20%2F%2011-4f7fe0">
  <img alt="macOS" src="https://img.shields.io/badge/macOS-11%2B-4f7fe0">
  <a href="https://ko-fi.com/nestyx"><img alt="Offrir un café sur Ko-fi" src="https://img.shields.io/badge/Ko--fi-offrir%20un%20caf%C3%A9-ff5e5b?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/graphique-sombre.png">
    <img alt="Graphique en chandeliers avec SMA, RSI et MACD, alertes tracées sur le cours" src="docs/captures/graphique-clair.png" width="900">
  </picture>
</p>

> *La hune : la plateforme en haut du mât d'un navire, d'où l'on guette l'horizon.*

## Sommaire

[Pourquoi Hune ?](#pourquoi-hune-) · [Installer](#installer) · [Premiers pas](#premiers-pas) · [Graphique](#graphique) · [Analyse technique](#analyse-technique) · [Alertes](#alertes) · [Portefeuille](#portefeuille) · [Marché](#marché) · [Notifications à distance et récap](#notifications-à-distance-et-récap-quotidien) · [Intelligence artificielle](#intelligence-artificielle-facultative) · [Réglages](#réglages) · [Données et sauvegardes](#données-synchronisation-et-sauvegardes) · [Confidentialité](#confidentialité-et-réseau) · [Limites](#limites-à-connaître)

## Pourquoi Hune ?

Hune réunit ce qui sert au quotidien (graphiques, indicateurs, alertes, portefeuille) dans une petite application **gratuite, légère et privée**.

- **Lecture seule.** Aucune fonction de trading, aucun accès à un compte de courtier, aucune clé API obligatoire.
- **Tout reste chez vous.** Watchlist, positions et alertes sont dans un fichier local. Pas de compte, pas de serveur, pas de télémétrie. Les mots de passe, jetons et clés (facultatifs : notifications, IA) sont rangés dans le **coffre du système** (Windows, Trousseau macOS), jamais dans un fichier de Hune.
- **Elle veille à votre place.** Fermez la fenêtre : Hune continue de surveiller vos alertes depuis la zone de notification et vous prévient sur l'ordinateur, et si vous le voulez sur votre téléphone.
- **En français.** Interface, actualités et fiches (sources au choix) sont en français par défaut.

## Installer

### Windows

1. Téléchargez `Hune_X.Y.Z_x64-setup.exe` depuis la [dernière release](https://github.com/nestyxx/hune/releases/latest).
2. Lancez-le : l'installation se fait pour votre utilisateur, sans droits administrateur.
3. L'installeur n'est pas signé par un certificat de signature de code : **Windows SmartScreen** peut afficher « Windows a protégé votre ordinateur ». Cliquez sur *Informations complémentaires* puis *Exécuter quand même*. Le code source est ici : vous pouvez le relire ou compiler vous-même (voir [CONTRIBUTING.md](CONTRIBUTING.md)).

Prérequis : Windows 10 ou 11 (WebView2, déjà présent sur Windows 11). Hune se met ensuite à jour toute seule : une bannière propose l'installation (mises à jour **signées**, rien n'est installé sans votre clic), et une copie de vos données est faite juste avant.

### Mac

Téléchargez `Hune_X.Y.Z_macOS_universel.dmg` (un seul fichier pour les Mac Apple Silicon et Intel, macOS 11 ou plus récent), ouvrez-le et glissez Hune dans *Applications*. L'application n'est **pas signée par Apple** : au premier lancement, clic droit sur Hune › *Ouvrir* › *Ouvrir*, ou, si macOS la déclare « endommagée », `xattr -dr com.apple.quarantine /Applications/Hune.app` dans le Terminal. Fermer la fenêtre garde Hune dans la barre de menus ; `Cmd+Q` quitte. Les mises à jour automatiques ne sont pas encore proposées sur Mac. Cette version est récente et peu testée : les retours sont les bienvenus.

## Premiers pas

1. Tapez un symbole, un nom ou un ISIN dans la recherche (`Ctrl+K`) : `BTC`, `AAPL`, `LVMH`, `FR0000121014`… puis `Entrée`.
2. Faites un **clic droit sur le graphique** pour être prévenu à un niveau de prix, ou ouvrez l'onglet **Alertes**.
3. Dans **Portefeuille**, ajoutez vos positions (ou importez un CSV de transactions).
4. Dans **Réglages**, choisissez votre thème, vos sources d'information et, si vous le souhaitez, vos notifications sur téléphone.
5. Exportez de temps en temps une sauvegarde (**Réglages › Données**) : c'est aussi le moyen de changer de poste.

Vous avez déjà vos positions dans un tableur ? Voir [`scripts/importer-excel.py`](scripts/importer-excel.py).

---

## Graphique

Chandeliers de **15 min à 1 mois** (15 min, 1 h, 4 h, 1 j, 1 sem, 1 mois), Heikin-Ashi, ligne ou aire. Cryptos en **temps réel** via Binance, actions, ETF, indices, matières premières et devises via Yahoo Finance (données différées). Vue par défaut : journalier, 6 mois, volume + SMA + EMA + RSI.

| | |
|---|---|
| **Indicateurs** | SMA, EMA, bandes de Bollinger, RSI, MACD, stochastique, volume. Tous paramétrables (périodes, couleurs), échelle logarithmique, légende OHLC, recentrage en un geste (`R` ou double-clic). |
| **Hauts et bas** | Les valeurs des plus hauts et plus bas dominants s'écrivent sur le graphique (bouton « Hauts / bas », nombre d'étiquettes adapté au zoom). |
| **Outils de tracé** | Ligne horizontale, ligne de tendance, rayon, retracement de **Fibonacci**, **règle de mesure** (Maj + glisser : écart, % de variation, bougies et durée entre deux points), gomme. Mémorisés par actif, ils suivent le zoom et se déplacent à la souris. Un **aimant** (activé par défaut) cale tracés et alertes sur l'ouverture, le plus haut, le plus bas ou la clôture de la bougie voisine. |
| **Votre portefeuille sur le graphique** | PAMP, objectif (TP), stop loss et repères d'achat/vente de vos transactions importées ou de vos lots datés. |
| **Historique long** | À partir du journalier : *Standard*, *5 ans* ou *Max*, ou dézoomez simplement, Hune charge la profondeur suivante. Binance remonte jusqu'au début de la paire, Yahoo jusqu'à l'introduction en bourse. Aucune clé n'est nécessaire. |
| **Actualités et fiche** | Deux boutons au-dessus du graphique ouvrent, dans votre navigateur, les actualités et la fiche de l'actif sur la source de votre choix (voir [Réglages](#réglages)). Un badge rouge indique le nombre d'articles de moins de 24 h que vous n'avez pas ouverts. |
| **Noms lisibles** | « OVHcloud » et non « OVH.PA », avec la place de cotation et l'**ISIN** (copiable en un clic, corrigeable). |

La liste d'actifs se classe **à la main par glisser-déposer** (« Mon ordre », y compris d'une catégorie à l'autre), avec logos, mini-courbes de 7 jours et affichage sur une ligne par actif pour en voir davantage.

## Analyse technique

Le bouton **Analyse technique** (en haut à droite du graphique) ouvre un panneau qui lit le graphique à votre place, **par calcul** (aucune IA nécessaire), pour l'intervalle affiché.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/analyse-sombre.png">
    <img alt="Panneau d'analyse technique : tendances, supports et résistances, signaux et scénarios d'étude" src="docs/captures/analyse-clair.png" width="900">
  </picture>
</p>

- **Tendance** à court, moyen et long terme (moyennes mobiles 20, 50 et 200 et leur pente), RSI, volatilité (ATR), volume récent, distance au plus haut.
- **Supports et résistances** détectés sur les sommets et creux, regroupés par zones et classés par **nombre de touches**, et **tracés sur le graphique** (case à cocher).
- **Signaux de retournement et de momentum** : RSI en zone extrême, croisement MACD, croisement des moyennes 50/200, sortie des bandes de Bollinger, divergences de RSI, figures de chandeliers.
- **Scénarios d'étude** : rebond sur un support, cassure d'une résistance, rejet, cassure d'un support. Chacun donne la **zone à surveiller**, le **niveau d'invalidation**, les **objectifs**, le **rapport gain/risque**, et précise s'il va **dans le sens de la tendance** ou à contre-courant. Un bouton **« Tracer sur le graphique »** dessine zone, invalidation et objectifs.
- **Plusieurs intervalles à la fois** (1 h, 4 h, 1 j, 1 sem) : tableau de tendances, indication de concordance (ou non) des horizons, et **niveaux confluents** (support ou résistance vus sur plusieurs intervalles).
- **Interprétation par l'IA** (facultative, voir plus bas) : un commentaire rédigé de la lecture calculée.

> Ce sont des repères de lecture : des situations de graphique, pas des ordres. Ce n'est ni un conseil en investissement, ni un ordre, ni une recommandation d'achat ou de vente.

## Alertes

Prix, variation en %, RSI, franchissement d'une moyenne mobile, croisement MACD/signal, croisement de moyennes (golden / death cross). Une alerte se déclenche **une seule fois** puis se réarme d'un clic.

- Elles sont **tracées sur le graphique** ; un **clic droit** sur le cours crée une alerte à ce niveau ; une alerte de prix se **déplace à la souris** (glisser la ligne) ou s'édite d'un double-clic.
- L'onglet **Alertes** les liste, filtrables (armées, déclenchées), groupables par actif, avec la distance au prix actuel.
- Chaque objectif (TP) et stop loss du portefeuille crée son alerte tout seul.
- Quand une alerte se déclenche : notification sur l'ordinateur, et sur votre téléphone si vous avez configuré un canal.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/alertes-sombre.png">
    <img alt="Liste des alertes armées et déclenchées" src="docs/captures/alertes-clair.png" width="900">
  </picture>
</p>

## Portefeuille

Saisissez vos lots (quantité, prix d'achat moyen, objectif, stop loss, plateforme, date d'acquisition facultative) ou **importez un CSV** d'historique (export CoinMarketCap, courtier, exchange) : Hune reconstitue quantités et PAMP et **vous montre le résultat avant d'écrire quoi que ce soit**.

- **Valeurs** en euros ou en dollars (bascule d'un clic, choix mémorisé, conversion des devises au taux du jour), **P&L latent**, poids de chaque ligne, distance à l'objectif.
- **Aux objectifs / aux stops** : ce que vaudrait chaque position, et le portefeuille entier, si ces niveaux étaient atteints.
- **Graphique de l'évolution de la valeur** (24 h à tout l'historique), reconstitué localement à partir de vos transactions et des cours.
- **Filtres** par plateforme (Ledger, PEA, exchange…) et par catégorie, devise, texte. La barre de filtres reste **collée en haut** quand on fait défiler une longue liste, avec les en-têtes de colonnes et les totaux de ce qui est affiché.
- Répartition par catégorie et par plateforme, meilleure et moins bonne performance, onglet **Transactions** avec le **gain réalisé** de chaque vente (méthode du prix moyen).
- **Export CSV** des positions et des transactions (séparateur « ; », prêt pour Excel).
- Les taux de change utilisés sont rappelés en bas du tableau.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/portefeuille-sombre.png">
    <img alt="Portefeuille valorisé en euros avec P&L et répartition" src="docs/captures/portefeuille-clair.png" width="900">
  </picture>
</p>

Le tableau des positions montre, pour chaque ligne, la valeur, le P&L et le poids, et **une barre de progression vers l'objectif (TP)** : elle se remplit à mesure que le cours s'en approche, avec l'écart en pourcentage, le niveau du stop et ce que vaudrait la position si l'un ou l'autre était atteint. Cliquez sur une ligne pour modifier ses lots.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/positions-sombre.png">
    <img alt="Tableau des positions avec barre de progression vers l'objectif et le stop" src="docs/captures/positions-clair.png" width="900">
  </picture>
</p>

## Marché

Une **carte thermique** de votre watchlist par catégorie (cryptos, forex, actions, ETF, indices), les plus fortes hausses et baisses, l'indice crypto *Fear & Greed*, et la **capitalisation du marché crypto** (dominance du Bitcoin, total, TOTAL2, TOTAL3, variation sur 24 h). Un badge sur une tuile signale des actualités récentes. Le bouton **Analyser le marché** demande à l'IA (facultative) un résumé de l'ambiance du moment.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/marche-sombre.png">
    <img alt="Carte thermique de la watchlist et indice Fear and Greed" src="docs/captures/marche-clair.png" width="900">
  </picture>
</p>

## Notifications à distance et récap quotidien

Dans **Réglages › Alertes et notifications**, vous **ajoutez les canaux voulus** : chacun a sa carte, se met en pause sans perdre sa configuration, se teste séparément, et choisit ce qu'il reçoit (alertes de prix et d'indicateurs, objectifs et stops, récap).

| Canal | Ce qu'il faut |
|---|---|
| **ntfy** | Un sujet (topic). Serveur ouvert, **jeton d'accès** ou **identifiant et mot de passe** : gratuit, sans compte sur ntfy.sh ou sur votre propre serveur. Messages mis en forme en Markdown (titres, puces, libellés en gras) avec le logo de Hune ; un stop loss part en priorité urgente. |
| **E-mail** | Un serveur SMTP (Gmail, OVH, Brevo, Synology MailPlus…), STARTTLS, SSL/TLS ou réseau local. |
| **SMS** | Au choix **Brevo** (clé d'API) ou **OVHcloud** (clés d'application, Europe ou Canada). Messages de 160 caractères sans accents ; les SMS ne reçoivent pas le récap par défaut. |
| **Telegram** | Un bot (jeton) et un identifiant de conversation. |
| **Discord** | Une adresse de webhook de salon. |
| **Webhook** | Slack, Mattermost, Rocket.Chat, n8n… : format `{"text": …}` ou JSON `{evenement, titre, message}`. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/notifications-sombre.png">
    <img alt="Réglages : alertes sur l'ordinateur et canaux de notification à distance" src="docs/captures/notifications-clair.png" width="900">
  </picture>
</p>

**Récap quotidien** : au choix le matin (7 h par défaut) et/ou le soir (20 h), avec la valeur du portefeuille, les gains, les plus fortes hausses et baisses de votre liste, les alertes déclenchées depuis le dernier récap, les objectifs et stops proches, et en option un court commentaire de l'IA. Si l'ordinateur était éteint à l'heure prévue, il part au réveil (dans les 3 heures). Un bouton permet d'en envoyer un tout de suite.

> Hune doit rester lancé et l'ordinateur allumé. La configuration des notifications **reste sur le PC** : elle n'est ni exportée ni synchronisée (deux ordinateurs ne vous enverraient pas chacun la même notification).

## Intelligence artificielle (facultative)

Avec une clé [OpenRouter](https://openrouter.ai) (un seul compte, des centaines de modèles dont des gratuits, paiement à l'usage), Hune peut :

- **analyser le marché** (onglet Marché) ;
- **interpréter l'analyse technique** d'un actif, lecture calculée et comparaison des intervalles à l'appui ;
- **commenter le récap quotidien**.

Le bouton **Parcourir…** de Réglages liste tout le catalogue OpenRouter (modèles de texte, taille de contexte, prix par million de jetons) avec recherche et filtre « gratuits seulement » ; « Tester la clé et le modèle » vérifie que l'identifiant existe et propose les plus proches sinon. Les erreurs réseau affichent leur vraie cause.

Ce qui est envoyé : les cours de votre liste de suivi, ou la lecture technique de l'actif ; **votre portefeuille seulement si vous cochez l'option, et uniquement en pourcentages** (jamais montants ni quantités). Les consignes interdisent tout ordre ou conseil d'achat ou de vente, et chaque résultat rappelle qu'il est indicatif.

## Réglages

L'onglet est organisé en cinq groupes, avec des raccourcis en haut de page.

| Groupe | Contenu |
|---|---|
| **Général** | Thème (clair, sombre, auto), logos des actions et ETF (désactivables), définition de la variation des cryptos (24 h glissantes ou depuis 00:00 UTC, comme TradingView), **sources d'information**, démarrage avec Windows/macOS. |
| **Alertes et notifications** | Fréquence de vérification des alertes (30, 45 ou 60 s), canaux de notification à distance, récap quotidien. |
| **Intelligence artificielle** | Clé OpenRouter, modèle (avec catalogue), inclusion du portefeuille, test. |
| **Données** | Synchronisation entre appareils, sauvegarde et copies automatiques. |
| **Mises à jour et aide** | Version, recherche de mise à jour, raccourcis clavier. |

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/captures/reglages-sombre.png">
    <img alt="Réglages : apparence, variation des cryptos, sources d'information" src="docs/captures/reglages-clair.png" width="900">
  </picture>
</p>

**Sources d'information** : les boutons « Actualités » et « Fiche » ouvrent par défaut **Yahoo Finance en français** (actions) et **CoinMarketCap en français** (cryptos). On peut choisir, séparément pour les actions/ETF et pour les cryptos, parmi Boursorama, Google Actualités (français), Cryptoast, Journal du Coin, TradingView, Binance, CoinGecko ou Yahoo Finance en anglais.

**Raccourcis clavier** : `Ctrl+K` recherche · `↑`/`↓` actif précédent/suivant · `1` à `6` intervalle · `L` liste · `R` recentrer · `G` `F` `M` `A` `P` onglets Graphique, Portefeuille, Marché, Alertes, Réglages · clic droit sur le graphique : créer une alerte.

### Un affichage qui s'adapte

Barre de titre intégrée, navigation latérale réductible aux seules icônes, **mode compact** (une petite fenêtre qui ne montre que la liste et les prix, idéale à côté d'un autre travail), option **garder au premier plan**, trois thèmes.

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

## Données, synchronisation et sauvegardes

- **Synchronisation entre appareils** : choisissez un dossier que vous synchronisez déjà (OneDrive, iCloud Drive, Google Drive, Synology Drive, Syncthing…). Hune y garde un seul fichier, `hune-sync.json`, et le fusionne avec ses données au démarrage, après chaque modification et chaque minute. **Aucun serveur, aucun compte.** Liste, portefeuille, alertes et tracés sont synchronisés ; thème, fenêtre, indicateurs et notifications restent propres à chaque appareil. Une modification d'un appareil n'écrase jamais celle d'un autre (en cas de désaccord, la plus récente gagne ; une modification l'emporte sur une suppression). Un mot de passe facultatif **chiffre** le fichier (AES-256) et la version précédente est gardée.
- **Sauvegarde** : export/import JSON (sans aucun secret), **copie automatique quotidienne** (14 jours), **copie juste avant chaque mise à jour**, restauration en un clic (proposée d'elle-même si la liste est vide).
- **Recherche** par symbole, nom ou ISIN · catégories personnalisables.

## Confidentialité et réseau

Hune ne contacte que des services publics de données, **sans leur envoyer d'information vous concernant**.

| Service | Pour quoi |
|---|---|
| Binance | Prix crypto (temps réel) |
| Yahoo Finance | Actions, ETF, indices, devises, titres des actualités (actif affiché seulement) |
| alternative.me | Indice Fear & Greed |
| CoinGecko | Capitalisation du marché crypto, noms de jetons |
| Financial Modeling Prep | Logos des actions et ETF suivis (désactivable) |
| Wikidata | ISIN des titres suivis (mis en mémoire) |
| GitHub | Recherche de mises à jour |

Les boutons Actualités et Fiche n'envoient rien d'eux-mêmes : ils ouvrent une page dans votre navigateur, au clic, avec le symbole ou le nom de l'actif pour seule information. Les canaux de notification et l'IA n'écrivent qu'à l'adresse que **vous** configurez ; leurs requêtes passent par la coque Rust, sans redirection automatique, et les secrets n'apparaissent dans aucun fichier ni message d'erreur. Vos données sont dans `%APPDATA%\io.github.nestyxx.hune\hune.json`. Détails dans [SECURITY.md](SECURITY.md).

## Limites à connaître

- **Actions : données différées** (souvent ~15 min), via un **endpoint Yahoo Finance non officiel** qui peut changer, être limité ou bloqué sans préavis. L'interface indique « Données différées » ; les cryptos Binance sont en temps réel. La recherche trouve aussi les **indices** (« CAC 40 » → `^FCHI`), les **matières premières** (contrats à terme « continus » dont le prix peut sauter au changement de contrat) et les **devises** (`EURUSD=X`).
- **Variation des cryptos** : 24 h glissantes par défaut ; « depuis 00:00 UTC » repart de zéro chaque nuit.
- Les **alertes, notifications et récaps ne tournent que si Hune est lancée** (fenêtre fermée dans la zone de notification, oui ; application quittée ou ordinateur en veille, non). Seul l'état courant est évalué.
- L'**analyse technique** est un calcul mécanique sur des bougies : elle peut se tromper et ne tient compte ni des actualités ni des fondamentaux. Une réponse d'IA peut être inexacte.
- Le **4 h** des actions est reconstruit à partir du 1 h, par paquets UTC qui ne suivent pas les horaires de séance.
- **Profondeur d'historique** : *5 ans* et *Max* ne s'appliquent qu'aux intervalles journalier, hebdomadaire et mensuel. En intraday : environ 500 bougies pour les cryptos, 1 mois en 15 min et 6 mois en 1 h pour les actions.
- **Portefeuille** : PAMP et objectifs sont dans la devise de cotation de l'actif (la devise de saisie est mémorisée par lot). Une quantité déduite d'un simple montant est **estimée** (« ≈ ») et n'a pas de P&L.
- L'API publique de Binance est inaccessible depuis certains pays (par exemple les États-Unis).
- Mac : récent, peu testé, sans mise à jour automatique.

## Avertissement

Hune est un outil d'information et ne fournit **aucun conseil en investissement**. Les cours peuvent être différés, incomplets ou erronés ; l'analyse technique et les réponses de l'IA sont indicatives ; le logiciel est fourni « tel quel », sans garantie (voir la [licence](LICENSE)). Vérifiez toujours vos décisions auprès de votre courtier. Hune n'est affilié ni à Binance, ni à Yahoo, ni à TradingView, ni à OpenRouter ; ces noms appartiennent à leurs propriétaires. Les captures utilisent un portefeuille **fictif**.

## Soutenir mes projets

Hune est **gratuit et le restera** : pas de publicité, pas de compte, pas de version payante. Il fait partie des petits outils libres que je développe sur mon temps libre. Si l'application vous est utile et que vous avez envie de m'encourager, vous pouvez [m'offrir un café sur Ko-fi](https://ko-fi.com/nestyx) : c'est libre, sans contrepartie, et cela m'aide à consacrer du temps aux corrections, aux nouveautés et à mes autres projets. Un ticket, une idée ou une étoile sur le dépôt aident tout autant. Merci !

## Contribuer

Les idées, retours et contributions sont les bienvenus : ouvrez un ticket pour discuter d'une évolution ou signaler un problème. Pour développer, tester et publier une version, voir [CONTRIBUTING.md](CONTRIBUTING.md). L'historique des versions est dans le [CHANGELOG](CHANGELOG.md).

## Licence et remerciements

[MIT](LICENSE). Hune s'appuie sur [Tauri](https://tauri.app), [React](https://react.dev), [Vite](https://vite.dev) et [Tailwind CSS](https://tailwindcss.com).

Icônes des cryptomonnaies : [web3icons](https://github.com/0xa3k5/web3icons) (licence MIT, voir [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)).

Graphiques : [TradingView Lightweight Charts™](https://www.tradingview.com/lightweight-charts/) (licence Apache 2.0). Le logo d'attribution TradingView affiché sur les graphiques est exigé par cette licence.
