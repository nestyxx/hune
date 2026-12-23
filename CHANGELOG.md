# Changelog

Toutes les évolutions notables de Hune. Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ; les versions suivent [SemVer](https://semver.org/lang/fr/).
Le texte de chaque version sert de notes pour la release GitHub (`scripts/publier.ps1`).

## [0.37.0] - 2026-12-23

### Ajouté

- Graphique : les ventes enregistrées apparaissent sur la bougie de leur date (pastille rouge) ; l'info-bulle donne le prix, la plateforme et le résultat.
- Après une vente totale, le repère d'achat du lot vendu reste visible (s'il avait une date d'acquisition).

### Corrigé

- En hebdomadaire ou mensuel, le repère d'un achat ou d'une vente datée va sur la bougie qui contient ce jour, au lieu de la suivante ou de disparaître.

## [0.36.0] - 2026-12-23

### Ajouté

- **Ventes** : le bouton « Vendre » (portefeuille, ou détail d'un lot) enregistre la quantité, le prix, les frais, la date et le prix d'achat, et affiche le résultat avant validation. Vente totale ou partielle.
- **Onglet « Ventes »** : historique avec montant investi, encaissé, gain en montant et en %, total par année. Une vente saisie par erreur s'annule.
- Après la vente de toute une position, l'actif peut être retiré de la liste de suivi au passage.
- Les ventes sont comprises dans le « Réalisé », la sauvegarde et la synchronisation.

## [0.35.0] - 2026-12-06

### Modifié
- Graphique : **un code couleur par famille, le même partout** (ligne, pastille, repère sur la bougie) : achats et PAMP en bleu d'accent, objectif en vert, stop en rouge, alertes en orange, supports et résistances en gris.
- Les flèches « Achat 52 995,24 » écrites sur les bougies (qui se chevauchaient et doublonnaient la ligne) sont remplacées par une **pastille sans texte** sous la bougie (au-dessus pour une vente). Son info-bulle donne les prix, les dates et la plateforme ; plusieurs achats sur la même bougie restent dans une seule pastille.
- Les pastilles des lignes de prix sont **toutes alignées sur une même colonne**. Les lignes très proches se **regroupent** en une pastille avec un compteur ; l'info-bulle les liste.

## [0.34.0] - 2026-12-06

### Modifié
- Graphique : chaque ligne de prix (alertes, PAMP, objectif, stop, achats, supports et résistances, scénario d'étude) garde sa couleur mais s'identifie par une **pastille ronde avec une icône** au bord droit (cloche, drapeau, bouclier, flèche d'achat…). Au survol de la pastille, une **info-bulle** donne le nom de la ligne, son prix et un court détail. Plus de texte écrit sur les bougies ; deux lignes proches rangent leurs pastilles côte à côte au lieu de se recouvrir, et la pastille suit la ligne quand vous la glissez.

## [0.33.0] - 2026-12-06

### Modifié
- Graphique : les lignes d'achat du portefeuille n'affichent plus d'étiquette « Achat · Ledger » : elle s'écrivait par-dessus les dernières bougies. Le prix reste lisible sur l'échelle de droite, et la flèche sur la bougie indique toujours « Achat » et le prix.
- Les **panneaux d'indicateurs** (RSI, MACD, stochastique) sont **plus bas par défaut** (environ la moitié de leur ancienne hauteur).

### Corrigé
- La hauteur d'un panneau d'indicateur, quand on tirait sa séparation, revenait à la valeur d'origine à la mise à jour suivante du cours. Elle est maintenant **conservée**, et **mémorisée pour tous les graphiques**, même après un redémarrage.

## [0.32.0] - 2026-12-04

### Ajouté
- Graphique : **règle de mesure**, comme sur TradingView. Maintenez **Maj** et glissez d'un point à un autre (ou cliquez sur l'icône règle de la barre d'outils, puis glissez ou faites deux clics) : un rectangle vert (hausse) ou rouge (baisse) apparaît avec une bulle qui donne l'**écart de prix**, la **variation en %**, le **nombre de bougies** et la **durée**. L'aimant cale les points sur les plus hauts, plus bas, ouvertures et clôtures. Un clic ou Échap efface la mesure ; rien n'est enregistré.

## [0.31.0] - 2026-12-03

### Modifié
- Onglet Marché : l'**analyse par IA passe en bas de la page**, après les chiffres, la capitalisation et les tuiles. C'est un long texte, le reste se lit d'abord.
- Courbe du portefeuille : les flèches d'achat sont remplacées par un **point sur la courbe**, avec une **bulle au survol** qui détaille chaque achat : actif, date, quantité, prix d'achat (dans la devise saisie) et montant investi. Plusieurs achats du même jour sont listés dans la même bulle.

## [0.30.1] - 2026-12-03

### Corrigé
- Repères d'achat décalés d'un jour : un lot daté du 3 décembre apparaissait sur la bougie du 2 (les bougies journalières des cryptos s'ouvrent à 00:00 UTC, soit la veille en heure de Paris). La date d'un lot est maintenant comparée en jours calendaires, sur le graphique de l'actif comme sur la courbe de valeur du portefeuille (le lot entre dans la valeur le jour même de l'achat).
- Plusieurs achats sur la même bougie sont regroupés en un seul repère (« Achat 53 110 · 52 185 ») au lieu de flèches qui se chevauchent.

## [0.30.0] - 2026-12-03

### Ajouté
- Portefeuille : **date d'acquisition** facultative sur chaque lot (dans le formulaire d'ajout et dans la ligne de chaque lot). Une date dans le futur est refusée.
- La **courbe de valeur du portefeuille tient compte des dates** : un lot daté n'entre dans la valeur qu'à partir de son achat (les lots sans date restent comptés sur toute la période, comme avant).
- **Repères d'achat** : une flèche sur la courbe du portefeuille à la date de chaque achat daté, et sur le graphique de l'actif à la date du lot (au prix d'achat saisi).

## [0.29.1] - 2026-12-02

### Corrigé
- Portefeuille : le message orange « Non inclus (pas d'historique ou de taux)… » s'affichait pendant le chargement du graphique, quand aucune donnée n'était encore arrivée ; il n'apparaît plus qu'une fois le chargement terminé, et seulement pour les actifs réellement sans historique.
- Analyse IA tronquée : quand le modèle s'arrêtait faute de jetons (modèles à réflexion), le texte était coupé en plein mot. Hune redemande alors une fois avec une limite plus large, sinon coupe à la dernière phrase complète.
- Menus flottants (clic droit du graphique, menu des lignes de la liste, recherche d'actif, réglages d'indicateurs) : ils restent désormais entièrement dans la fenêtre, au lieu d'être coupés au bord.

### Modifié
- Tableau du portefeuille : titres de colonnes en gras, « Actif » aligné sur le logo des lignes, et la flèche de tri n'écarte plus le titre de sa colonne.

## [0.29.0] - 2026-12-02

### Corrigé
- Analyse technique : le panneau ne défilait plus depuis la 0.28.1 (une classe mal écrite désactivait sa mise en page) ; il défile de nouveau et reste au-dessus du graphique.

### Modifié
- Commentaire IA (onglet Marché et récap) plus riche : l'IA reçoit maintenant le cours de chaque actif suivi, et, si vous incluez votre portefeuille, les prix unitaires de vos lignes (cours, prix de revient, objectif TP, stop SL). Jamais de montants ni de quantités.
- L'IA reçoit aussi les titres d'actualités (7 derniers jours, source Yahoo Finance) des 4 plus gros mouvements de la liste et de vos 2 plus grosses lignes, et dit avec prudence si elles peuvent expliquer les mouvements.
- Le texte de l'IA ne conclut plus par « il manque les niveaux de prix et les volumes » : elle ne signale une donnée absente que si elle change vraiment la conclusion.

## [0.28.2] - 2026-11-30

### Modifié
- Réglages : le soutien a sa propre section « Soutenir le projet », avec trois boutons : « Offrir un café », « Dépôt GitHub » et « Signaler un problème » (ouvre un nouveau ticket sur GitHub). Liens ouverts dans le navigateur au clic seulement.

## [0.28.1] - 2026-11-30

### Corrigé
- Analyse technique : le panneau passait derrière la barre d'outils du graphique (indicateurs, boutons). Il est désormais rendu à la racine de la page, donc toujours au-dessus de tout le reste.

## [0.28.0] - 2026-11-30

### Ajouté
- Nom d'alerte : champ « Nom (facultatif) » à la création et à la modification (ex. « Achat possible »). Le nom s'affiche dans la liste (et la recherche), sur la ligne de l'alerte du graphique et dans les notifications.

### Modifié
- Le stop loss est désormais noté « SL » partout (portefeuille, graphique, étiquette des alertes, récap, notifications), comme « TP » pour l'objectif.

## [0.27.2] - 2026-11-30

### Corrigé
- Analyse technique : la barre de séparation entre les volets du graphique (prix / RSI) passait par-dessus le panneau ; le panneau est désormais au premier plan.

### Modifié
- Interprétation par l'IA plus concise (3 à 5 points courts, sans recopier les chiffres déjà affichés) et mise en forme alignée sur le reste du panneau (même police, puces).
- L'IA reçoit les titres des actualités récentes de l'actif (7 derniers jours, source Yahoo Finance déjà utilisée) et dit, avec prudence, si elles peuvent expliquer le mouvement. Sans actualités, l'analyse reste purement technique.

## [0.27.1] - 2026-11-30

### Modifié
- Textes de soutien reformulés : le café aide à faire vivre « mes projets libres » (README, section « Soutenir mes projets », Réglages), pas seulement Hune.

## [0.27.0] - 2026-11-30

### Ajouté
- Soutien facultatif : bouton « Offrir un café » dans Réglages › Général › Application (ouvre la page Ko-fi dans le navigateur, seulement au clic ; aucune requête n'est faite par l'application), badge et section « Soutenir le projet » dans le README, et bouton « Sponsor » sur la page du dépôt (`.github/FUNDING.yml`).

## [0.26.13] - 2026-11-29

### Modifié
- Captures du README : stops de démonstration abaissés (ETH, SOL, LVMH) pour qu'aucun ne soit affiché « franchi » ; captures régénérées.

## [0.26.12] - 2026-11-29

### Modifié
- README : nouvelle capture du tableau des positions (barre de progression vers l'objectif et le stop), en clair et en sombre ; captures régénérées.

## [0.26.11] - 2026-11-29

### Corrigé
- Portefeuille : une fine barre verticale apparaissait au coin supérieur gauche de l'en-tête du tableau quand on fait défiler. Les lignes qui passaient sous le coin arrondi de l'en-tête collant laissaient voir leur trait. Le coin est maintenant opaque et son contour est tracé en arc, en haut comme en bas du tableau.

## [0.26.10] - 2026-11-29

### Modifié
- Alertes : le crayon ouvre le formulaire de modification directement dans la liste, à la place de la ligne de l'alerte, au lieu de renvoyer vers le formulaire en haut de page (qui restait invisible quand on était plus bas). Si la ligne n'est pas visible (groupe replié, filtre), le formulaire s'ouvre en haut comme avant.

## [0.26.9] - 2026-11-29

### Corrigé
- Alertes « par catégorie » : les alertes d'actifs pourtant classés (actions, ETF, forex…) apparaissaient sous « Non classé », car l'alerte conserve une copie de l'actif sans sa catégorie. La catégorie est maintenant lue sur l'actif de la liste.

## [0.26.8] - 2026-11-28

### Corrigé
- **Alertes classées par catégorie** : une catégorie qui n'avait qu'une seule alerte s'affichait sans son nom (une ligne isolée en tête de liste, comme l'alerte d'Alphabet sans « CTO »). Chaque catégorie a maintenant son en-tête, repliable, même avec une seule alerte (idem « par état »).
- Les groupes « par catégorie » suivent l'**ordre de votre liste d'actifs** (au lieu de l'ordre alphabétique), les groupes qui contiennent une alerte déclenchée restant en premier.

## [0.26.7] - 2026-11-28

### Corrigé
- **Portefeuille en fenêtre étroite** : le tableau des positions débordait de sa carte (trait vertical qui traversait les valeurs, en-tête aux coins carrés dépassant à droite). Les colonnes secondaires se masquent maintenant selon la largeur de la fenêtre : Poids et P&L en devise sous 1200 px, PAMP sous 1000 px, Objectif/Stop sous 800 px, Quantité et Prix sous 700 px (la valeur, le P&L en % et l'actif restent toujours visibles), avec des marges resserrées. Le détail des lots reste accessible en dépliant la ligne.

## [0.26.6] - 2026-11-28

### Modifié
- **ntfy : retour au Markdown à puces** (titres de section, libellés en gras), qui rend le mieux sur le web comme sur Android, mais **sans aucun émoji** (ni devant le titre, ni dans le texte, ni flèches). Une ligne vide en tête évite que le premier titre soit collé au titre de la notification. Le logo de Hune est conservé. L'espacement entre puces est celui de l'application ntfy, que Hune ne contrôle pas.

## [0.26.5] - 2026-11-28

### Modifié
- **Portefeuille : barre de filtres en pastille.** Quand on défile, la barre n'est plus une bande de bord à bord aux coins carrés collée au sommet (avec un trou blanc à la place de la barre de défilement) : c'est une pastille arrondie, à l'intérieur de la page, avec une marge au-dessus et en dessous. L'en-tête du tableau se cale juste dessous, coins arrondis.

## [0.26.4] - 2026-11-28

### Modifié
- **ntfy : fin du Markdown.** Chaque application ntfy (web, Android, iOS) l'affiche à sa façon et le web laissait de grands blancs entre les lignes. Le message est maintenant du **texte compact enrichi** : titres de section en majuscules précédés d'un émoji (💼 portefeuille, 👀 liste de suivi, 🌍 marché, 🔔 alertes, 🤖 commentaire IA), flèches ▲ ▼ devant les variations, et le logo de Hune à côté. Les alertes ont leurs émojis (📈 🎯 🚨 💰). Même rendu partout, y compris dans la notification elle-même.

## [0.26.3] - 2026-11-28

### Modifié
- **Portefeuille** : la ligne d'en-tête des tableaux (positions, transactions) est teintée en bleu clair (couleur d'accent douce), au lieu d'être blanche comme les lignes : on distingue mieux les titres de colonnes.

## [0.26.2] - 2026-11-28

### Corrigé
- **ntfy : texte « éclaté »** : le Markdown laissait de grands blancs entre les lignes dans l'application ntfy. Les lignes sont maintenant des puces (rendu identique partout) et le commentaire de l'IA reste en paragraphes.

### Modifié
- **E-mails aux couleurs de l'interface** : titre dans une police à empattement (Newsreader dans l'application, Georgia à défaut) et texte en Figtree (Segoe UI à défaut). Les clients de messagerie ne chargent pas de polices externes : elles servent si elles sont installées sur l'appareil. Les alertes par e-mail reprennent la même carte que le récap.

## [0.26.1] - 2026-11-28

### Corrigé
- Réglages : la ligne sous le titre de chaque groupe n'est plus collée à la première carte (l'espacement était ignoré par la feuille de style globale).

## [0.26.0] - 2026-11-28

### Modifié
- **Notifications ntfy plus soignées** : le message est mis en forme en **Markdown** (titres de section, libellés en gras) et ntfy affiche le **logo de Hune** à côté. Chaque type a ses pictogrammes : 🌅 / 🌇 pour le récap du matin / du soir, 🔔 pour une alerte, 🎯 pour un objectif atteint, 🚨 pour un stop loss, qui passe en **priorité urgente**. Le texte brut reste envoyé si le Markdown n'est pas affiché.
- **E-mails plus soignés** : bandeau bleu avec le logo et le titre, variations en vert ou en rouge.
- Le logo est téléchargé par ntfy (ou votre client de messagerie) depuis le dépôt public de Hune sur GitHub : aucune donnée vous concernant n'est envoyée.

## [0.25.2] - 2026-11-28

### Corrigé
- Les réponses de l'IA s'affichent en **texte brut** : les modèles ajoutent parfois du Markdown (`**gras**`, titres `##`) malgré la consigne, et les astérisques apparaissaient tels quels dans l'analyse, le récap et les messages.

## [0.25.1] - 2026-11-28

### Corrigé
- **IA : « L'IA n'a rien répondu »** avec un modèle à réflexion (GLM, DeepSeek R1…) : le raisonnement épuisait la limite de réponse avant que le modèle écrive. Hune laisse maintenant de la marge (seuls les jetons réellement produits sont facturés), demande une réflexion courte, et dit clairement quand la limite a été atteinte. Cela corrige aussi les analyses de marché coupées en plein milieu d'une phrase.
- **En-tête du graphique** : le prix ne passe plus sur deux lignes quand la fenêtre est étroite ; ce sont les boutons qui se replient.
- Réglages : titre de section « OpenRouter : clé et modèle » (il doublait celui du groupe).

### Documentation
- **README entièrement refait** : une partie par fonction (graphique, analyse technique, alertes, portefeuille, marché, notifications, IA, réglages, données), tableau des canaux, tableau du réseau, nouvelles captures (analyse technique, réglages, notifications).

## [0.25.0] - 2026-11-28

### Ajouté
- **Sources d'information au choix** (Réglages › Général › Sources d'information) : les boutons « Actualités » et « Fiche » ouvrent par défaut **Yahoo Finance en français** (au lieu de l'anglais) et **CoinMarketCap en français**. On peut choisir, séparément pour les actions/ETF et pour les cryptos : Boursorama, Google Actualités (français), Cryptoast, Journal du Coin, TradingView, Binance, CoinGecko ou Yahoo Finance en anglais. Seul le symbole ou le nom de l'actif figure dans l'adresse, ouverte dans votre navigateur au clic.

### Modifié
- **Taux de change** du portefeuille : la ligne n'est plus collée à la barre de filtres, elle est en pied du tableau.
- **En-têtes collants du tableau** : les coins hauts restent arrondis quand on défile, et le tableau s'arrête un peu plus bas sous la barre de filtres (marge) au lieu de coller au bord.

## [0.24.0] - 2026-11-28

### Modifié
- **Réglages remaniés** : cinq groupes (Général, Alertes et notifications, Intelligence artificielle, Données, Mises à jour et aide) avec une barre de raccourcis en haut. Apparence, variation des cryptos et démarrage sont réunis dans « Général » ; les alertes locales rejoignent les notifications ; la synchronisation et la sauvegarde forment « Données ».
- **Notifications : on choisit ses canaux** au lieu de tout afficher d'un coup. On ajoute les types voulus (« + ntfy », « + E-mail », « + SMS »…), chacun dans sa carte, avec pause (« En pause ») ou retrait. Brevo et OVH sont réunis dans un seul canal **SMS** : on choisit le fournisseur dans la carte.
- Chaque carte indique ce qu'elle reçoit (alertes, objectifs et stop loss, récap) et se teste séparément.

### Ajouté
- **ntfy avec identifiant et mot de passe**, en plus du jeton d'accès (ou sans rien pour un serveur ouvert). Le mot de passe reste dans le coffre du système ; l'en-tête d'authentification est composé côté Rust.

## [0.23.0] - 2026-11-28

### Ajouté
- **Catalogue des modèles d'OpenRouter dans Hune** : Réglages › Intelligence artificielle › « Parcourir… » liste tous les modèles de texte avec leur fenêtre de contexte et leur prix par million de jetons. Recherche par mots (nom ou identifiant), filtre « Gratuits seulement », un clic pour choisir. Plus besoin d'aller sur le site pour copier un identifiant.
- **Le test de l'IA vérifie d'abord le modèle** : si l'identifiant n'existe pas sur OpenRouter, il le dit et propose les identifiants les plus proches.

### Corrigé
- **Erreurs réseau lisibles** : « error sending request » ne disait rien. Les envois (IA, ntfy, Telegram…) affichent maintenant la cause réelle (délai dépassé, connexion refusée, certificat, DNS…), sans jamais révéler l'adresse ni les jetons. Une coupure de connexion isolée est retentée une fois.
- Délai de l'IA porté à 120 s (les modèles « réflexion » peuvent être longs), et le test laisse au modèle de quoi répondre.

## [0.22.2] - 2026-11-28

### Corrigé
- **Portefeuille, barre de filtres collante** : elle se colle maintenant tout en haut de la zone qui défile, sans laisser voir les lignes passer au-dessus d'elle ; une ombre légère la sépare de la liste.
- **En-têtes de colonnes** : un trait les sépare des lignes (au-dessus et en dessous), pour toujours voir où commence la liste.

## [0.22.1] - 2026-11-28

### Corrigé
- **Loupe du champ de recherche** : elle est maintenant centrée verticalement sur le texte, quelle que soit la hauteur du champ.
- **Pastille ISIN de l'en-tête** : sa taille de police (11 px) n'était pas appliquée, le texte et le « ? » apparaissaient plus gros que le symbole voisin, comme en exposant. Ils sont maintenant à la bonne taille et alignés.

## [0.22.0] - 2026-11-28

### Ajouté
- **Niveaux tracés sur le graphique** : depuis l'analyse technique, les supports (S) et résistances (R) se dessinent sur le graphique, et chaque scénario d'étude a un bouton « Tracer sur le graphique » qui dessine sa zone, son niveau d'invalidation et ses objectifs. Le panneau peut être replié pour voir le graphique en entier ; le tracé disparaît à la fermeture.
- **Analyse sur plusieurs intervalles à la fois** : « Comparer 1 h · 4 h · 1 j · 1 sem » donne la tendance de chaque horizon, indique s'ils concordent ou se contredisent, et repère les **niveaux confluents** (désignés par au moins deux intervalles à moins de 0,8 % d'écart, donc plus solides qu'un niveau isolé). L'interprétation par l'IA en tient compte.

Rappel, répété dans l'application : ces repères décrivent des situations de graphique ; ce ne sont ni un conseil en investissement, ni un ordre d'achat ou de vente.

## [0.21.0] - 2026-11-28

### Ajouté
- **Analyse technique** : bouton « Analyse technique » dans l'en-tête du graphique. Pour l'intervalle affiché, Hune calcule (sans IA) la tendance à trois horizons, les **supports et résistances** (regroupés, avec leur nombre de touches), les **signaux de retournement** (divergences RSI, avalements, marteau, étoile filante, doji sur un niveau, croisements MACD et 50/200, RSI en surachat ou survente, sorties de Bollinger) et des **scénarios d'étude** : rebond sur un support, cassure d'une résistance, rejet, cassure d'un support, chacun avec sa zone à surveiller, son niveau d'invalidation, ses objectifs et son rapport gain/risque. Chaque signal est marqué « observé » ou « à confirmer », chaque scénario « dans le sens de la tendance » ou « à contre-courant ». Ce sont des repères de lecture, jamais des ordres.
- **Interprétation par l'IA** (si OpenRouter est configuré) : l'IA commente cette lecture calculée (solidité de la tendance, qualité des niveaux, ce qui manque pour confirmer un retournement, conditions de validation et d'invalidation) sans pouvoir inventer de chiffre, en scénarios conditionnels, sans ordre d'achat ni de vente. Elle ne reçoit ni votre portefeuille ni d'autre donnée.
- **Portefeuille : filtre par catégorie**, en plus du filtre par plateforme.

### Modifié
- **Portefeuille avec beaucoup de positions** : la barre de filtres (plateformes, catégorie, devise, recherche, et le nombre de lignes avec valeur et performance de ce qui est affiché) et les **en-têtes de colonnes restent en haut** quand on fait défiler la liste.

## [0.20.0] - 2026-11-28

### Ajouté
- **Notifications à distance** (Réglages › Notifications à distance) : vos alertes, objectifs (TP) et stop loss peuvent aussi partir sur **ntfy** (serveur public ou le vôtre, jeton possible), **e-mail** (serveur SMTP : SSL, STARTTLS ou sans chiffrement), **SMS Brevo**, **SMS OVH**, **Telegram**, **Discord** ou un **webhook** (Slack, Mattermost, n8n…). Chaque canal s'active à part, choisit ce qu'il reçoit (alertes, TP/stop, récap) et a son bouton « Envoyer un test ». Un canal en panne est signalé sans bloquer les autres. Les SMS ne sont pas abonnés au récap par défaut (chaque envoi est facturé).
- **Récap quotidien** : valeur du portefeuille et variation, gain latent, meilleure et moins bonne ligne, plus fortes hausses et baisses de la liste, Fear & Greed, capitalisation crypto, alertes déclenchées depuis le dernier récap, objectifs et stops à moins de 5 %. Au choix le matin (7 h par défaut), le soir (20 h) ou les deux, à l'heure que vous voulez. Si l'ordinateur était éteint à l'heure prévue, le récap part au réveil, dans les trois heures. Bouton « Envoyer un récap maintenant » pour l'essayer.
- **Analyse du marché par IA** (OpenRouter) : bouton « Analyser le marché » dans l'onglet Marché et, au choix, un court commentaire de l'IA dans le récap. Modèle libre (« openrouter/auto » par défaut). Le portefeuille n'est envoyé que sur option expresse, en pourcentages seulement, jamais en montants ni en quantités. Analyse indicative, jamais un conseil.

### Sécurité
- Mots de passe, jetons et clés d'API sont rangés dans le **coffre du système** (Gestionnaire d'identifiants de Windows, Trousseau sur macOS), écrits par l'interface mais jamais relus : ils ne figurent ni dans `hune.json`, ni dans les sauvegardes, l'export ou la synchronisation, ni dans les messages d'erreur.
- La configuration des notifications reste **sur ce PC** (hors synchronisation) : deux ordinateurs synchronisés n'envoient pas chacun la même notification.
- Les envois partent de la coque Rust (aucun changement de la CSP de la page), sans redirection automatique ; seules les adresses http(s) sont acceptées.

## [0.19.2] - 2026-11-28

### Ajouté
- **Retirer un actif qui porte des positions ou des alertes** demande maintenant une confirmation qui explique les conséquences : ses alertes sont supprimées, ses positions sont conservées mais masquées du portefeuille (et de ses totaux) jusqu'à ce qu'on le suive à nouveau.
- **Indicateurs de chargement** sur l'écran Marché (Fear & Greed, plus fortes hausses et baisses, capitalisation crypto) et sur les répartitions du portefeuille.

### Modifié
- Les animations restent toujours actives, même quand Windows demande de les réduire.

## [0.19.1] - 2026-11-28

### Corrigé
- **Indicateurs de chargement** : le graphique d'évolution du portefeuille et le graphique principal affichent une roue de chargement (et des barres qui brillent à la place des montants) pendant le téléchargement de l'historique, au lieu d'un cadre vide.

## [0.19.0] - 2026-11-28

### Ajouté
- **Position sur un symbole non suivi** : dans « Ajouter une position », un champ de recherche (nom, symbole ou ISIN) permet de choisir un actif qui n'est pas encore dans la liste ; il y est ajouté automatiquement (et apparaît dans les graphiques) dès que la position est enregistrée.
- **Noms identiques** : quand deux actifs suivis portent le même nom (« XPeng » à Hong Kong et aux États-Unis), la place de cotation est ajoutée au nom : « XPeng (Hong Kong) », « XPeng (US) ».

## [0.18.1] - 2026-11-28

### Corrigé
- Sur le graphique, tirer la ligne d'une alerte née d'un objectif (TP) ou d'un stop déplace désormais le niveau du portefeuille lui-même (l'alerte suit), au lieu de détacher l'alerte de sa position.

## [0.18.0] - 2026-11-28

### Modifié
- **Boutons unifiés** dans toute l'interface, sur le modèle du bouton bleu des alertes : une action principale est un bouton plein bleu (« Ajouter une position », « Nouvelle alerte », « Installer et redémarrer »…), toutes les autres actions sont des boutons à contour bleu, avec le même rayon, la même épaisseur de texte et le même survol.

## [0.17.0] - 2026-11-28

### Ajouté
- **Noms lisibles pour les actions et ETF** : la liste, le portefeuille, le Marché et les alertes affichent le nom court (« XPeng », « OVHcloud », « LVMH », « Coca-Cola ») au lieu du code (« 9868.HK », « OVH.PA »). Le code et la place de cotation passent en deuxième ligne (« OVH.PA · Paris »), et le suffixe est expliqué : en tête du graphique, « · Paris » (info-bulle : Euronext Paris), « · Hong Kong », « · Xetra »… Les tris A → Z suivent le nom affiché.
- **ISIN en tête du graphique** pour vérifier d'un coup d'œil qu'on suit la bonne ligne : pastille cliquable (copie l'ISIN) et crayon pour le saisir ou le corriger. Yahoo ne fournit pas l'ISIN : Hune le déduit de Wikidata (une requête par titre, gardée sur le poste, un seul candidat dont la clé de contrôle et le pays correspondent à la place), signalé « ? » à vérifier ; celui que vous saisissez fait foi. Un symbole qui est déjà un ISIN est reconnu.
- **Objectif (TP) et stop loss tirables à la souris sur le graphique** : le lot qui porte le niveau prend la nouvelle valeur, son alerte suit, l'aimant s'applique, Échap annule.
- **PAMP manquant** : pastille « PAMP ? » dans le tableau et bandeau « N positions sans PAMP · valeur (part du portefeuille) » qui filtre ces lignes (leur P&L n'est pas compté dans le P&L latent).
- **Portefeuille plus compact** : objectif et stop dans une seule colonne, avec une barre d'avancement du prix entre votre prix d'achat et l'objectif et la valeur de la position aux deux niveaux.
- **Alertes** : « Tout replier / Tout déplier », tri « Plus proches du prix » et écart au prix actuel affiché sur chaque alerte de prix.
- **Noms de cryptos** : repli sur la recherche CoinGecko quand Yahoo ne connaît pas le jeton (AAVE, DYDX, MINA…).

### Corrigé
- Au démarrage, le portefeuille affiche « … » au lieu d'un faux « 0 € » tant que les cours et les taux ne sont pas arrivés.

## [0.16.2] - 2026-11-28

### Corrigé
- Recherche de symbole : le type et la place de cotation d'un résultat (« Matière première · Chicago Mercantile Exchange ») ne débordent plus sur le nom du résultat suivant.
- Le menu ⋯ d'un symbole proche du bas de la fenêtre s'ouvre vers le haut au lieu d'être coupé.
- Mode compact : en le quittant, une fenêtre qui était agrandie l'est de nouveau (et son état agrandi n'est plus perdu).

## [0.16.1] - 2026-11-28

### Corrigé
- Liste d'actifs : le prix d'un jeton à très petit cours (0,00000353) ne chevauche plus le symbole ; la liste est un peu plus large et le symbole se tronque au lieu de déborder.
- Les indices s'affichent par leur nom courant (« CAC 40 », « S&P 500 », « Nikkei 225 ») et « EUR=X » devient « USD/EUR ».
- Alertes : un objectif converti d'une autre devise n'affiche plus des décimales parasites (« Prix ≥ 59,9829 » au lieu de « 59,982862 ») ; un actif qui n'a qu'une alerte tient sur une seule ligne, ce qui raccourcit nettement la liste.

## [0.16.0] - 2026-11-28

### Ajouté
- **Sauvegarde automatique avant chaque mise à jour** : au clic sur « Installer et redémarrer », Hune copie d'abord `hune.json` dans `sauvegardes/avant-maj/` (les cinq dernières sont gardées). Si cette copie échoue, rien n'est installé.
- **La fenêtre garde sa taille** : taille (et état agrandi) mémorisées, y compris d'une mise à jour à l'autre.
- **Stop loss** dans le portefeuille, à côté de l'objectif (TP) : champ par lot, colonne « Stop loss » avec la distance au prix, ligne « Stop » sur le graphique et **alerte « prix ≤ stop » créée toute seule**, qui suit le stop comme celle du TP (supprimez-la, elle ne revient pas ; un stop déjà franchi ne crée rien). Les stops déjà saisis sont aussi rattrapés au lancement.
- **Valorisation aux niveaux** : sous chaque objectif et chaque stop, ce que vaudrait la position si le cours l'atteignait (avec l'écart en %) ; sur la carte « Valeur totale », la valeur du portefeuille « aux objectifs » et « aux stops » (les lignes sans niveau restent à leur valeur actuelle).
- **Logos** des actions et ETF (Financial Modeling Prep, image publique, seulement pour les titres suivis ; désactivable dans Réglages › Apparence), et pictogrammes pour les indices, matières premières et devises. Les icônes de cryptos restent embarquées.
- **Catégories** : on les **déplace par glisser-déposer** (par leur en-tête), on les renomme d'un **double-clic** sur le nom (le crayon est désormais toujours visible, atténué), et un symbole ajouté sans choix arrive dans **« Non classé »** au lieu de « Actions ». « Non classé » se renomme comme les autres.
- **Alertes** refondues : formulaire replié (bouton « Nouvelle alerte »), alertes **regroupées par actif** (ou par catégorie, par état, ou à plat) avec les déclenchées en premier, filtres Toutes / Armées / Déclenchées, recherche, tri, lignes compactes avec l'origine (TP, Stop) et actions en icônes, « Tout réarmer » et « Supprimer les déclenchées ».
- **Tracés déplaçables** : une ligne, un rayon ou un Fibonacci se déplace en le saisissant par le corps, ou se redimensionne par une extrémité ; Échap annule, l'aimant s'applique.

### Corrigé
- Noms lisibles pour les indices, matières premières et devises : « CAC 40 », « Or », « EUR/USD » au lieu de « ^FCHI », « GC=F », « EURUSD=X » (le « ^ » et les suffixes techniques ne s'affichent plus).
- Le bouton ⋯ d'un symbole ne recouvre plus la variation au survol : sa place est réservée.
- Les très petits prix (jetons à 0,00001234 et moins) s'affichent correctement sur l'échelle du graphique, dans les prix et dans les seuils d'alerte.

## [0.15.0] - 2026-11-27

### Ajouté
- **Capitalisation du marché crypto** sur l'écran Marché : dominance du Bitcoin, capitalisation totale, total sans Bitcoin (« TOTAL2 ») et total sans Bitcoin ni Ethereum (« TOTAL3 »), avec leur variation sur 24 h et une mini-courbe. Source : l'API publique CoinGecko (une requête toutes les 5 minutes, sans clé ni compte). CoinGecko compte plus de 20 000 jetons là où TradingView s'arrête aux 125 premiers : les valeurs diffèrent de 2 à 6 %, la tendance est la même (info-bulle sur le titre).
  - L'API gratuite ne fournit que la valeur du moment : Hune construit l'historique localement, un point tous les 15 minutes (30 jours gardés). Les courbes et les variations de 24 h apparaissent donc après une journée d'utilisation ; en attendant, seule la variation de la capitalisation totale, donnée par CoinGecko, est affichée.

## [0.14.1] - 2026-11-26

### Ajouté
- **Version Mac** (macOS 11 ou plus récent), en un seul `.dmg` pour Apple Silicon et Intel, construit par GitHub Actions (workflow « macOS ») et joint à la release. L'application n'est pas signée par Apple : clic droit › Ouvrir au premier lancement (voir le README). Les mises à jour automatiques ne sont pas encore proposées sur Mac.
  - Barre de titre superposée avec les boutons de fenêtre du système à gauche ; icône dans la barre de menus ; un clic sur le Dock rouvre la fenêtre masquée ; Cmd+Q quitte.
  - Les textes suivent le système : « barre de menus » au lieu de « zone de notification », ⌘K au lieu de Ctrl+K, « démarrer avec macOS ».

## [0.14.0] - 2026-11-26

### Ajouté
- **Synchronisation entre appareils par dossier** (Réglages › Synchronisation) : on choisit un dossier déjà synchronisé par OneDrive, iCloud Drive, Google Drive, Synology Drive ou Syncthing, et Hune y garde un fichier `hune-sync.json`, fusionné avec les données au démarrage, trois secondes après une modification, chaque minute et au retour sur la fenêtre. Aucun serveur ni compte. Sont synchronisés la liste (actifs, catégories, ordre), le portefeuille, les alertes et les tracés ; les préférences d'affichage restent locales.
  - **Fusion à trois voies** : chaque côté est comparé au dernier état synchronisé. Un élément modifié, ajouté ou supprimé d'un seul côté suit ce côté ; modifié des deux côtés, le plus récent gagne ; une modification l'emporte toujours sur une suppression faite ailleurs. L'ordre manuel de la liste suit celui qui l'a changé.
  - **Garde-fous** : un appareil dont les données sont vides ne peut pas effacer celles des autres ; le fichier est écrit de façon atomique et la version précédente est gardée (`hune-sync.precedent.json`) ; un fichier étranger ou d'une version plus récente est refusé avec un message clair.
  - **Chiffrement facultatif** (AES-256-GCM, clé dérivée du mot de passe par PBKDF2) : le fichier est illisible sans le mot de passe, même pour le fournisseur du Drive.
  - Nouveaux composants : `tauri-plugin-dialog` (sélecteur de dossier) et deux commandes qui ne lisent ou n'écrivent que `hune-sync.json` dans le dossier choisi.

### Modifié
- Les alertes créées automatiquement pour les objectifs (TP) ont un identifiant stable et la liste des lots dont on a supprimé l'alerte est enregistrée avec les données, pour qu'elles se synchronisent sans doublon ni retour de l'alerte supprimée.

## [0.13.0] - 2026-11-26

### Ajouté
- **Classer sa liste à la main** : on attrape une ligne de la liste d'actifs et on la glisse où l'on veut (BTC et ETH tout en haut, par exemple). L'ordre est mémorisé. Glisser sur une autre catégorie y range l'actif, glisser sur l'en-tête d'une catégorie le place en fin de catégorie ; un trait bleu montre l'endroit de dépôt, Échap annule. Si la liste était triée par nom ou par variation, l'ordre affiché devient « Mon ordre » dès le premier déplacement.

### Modifié
- Le tri « Ordre d'ajout » s'appelle désormais « Mon ordre », puisque c'est celui que l'on règle à la main.

## [0.12.1] - 2026-11-26

### Modifié
- **Pastilles d'alerte** : elles signalent désormais une alerte ou un objectif (TP) **atteint**, plus une alerte créée. Dans le menu, la pastille de « Alertes » compte les alertes déclenchées depuis votre dernière visite de l'onglet (elle disparaît quand vous l'ouvrez). Dans la liste d'actifs, la pastille rouge indique les alertes déclenchées de l'actif, jusqu'à ce que vous les réarmiez ou les supprimiez.

### Ajouté
- **Alertes TP pour le portefeuille existant** : au lancement, Hune crée l'alerte « prix ≥ objectif » des objectifs déjà saisis qui n'en ont pas et ne sont pas encore atteints (une seule fois par objectif, sans doublon avec une alerte existante). Si vous supprimez l'alerte d'un objectif, elle n'est pas recréée tant que vous ne changez pas cet objectif. Le bouton « Alertes aux objectifs » reste disponible.

## [0.12.0] - 2026-11-26

### Ajouté
- **Vrais noms des cryptos** : Bitcoin, Ethereum, Chainlink… s'affichent dans le portefeuille, la liste et l'en-tête du graphique à la place de « BTC/USDC ». Hune les lit une fois par jeton dans la recherche Yahoo Finance (seul le symbole du jeton est envoyé) et les garde sur le poste.
- **Bulle d'actualités sur les tuiles du Marché** : un petit rond rouge avec le nombre d'articles de moins de 24 h non ouverts, en haut de la tuile d'un actif, pour comprendre d'un coup d'œil un mouvement rapide avant d'ouvrir le graphique puis les actualités. Interrogation deux actifs à la fois, toutes les 10 minutes, seulement quand l'écran Marché est affiché.
- **Infobulles aux couleurs de l'application** à la place de celles de Windows, pour tous les textes d'aide au survol (le texte reste lu par les lecteurs d'écran).
- **Aimant sur le graphique**, comme sur TradingView : en traçant une ligne, en déplaçant une alerte à la souris ou en créant une alerte par clic droit, le prix se cale sur l'ouverture, le plus haut, le plus bas ou la clôture de la bougie voisine quand il en est à moins de 10 pixels. Bouton en forme d'aimant dans la barre d'outils de tracé (activé par défaut, choix mémorisé).

### Modifié
- **Bouton « Actualités »** bien plus visible quand il y a du nouveau : il passe en rouge et affiche le nombre d'articles de moins de 24 h non ouverts (9+ au-delà), au lieu d'une simple pastille.
- **Devise du PAMP et de l'objectif** : la devise choisie pour un lot est désormais mémorisée. Ce qui est noté en euros reste en euros (et en dollars, en dollars) ; Hune convertit au taux du jour pour les valeurs, tableaux, graphiques et alertes, et remet à jour la conversion quand le taux change (écart de plus de 0,05 %). Un seul sélecteur de devise par lot, à côté de l'objectif.
- **Portefeuille** : le nom de l'actif est aligné sur la ligne du symbole.

## [0.11.1] - 2026-11-26

### Ajouté
- **Puce « nouvelle actualité »** sur le bouton Actualités au-dessus du graphique : elle apparaît quand un article de moins de 24 h cite l'actif et que vous ne l'avez pas encore ouvert (l'infobulle donne le titre, l'éditeur et l'ancienneté). Les titres viennent de la recherche Yahoo Finance, déjà utilisée pour les cours, pour l'actif affiché seulement et rafraîchis toutes les 10 minutes. Les cryptos très suivies (Bitcoin, Ethereum…) ont des articles ; les petits jetons en ont rarement.

### Corrigé
- **Devise des prix d'un lot** : changer la devise à côté du PAMP ou de l'objectif convertit maintenant aussitôt la valeur affichée (au taux du jour). Avant, le choix ne s'appliquait qu'à la saisie suivante, ce qui donnait l'impression qu'il n'était pas pris en compte. La valeur reste enregistrée dans la devise de cotation de l'actif.

## [0.11.0] - 2026-11-26

### Ajouté
- **Actualités et fiche de l'actif** : deux boutons au-dessus du graphique ouvrent, dans votre navigateur, les actualités de l'actif (Yahoo Finance) et sa fiche (CoinMarketCap pour une cinquantaine de cryptos courantes, CoinGecko en recherche pour les autres, Yahoo Finance pour les actions). Rien n'est chargé par Hune : le lien ne s'ouvre qu'au clic, et seul le symbole figure dans l'adresse. Nouveau composant `tauri-plugin-opener`, limité à ces trois sites.
- **Alerte automatique pour chaque objectif (TP)** : saisir ou modifier l'objectif d'un lot crée l'alerte « prix ≥ objectif » correspondante (visible sur le graphique, notification au franchissement). Elle suit l'objectif si vous le changez et disparaît si vous l'effacez ou supprimez le lot ; un objectif déjà atteint ou une alerte identique déjà armée n'en crée pas. Le bouton « Alertes aux objectifs » reste disponible pour les objectifs déjà saisis.

- **Matières premières et devises dans la recherche** : l'or (`GC=F`), l'argent, le pétrole ou une paire comme `EURUSD=X` se trouvent désormais en tapant leur nom, avec leur type (« Matière première », « Devise »). Seuls les symboles continus sont proposés, pas les contrats datés. Les indices (CAC 40, S&P 500…) étaient déjà trouvables.

### Modifié
- **Portefeuille** : le nom de l'actif s'affiche à côté du symbole en texte normal, grisé et tronqué, au lieu d'un petit indice ; il est omis pour les paires crypto où il répéterait le symbole (BTC/USDC).

## [0.10.3] - 2026-11-26

### Ajouté
- **Devise de saisie du PAMP et de l'objectif (TP)** : sur chaque lot et dans le formulaire d'ajout, on choisit la devise dans laquelle on saisit le prix (celle de cotation de l'actif, ou l'euro / le dollar). Il est converti au taux du jour et enregistré dans la devise de cotation. Utile pour une action cotée en dollars suivie depuis un compte en euros : un objectif de 225 € n'est plus pris pour 225 $.

## [0.10.2] - 2026-11-26

### Modifié
- **Icônes unifiées** : les emojis et symboles colorés (🔔 🗑 ✎ ⚙ ✕ ⋯ ＋, flèches d'import/export et de tri) sont remplacés par les icônes monochromes du menu (lucide, embarquées dans l'application), dans le menu du graphique, la liste d'actifs, le portefeuille et les alertes. Les étiquettes d'alerte sur l'échelle de prix n'affichent plus que le sens (≥ / ≤).

## [0.10.1] - 2026-11-26

### Modifié
- **Interface harmonisée** : les lignes survolées des cartes « Plus fortes hausses / baisses » et les entrées de tous les menus (graphique, liste, recherche) ont désormais des coins arrondis ; les rayons des bordures suivent trois niveaux cohérents (grands conteneurs, menus, entrées de menu).

### Corrigé
- Liste d'actifs avec mini-courbes : les symboles longs (PEPEUSDC, SHIBUSDC…) ne débordent plus sur la courbe et ne passent plus sur deux lignes (la liste est un peu plus large dans ce mode).

## [0.10.0] - 2026-11-26

### Ajouté
- **Valeurs aux sommets et aux creux** du graphique, comme sur ProRealTime : les plus hauts et plus bas dominants (au-delà de leurs bougies voisines) sont étiquetés avec leur prix, ainsi que le plus haut et le plus bas de la vue. Le nombre d'étiquettes s'adapte au zoom pour rester lisible. Bouton « Hauts / bas » (activé par défaut, choix mémorisé).
- **Export CSV du portefeuille** : positions (tableau affiché, devise, plateforme et filtre appliqués) et transactions avec le gain réalisé de chaque vente. Séparateur « ; », virgule décimale et BOM pour Excel ; les textes qui ressemblent à une formule sont neutralisés.
- **Gains réalisés** sur les ventes de l'historique de transactions importé (méthode du prix moyen, hors frais) : carte « Réalisé » et colonne dans l'onglet Transactions.
- **Camembert de répartition** (par catégorie et par plateforme) avec légende et pourcentages.
- **Mini-courbes de 7 jours** dans la liste d'actifs (bouton pour les masquer ; résultats gardés 30 minutes, aucune requête supplémentaire si désactivées).

### Corrigé
- Les boutons en haut du graphique ne recouvrent plus la légende OHLC sur une fenêtre étroite.

## [0.9.0] - 2026-11-26

### Ajouté
- **Graphique de l'évolution de la valeur du portefeuille** : 24 h, 7 j, 30 j, 90 j, 1 an ou Tout, avec survol (valeur et variation depuis le début de la période). Reconstitué localement à partir des cours et des quantités détenues ; l'historique des transactions importées donne les quantités exactes, un lot sans historique est supposé détenu sur toute la période (une note l'indique, ainsi que les actifs non inclus). La période est mémorisée.
- **Nouvelles cartes** : variation de la valeur totale, base de coût, meilleure et moins bonne performance.
- **Filtre par plateforme** (« Vue d'ensemble », Ledger, PEA…) qui recalcule cartes, graphique et tableau.
- **Onglet « Transactions »** : achats et ventes issus de l'import CSV.
- **Icônes des cryptos** (liste d'actifs, en-tête du graphique, portefeuille, Marché) : 223 icônes embarquées dans l'application, aucune image n'est chargée depuis Internet. Les actions et les tokens sans icône ont une pastille colorée avec leurs initiales. Licence MIT des icônes dans `THIRD-PARTY-NOTICES.md` ; `scripts/preparer-icones.mjs` régénère le jeu.

## [0.8.0] - 2026-11-26

### Ajouté
- **Portefeuille en euros ou en dollars** : un sélecteur « € Euro | $ Dollar » convertit valeur totale, P&L, lignes et répartitions au taux du jour. Les pourcentages ne changent pas. Si le taux est introuvable, « — » est affiché plutôt qu'un faux total.
- **Le choix de devise et le tri du tableau du portefeuille sont mémorisés** (et inclus dans la sauvegarde).

### Modifié
- Taux de change : si Yahoo ne répond pas, le dollar est déduit de la paire EUR/USDC de Binance.

## [0.7.1] - 2026-11-26

### Ajouté
- **Liste d'actifs sur une ligne** : un bouton à côté du compteur d'actifs affiche symbole, prix et variation sur une seule ligne (30 px au lieu de 54), pour voir presque deux fois plus d'actifs sans défiler. Le nom reste visible en info-bulle. Le choix est mémorisé.

## [0.7.0] - 2026-11-26

### Ajouté
- **Outils de tracé** sur le graphique : ligne horizontale, ligne de tendance, rayon, retracement de Fibonacci (niveaux 0 à 1 avec prix) et gomme. Les tracés sont mémorisés par actif, suivent le zoom et l'échelle logarithmique, et font partie de la sauvegarde. Un clic droit sur un tracé propose de le supprimer.
- **Portefeuille sur le graphique** : bouton « Portefeuille » affichant le PAMP, l'objectif (TP), un niveau par lot et, pour les transactions importées, une flèche d'achat ou de vente sur la bougie (prix indiqué). Les repères viennent de l'import CSV : réimportez votre fichier pour les voir.
- **Alertes modifiables depuis le graphique** : glisser la ligne d'une alerte de prix la déplace (elle est réarmée, son sens s'ajuste au prix actuel) ; double-clic ou clic droit › « Modifier cette alerte » ouvre le formulaire ; clic droit › « Supprimer cette alerte ».
- **Réglage « Variation des cryptos »** : 24 h glissantes (Binance, comme avant) ou depuis 00:00 UTC (la définition de TradingView). S'applique à la liste, à la carte Marché et à l'en-tête.

### Modifié
- **Vue par défaut du graphique** : journalier, bougies, échelle logarithmique, volume + SMA 20 + EMA 50 + RSI 14. À l'ouverture et au recentrage, le graphique montre 6 mois en journalier (durée adaptée aux autres intervalles). Vos réglages déjà enregistrés ne changent pas.
- Les cartes ne se soulèvent plus au survol (bordure et ombre légères conservées).

## [0.6.1] - 2026-11-26

### Corrigé
- **Données lues « vides » au démarrage** : si le fichier de données était momentanément inaccessible, Hune démarrait sur une liste vide et la première modification aurait pu écraser les vraies données. Hune détecte maintenant ce cas (lecture vide alors que des données existent sur le disque), relit le fichier plusieurs fois, puis affiche un écran explicatif avec « Réessayer » et la restauration d'une copie automatique. Rien n'est écrit tant que la lecture n'a pas réussi.
- Une ouverture ratée du fichier de données ne reste plus en mémoire : la tentative suivante repart de zéro.

## [0.6.0] - 2026-11-25

### Ajouté
- **Import de transactions (CSV)** dans l'onglet Portefeuille : à partir d'un historique d'achats et de ventes (export CoinMarketCap, courtier, exchange…), Hune reconstitue la quantité détenue et le prix d'achat moyen (frais d'achat inclus). Un aperçu détaille chaque token avant toute écriture ; les tokens déjà suivis sont réutilisés, les autres sont ajoutés à la watchlist (paire Binance en EUR, sinon USDC, sinon USDT). Réimporter le même fichier met à jour au lieu de dupliquer ; les lots des autres plateformes et les objectifs sont conservés.
- Les colonnes sont reconnues automatiquement (séparateur `,` `;` ou tabulation, décimales `.` ou `,`) ; les lignes strictement identiques (par exemple une migration MATIC → POL consignée deux fois) peuvent être retirées.

## [0.5.5] - 2026-11-25

### Corrigé
- **Formulaire d'alertes** : les champs perdaient le focus après chaque caractère tapé (le formulaire était recréé à chaque frappe). Valable aussi pour la création d'une alerte.

### Modifié
- **Dézoomer charge plus d'historique** : au journalier, hebdomadaire et mensuel, dézoomer au-delà de la première bougie passe automatiquement à la profondeur suivante (Standard, 5 ans, puis Max). En intraday, la profondeur reste limitée par les sources.

## [0.5.4] - 2026-11-25

### Corrigé
- Barre de titre : le nom « Hune » est maintenant centré verticalement sur le logo (le tracé de la police serif était 2 px plus haut).
- Modification d'alerte : une vérification déjà en cours au moment de l'enregistrement ne peut plus déclencher l'alerte avec son ancienne condition.

### Modifié
- Une alerte modifiée affiche une confirmation (« Alerte modifiée et réarmée »).

## [0.5.3] - 2026-11-25

### Modifié
- Barre de titre : le logo (16 px) a maintenant la largeur du tracé des icônes de navigation, bords et axe alignés avec elles ; le nom « Hune » reste à l'aplomb des libellés.
- **Réglages** est descendu en bas du menu latéral, avec les autres actions (liste, mode compact, thème, réduire le menu). Le raccourci `P` est inchangé.

## [0.5.2] - 2026-11-25

### Modifié
- Barre de titre : le logo est un peu plus petit (18 px) et tombe à l'aplomb des icônes de navigation, le nom « Hune » à l'aplomb de leurs libellés.

## [0.5.1] - 2026-11-25

### Ajouté
- **Modification d'une alerte** : un bouton crayon sur chaque alerte recharge ses réglages dans le formulaire (actif, condition, seuil, intervalle…). L'alerte enregistrée est réarmée, y compris si elle était déclenchée.

## [0.5.0] - 2026-11-25

### Ajouté
- **Refonte visuelle** : palette tirée du logo (bleu ciel pastel, bleu, corail), typographies Figtree et Newsreader (embarquées, SIL OFL), barre de titre intégrée, navigation latérale avec icônes, panneau arrondi, survols et animations discrètes (désactivées si Windows demande de réduire les animations).
- **Mode compact** (petite fenêtre avec la liste et les prix), **menu réduit** aux icônes, liste d'actifs masquable (`L`) et option **garder au premier plan**.
- **Historique long** : intervalles 1 semaine et 1 mois, et profondeur *Standard / 5 ans / Max* à partir du journalier (Binance paginé jusqu'au début de la cotation ; Yahoo depuis l'introduction en bourse).
- **Restauration des copies automatiques** dans Réglages › Sauvegarde, et proposition de restauration au démarrage quand la liste est vide alors qu'une copie contient des données.
- Installeur aux couleurs de Hune (bandeau et panneau latéral).
- Captures du README : mode compact et menu réduit.

### Modifié
- Hune n'écrit plus ses réglages au démarrage, seulement quand une valeur change : une lecture ratée ne peut plus écraser de bonnes données par des valeurs par défaut.
- La liste d'actifs n'est affichée que sur l'onglet Graphique : le portefeuille et les autres écrans disposent de toute la largeur.
- Raccourcis : `1` à `6` pour les intervalles, `L` pour la liste.
- Les chiffres s'affichent avec une espace ordinaire entre les milliers (le caractère spécial précédent disparaissait dans la police des titres).
- Boutons « Log » et « Recentrer » en surimpression sur le graphique.

## [0.4.3] - 2026-11-25

### Ajouté
- Projet ouvert au public : licence MIT, présentation détaillée dans le README, captures d'écran (thèmes clair et sombre) générées avec des données de démonstration.
- `npm run captures` : régénère les captures du README à chaque version.

### Modifié
- Message de mise à jour plus clair quand la dernière version est introuvable (hors ligne ou dépôt inaccessible), au lieu du texte technique.

### Corrigé
- Marché : « Plus fortes hausses » n'affiche plus de titre en baisse (ni l'inverse) quand il y a moins de cinq valeurs de chaque sens.
- Portefeuille : les noms longs sont tronqués avec des points de suspension (nom complet en info-bulle) au lieu d'être coupés en plein mot.

## [0.4.2] - 2026-11-25

### Ajouté
- Sauvegarde automatique quotidienne du fichier de données au démarrage (14 jours conservés, jamais à partir d'un fichier vide).

## [0.4.1] - 2026-11-24

### Modifié
- Nouvelle icône : trois bougies montantes sur un fond bleu ciel pastel, aux coins arrondis.

## [0.4.0] - 2026-11-24

Première version publiée sous le nom Hune.

### Ajouté
- Watchlist avec recherche par symbole, nom ou ISIN, catégories personnalisables et tri.
- Graphiques en chandeliers (15 min, 1 h, 4 h, 1 j) : Bougies, Heikin-Ashi, Ligne, Aire ; Volume, SMA, EMA, Bollinger, RSI, MACD, Stochastique, paramétrables.
- Alertes : prix, variation en %, RSI, franchissement de moyenne, croisement MACD/signal, croisement de moyennes ; dessinées sur le graphique ; création par clic droit.
- Portefeuille valorisé en euros (lots, PAMP, objectifs, P&L latent, répartitions).
- Carte du marché et indice crypto Fear & Greed.
- Notifications Windows, fonctionnement en zone de notification, démarrage avec Windows.
- Thème clair, sombre ou automatique ; raccourcis clavier.
- Sauvegarde, export et import JSON (fusion ou remplacement).
- Mises à jour automatiques signées depuis les releases GitHub.
