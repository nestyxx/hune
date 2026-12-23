import { MenuFlottant } from "./menu-visible";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, ChevronDown, ChevronRight, ChevronUp, Download, HandCoins, Plus, Upload, X } from "lucide-react";
import { GraphiquePortefeuille } from "./graphique-portefeuille";
import type { EntreeHistorique, PeriodePortefeuille } from "./historique-portefeuille";
import { IconeActif } from "./icone-actif";
import { libelleSecondaire, nomAffiche, nomEstUnePaire, useNomsCryptos } from "./noms-cryptos";
import { symboleAffiche } from "./noms-affiches";
import { ImportTransactions } from "./import-transactions-panneau";
import type { ThemeResolu } from "./theme";
import { categorieDe } from "./categories";
import { Chargeur, EnTete } from "./composants";
import { fournisseur, rechercherTout } from "./donnees";
import { tauxVersEur } from "./donnees/change";
import { cleActif, type Actif, type Cotation } from "./donnees/types";
import { classePct, formaterMontant, formaterPct, formaterPrix } from "./format";
import { segmentsDonut } from "./donut";
import { csvPositions, csvTransactions } from "./export-csv";
import { telecharger } from "./sauvegarde";
import { FormulaireVente, groupesVendables, TableVentes, type SaisieVente } from "./vente-panneau";
import { annulerVente, lotVendable, resultatVente, retirerQuantite, type Vente } from "./ventes";
import { agreger, convertirSaisie, dateDeJour, devisesDeSaisie, jourDeDate, extremesPerformance, gainsRealises as gainsRealisesDe, gainsRealisesTotal, repartition, SYMBOLE_DEVISE, totaux, valeurLotEur, valeursAuxNiveaux, variationPortefeuille, versDevise, type ColonnePortefeuille, type DeviseAffichage, type LignePortefeuille, type PartRepartition, type Position, type TriPortefeuille } from "./portefeuille";

interface Props {
  actifs: Actif[];
  categories: string[];
  cotations: Record<string, Cotation>;
  /** Devise d'affichage (€ ou $) et sa mémorisation. */
  devise: DeviseAffichage;
  surDevise: (d: DeviseAffichage) => void;
  /** Tri du tableau et sa mémorisation. */
  tri: TriPortefeuille;
  surTri: (t: TriPortefeuille) => void;
  /** Période du graphique de valeur et sa mémorisation. */
  periode: PeriodePortefeuille;
  surPeriode: (p: PeriodePortefeuille) => void;
  theme: ThemeResolu;
  positions: Position[];
  surPositions: (modifier: (l: Position[]) => Position[]) => void;
  ventes: Vente[];
  surVentes: (modifier: (l: Vente[]) => Vente[]) => void;
  /** Retire un actif de la liste de suivi (après la vente de toute la position). */
  surRetirerActif: (cle: string) => void;
  /** Ajoute des actifs à la watchlist (ceux qui y sont déjà sont ignorés). */
  surAjouterActifs: (nouveaux: Actif[]) => void;
  surOuvrir: (cle: string) => void;
  /** Crée des alertes de prix aux objectifs fournis ; renvoie le nombre réellement créé (hors doublons). */
  surAlertesObjectifs: (objectifs: { actif: Actif; prix: number }[]) => number;
  /** Alertes de prix « au-dessus » déjà armées, pour ne pas créer de doublons. */
  alertesExistantes: { cle: string; seuil: number }[];
}

type Colonne = ColonnePortefeuille;

/** Formateur de montants fourni aux sous-composants : prend un montant en euros, l'affiche dans la devise choisie. */
type Montant = (valeurEur: number | null, decimales?: number) => string;
const quantite = (q: number) => q.toLocaleString("fr-FR", { maximumFractionDigits: q >= 1000 ? 0 : q >= 1 ? 4 : 8 });
const pourcent = (p: number | null) => (p == null ? "—" : `${(p * 100).toFixed(1).replace(".", ",")} %`);

/** Nombre saisi (virgule acceptée) ; chaîne vide = pas de valeur ; null si invalide. */
function lireNombre(s: string): number | undefined | null {
  if (!s.trim()) return undefined;
  const n = Number(s.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Camembert (anneau) de répartition avec légende : nom, part et montant de chaque tranche. */
function BarreRepartition({ titre, parts, m, enChargement }: { titre: string; parts: PartRepartition[]; m: Montant; enChargement?: boolean }) {
  const couleurs = ["#2f81f7", "#26a69a", "#e08a00", "#8e6bff", "#d3569a", "#6ca6c1", "#9aa75b", "#c2674a"];
  if (!parts.length)
    return enChargement ? (
      <div className="carte-info p-4">
        <div className="mb-2 text-xs text-doux">{titre}</div>
        <Chargeur texte="Calcul de la répartition…" className="h-[108px]" />
      </div>
    ) : null;
  const rayon = 40;
  const circonference = 2 * Math.PI * rayon;
  const segments = segmentsDonut(parts.map((p) => p.valeurEur), circonference);
  return (
    <div className="carte-info p-4">
      <div className="mb-2 text-xs text-doux">{titre}</div>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 100 100" width="108" height="108" className="shrink-0 -rotate-90" role="img" aria-label={titre}>
          <circle cx="50" cy="50" r={rayon} fill="none" strokeWidth="16" className="stroke-fond" />
          {parts.map((p, i) => (
            <circle key={p.nom} cx="50" cy="50" r={rayon} fill="none" strokeWidth="16" stroke={couleurs[i % couleurs.length]} strokeDasharray={`${segments[i].longueur} ${circonference}`} strokeDashoffset={segments[i].decalage}>
              <title>{`${p.nom} : ${m(p.valeurEur)} (${pourcent(p.part)})`}</title>
            </circle>
          ))}
        </svg>
        <ul className="m-0 grid min-w-0 flex-1 list-none gap-x-4 gap-y-1 p-0 text-xs sm:grid-cols-2">
          {parts.map((p, i) => (
            <li key={p.nom} className="flex min-w-0 items-center gap-1.5" title={`${p.nom} : ${m(p.valeurEur)}`}>
              <span className="inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: couleurs[i % couleurs.length] }} />
              <span className="min-w-0 flex-1 truncate">{p.nom}</span>
              <span className="shrink-0 font-mono text-doux">{pourcent(p.part)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Champ numérique d'un lot : validé à la sortie du champ (Entrée ou perte du focus). */
function ChampLot({ valeur, surChangement, placeholder, large = "w-28", forcer = false }: { valeur: number | undefined; surChangement: (v: number | undefined) => void; placeholder: string; large?: string; forcer?: boolean }) {
  const [invalide, setInvalide] = useState(false);
  return (
    <input
      key={valeur ?? "vide"}
      defaultValue={valeur ?? ""}
      placeholder={placeholder}
      inputMode="decimal"
      className={`champ ${large} !py-1 text-xs ${invalide ? "!border-baisse" : ""}`}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      onBlur={(e) => {
        const n = lireNombre(e.target.value);
        setInvalide(n === null);
        if (n !== null && (n !== valeur || forcer)) surChangement(n);
      }}
    />
  );
}

/**
 * PAMP et objectif d'un lot, avec le choix de la devise dans laquelle on les note. Les valeurs restent dans la devise choisie
 * (ce qui est noté en euros reste en euros) ; Hune les convertit au taux du jour pour les calculs, graphiques et alertes.
 * Changer de devise convertit les valeurs affichées et mémorise ce choix pour le lot.
 */
function PrixLot({ lot, devise, taux, majLot }: { lot: Position; devise: string | null | undefined; taux: Record<string, number>; majLot: (id: string, p: Partial<Position>) => void }) {
  const options = devisesDeSaisie(devise, taux);
  const courante = (lot.devisePrix && options.includes(lot.devisePrix) ? lot.devisePrix : devise) ?? undefined;
  const horsCotation = courante !== devise;
  const SAISI = { pamp: "pampSaisi", objectif: "objectifSaisi", stop: "stopSaisi" } as const;
  const modifier = (champ: "pamp" | "objectif" | "stop", v: number | undefined) => {
    if (!horsCotation) return majLot(lot.id, { [champ]: v });
    majLot(lot.id, { [SAISI[champ]]: v, [champ]: v === undefined ? undefined : convertirSaisie(v, courante, devise, taux) });
  };
  const changerDevise = (nouvelle: string) => {
    if (nouvelle === devise) return majLot(lot.id, { devisePrix: undefined, pampSaisi: undefined, objectifSaisi: undefined, stopSaisi: undefined });
    const conv = (v: number | undefined) => (v === undefined ? undefined : Number(convertirSaisie(v, devise ?? undefined, nouvelle, taux).toPrecision(6)));
    majLot(lot.id, { devisePrix: nouvelle, pampSaisi: conv(lot.pamp), objectifSaisi: conv(lot.objectif), stopSaisi: conv(lot.stop) });
  };
  return (
    <>
      <ChampLot valeur={horsCotation ? lot.pampSaisi : lot.pamp} placeholder="PAMP" surChangement={(v) => modifier("pamp", v)} />
      <ChampLot valeur={horsCotation ? lot.objectifSaisi : lot.objectif} placeholder="Objectif (TP)" surChangement={(v) => modifier("objectif", v)} />
      <ChampLot valeur={horsCotation ? lot.stopSaisi : lot.stop} placeholder="Stop loss" surChangement={(v) => modifier("stop", v)} />
      {options.length > 1 ? (
        <select className="champ !w-auto !py-1 !pl-1 !pr-0 text-xs" value={courante} title={`Devise dans laquelle le PAMP, l'objectif et le stop de ce lot sont notés. Changer de devise les convertit ; ils restent dans cette devise ensuite (convertis au taux du jour pour les calculs, en ${devise}).`} onChange={(e) => changerDevise(e.target.value)}>
          {options.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      ) : (
        devise && <span className="text-doux">{devise}</span>
      )}
    </>
  );
}

/** Portefeuille d'un seul coup d'œil ou d'une seule plateforme (positions sans plateforme : « Non précisée »). */
const SANS_PLATEFORME = "Non précisée";

/** En-tête de colonne qui reste visible sous la barre de filtres (voir `--haut-barre`). */
const ENTETE_COLLANT = "sticky top-[var(--haut-barre,0px)] z-10 bg-accent-doux shadow-[inset_0_-1px_0_var(--color-ligne),inset_0_1px_0_var(--color-ligne)]";

export function VuePortefeuille({ actifs, categories, cotations, devise, surDevise, tri, surTri, periode, surPeriode, theme, positions: toutesPositions, surPositions, ventes, surVentes, surRetirerActif, surAjouterActifs, surOuvrir, surAlertesObjectifs, alertesExistantes }: Props) {
  const choixCsv = useRef<HTMLInputElement>(null);
  const [plateformeFiltre, setPlateformeFiltre] = useState<string | null>(null);
  const [categorieFiltre, setCategorieFiltre] = useState<string | null>(null);
  const racine = useRef<HTMLDivElement>(null);
  const barre = useRef<HTMLDivElement>(null);
  // La barre de filtres reste en haut quand on défile ; les en-têtes du tableau se calent juste dessous (hauteur mesurée : la barre peut passer sur deux lignes).
  useEffect(() => {
    const b = barre.current;
    const r = racine.current;
    if (!b || !r) return;
    const maj = () => r.style.setProperty("--haut-barre", `${b.offsetHeight}px`);
    maj();
    const o = new ResizeObserver(maj);
    o.observe(b);
    return () => o.disconnect();
  }, []);
  const [vue, setVue] = useState<"actifs" | "transactions" | "ventes">("actifs");
  /** Formulaire de vente ouvert : position présélectionnée (null = la première). */
  const [vente, setVente] = useState<{ groupe: string | null } | null>(null);
  const [fichierCsv, setFichierCsv] = useState<File | null>(null);
  const [devises, setDevises] = useState<Record<string, string>>({});
  const [taux, setTaux] = useState<Record<string, number>>({ EUR: 1 });
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [filtre, setFiltre] = useState("");
  const [seulementSansPamp, setSeulementSansPamp] = useState(false);
  const [confirmationTp, setConfirmationTp] = useState<{ actif: Actif; prix: number }[] | null>(null);
  /** Symbole non suivi choisi dans le formulaire de position : ajouté à la liste dès que la position est enregistrée. */
  const [nouvelActif, setNouvelActif] = useState<Actif | null>(null);
  const [rechercheActif, setRechercheActif] = useState("");
  const [resultatsActif, setResultatsActif] = useState<{ source: Actif["source"]; symbole: string; nom: string }[]>([]);
  useEffect(() => {
    if (rechercheActif.trim().length < 2) return setResultatsActif([]);
    let annule = false;
    const t = setTimeout(async () => {
      const { resultats } = await rechercherTout(rechercheActif);
      if (!annule) setResultatsActif(resultats.filter((r) => !actifs.some((a) => cleActif(a) === cleActif(r))).slice(0, 8));
    }, 300);
    return () => {
      annule = true;
      clearTimeout(t);
    };
  }, [rechercheActif, actifs]);
  const [formulaire, setFormulaire] = useState<{ cle: string; quantite: string; pamp: string; objectif: string; stop: string; plateforme: string; date: string; saisie: string } | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Plateformes présentes (pour le filtre) ; un filtre qui ne correspond plus à rien (plateforme supprimée) est ignoré.
  const plateformes = useMemo(() => [...new Set(toutesPositions.map((p) => p.plateforme ?? SANS_PLATEFORME))].sort((a, b) => a.localeCompare(b, "fr")), [toutesPositions]);
  const filtreActif = plateformeFiltre && plateformes.includes(plateformeFiltre) ? plateformeFiltre : null;
  useNomsCryptos(actifs);
  const actifsParCle = useMemo(() => Object.fromEntries(actifs.map((a) => [cleActif(a), a])), [actifs]);
  const categoriesPresentes = useMemo(() => [...new Set(toutesPositions.flatMap((p) => (actifsParCle[p.cle] ? [categorieDe(actifsParCle[p.cle], categories)] : [])))].sort((a, b) => a.localeCompare(b, "fr")), [toutesPositions, actifsParCle, categories]);
  const categorieActive = categorieFiltre && categoriesPresentes.includes(categorieFiltre) ? categorieFiltre : null;
  /** Positions affichées : toutes, ou celles de la plateforme et de la catégorie choisies. */
  const positions = useMemo(
    () =>
      toutesPositions.filter(
        (p) => (!filtreActif || (p.plateforme ?? SANS_PLATEFORME) === filtreActif) && (!categorieActive || (actifsParCle[p.cle] != null && categorieDe(actifsParCle[p.cle], categories) === categorieActive)),
      ),
    [toutesPositions, filtreActif, categorieActive, actifsParCle, categories],
  );
  const clesDetenues = useMemo(() => [...new Set(toutesPositions.map((p) => p.cle))].filter((c) => actifsParCle[c]), [toutesPositions, actifsParCle]);

  // Devise de chaque actif détenu (une seule fois par actif ; mise en cache côté source).
  useEffect(() => {
    const manquantes = clesDetenues.filter((c) => !devises[c]);
    if (!manquantes.length) return;
    let annule = false;
    void Promise.allSettled(
      manquantes.map(async (c) => [c, await fournisseur(actifsParCle[c].source).devise(actifsParCle[c].symbole)] as const),
    ).then((rs) => {
      if (annule) return;
      const ajout = Object.fromEntries(rs.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])));
      if (Object.keys(ajout).length) setDevises((d) => ({ ...d, ...ajout }));
    });
    return () => {
      annule = true;
    };
  }, [clesDetenues, devises, actifsParCle]);

  // Taux de change vers l'euro, rafraîchis toutes les 5 minutes.
  // Le dollar est demandé dès qu'il sert à l'affichage, même si aucun actif n'est coté en dollars.
  const listeDevises = useMemo(() => [...new Set([...Object.values(devises), ...(devise === "USD" ? ["USD"] : [])])].sort().join(","), [devises, devise]);
  useEffect(() => {
    if (!listeDevises) return;
    let annule = false;
    const charger = () => tauxVersEur(listeDevises.split(",")).then((t) => !annule && setTaux(t)).catch(() => {});
    void charger();
    const t = setInterval(charger, 5 * 60_000);
    return () => {
      annule = true;
      clearInterval(t);
    };
  }, [listeDevises]);

  // Prix notés dans une autre devise que celle de cotation : on recalcule leur conversion au taux du jour (seuls les écarts > 0,05 % sont écrits).
  useEffect(() => {
    const ecart = (a: number | undefined, b: number | undefined) => (a === undefined || b === undefined ? a !== b : Math.abs(a - b) > 5e-4 * Math.abs(b || 1));
    const patches = new Map<string, Partial<Position>>();
    for (const p of toutesPositions) {
      const d = devises[p.cle];
      if (!p.devisePrix || !d || p.devisePrix === d || !taux[p.devisePrix] || !taux[d]) continue;
      const pamp = p.pampSaisi === undefined ? p.pamp : convertirSaisie(p.pampSaisi, p.devisePrix, d, taux);
      const objectif = p.objectifSaisi === undefined ? p.objectif : convertirSaisie(p.objectifSaisi, p.devisePrix, d, taux);
      const stop = p.stopSaisi === undefined ? p.stop : convertirSaisie(p.stopSaisi, p.devisePrix, d, taux);
      if (ecart(pamp, p.pamp) || ecart(objectif, p.objectif) || ecart(stop, p.stop)) patches.set(p.id, { pamp, objectif, stop });
    }
    if (patches.size) surPositions((l) => l.map((p) => (patches.has(p.id) ? { ...p, ...patches.get(p.id) } : p)));
  }, [toutesPositions, devises, taux, surPositions]);

  // Lots importés avec un montant en euros mais sans quantité : on déduit la quantité du premier prix reçu (puis on la fige).
  useEffect(() => {
    const aEstimer = toutesPositions.filter((p) => p.quantite == null && p.montantEur != null);
    if (!aEstimer.length) return;
    const calculs = new Map<string, number>();
    for (const p of aEstimer) {
      const prix = cotations[p.cle]?.prix;
      const t = devises[p.cle] ? taux[devises[p.cle]] : undefined;
      if (prix && t) calculs.set(p.id, p.montantEur! / (prix * t));
    }
    if (calculs.size) surPositions((l) => l.map((p) => (calculs.has(p.id) ? { ...p, quantite: calculs.get(p.id), estimee: true } : p)));
  }, [toutesPositions, cotations, devises, taux, surPositions]);

  const entrees = useMemo(() => ({ actifs: actifsParCle, cotations, devises, taux }), [actifsParCle, cotations, devises, taux]);
  const lignes = useMemo(() => agreger(positions, entrees), [positions, entrees]);
  const tot = useMemo(() => totaux(lignes), [lignes]);
  /** Les calculs sont en euros : la conversion vers la devise choisie ne se fait qu'ici, à l'affichage (« — » si le taux manque). */
  const m: Montant = (valeurEur, decimales = 0) => formaterMontant(versDevise(valeurEur, devise, taux), devise, decimales);
  const symbole = SYMBOLE_DEVISE[devise];
  const tauxManquant = devise === "USD" && !taux.USD;
  const niveaux = useMemo(() => valeursAuxNiveaux(lignes), [lignes]);

  const parCategorie = useMemo(() => repartition(lignes.map((l) => ({ nom: categorieDe(l.actif, categories), valeurEur: l.valeurEur }))), [lignes, categories]);
  const parPlateforme = useMemo(
    () => repartition(toutesPositions.filter((p) => actifsParCle[p.cle]).map((p) => ({ nom: p.plateforme ?? SANS_PLATEFORME, valeurEur: valeurLotEur(p, entrees) }))),
    [toutesPositions, actifsParCle, entrees],
  );

  // Cartes complémentaires et données du graphique de valeur.
  const variationJour = useMemo(() => variationPortefeuille(lignes, cotations), [lignes, cotations]);
  /** Ventes saisies qui passent les filtres de plateforme et de catégorie. */
  const ventesAffichees = useMemo(
    () => ventes.filter((v) => (!filtreActif || (v.plateforme ?? SANS_PLATEFORME) === filtreActif) && (!categorieActive || categorieDe(actifsParCle[v.cle] ?? v.actif, categories) === categorieActive)),
    [ventes, filtreActif, categorieActive, actifsParCle, categories],
  );
  const gainsRealises = useMemo(() => {
    let total = gainsRealisesTotal(lignes, taux);
    for (const v of ventesAffichees) {
      const { gain } = resultatVente(v);
      const t = v.devise === "EUR" ? 1 : taux[v.devise];
      if (gain != null && t) total = (total ?? 0) + gain * t;
    }
    return total;
  }, [lignes, taux, ventesAffichees]);
  const vendables = useMemo(() => groupesVendables(toutesPositions, actifsParCle), [toutesPositions, actifsParCle]);
  const extremes = useMemo(() => extremesPerformance(lignes), [lignes]);
  const entreesGraphique = useMemo<EntreeHistorique[]>(() => lignes.map((l) => ({ cle: l.cle, source: l.actif.source, symbole: l.actif.symbole, devise: l.devise, lots: l.lots })), [lignes]);
  /** Achats et ventes connus des positions affichées, du plus récent au plus ancien. */
  const transactions = useMemo(
    () =>
      positions
        .flatMap((p) => {
          const gains = new Map(gainsRealisesDe(p.mouvements ?? []).map((g) => [g.date, g.gain]));
          return (p.mouvements ?? []).map((mv) => ({ ...mv, cle: p.cle, plateforme: p.plateforme, gain: mv.sens === "vente" ? (gains.get(mv.date) ?? null) : null }));
        })
        .filter((t) => actifsParCle[t.cle])
        .sort((a, b) => b.date - a.date),
    [positions, actifsParCle],
  );

  const affichees = useMemo(() => {
    const f = filtre.trim().toLowerCase();
    const liste = lignes.filter((l) => (!f || l.actif.symbole.toLowerCase().includes(f) || l.actif.nom.toLowerCase().includes(f) || symboleAffiche(l.actif).toLowerCase().includes(f)) && (!seulementSansPamp || (l.pamp == null && l.quantite > 0)));
    const valeur = (l: LignePortefeuille) => (tri.col === "symbole" ? symboleAffiche(l.actif) : (l[tri.col] ?? -Infinity));
    return liste.sort((a, b) => {
      const x = valeur(a);
      const y = valeur(b);
      return (typeof x === "string" ? x.localeCompare(y as string, "fr") : (x as number) - (y as number)) * tri.sens;
    });
  }, [lignes, filtre, tri, seulementSansPamp]);
  /** Positions sans prix d'achat : leur P&L est inconnu, donc absent du P&L latent et de la base de coût. */
  const sansPamp = useMemo(() => {
    const l = lignes.filter((x) => x.pamp == null && x.quantite > 0);
    return { nb: l.length, valeurEur: l.reduce((s, x) => s + (x.valeurEur ?? 0), 0) };
  }, [lignes]);
  /** Aucun prix ou taux de change reçu pour l'instant (démarrage) : on montre « … » plutôt qu'un faux « 0 € ». */
  const enChargement = lignes.length > 0 && tot.nonValorisees === lignes.length;

  const entete = (col: Colonne, libelle: string, droite = true, masque = "") => (
    <th className={`${ENTETE_COLLANT} cursor-pointer select-none whitespace-nowrap px-2 py-2 font-semibold text-texte hover:text-accent ${droite ? "text-right" : "text-left pl-[calc(0.5rem+20px)]"} ${masque}`} onClick={() => surTri({ col, sens: tri.col === col ? (-tri.sens as 1 | -1) : -1 })}>
      <span className="relative">
        {tri.col === col && (tri.sens === -1 ? <ChevronDown size={12} className="absolute right-full top-1/2 mr-0.5 -translate-y-1/2" /> : <ChevronUp size={12} className="absolute right-full top-1/2 mr-0.5 -translate-y-1/2" />)}
        {libelle}
      </span>
    </th>
  );

  const preparerAlertesTp = () => {
    const deja = new Set(alertesExistantes.map((a) => `${a.cle}:${a.seuil}`));
    // Seuls les objectifs encore au-dessus du prix : une alerte déjà « atteinte » se déclencherait aussitôt pour rien.
    const objectifs = lignes
      .filter((l) => l.objectif != null && (l.versObjectifPct == null || l.versObjectifPct > 0) && !deja.has(`${l.cle}:${l.objectif}`))
      .map((l) => ({ actif: l.actif, prix: l.objectif! }));
    if (!objectifs.length) return setInfo("Aucun objectif à transformer en alerte (déjà créées, déjà atteints, ou aucun objectif saisi).");
    setConfirmationTp(objectifs);
  };

  const ajouterPosition = () => {
    if (!formulaire) return;
    const q = lireNombre(formulaire.quantite);
    const pamp = lireNombre(formulaire.pamp);
    const objectif = lireNombre(formulaire.objectif);
    const stop = lireNombre(formulaire.stop);
    if (!formulaire.cle || q == null || q <= 0 || pamp === null || objectif === null || stop === null) return setInfo("Choisissez un actif et saisissez une quantité positive (PAMP, objectif et stop doivent être des nombres).");
    const dateAchat = dateDeJour(formulaire.date);
    if (dateAchat === null) return setInfo("La date d'acquisition ne peut pas être dans le futur.");
    if (nouvelActif && cleActif(nouvelActif) === formulaire.cle) surAjouterActifs([nouvelActif]);
    const dCot = devises[formulaire.cle];
    const conv = (v: number | undefined) => (v == null ? v : convertirSaisie(v, formulaire.saisie || dCot, dCot, taux));
    const horsCot = !!formulaire.saisie && !!dCot && formulaire.saisie !== dCot;
    surPositions((l) => [...l, { id: crypto.randomUUID(), cle: formulaire.cle, quantite: q, pamp: conv(pamp), objectif: conv(objectif), stop: conv(stop), ...(horsCot ? { devisePrix: formulaire.saisie, pampSaisi: pamp, objectifSaisi: objectif, stopSaisi: stop } : {}), plateforme: formulaire.plateforme.trim() || undefined, dateAchat }]);
    setFormulaire(null);
    setNouvelActif(null);
    setRechercheActif("");
    setInfo(nouvelActif && cleActif(nouvelActif) === formulaire.cle ? `${symboleAffiche(nouvelActif)} ajouté à votre liste de suivi.` : null);
  };

  const vendre = ({ groupe, retirerActif, ...s }: SaisieVente) => {
    const cle = cleActif(groupe.actif);
    const ids = groupe.lots.map((l) => l.id);
    const { lots } = retirerQuantite(toutesPositions, ids, s.quantite);
    if (!lots.length) return;
    const nouvelle: Vente = { id: crypto.randomUUID(), cle, actif: groupe.actif, plateforme: groupe.plateforme, ...s, lots };
    surPositions((l) => retirerQuantite(l, ids, s.quantite).positions);
    surVentes((l) => [...l, nouvelle]);
    if (retirerActif) surRetirerActif(cle);
    setVente(null);
    setVue("ventes");
    setInfo(`Vente de ${symboleAffiche(groupe.actif)} enregistrée${retirerActif ? " ; l'actif est retiré de votre liste de suivi" : ""}.`);
  };

  const annuler = (v: Vente) => {
    surPositions((l) => annulerVente(l, v));
    surVentes((l) => l.filter((x) => x.id !== v.id));
    if (!actifsParCle[v.cle]) surAjouterActifs([v.actif]);
    setInfo(`Vente de ${symboleAffiche(v.actif)} annulée : la quantité est revenue dans le portefeuille.`);
  };

  /** Export CSV de ce qui est affiché (plateforme et filtre appliqués) : positions, ou transactions avec leurs gains réalisés. */
  const exporter = (quoi: "positions" | "transactions") => {
    const jour = new Date().toISOString().slice(0, 10);
    if (quoi === "positions") {
      telecharger(`hune-portefeuille-${jour}.csv`, csvPositions(affichees, devise, taux, (l) => categorieDe(l.actif, categories)), "text/csv;charset=utf-8");
    } else {
      const lots = positions.filter((p) => p.mouvements?.length && actifsParCle[p.cle]).map((p) => ({ symbole: actifsParCle[p.cle].symbole, devise: devises[p.cle] ?? null, plateforme: p.plateforme, mouvements: p.mouvements! }));
      telecharger(`hune-transactions-${jour}.csv`, csvTransactions(lots), "text/csv;charset=utf-8");
    }
    setInfo(`Fichier ${quoi === "positions" ? "des positions" : "des transactions"} enregistré dans vos téléchargements (séparateur « ; », prêt pour Excel).`);
  };

  const majLot = (id: string, patch: Partial<Position>) => surPositions((l) => l.map((p) => (p.id === id ? { ...p, ...patch, estimee: "quantite" in patch ? false : p.estimee } : p)));

  return (
    <div ref={racine} className="apparait flex-1 space-y-5 overflow-auto px-6 pb-6">
      <div className="pt-6">
      <EnTete titre="Portefeuille" sousTitre={`Valeur en ${devise === "USD" ? "dollars" : "euros"}, plus-values latentes et répartition de vos positions. Lecture seule : rien n'est envoyé nulle part.`} />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="carte-info p-4">
          <div className="text-xs text-doux">Valeur totale</div>
          <div className="titre-serif whitespace-nowrap text-[34px] leading-none">{enChargement ? "…" : m(tot.valeurEur)}</div>
          {variationJour && (
            <div className={`text-xs ${classePct(variationJour.pct)}`} title="Variation de la valeur selon la définition choisie dans Réglages (24 h glissantes ou depuis 00:00 UTC)">
              {variationJour.pct >= 0 ? "+" : "−"}{m(Math.abs(variationJour.deltaEur))} · {formaterPct(variationJour.pct)}
            </div>
          )}
          {niveaux.tpEur != null && tot.valeurEur > 0 && (
            <div className="mt-1 text-xs text-doux" title={`Valeur du portefeuille si chacune des ${niveaux.nbTp} position${niveaux.nbTp > 1 ? "s" : ""} qui ont un objectif l'atteignait ; les autres restent à leur valeur actuelle.`}>
              Aux objectifs : <span className="font-mono text-texte">{m(niveaux.tpEur)}</span> <span className={classePct(niveaux.tpEur - tot.valeurEur)}>({formaterPct((niveaux.tpEur / tot.valeurEur - 1) * 100)})</span>
            </div>
          )}
          {niveaux.stopEur != null && tot.valeurEur > 0 && (
            <div className="text-xs text-doux" title={`Valeur du portefeuille si chacune des ${niveaux.nbStop} position${niveaux.nbStop > 1 ? "s" : ""} qui ont un stop loss le touchait ; les autres restent à leur valeur actuelle.`}>
              Aux stops : <span className="font-mono text-texte">{m(niveaux.stopEur)}</span> <span className={classePct(niveaux.stopEur - tot.valeurEur)}>({formaterPct((niveaux.stopEur / tot.valeurEur - 1) * 100)})</span>
            </div>
          )}
          {tauxManquant && <div className="text-xs text-alerte">Taux EUR/USD indisponible : montants non convertis.</div>}
          {tot.nonValorisees > 0 && !enChargement && <div className="text-xs text-alerte">{tot.nonValorisees} ligne{tot.nonValorisees > 1 ? "s" : ""} non valorisée{tot.nonValorisees > 1 ? "s" : ""} (prix ou change manquant)</div>}
        </div>
        <div className="carte-info p-4">
          <div className="text-xs text-doux" title="Calculé sur les lots dont le prix d'achat moyen (PAMP) est connu">P&amp;L latent</div>
          <div className={`titre-serif whitespace-nowrap text-[34px] leading-none ${enChargement ? "" : classePct(tot.pnlEur)}`}>{enChargement ? "…" : m(tot.pnlEur)}</div>
          <div className={`text-xs ${classePct(tot.pnlPct)}`}>{formaterPct(tot.pnlPct)}</div>
          {gainsRealises != null && (
            <div className="mt-0.5 text-xs text-doux" title="Gains des ventes enregistrées (frais déduits) et de l'historique de transactions importé (prix moyen, hors frais)">
              Réalisé : <span className={classePct(gainsRealises)}>{gainsRealises >= 0 ? "+" : "−"}{m(Math.abs(gainsRealises))}</span>
            </div>
          )}
        </div>
        <div className="carte-info p-4">
          <div className="text-xs text-doux" title="Ce que vous avez payé pour les positions détenues (quantité × PAMP), sur les lots dont le PAMP est connu">Base de coût</div>
          <div className="titre-serif whitespace-nowrap text-[34px] leading-none">{m(tot.coutEur > 0 ? tot.coutEur : null)}</div>
          <div className="text-xs text-doux">{lignes.length} ligne{lignes.length > 1 ? "s" : ""} · {positions.length} lot{positions.length > 1 ? "s" : ""}</div>
        </div>
        <div className="carte-info p-4">
          <div className="text-xs text-doux" title="Classées par P&L en %, sur les lignes dont le PAMP est connu">Meilleure / moins bonne</div>
          {extremes ? (
            <div className="mt-1 space-y-1.5 text-sm">
              {([["meilleure", extremes.meilleure], ["pire", extremes.pire]] as const).map(([cle, l]) => (
                <button key={cle} className="flex w-full items-center gap-2 bg-transparent p-0 text-left text-texte hover:text-accent" title="Voir le graphique" onClick={() => surOuvrir(l.cle)}>
                  <IconeActif actif={l.actif} taille={20} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{symboleAffiche(l.actif)}</span>
                  <span className={`font-mono text-xs ${classePct(l.pnlPct)}`}>{formaterPct(l.pnlPct)}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-sm text-doux">—</div>
          )}
        </div>
      </div>

      {lignes.length > 0 && <GraphiquePortefeuille entrees={entreesGraphique} taux={taux} devise={devise} periode={periode} surPeriode={surPeriode} theme={theme} />}

      <div className="grid gap-3 md:grid-cols-2">
        <BarreRepartition titre="Répartition par catégorie" parts={parCategorie} m={m} enChargement={enChargement} />
        {!filtreActif && <BarreRepartition titre="Répartition par plateforme" parts={parPlateforme} m={m} enChargement={enChargement} />}
      </div>

      {/* Barre collante : filtres et totaux restent visibles quand on défile une longue liste de positions. */}
      <div ref={barre} className="sticky top-0 z-20 -mx-6 bg-carte px-6 pb-3 pt-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-ligne bg-fond px-4 py-2.5 shadow-[0_6px_14px_-8px_rgb(16_24_40/0.25)]">
        {plateformes.length > 1 && (
          <div className="segments flex-wrap" role="group" aria-label="Plateforme" title="Afficher l'ensemble du portefeuille ou une seule plateforme">
            <button aria-pressed={!filtreActif} className="segment" onClick={() => setPlateformeFiltre(null)}>
              Toutes
            </button>
            {plateformes.map((pf) => (
              <button key={pf} aria-pressed={filtreActif === pf} className="segment" onClick={() => setPlateformeFiltre(pf)}>
                {pf}
              </button>
            ))}
          </div>
        )}
        {categoriesPresentes.length > 1 && (
          <select className="champ" aria-label="Catégorie" title="Ne voir qu'une catégorie" value={categorieActive ?? ""} onChange={(e) => setCategorieFiltre(e.target.value || null)}>
            <option value="">Toutes les catégories</option>
            {categoriesPresentes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
        <div className="segments" role="group" aria-label="Devise d'affichage" title="Devise d'affichage du portefeuille (mémorisée)">
          {(["EUR", "USD"] as const).map((d) => (
            <button key={d} aria-pressed={devise === d} className="segment" onClick={() => surDevise(d)}>
              {SYMBOLE_DEVISE[d]} {d === "EUR" ? "Euro" : "Dollar"}
            </button>
          ))}
        </div>
        <input className="champ w-36" placeholder="Filtrer…" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
        {!enChargement && lignes.length > 0 && (
          <span className="ml-auto whitespace-nowrap text-xs text-doux" title="Totaux de ce qui est affiché (plateforme et catégorie appliquées)">
            {affichees.length} ligne{affichees.length > 1 ? "s" : ""} · <span className="font-mono text-texte">{m(tot.valeurEur)}</span> · <span className={classePct(tot.pnlPct)}>{formaterPct(tot.pnlPct)}</span>
          </span>
        )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button className="bouton bouton-actif" onClick={() => setFormulaire(formulaire ? null : { cle: actifs[0] ? cleActif(actifs[0]) : "", quantite: "", pamp: "", objectif: "", stop: "", plateforme: "", date: "", saisie: "" })}>
          <Plus size={14} /> Ajouter une position
        </button>
        <button className="bouton" disabled={!vendables.length} title="Enregistre une vente : quantité, prix, frais, résultat" onClick={() => setVente(vente ? null : { groupe: null })}>
          <HandCoins size={14} /> Vendre
        </button>
        <button className="bouton" title="Crée une alerte « prix ≥ objectif » pour chaque objectif saisi" onClick={preparerAlertesTp}>
          <Bell size={14} /> Alertes aux objectifs (TP)
        </button>
        <button className="bouton" title="Reconstitue quantités et PAMP à partir d'un historique d'achats et de ventes (CoinMarketCap, courtier, exchange…)" onClick={() => choixCsv.current?.click()}>
          <Upload size={14} /> Importer des transactions (CSV)
        </button>
        <button className="bouton" disabled={!affichees.length} title="Enregistre le tableau affiché (devise, plateforme et filtre appliqués) en CSV pour Excel" onClick={() => exporter("positions")}>
          <Download size={14} /> Exporter les positions (CSV)
        </button>
        {transactions.length > 0 && (
          <button className="bouton" title="Enregistre vos achats et ventes avec le gain réalisé de chaque vente" onClick={() => exporter("transactions")}>
            <Download size={14} /> Exporter les transactions (CSV)
          </button>
        )}
        <input
          ref={choixCsv}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            setFichierCsv(e.target.files?.[0] ?? null);
            e.target.value = ""; // permet de rechoisir le même fichier
          }}
        />
      </div>

      {fichierCsv && (
        <ImportTransactions
          fichier={fichierCsv}
          actifs={actifs}
          positions={toutesPositions}
          surAjouterActifs={surAjouterActifs}
          surPositions={surPositions}
          surFermer={(message) => {
            setFichierCsv(null);
            if (message) setInfo(message);
          }}
        />
      )}

      {confirmationTp && (
        <div className="rounded-xl border border-alerte/60 p-3 text-sm">
          Créer <b>{confirmationTp.length}</b> alerte{confirmationTp.length > 1 ? "s" : ""} « prix ≥ objectif » ({confirmationTp.slice(0, 6).map((o) => o.actif.symbole).join(", ")}{confirmationTp.length > 6 ? "…" : ""}) ?
          <div className="mt-2 flex gap-2">
            <button
              className="bouton bouton-actif"
              onClick={() => {
                const n = surAlertesObjectifs(confirmationTp);
                setConfirmationTp(null);
                setInfo(`${n} alerte${n > 1 ? "s" : ""} créée${n > 1 ? "s" : ""}.`);
              }}
            >
              Créer
            </button>
            <button className="bouton" onClick={() => setConfirmationTp(null)}>
              Annuler
            </button>
          </div>
        </div>
      )}

      {formulaire && (
        <div className="flex flex-wrap items-end gap-2 carte-info p-4">
          <label className="flex flex-col gap-1 text-xs text-doux">
            Actif
            <select className="champ max-w-52" value={formulaire.cle} onChange={(e) => setFormulaire({ ...formulaire, cle: e.target.value })}>
              {nouvelActif && (
                <option value={cleActif(nouvelActif)}>
                  {symboleAffiche(nouvelActif)} — nouveau
                </option>
              )}
              {actifs.map((a) => (
                <option key={cleActif(a)} value={cleActif(a)}>
                  {symboleAffiche(a)} — {nomAffiche(a).slice(0, 22)}
                </option>
              ))}
            </select>
          </label>
          <div className="relative flex flex-col gap-1 text-xs text-doux">
            …ou un symbole non suivi
            <input className="champ w-52" placeholder="Nom, symbole ou ISIN…" value={rechercheActif} onChange={(e) => setRechercheActif(e.target.value)} />
            {resultatsActif.length > 0 && (
              <MenuFlottant className="menu-contextuel absolute left-0 top-full z-30 mt-1 max-h-64 w-72 overflow-auto text-sm">
                {resultatsActif.map((r) => (
                  <button
                    key={cleActif(r)}
                    className="flex w-full flex-col bg-transparent px-3 py-1.5 text-left text-texte hover:bg-fond"
                    onClick={() => {
                      const nouveau: Actif = { source: r.source, symbole: r.symbole, nom: r.nom };
                      setNouvelActif(nouveau);
                      setFormulaire((f) => (f ? { ...f, cle: cleActif(nouveau) } : f));
                      setRechercheActif("");
                      setResultatsActif([]);
                    }}
                  >
                    <span className="font-semibold">{symboleAffiche(r)}</span>
                    <span className="truncate text-xs text-doux">{r.symbole !== symboleAffiche(r) ? `${r.symbole} · ${r.nom}` : r.nom}</span>
                  </button>
                ))}
              </MenuFlottant>
            )}
          </div>
          {(
            [
              ["quantite", "Quantité", "w-28"],
              ["pamp", "PAMP", "w-28"],
              ["objectif", "Objectif (TP)", "w-28"],
              ["stop", "Stop loss", "w-28"],
              ["plateforme", "Plateforme", "w-28"],
            ] as const
          ).map(([k, titre, large]) => (
            <label key={k} className="flex flex-col gap-1 text-xs text-doux">
              {titre}
              <input className={`champ ${large}`} value={formulaire[k]} onChange={(e) => setFormulaire({ ...formulaire, [k]: e.target.value })} onKeyDown={(e) => e.key === "Enter" && ajouterPosition()} />
            </label>
          ))}
          <label className="flex flex-col gap-1 text-xs text-doux" title="Facultatif : avant cette date, le lot n'entre pas dans la courbe de valeur, et un repère d'achat apparaît sur les graphiques.">
            Date d'acquisition
            <input type="date" className="champ w-36" max={jourDeDate(Date.now())} value={formulaire.date} onChange={(e) => setFormulaire({ ...formulaire, date: e.target.value })} onKeyDown={(e) => e.key === "Enter" && ajouterPosition()} />
          </label>
          {devisesDeSaisie(devises[formulaire.cle], taux).length > 1 && (
            <label className="flex flex-col gap-1 text-xs text-doux" title="Devise dans laquelle vous saisissez le PAMP, l'objectif et le stop ; ils sont convertis au taux du jour et enregistrés dans la devise de cotation de l'actif.">
              Prix saisis en
              <select className="champ" value={formulaire.saisie || devises[formulaire.cle]} onChange={(e) => setFormulaire({ ...formulaire, saisie: e.target.value })}>
                {devisesDeSaisie(devises[formulaire.cle], taux).map((d) => (
                  <option key={d} value={d}>
                    {d}
                    {d === devises[formulaire.cle] ? " (cotation)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="bouton bouton-actif" onClick={ajouterPosition}>
            Ajouter
          </button>
        </div>
      )}
      {vente && <FormulaireVente key={vente.groupe ?? ""} groupes={vendables} initial={vente.groupe} devises={devises} taux={taux} positions={toutesPositions} surValider={vendre} surAnnuler={() => setVente(null)} />}
      {info && <p className="m-0 text-xs text-doux">{info}</p>}

      {sansPamp.nb > 0 && !enChargement && (
        <button
          className={`puce self-start ${seulementSansPamp ? "!border-alerte !bg-alerte/10 !text-alerte" : ""}`}
          aria-pressed={seulementSansPamp}
          title="Le prix d'achat moyen (PAMP) de ces positions n'est pas renseigné : leur plus ou moins-value n'est pas comptée dans le P&L latent ni dans la base de coût. Cliquez pour ne voir que celles-ci."
          onClick={() => setSeulementSansPamp(!seulementSansPamp)}
        >
          {sansPamp.nb} position{sansPamp.nb > 1 ? "s" : ""} sans PAMP · {m(sansPamp.valeurEur)}
          {tot.valeurEur > 0 ? ` (${pourcent(sansPamp.valeurEur / (tot.valeurEur || 1))} du portefeuille)` : ""} · {seulementSansPamp ? "afficher tout" : "les voir"}
        </button>
      )}

      {(lignes.length > 0 || ventes.length > 0) && (
        <div className="segments" role="group" aria-label="Contenu du tableau">
          <button aria-pressed={vue === "actifs"} className="segment" onClick={() => setVue("actifs")}>
            Actifs
          </button>
          <button aria-pressed={vue === "transactions"} className="segment" onClick={() => setVue("transactions")} title="Achats et ventes issus d'un import de transactions">
            Transactions{transactions.length ? ` (${transactions.length})` : ""}
          </button>
          <button aria-pressed={vue === "ventes"} className="segment" onClick={() => setVue("ventes")} title="Ventes enregistrées avec « Vendre » et leur résultat">
            Ventes{ventesAffichees.length ? ` (${ventesAffichees.length})` : ""}
          </button>
        </div>
      )}

      {vue === "ventes" && (lignes.length > 0 || ventes.length > 0) ? (
        <TableVentes ventes={ventesAffichees} surAnnuler={annuler} />
      ) : lignes.length === 0 ? (
        <p className="text-doux">Aucune position. Ajoutez-en une ci-dessus, ou importez vos données (Réglages › Sauvegarde › Importer).</p>
      ) : vue === "transactions" ? (
        transactions.length === 0 ? (
          <p className="text-doux">Aucune transaction enregistrée. Importez l'historique de vos achats et ventes avec « Importer des transactions (CSV) » : ils apparaîtront ici et sur les graphiques.</p>
        ) : (
          <div className="max-h-[480px] overflow-auto rounded-2xl border border-ligne">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-accent-doux">
                <tr className="border-b border-ligne text-xs text-doux">
                  <th className="px-2 py-2 text-left font-normal">Date</th>
                  <th className="px-2 py-2 text-left font-normal">Actif</th>
                  <th className="px-2 py-2 text-left font-normal">Type</th>
                  <th className="px-2 py-2 text-right font-normal">Quantité</th>
                  <th className="px-2 py-2 text-right font-normal">Prix</th>
                  <th className="px-2 py-2 text-right font-normal">Montant</th>
                  <th className="px-2 py-2 text-right font-normal" title="Gain réalisé par la vente, au prix moyen d'achat du moment, hors frais (devise de cotation)">Gain réalisé</th>
                  <th className="px-2 py-2 text-left font-normal">Plateforme</th>
                </tr>
              </thead>
              <tbody>
                {transactions.slice(0, 500).map((t, i) => {
                  const actif = actifsParCle[t.cle];
                  return (
                    <tr key={`${t.cle}-${t.date}-${i}`} className="border-b border-ligne last:border-0">
                      <td className="whitespace-nowrap px-2 py-1.5 text-doux">{new Date(t.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}</td>
                      <td className="px-2">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <IconeActif actif={actif} taille={18} />
                          {symboleAffiche(actif)}
                        </span>
                      </td>
                      <td className={`px-2 ${t.sens === "achat" ? "text-hausse" : "text-baisse"}`}>{t.sens === "achat" ? "Achat" : "Vente"}</td>
                      <td className="whitespace-nowrap px-2 text-right font-mono">{quantite(t.quantite)}</td>
                      <td className="whitespace-nowrap px-2 text-right font-mono">
                        {formaterPrix(t.prix)} <span className="text-xs text-doux">{devises[t.cle] ?? ""}</span>
                      </td>
                      <td className="whitespace-nowrap px-2 text-right font-mono">{formaterPrix(t.prix * t.quantite)}</td>
                      <td className={`whitespace-nowrap px-2 text-right font-mono ${classePct(t.gain)}`}>{t.gain == null ? "" : `${t.gain >= 0 ? "+" : "−"}${formaterPrix(Math.abs(t.gain))}`}</td>
                      <td className="px-2 text-doux">{t.plateforme ?? "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : (
        // Pas de conteneur à défilement horizontal ici : il retiendrait les en-têtes collants (ils se calent sur la page, sous la barre de filtres).
        <div className="rounded-2xl max-[699px]:[&_td]:px-1 max-[699px]:[&_th]:px-1">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="[&>th:first-child]:border-l [&>th:last-child]:border-r [&>th]:border-ligne">
                {entete("symbole", "Actif", false, "coin-g")}
                <th className={`${ENTETE_COLLANT} px-2 py-2 text-right font-semibold text-texte max-[699px]:hidden`}>Quantité</th>
                <th className={`${ENTETE_COLLANT} px-2 py-2 text-right font-semibold text-texte max-[999px]:hidden`}>PAMP</th>
                <th className={`${ENTETE_COLLANT} px-2 py-2 text-right font-semibold text-texte max-[699px]:hidden`}>Prix</th>
                {entete("valeurEur", "Valeur")}
                {entete("pnlPct", "P&L %")}
                {entete("pnlEur", `P&L ${symbole}`, true, "max-[1199px]:hidden")}
                {entete("poids", "Poids", true, "max-[1199px]:hidden")}
                {entete("versObjectifPct", "Objectif (TP) · SL", true, "max-[799px]:hidden")}
                {/* Colonne vide : porte le trait de droite, quelles que soient les colonnes masquées. */}
                <th className={`${ENTETE_COLLANT} coin-d w-0 !p-0`} />
              </tr>
            </thead>
            <tbody className="corps-coins [&>tr>td]:border-b [&>tr>td]:border-ligne [&>tr>td:first-child]:border-l [&>tr>td:last-child]:border-r">
              {affichees.map((l) => (
                <LigneTableau key={l.cle} taux={taux} l={l} m={m} ouverte={ouverte === l.cle} surBascule={() => setOuverte(ouverte === l.cle ? null : l.cle)} surOuvrir={() => surOuvrir(l.cle)} majLot={majLot} suppr={(id) => surPositions((p) => p.filter((x) => x.id !== id))} surVendre={(lot) => setVente({ groupe: `${lot.cle}|${lot.plateforme ?? ""}` })} ajouterLot={() => surPositions((p) => [...p, { id: crypto.randomUUID(), cle: l.cle, quantite: 0 }])} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="m-0 pb-1 text-xs text-doux" title="Taux utilisés pour convertir les cotations en euros">
        Taux de change : {Object.entries(taux).filter(([d]) => d !== "EUR" && d !== "GBp").map(([d, t]) => `1 ${d} = ${t.toFixed(4).replace(".", ",")} €`).join(" · ") || "—"}
      </p>
    </div>
  );
}

/** Avancement du prix de la base (prix d'achat, sinon stop) vers l'objectif ; rouge si le prix est sous la base. */
function BarreVersObjectif({ l }: { l: LignePortefeuille }) {
  const base = l.pamp ?? l.stop ?? l.prix!;
  if (l.objectif == null || l.prix == null || !(l.objectif > base)) return null;
  const sous = l.prix < base;
  const part = Math.max(0, Math.min(1, (l.prix - base) / (l.objectif - base)));
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-fond" role="img" aria-label={`${Math.round(part * 100)} % du chemin vers l'objectif`} title={sous ? "Le prix est sous votre prix d'achat" : `${Math.round(part * 100)} % du chemin entre votre prix d'achat et l'objectif`}>
      <div className={`h-full rounded-full ${sous ? "bg-baisse" : "bg-hausse"}`} style={{ width: `${sous ? 6 : Math.max(4, part * 100)}%` }} />
    </div>
  );
}

function LigneTableau({ taux, l, m, ouverte, surBascule, surOuvrir, majLot, suppr, surVendre, ajouterLot }: { taux: Record<string, number>; l: LignePortefeuille; m: Montant; ouverte: boolean; surBascule: () => void; surOuvrir: () => void; majLot: (id: string, p: Partial<Position>) => void; suppr: (id: string) => void; surVendre: (lot: Position) => void; ajouterLot: () => void }) {
  return (
    <>
      <tr className="border-b border-ligne hover:bg-fond">
        <td className="px-2 py-1.5">
          <div className="flex items-center gap-1.5">
          <button className="flex bg-transparent p-0 text-doux hover:text-texte" aria-label="Détail des lots" title="Lots" onClick={surBascule}>
            {ouverte ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <span className="inline-flex shrink-0">
            <IconeActif actif={l.actif} taille={22} />
          </span>
          <button className="bg-transparent p-0 font-semibold text-texte hover:text-accent" title="Voir le graphique" onClick={surOuvrir}>
            {symboleAffiche(l.actif)}
          </button>
          {!nomEstUnePaire(nomAffiche(l.actif)) && (
            <span className="max-w-[210px] truncate text-doux" title={`${nomAffiche(l.actif)} · ${libelleSecondaire(l.actif)}`}>
              {libelleSecondaire(l.actif)}
            </span>
          )}
          {l.lots.length > 1 && <span className="shrink-0 text-xs text-doux">({l.lots.length} lots)</span>}
          </div>
        </td>
        <td className="whitespace-nowrap px-2 text-right font-mono max-[699px]:hidden">
          {quantite(l.quantite)}
          {l.estimee && <span title="Quantité estimée à partir du montant importé" className="text-alerte"> ≈</span>}
        </td>
        <td className="whitespace-nowrap px-2 text-right font-mono text-doux max-[999px]:hidden">
          {l.pamp != null ? formaterPrix(l.pamp) : <span className="rounded-full border border-alerte/50 px-1.5 text-[11px] text-alerte" title="PAMP non renseigné : P&L inconnu pour cette ligne">PAMP ?</span>}
          {l.pampPartiel && <span title="Certains lots n'ont pas de PAMP : le P&L les ignore" className="text-alerte"> *</span>}
        </td>
        <td className="whitespace-nowrap px-2 text-right font-mono max-[699px]:hidden">
          {formaterPrix(l.prix)} <span className="text-xs text-doux">{l.devise ?? ""}</span>
        </td>
        <td className="whitespace-nowrap px-2 text-right font-mono">{m(l.valeurEur)}</td>
        <td className={`whitespace-nowrap px-2 text-right font-mono ${classePct(l.pnlPct)}`}>{formaterPct(l.pnlPct)}</td>
        <td className={`whitespace-nowrap px-2 text-right font-mono ${classePct(l.pnlEur)} max-[1199px]:hidden`}>{m(l.pnlEur)}</td>
        <td className="whitespace-nowrap px-2 text-right font-mono max-[1199px]:hidden">{pourcent(l.poids)}</td>
        <td className="px-2 py-1 text-right font-mono max-[799px]:hidden">
          {l.objectif == null && l.stop == null ? (
            "—"
          ) : (
            <div className="ml-auto flex w-48 flex-col items-end gap-0.5">
              {l.objectif != null && (
                <div className="whitespace-nowrap">
                  <span className="text-[11px] text-doux">TP </span>
                  {formaterPrix(l.objectif)} <span className={`text-xs ${l.versObjectifPct != null && l.versObjectifPct <= 0 ? "text-hausse" : "text-doux"}`}>{l.versObjectifPct != null ? (l.versObjectifPct <= 0 ? "atteint" : `+${l.versObjectifPct.toFixed(0)} %`) : ""}</span>
                </div>
              )}
              {l.stop != null && (
                <div className="whitespace-nowrap">
                  <span className="text-[11px] text-doux">SL </span>
                  {formaterPrix(l.stop)} <span className={`text-xs ${l.versStopPct != null && l.versStopPct >= 0 ? "text-baisse" : "text-doux"}`}>{l.versStopPct != null ? (l.versStopPct >= 0 ? "franchi" : `${l.versStopPct.toFixed(0).replace("-", "−")} %`) : ""}</span>
                </div>
              )}
              {l.objectif != null && l.prix != null && <BarreVersObjectif l={l} />}
              {(l.valeurAuTpEur != null || l.valeurAuStopEur != null) && l.valeurEur ? (
                <div className="whitespace-nowrap text-[11px] text-doux" title="Valeur de cette position si le cours atteignait l'objectif, ou touchait le stop">
                  {l.valeurAuTpEur != null && (
                    <span>
                      TP → {m(l.valeurAuTpEur)} <span className="text-hausse">({formaterPct((l.valeurAuTpEur / l.valeurEur - 1) * 100)})</span>
                    </span>
                  )}
                  {l.valeurAuTpEur != null && l.valeurAuStopEur != null && " · "}
                  {l.valeurAuStopEur != null && (
                    <span>
                      SL → {m(l.valeurAuStopEur)} <span className="text-baisse">({formaterPct((l.valeurAuStopEur / l.valeurEur - 1) * 100)})</span>
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </td>
        <td className="w-0 !p-0" />
      </tr>
      {ouverte && (
        <tr className="border-b border-ligne bg-fond">
          <td colSpan={10} className="px-4 py-2">
            <div className="space-y-1">
              {l.lots.map((lot) => (
                <div key={lot.id} className="flex flex-wrap items-center gap-2 text-xs">
                  <ChampLot valeur={lot.quantite} placeholder="Quantité" surChangement={(v) => majLot(lot.id, { quantite: v })} />
                  <PrixLot lot={lot} devise={l.devise} taux={taux} majLot={majLot} />
                  <input defaultValue={lot.plateforme ?? ""} placeholder="Plateforme" className="champ w-28 !py-1 text-xs" onBlur={(e) => majLot(lot.id, { plateforme: e.target.value.trim() || undefined })} />
                  <input type="date" title="Date d'acquisition (facultative)" aria-label="Date d'acquisition" className="champ w-36 !py-1 text-xs" max={jourDeDate(Date.now())} defaultValue={jourDeDate(lot.dateAchat)} onBlur={(e) => { const d = dateDeJour(e.target.value); if (d !== null) majLot(lot.id, { dateAchat: d }); else e.target.value = jourDeDate(lot.dateAchat); }} />
                  {lot.montantEur != null && <span className="text-doux">importé : {formaterMontant(lot.montantEur, "EUR", 2)}</span>}
                  {lotVendable(lot) && (
                    <button className="bouton !py-0.5 text-xs" title="Enregistrer la vente de cette position" onClick={() => surVendre(lot)}>
                      <HandCoins size={13} /> Vendre
                    </button>
                  )}
                  <button className="bouton-icone" title="Supprimer ce lot (erreur de saisie ; pour une vente, utilisez « Vendre »)" aria-label="Supprimer ce lot" onClick={() => suppr(lot.id)}>
                    <X size={14} />
                  </button>
                </div>
              ))}
              <button className="bouton !py-0.5 text-xs" onClick={ajouterLot}>
                <Plus size={14} /> Ajouter un lot
              </button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
