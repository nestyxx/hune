import { declarerActifsSuivis } from "./noms-affiches";
import { Maximize2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { decrire, type Alerte } from "./alertes/moteur";
import { alertesNiveauxManquantes, cleIgnoreStop, lireAnciensIgnoresTp, synchroniserAlertesNiveaux } from "./alertes/tp-auto";
import { useSynchro } from "./sync/use-synchro";
import type { EtatSync } from "./sync/moteur";
import { notifier } from "./alertes/notifier";
import { diffuser, nomCanal } from "./notifications/canaux";
import { messageAlerte } from "./notifications/messages";
import { useNotifications } from "./notifications/use-notifications";
import type { ReperesAnalyse } from "./notifications/technique";
import { PanneauAlertes } from "./alertes/panneau";
import { useVerificationAlertes } from "./alertes/verification";
import { BarreTitre } from "./barre-titre";
import { InfoBulles } from "./info-bulles";
import { ZONE_ICONE } from "./plateforme";
import { deplacerActif } from "./ordre-liste";
import { CATEGORIES_PAR_DEFAUT, categorieDe, deplacerCategorie, grouper, type Tri } from "./categories";
import { cotationsActifs, miniCourbesActifs } from "./donnees";
import type { Profondeur } from "./donnees/historique";
import { INTERVALLES, cleActif, type Actif, type Cotation, type Intervalle } from "./donnees/types";
import { EnteteActif } from "./entete";
import { entrerModeCompact, sortirModeCompact, useFenetre } from "./fenetre";
import { formaterPrix } from "./format";
import { Graphique, INDICATEURS_PAR_DEFAUT, PARAMETRES_PAR_DEFAUT, type Indicateurs, type Parametres, type TypeGraphique } from "./graphique";
import { useMiseAJour } from "./miseajour";
import type { Dessin } from "./dessins";
import { periodeValide } from "./historique-portefeuille";
import { niveauxPortefeuille, triPortefeuilleValide, type Position } from "./portefeuille";
import { mouvementsDesVentes, type Vente } from "./ventes";
import { Rail, type Onglet } from "./rail";
import { PanneauReglages, REGLAGES_PAR_DEFAUT, type Reglages } from "./reglages";
import { donneesPresentes, listerCopies, type CopieAuto } from "./restauration";
import { restaurer } from "./sauvegarde";
import { ecrire, lire, recharger } from "./stockage";
import { useTheme, type PreferenceTheme } from "./theme";
import { majInfobulleTray } from "./tray";
import { VueMarche } from "./vue-marche";
import { VuePortefeuille } from "./vue-portefeuille";
import { Watchlist } from "./watchlist";

/** Rafraîchissement des prix de la watchlist. */
const PERIODE_COTATIONS_MS = 30_000;

/** Préférences d'affichage de la fenêtre. */
interface PrefsInterface {
  menuReduit: boolean;
  listeVisible: boolean;
  /** Liste d'actifs sur une seule ligne par actif. */
  listeUneLigne: boolean;
  /** Mini-courbes de 7 jours dans la liste d'actifs. */
  listeCourbes: boolean;
}
const PREFS_INTERFACE: PrefsInterface = { menuReduit: false, listeVisible: true, listeUneLigne: false, listeCourbes: true };

/**
 * Écrit une donnée dans le stockage quand elle CHANGE, jamais au démarrage : la première valeur observée après le
 * chargement est celle que l'on vient de lire dans le fichier, la réécrire n'apporterait rien et ferait courir un
 * risque (une lecture ratée écraserait de bonnes données par des valeurs par défaut).
 */
function usePersister(cle: string, valeur: unknown, pret: boolean) {
  const derniere = useRef<{ valeur: unknown } | null>(null);
  useEffect(() => {
    if (!pret) return;
    if (derniere.current === null) {
      derniere.current = { valeur };
      return;
    }
    if (derniere.current.valeur === valeur) return;
    derniere.current = { valeur };
    void ecrire(cle, valeur);
  }, [cle, valeur, pret]);
}

const THEMES: PreferenceTheme[] = ["auto", "clair", "sombre"];

/**
 * Affiché quand le fichier de données n'a pas pu être lu (ou semble vide alors que des données existent) : rien n'est
 * modifié sur le disque. « Réessayer » relance l'application ; une copie automatique peut aussi être restaurée.
 */
function EcranLectureBloquee() {
  const [copie, setCopie] = useState<CopieAuto | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  useEffect(() => {
    void listerCopies().then((c) => setCopie(c.find((x) => x.actifs > 0 || x.positions > 0) ?? null));
  }, []);
  return (
    <div className="flex h-screen items-center justify-center p-6">
      <div className="carte-info max-w-lg space-y-3 p-6">
        <h1 className="titre-serif m-0 text-2xl">Vos données n'ont pas pu être lues</h1>
        <p className="m-0 text-sm">
          Le fichier de données de Hune est momentanément illisible (ou paraît vide). <b>Rien n'a été modifié ni effacé</b> : Hune n'écrit rien tant que la lecture ne réussit pas.
        </p>
        <p className="m-0 text-xs text-doux">
          Fermez Hune puis rouvrez-la ({ZONE_ICONE} › Quitter), ou cliquez sur « Réessayer ». Si le problème persiste, une copie automatique peut être restaurée ; elle remplacera le fichier actuel.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button className="bouton bouton-actif" onClick={() => location.reload()}>
            Réessayer
          </button>
          {copie && !confirmer && (
            <button className="bouton" onClick={() => setConfirmer(true)}>
              Restaurer la copie du {copie.date.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}…
            </button>
          )}
          {copie && confirmer && (
            <span className="flex items-center gap-2 text-xs">
              Remplacer le fichier actuel par cette copie ({copie.actifs} actifs, {copie.positions} positions) ?
              <button
                className="bouton bouton-actif !py-0.5"
                onClick={async () => {
                  await restaurer(copie.donnees);
                  location.reload();
                }}
              >
                Oui, restaurer
              </button>
              <button className="bouton !py-0.5" onClick={() => setConfirmer(false)}>
                Non
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [pret, setPret] = useState(false);
  /** La lecture du fichier de données a échoué ou semble vide malgré des données sur le disque : on n'écrit rien. */
  const [lectureBloquee, setLectureBloquee] = useState(false);
  const [actifs, setActifs] = useState<Actif[]>([]);
  declarerActifsSuivis(actifs);
  const [categories, setCategories] = useState<string[]>(CATEGORIES_PAR_DEFAUT);
  const [repliees, setRepliees] = useState<string[]>([]);
  const [tri, setTri] = useState<Tri>("manuel");
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [ventes, setVentes] = useState<Vente[]>([]);
  const [reglages, setReglages] = useState<Reglages>(REGLAGES_PAR_DEFAUT);
  const [ui, setUi] = useState<PrefsInterface>(PREFS_INTERFACE);
  const [cotations, setCotations] = useState<Record<string, Cotation>>({});
  const [selection, setSelection] = useState<string | null>(null);
  const [onglet, setOnglet] = useState<Onglet>("graphique");
  // Vue par défaut du graphique : journalier, bougies, échelle logarithmique, volume + SMA + EMA + RSI (voir INDICATEURS_PAR_DEFAUT).
  const [intervalle, setIntervalle] = useState<Intervalle>("1d");
  const [profondeur, setProfondeur] = useState<Profondeur>("standard");
  const [indicateurs, setIndicateurs] = useState<Indicateurs>(INDICATEURS_PAR_DEFAUT);
  const [parametres, setParametres] = useState<Parametres>(PARAMETRES_PAR_DEFAUT);
  const [typeGraphique, setTypeGraphique] = useState<TypeGraphique>("bougies");
  const [echelleLog, setEchelleLog] = useState(true);
  /** Tracés de l'utilisateur, par actif (clé `source:symbole`). */
  const [dessins, setDessins] = useState<Record<string, Dessin[]>>({});
  /** Lots dont l'alerte TP a été supprimée à la main (elle n'est pas recréée tant que l'objectif ne change pas). */
  const [tpIgnores, setTpIgnores] = useState<string[]>([]);
  const [lignesPortefeuille, setLignesPortefeuille] = useState(true);
  /** Alerte à ouvrir dans le formulaire de l'onglet Alertes (demandée depuis le graphique). */
  const [alerteAEditer, setAlerteAEditer] = useState<string | null>(null);
  const [prixLive, setPrixLive] = useState<number | null>(null);
  /** Niveaux et scénario tracés sur le graphique par l'analyse technique. */
  const [analyseTracee, setAnalyseTracee] = useState<ReperesAnalyse | null>(null);
  const [signalRecentrer, setSignalRecentrer] = useState(0);
  const [info, setInfo] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
  const tailleAvantCompact = useRef<{ largeur: number; hauteur: number; maximisee?: boolean } | null>(null);
  const [copieProposee, setCopieProposee] = useState<CopieAuto | null>(null);

  const theme = useTheme(reglages.theme);
  const fenetre = useFenetre();
  const maj = useMiseAJour();
  const [majMasquee, setMajMasquee] = useState(false); // « Plus tard » : la bannière revient au prochain démarrage

  // Chargement initial de toutes les données utilisateur.
  useEffect(() => {
    let annule = false;
    /** Une lecture complète du fichier ; null si elle échoue. */
    const tenter = async () => {
      try {
        return {
          a: await lire<Actif[]>("actifs", []),
          categories: await lire<string[]>("categories", CATEGORIES_PAR_DEFAUT),
          repliees: await lire<string[]>("repliees", []),
          tri: await lire<Tri>("tri", "manuel"),
          intervalle: await lire<Intervalle>("intervalle", "1d"),
          profondeur: await lire<Profondeur>("profondeur", "standard"),
          echelleLog: await lire<boolean>("echelleLog", true),
          dessins: await lire<Record<string, Dessin[]>>("dessins", {}),
          lignesPortefeuille: await lire<boolean>("lignesPortefeuille", true),
          typeGraphique: await lire<TypeGraphique>("typeGraphique", "bougies"),
          indicateurs: { ...INDICATEURS_PAR_DEFAUT, ...(await lire<Partial<Indicateurs>>("indicateurs", {})) },
          parametres: { ...PARAMETRES_PAR_DEFAUT, ...(await lire<Partial<Parametres>>("parametres", {})) },
          reglages: { ...REGLAGES_PAR_DEFAUT, ...(await lire<Partial<Reglages>>("reglages", {})) },
          ui: { ...PREFS_INTERFACE, ...(await lire<Partial<PrefsInterface>>("interface", {})) },
          alertes: await lire<Alerte[]>("alertes", []),
          positions: await lire<Position[]>("positions", []),
          ventes: await lire<Vente[]>("ventes", []),
          tpIgnores: [...new Set([...(await lire<string[]>("tpIgnores", [])), ...lireAnciensIgnoresTp()])],
        };
      } catch {
        return null;
      }
    };
    // Lecture suspecte : échec, ou résultat vide alors que le disque contient des données (fichier momentanément
    // inaccessible…). On ne démarre jamais sur du vide dans ce cas : la première modification écraserait les vraies données.
    const suspecte = async (d: Awaited<ReturnType<typeof tenter>>) => d === null || (!d.a.length && !d.positions.length && !d.alertes.length && !d.ventes.length && (await donneesPresentes()));
    void (async () => {
      let d = await tenter();
      if (await suspecte(d)) {
        for (const attente of [500, 1500, 3000, 6000]) {
          await new Promise((r) => setTimeout(r, attente));
          if (annule) return;
          await recharger().catch(() => {});
          d = await tenter();
          if (!(await suspecte(d))) break;
        }
        if (d === null || (await suspecte(d))) {
          if (!annule) setLectureBloquee(true);
          return;
        }
      }
      if (annule || d === null) return;
      setCategories(d.categories);
      setRepliees(d.repliees);
      setTri(d.tri);
      setIntervalle(d.intervalle);
      setProfondeur(d.profondeur);
      setEchelleLog(d.echelleLog);
      setDessins(d.dessins);
      setLignesPortefeuille(d.lignesPortefeuille);
      setTypeGraphique(d.typeGraphique);
      setIndicateurs(d.indicateurs);
      setParametres(d.parametres);
      setReglages(d.reglages);
      setUi(d.ui);
      setAlertes(d.alertes);
      setPositions(d.positions);
      setVentes(d.ventes);
      setTpIgnores(d.tpIgnores);
      setActifs(d.a);
      setSelection(d.a[0] ? cleActif(d.a[0]) : null);
      setPret(true);
    })();
    return () => {
      annule = true;
    };
  }, []);

  usePersister("actifs", actifs, pret);
  usePersister("categories", categories, pret);
  usePersister("repliees", repliees, pret);
  usePersister("tri", tri, pret);
  usePersister("alertes", alertes, pret);
  usePersister("positions", positions, pret);
  usePersister("ventes", ventes, pret);
  usePersister("tpIgnores", tpIgnores, pret);
  usePersister("reglages", reglages, pret);
  usePersister("interface", ui, pret);
  usePersister("indicateurs", indicateurs, pret);
  usePersister("parametres", parametres, pret);
  usePersister("typeGraphique", typeGraphique, pret);
  usePersister("intervalle", intervalle, pret);
  usePersister("profondeur", profondeur, pret);
  usePersister("echelleLog", echelleLog, pret);
  usePersister("dessins", dessins, pret);
  usePersister("lignesPortefeuille", lignesPortefeuille, pret);

  /** PAMP, objectif et achats des positions détenues sur l'actif affiché, à tracer sur son graphique. */
  const niveaux = useMemo(
    () => niveauxPortefeuille(positions.filter((p) => p.cle === selection), mouvementsDesVentes(ventes.filter((v) => v.cle === selection), positions)),
    [positions, ventes, selection],
  );
  const dessinsActif = useMemo(() => (selection ? (dessins[selection] ?? []) : []), [dessins, selection]);

  // Démarrage sans aucune donnée alors que des copies automatiques en contiennent : on propose de les restaurer.
  useEffect(() => {
    if (!pret || actifs.length || positions.length || alertes.length) return;
    void listerCopies().then((copies) => setCopieProposee(copies.find((c) => c.actifs > 0 || c.positions > 0) ?? null));
    // Une seule vérification, juste après le chargement : on ne la rejoue pas quand l'utilisateur ajoute un actif.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret]);

  /** Message discret en bas à droite, qui disparaît seul. */
  const prevenir = useCallback((texte: string) => {
    setInfo(texte);
    setTimeout(() => setInfo((t) => (t === texte ? null : t)), 3500);
  }, []);

  const changerAlertes = useCallback((modifier: (liste: Alerte[]) => Alerte[]) => setAlertes((prec) => modifier(prec)), []);
  const selectionRef = useRef<string | null>(null);
  selectionRef.current = selection;
  const positionsRef = useRef<Position[]>([]);
  positionsRef.current = positions;
  const cotationsRef = useRef<Record<string, Cotation>>({});
  cotationsRef.current = cotations;
  const actifsRef = useRef<Actif[]>([]);
  actifsRef.current = actifs;
  const alertesRef = useRef<Alerte[]>([]);
  alertesRef.current = alertes;
  const categoriesRef = useRef<string[]>([]);
  categoriesRef.current = categories;
  const reglagesRef = useRef(reglages);
  reglagesRef.current = reglages;
  /** État que le récap quotidien et l'analyse IA relisent à chaque envoi (ils tournent même fenêtre fermée). */
  const lireEntreesRecap = useCallback(
    () => ({ actifs: actifsRef.current, positions: positionsRef.current, alertes: alertesRef.current, categories: categoriesRef.current, variation: reglagesRef.current.variation, devise: (reglagesRef.current.devise === "USD" ? "USD" : "EUR") as "USD" | "EUR" }),
    [],
  );
  const notifs = useNotifications(pret, lireEntreesRecap, prevenir);
  /** Modifie les positions ; l'alerte « prix ≥ objectif » de chaque lot suit son objectif (voir `synchroniserAlertesTp`). */
  const changerPositions = useCallback(
    (modifier: (liste: Position[]) => Position[]) => {
      const avant = positionsRef.current;
      const apres = modifier(avant);
      positionsRef.current = apres;
      setPositions(apres);
      const parId = new Map(avant.map((p) => [p.id, p]));
      // Un niveau modifié redonne droit à son alerte automatique, même si l'ancienne avait été supprimée à la main.
      const changes = new Set([
        ...apres.filter((p) => parId.get(p.id)?.objectif !== p.objectif).map((p) => p.id),
        ...apres.filter((p) => parId.get(p.id)?.stop !== p.stop).map((p) => cleIgnoreStop(p.id)),
      ]);
      if (changes.size) setTpIgnores((l) => (l.some((id) => changes.has(id)) ? l.filter((id) => !changes.has(id)) : l));
      changerAlertes((l) => synchroniserAlertesNiveaux(avant, apres, l, actifsRef.current, (cle) => cotationsRef.current[cle]?.prix, Date.now()));
    },
    [changerAlertes],
  );

  // Déclenchement : l'alerte passe à « déclenchée » (elle ne se redéclenchera pas) et on notifie.
  const declencher = useCallback(
    (alerte: Alerte, valeur: number) => {
      // `a.condition === alerte.condition` : une vérification lancée avant une modification ne doit pas déclencher l'alerte modifiée.
      changerAlertes((l) => l.map((a) => (a.id === alerte.id && a.statut === "armee" && a.condition === alerte.condition ? { ...a, statut: "declenchee", declencheeLe: Date.now(), valeur } : a)));
      const t = alerte.condition.type;
      const mesure = t === "variation" ? `${valeur.toFixed(2).replace(".", ",")} %` : t === "rsi" ? valeur.toFixed(1).replace(".", ",") : formaterPrix(valeur);
      void notifier(`Alerte : ${alerte.actif.symbole}`, `${decrire(alerte.condition)} (actuel : ${mesure})`);
      // Même alerte vers le téléphone (ntfy, e-mail, SMS…) pour les canaux abonnés ; un échec est signalé, jamais bloquant.
      void diffuser(notifs.configRef.current, messageAlerte(alerte, mesure)).then((rs) => {
        for (const r of rs) if (!r.ok) prevenir(`Notification ${nomCanal(r.canal)} non envoyée : ${r.erreur}`);
      });
    },
    [changerAlertes, prevenir, notifs.configRef],
  );

  const verification = useVerificationAlertes(pret ? alertes : null, declencher, reglages.periodeAlertesS);

  // Prix de la watchlist : un tour tout de suite, puis toutes les 30 s.
  useEffect(() => {
    if (!actifs.length) return;
    let annule = false;
    const tour = async () => {
      const c = await cotationsActifs(actifs, reglages.variation);
      if (!annule) setCotations((prec) => ({ ...prec, ...c }));
    };
    void tour();
    const t = setInterval(tour, PERIODE_COTATIONS_MS);
    return () => {
      annule = true;
      clearInterval(t);
    };
  }, [actifs, reglages.variation]);

  // Mini-courbes de la liste (7 jours) : chargées à l'ouverture et quand la liste change, puis toutes les 30 minutes.
  // Elles ne sont demandées que si l'affichage est activé : désactivé, aucun appel réseau supplémentaire.
  const [courbes, setCourbes] = useState<Record<string, number[]>>({});
  const clesActifs = useMemo(() => actifs.map(cleActif).sort().join(","), [actifs]);
  useEffect(() => {
    if (!pret || !ui.listeCourbes || !actifs.length) return;
    let annule = false;
    const charger = () => void miniCourbesActifs(actifs).then((c) => !annule && setCourbes((prec) => ({ ...prec, ...c })));
    charger();
    const t = setInterval(charger, 30 * 60_000);
    return () => {
      annule = true;
      clearInterval(t);
    };
    // Seule la liste des actifs compte, pas l'identité du tableau.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, ui.listeCourbes, clesActifs]);

  // Le prix « live » du graphique ne vaut que pour l'actif affiché : on l'efface au changement.
  useEffect(() => setPrixLive(null), [selection]);

  const groupes = useMemo(() => grouper(actifs, categories, tri, cotations), [actifs, categories, tri, cotations]);
  const cleVisibles = useMemo(() => groupes.filter((g) => !repliees.includes(g.nom)).flatMap((g) => g.actifs.map(cleActif)), [groupes, repliees]);
  const nbArmees = alertes.filter((a) => a.statut === "armee").length;
  // Synchronisation par dossier (Drive…) : l'état partagé est celui-ci, l'état fusionné revient par `appliquerEtatSync`.
  const etatSync = useMemo<EtatSync>(() => ({ actifs, categories, positions, alertes, dessins, tpIgnores, ventes }), [actifs, categories, positions, alertes, dessins, tpIgnores, ventes]);
  const appliquerEtatSync = useCallback((e: EtatSync) => {
    setActifs(e.actifs);
    setCategories(e.categories);
    setPositions(e.positions);
    setAlertes(e.alertes);
    setDessins(e.dessins);
    setTpIgnores(e.tpIgnores);
    setVentes(e.ventes ?? []);
    setSelection((s) => (s && e.actifs.some((a) => cleActif(a) === s) ? s : e.actifs[0] ? cleActif(e.actifs[0]) : null));
  }, []);
  const synchro = useSynchro(pret, etatSync, appliquerEtatSync);

  /** Retire un actif de la liste de suivi, avec ses alertes (elles n'ont plus de sens sans lui). */
  const retirerActif = (cle: string) => {
    const suite = actifsRef.current.filter((a) => cleActif(a) !== cle);
    setActifs(suite);
    setSelection((s) => (s === cle ? (suite[0] ? cleActif(suite[0]) : null) : s));
    const retirees = alertes.filter((a) => cleActif(a.actif) === cle).length;
    if (!retirees) return;
    changerAlertes((l) => l.filter((a) => cleActif(a.actif) !== cle));
    prevenir(`${retirees} alerte${retirees > 1 ? "s" : ""} supprimée${retirees > 1 ? "s" : ""} avec l'actif.`);
  };
  /** Alertes déclenchées depuis la dernière visite de l'onglet Alertes : la pastille du menu. */
  const [alertesVuLe, setAlertesVuLe] = useState(() => Number(localStorage.getItem("hune.alertes.vu") ?? 0));
  useEffect(() => {
    if (onglet !== "alertes") return;
    const maintenant = Date.now();
    localStorage.setItem("hune.alertes.vu", String(maintenant));
    setAlertesVuLe(maintenant);
  }, [onglet, alertes]);
  const nbNouvellesDeclenchees = alertes.filter((a) => a.statut === "declenchee" && (a.declencheeLe ?? 0) > alertesVuLe).length;
  /** Alertes déclenchées par actif : la pastille de la liste, jusqu'à ce qu'on les réarme ou les supprime. */
  const alertesDeclenchees = useMemo(() => {
    const m: Record<string, number> = {};
    for (const a of alertes) if (a.statut === "declenchee") m[cleActif(a.actif)] = (m[cleActif(a.actif)] ?? 0) + 1;
    return m;
  }, [alertes]);

  // Portefeuille existant : crée l'alerte « prix ≥ objectif » des objectifs saisis avant que cela soit automatique (une seule fois par objectif,
  // sauf si l'utilisateur a supprimé cette alerte). Attend les cours pour ne rien créer pour un objectif déjà atteint.
  useEffect(() => {
    if (!pret) return;
    const nouvelles = alertesNiveauxManquantes(positions, alertes, actifs, (cle) => cotations[cle]?.prix, new Set(tpIgnores), Date.now());
    if (nouvelles.length) changerAlertes((l) => [...l, ...nouvelles]);
  }, [pret, positions, alertes, actifs, cotations, tpIgnores, changerAlertes]);

  /** Supprime une alerte ; si elle venait d'un objectif (TP), on ne la recrée pas automatiquement. */
  const supprimerAlerte = useCallback(
    (id: string) =>
      changerAlertes((l) => {
        const a = l.find((x) => x.id === id);
        const lot = a?.tpLot ? a.tpLot : a?.slLot ? cleIgnoreStop(a.slLot) : undefined;
        if (lot) setTpIgnores((ig) => (ig.includes(lot) ? ig : [...ig, lot]));
        return l.filter((x) => x.id !== id);
      }),
    [changerAlertes],
  );
  /** Objectif ou stop tiré à la souris sur le graphique : les lots de l'actif affiché qui portaient ce niveau le prennent (leur alerte suit). */
  const deplacerNiveau = useCallback(
    (champ: "objectif" | "stop", ancien: number, nouveau: number) => {
      const cle = selectionRef.current;
      if (!cle) return;
      const saisi = champ === "objectif" ? "objectifSaisi" : "stopSaisi";
      changerPositions((l) =>
        l.map((p) => {
          if (p.cle !== cle || p[champ] !== ancien) return p;
          // Un niveau noté dans une autre devise garde sa proportion avec la valeur convertie.
          const s = p[saisi];
          return { ...p, [champ]: nouveau, ...(s != null ? { [saisi]: Number((s * (nouveau / ancien)).toPrecision(8)) } : {}) };
        }),
      );
      prevenir(`${champ === "objectif" ? "Objectif (TP)" : "Stop loss"} déplacé à ${formaterPrix(nouveau)} ; son alerte suit.`);
    },
    [changerPositions, prevenir],
  );
  const alertesPrixHaut = useMemo(() => alertes.filter((a) => a.statut === "armee" && a.condition.type === "prix" && a.condition.sens === "au-dessus").map((a) => ({ cle: cleActif(a.actif), seuil: (a.condition as { seuil: number }).seuil })), [alertes]);

  // Info-bulle de l'icône de la zone de notification.
  useEffect(() => {
    if (pret) void majInfobulleTray(nbArmees);
  }, [nbArmees, pret]);

  const ouvrirActif = useCallback((cle: string) => {
    setSelection(cle);
    setOnglet("graphique");
  }, []);

  const basculerCompact = useCallback(async () => {
    if (!compact) {
      tailleAvantCompact.current = await entrerModeCompact();
      setCompact(true);
    } else {
      await sortirModeCompact(tailleAvantCompact.current);
      setCompact(false);
    }
  }, [compact]);

  const basculerTheme = () => setReglages({ ...reglages, theme: THEMES[(THEMES.indexOf(reglages.theme) + 1) % THEMES.length] });

  // Raccourcis clavier (désactivés pendant la saisie dans un champ).
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("recherche")?.focus();
        return;
      }
      const cible = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || ["INPUT", "TEXTAREA", "SELECT"].includes(cible.tagName) || cible.isContentEditable) return;
      if (e.key === "Escape" && compact) void basculerCompact();
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (!cleVisibles.length) return;
        e.preventDefault();
        const i = selection ? cleVisibles.indexOf(selection) : -1;
        const suivante = cleVisibles[Math.max(0, Math.min(cleVisibles.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))];
        ouvrirActif(suivante);
        document.querySelector(`[data-actif="${CSS.escape(suivante)}"]`)?.scrollIntoView({ block: "nearest" });
      } else if (/^[1-6]$/.test(e.key)) setIntervalle(INTERVALLES[Number(e.key) - 1]);
      else if (e.key.toLowerCase() === "r") setSignalRecentrer((n) => n + 1);
      else if (e.key.toLowerCase() === "l") setUi((u) => ({ ...u, listeVisible: !u.listeVisible }));
      else if (e.key.toLowerCase() === "g") setOnglet("graphique");
      else if (e.key.toLowerCase() === "f") setOnglet("portefeuille");
      else if (e.key.toLowerCase() === "m") setOnglet("marche");
      else if (e.key.toLowerCase() === "a") setOnglet("alertes");
      else if (e.key.toLowerCase() === "p") setOnglet("reglages");
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [cleVisibles, selection, ouvrirActif, compact, basculerCompact]);

  if (lectureBloquee) return <EcranLectureBloquee />;
  if (!pret) return null;
  const actifSelectionne = actifs.find((a) => cleActif(a) === selection) ?? null;

  // --- Catégories ---
  const creerCategorie = (nom: string) => {
    if (categories.some((c) => c.toLowerCase() === nom.toLowerCase())) return prevenir(`La catégorie « ${nom} » existe déjà.`);
    setCategories([...categories, nom]);
  };
  const renommerCategorie = (ancien: string, brut: string) => {
    const nouveau = brut.trim();
    if (!nouveau || nouveau === ancien) return;
    if (categories.some((c) => c !== ancien && c.toLowerCase() === nouveau.toLowerCase())) return prevenir(`La catégorie « ${nouveau} » existe déjà.`);
    // Une catégorie « virtuelle » (Non classé, jamais enregistrée) est d'abord matérialisée dans la liste.
    setCategories((categories.includes(ancien) ? categories : [...categories, ancien]).map((c) => (c === ancien ? nouveau : c)));
    setActifs(actifs.map((a) => (categorieDe(a, categories) === ancien ? { ...a, categorie: nouveau } : a)));
    setRepliees(repliees.map((c) => (c === ancien ? nouveau : c)));
  };
  const reordonnerCategorie = (nom: string, avant: string | null) => {
    const suite = deplacerCategorie(groupes.map((g) => g.nom), nom, avant);
    if (suite) setCategories(suite);
  };
  const supprimerCategorie = (nom: string) => {
    const suivantes = categories.filter((c) => c !== nom);
    // Les actifs retombent dans la catégorie par défaut de leur source : rien n'est supprimé.
    setActifs(actifs.map((a) => (a.categorie === nom ? { ...a, categorie: undefined } : a)));
    setCategories(suivantes);
    prevenir(`Catégorie « ${nom} » supprimée : ses actifs ont été reclassés.`);
  };

  const liste = (pleineLargeur: boolean) => (
    <Watchlist
      pleineLargeur={pleineLargeur}
      uneLigne={ui.listeUneLigne}
      surUneLigne={() => setUi((u) => ({ ...u, listeUneLigne: !u.listeUneLigne }))}
      courbes={courbes}
      afficherCourbes={ui.listeCourbes}
      surCourbes={() => setUi((u) => ({ ...u, listeCourbes: !u.listeCourbes }))}
      groupes={groupes}
      categories={categories}
      repliees={repliees}
      cotations={cotations}
      alertesDeclenchees={alertesDeclenchees}
      selection={selection}
      tri={tri}
      surTri={setTri}
      surSelection={pleineLargeur ? setSelection : ouvrirActif}
      surAjout={(a) => {
        if (!actifs.some((x) => cleActif(x) === cleActif(a))) setActifs([...actifs, a]);
        if (pleineLargeur) setSelection(cleActif(a));
        else ouvrirActif(cleActif(a));
      }}
      liens={(cle) => ({ positions: positions.filter((x) => x.cle === cle).length, alertes: alertes.filter((x) => cleActif(x.actif) === cle).length })}
      surSuppression={(cle) => {
        retirerActif(cle);
        // Les positions restent stockées (réapparaissent si on le re-suit).
        if (positions.some((x) => x.cle === cle)) prevenir("Ses positions sont conservées mais masquées du portefeuille : suivez à nouveau l'actif pour les retrouver.");
      }}
      surDeplacement={(cle, categorie) => setActifs(actifs.map((a) => (cleActif(a) === cle ? { ...a, categorie } : a)))}
      surReordonner={(cle, avantCle, groupe) => {
        // On part de l'ordre affiché (même s'il vient d'un tri) : il devient « Mon ordre ».
        const affiche = groupes.flatMap((g) => g.actifs);
        const suite = deplacerActif(affiche, categories, cle, avantCle, groupe);
        if (tri !== "manuel") setTri("manuel");
        if (suite) setActifs(suite);
      }}
      surBasculeGroupe={(nom) => setRepliees(repliees.includes(nom) ? repliees.filter((n) => n !== nom) : [...repliees, nom])}
      surCreationCategorie={creerCategorie}
      surRenommageCategorie={renommerCategorie}
      surReordonnerCategorie={reordonnerCategorie}
      surSuppressionCategorie={supprimerCategorie}
    />
  );

  return (
    <div className="flex h-full flex-col bg-fond">
      <BarreTitre fenetre={fenetre} compact={compact} />
      <InfoBulles />

      {compact ? (
        <div className="mx-2 mb-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-ligne bg-carte">
          {liste(true)}
          <div className="border-t border-ligne p-2">
            <button className="bouton flex w-full items-center justify-center gap-2" onClick={() => void basculerCompact()} title="Revenir à la fenêtre complète (Échap)">
              <Maximize2 size={15} /> Agrandir
            </button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1">
          <Rail
            onglet={onglet}
            surOnglet={setOnglet}
            reduit={ui.menuReduit}
            surReduire={() => setUi({ ...ui, menuReduit: !ui.menuReduit })}
            listeVisible={ui.listeVisible}
            listeApplicable={onglet === "graphique"}
            surBasculerListe={() => setUi({ ...ui, listeVisible: !ui.listeVisible })}
            nouvellesDeclenchees={nbNouvellesDeclenchees}
            majDisponible={maj.etat.etat === "disponible" ? maj.etat.version : null}
            theme={reglages.theme}
            surBasculerTheme={basculerTheme}
            surCompact={() => void basculerCompact()}
          />
          <div className="mb-2 mr-2 flex min-w-0 flex-1 overflow-hidden rounded-2xl border border-ligne bg-carte shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_28px_rgb(16_24_40/0.05)]">
            {ui.listeVisible && onglet === "graphique" && liste(false)}
            <main className="flex min-w-0 flex-1 flex-col">
              {(maj.etat.etat === "disponible" || maj.etat.etat === "telechargement") && !majMasquee && (
                <div className="flex items-center justify-between gap-3 border-b border-accent/30 bg-accent-doux px-5 py-2 text-sm">
                  <span>{maj.etat.etat === "disponible" ? `Hune ${maj.etat.version} est disponible.` : `Téléchargement de la mise à jour${maj.etat.pct != null ? ` : ${maj.etat.pct} %` : "…"}`}</span>
                  {maj.etat.etat === "disponible" && (
                    <span className="flex gap-2">
                      <button className="bouton bouton-actif !py-0.5" onClick={() => void maj.installer()}>
                        Installer et redémarrer
                      </button>
                      <button className="bouton !py-0.5" onClick={() => setMajMasquee(true)}>
                        Plus tard
                      </button>
                    </span>
                  )}
                </div>
              )}
              {copieProposee && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-alerte/40 bg-alerte/10 px-5 py-2 text-sm">
                  <span>
                    Aucune donnée trouvée, mais la sauvegarde du {copieProposee.date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })} contient {copieProposee.actifs} actif{copieProposee.actifs > 1 ? "s" : ""} et {copieProposee.positions} position{copieProposee.positions > 1 ? "s" : ""}.
                  </span>
                  <span className="flex gap-2">
                    <button
                      className="bouton bouton-actif !py-0.5"
                      onClick={async () => {
                        await restaurer(copieProposee.donnees);
                        location.reload(); // l'interface se recharge avec les données restaurées
                      }}
                    >
                      Restaurer
                    </button>
                    <button className="bouton !py-0.5" onClick={() => setCopieProposee(null)}>
                      Ignorer
                    </button>
                  </span>
                </div>
              )}

              {/* Le graphique reste monté (simplement masqué) pour garder son flux et son zoom en changeant d'onglet. */}
              <div className={onglet === "graphique" ? "apparait flex min-h-0 flex-1 flex-col" : "hidden"}>
                {actifSelectionne ? (
                  <>
                    <EnteteActif actif={actifSelectionne} cotation={cotations[cleActif(actifSelectionne)]} prixLive={prixLive} intervalle={intervalle} config={notifs.config} surConfigurer={() => setOnglet("reglages")} surReperes={setAnalyseTracee} />
                    <Graphique
                      actif={actifSelectionne}
                      intervalle={intervalle}
                      surIntervalle={setIntervalle}
                      profondeur={profondeur}
                      surProfondeur={setProfondeur}
                      indicateurs={indicateurs}
                      surIndicateurs={setIndicateurs}
                      parametres={parametres}
                      surParametres={setParametres}
                      typeGraphique={typeGraphique}
                      surTypeGraphique={setTypeGraphique}
                      surPrix={setPrixLive}
                      theme={theme}
                      alertes={alertes.filter((a) => cleActif(a.actif) === selection)}
                      echelleLog={echelleLog}
                      surEchelleLog={setEchelleLog}
                      signalRecentrer={signalRecentrer}
                      surCreerAlerte={(prix, sens) => {
                        changerAlertes((l) => [...l, { id: crypto.randomUUID(), actif: actifSelectionne, condition: { type: "prix", sens, seuil: prix }, statut: "armee", creeeLe: Date.now() }]);
                        prevenir(`Alerte créée : ${actifSelectionne.symbole} ${sens === "au-dessus" ? "≥" : "≤"} ${formaterPrix(prix)}`);
                      }}
                      surDeplacerAlerte={(id, seuil, sens) => {
                        // Alerte née d'un objectif ou d'un stop : la tirer déplace le niveau du portefeuille, et l'alerte suit.
                        const liee = alertes.find((a) => a.id === id);
                        if (liee && liee.condition.type === "prix" && (liee.tpLot || liee.slLot)) {
                          deplacerNiveau(liee.tpLot ? "objectif" : "stop", liee.condition.seuil, seuil);
                          return;
                        }
                        // Même effet qu'une modification dans le formulaire : nouvelle condition, alerte réarmée.
                        changerAlertes((l) => l.map((a) => (a.id === id && a.condition.type === "prix" ? { id: a.id, actif: a.actif, condition: { ...a.condition, seuil, sens }, statut: "armee", creeeLe: Date.now() } : a)));
                        prevenir(`Alerte déplacée et réarmée : ${actifSelectionne.symbole} ${sens === "au-dessus" ? "≥" : "≤"} ${formaterPrix(seuil)}`);
                      }}
                      surEditerAlerte={(id) => {
                        setAlerteAEditer(id);
                        setOnglet("alertes");
                      }}
                      surSupprimerAlerte={supprimerAlerte}
                      niveaux={niveaux}
                      lignesPortefeuille={lignesPortefeuille}
                      surLignesPortefeuille={setLignesPortefeuille}
                      sommets={reglages.sommets !== false}
                      surSommets={(sommets) => setReglages((r) => ({ ...r, sommets }))}
                      dessins={dessinsActif}
                      surDeplacerNiveau={deplacerNiveau}
                      analyse={analyseTracee}
                  surDessins={(liste) => setDessins((prec) => ({ ...prec, [actifSelectionne ? cleActif(actifSelectionne) : ""]: liste }))}
                    />
                  </>
                ) : (
                  <div className="p-8 text-doux">Ajoutez ou sélectionnez un actif dans la liste.</div>
                )}
              </div>

              {onglet === "portefeuille" && (
                <VuePortefeuille
                  actifs={actifs}
                  categories={categories}
                  cotations={cotations}
                  devise={reglages.devise === "USD" ? "USD" : "EUR"}
                  surDevise={(devise) => setReglages((r) => ({ ...r, devise }))}
                  tri={triPortefeuilleValide(reglages.triPortefeuille)}
                  surTri={(triPortefeuille) => setReglages((r) => ({ ...r, triPortefeuille }))}
                  periode={periodeValide(reglages.periodePortefeuille)}
                  surPeriode={(periodePortefeuille) => setReglages((r) => ({ ...r, periodePortefeuille }))}
                  theme={theme}
                  positions={positions}
                  surPositions={changerPositions}
                  ventes={ventes}
                  surVentes={setVentes}
                  surRetirerActif={retirerActif}
                  surAjouterActifs={(nouveaux) => setActifs((prec) => [...prec, ...nouveaux.filter((n) => !prec.some((x) => cleActif(x) === cleActif(n)))])}
                  surOuvrir={ouvrirActif}
                  alertesExistantes={alertesPrixHaut}
                  surAlertesObjectifs={(objectifs) => {
                    changerAlertes((l) => [...l, ...objectifs.map((o): Alerte => ({ id: crypto.randomUUID(), actif: o.actif, condition: { type: "prix", sens: "au-dessus", seuil: o.prix }, statut: "armee", creeeLe: Date.now() }))]);
                    return objectifs.length;
                  }}
                />
              )}
              {onglet === "marche" && <VueMarche groupes={groupes} cotations={cotations} surOuvrir={ouvrirActif} config={notifs.config} lireEntrees={lireEntreesRecap} surConfigurer={() => setOnglet("reglages")} />}
              {onglet === "alertes" && (
                <PanneauAlertes
                  actifs={actifs}
                  actifParDefaut={selection}
                  // L'actif enregistré dans une alerte est une copie sans catégorie : on retrouve l'actif de la liste.
                  categorieDe={(x) => categorieDe(actifs.find((y) => cleActif(y) === cleActif(x)) ?? x, categories)}
                  ordreCategories={categories}
                  prixDe={(cle) => cotations[cle]?.prix}
                  alertes={alertes}
                  surCreation={(a) => changerAlertes((l) => [...l, a])}
                  surModification={(m) => {
                    changerAlertes((l) => l.map((a) => (a.id === m.id ? m : a)));
                    prevenir(`Alerte modifiée et réarmée : ${m.actif.symbole} ${decrire(m.condition)}`);
                  }}
                  surRearmement={(id) => changerAlertes((l) => l.map((a) => (a.id === id ? { ...a, statut: "armee", creeeLe: Date.now(), declencheeLe: undefined, valeur: undefined } : a)))}
                  surSuppression={supprimerAlerte}
                  surOuvrirActif={ouvrirActif}
                  editerId={alerteAEditer}
                  surEditionOuverte={() => setAlerteAEditer(null)}
                  derniereVerification={verification.derniereVerification}
                  erreur={verification.erreur}
                  periodeS={reglages.periodeAlertesS}
                />
              )}
              {onglet === "reglages" && <PanneauReglages reglages={reglages} surChangement={setReglages} maj={maj} synchro={synchro} notifications={{ config: notifs.config, surChangement: notifs.setConfig, lireEntrees: lireEntreesRecap }} />}
            </main>
          </div>
        </div>
      )}

      {info && <div className="menu-contextuel fixed bottom-4 right-4 z-50 px-4 py-2 text-sm">{info}</div>}
    </div>
  );
}
