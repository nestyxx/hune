import { Minus, ScanSearch, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Chargeur } from "../composants";
import { fournisseur } from "../donnees";
import { actualitesActif } from "../donnees/actualites";
import { cleActif, LIBELLE_INTERVALLE, type Actif, type Intervalle } from "../donnees/types";
import { classePct, formaterPrix } from "../format";
import { symboleAffiche } from "../noms-affiches";
import { messageErreur } from "./canaux";
import type { ConfigNotifications } from "./config";
import { construireInviteTechnique, interroger } from "./ia";
import { SECRETS, secretExiste } from "./secrets";
import { BOUGIES_MIN, INTERVALLES_MULTI, lireTechnique, reperesDe, vueMultiIntervalles, type LectureTechnique, type Niveau, type ReperesAnalyse, type Scenario, type VueMulti } from "./technique";

interface Props {
  actif: Actif;
  intervalle: Intervalle;
  config: ConfigNotifications;
  surConfigurer: () => void;
  /** Demande au graphique de tracer (ou d'effacer, avec null) les niveaux et le scénario choisi. */
  surReperes: (r: ReperesAnalyse | null) => void;
}

const couleurTendance = (t: string | null) => (t === "haussière" ? "text-hausse" : t === "baissière" ? "text-baisse" : "text-doux");
const ecart = (niveau: number, prix: number) => `${niveau >= prix ? "+" : "−"}${Math.abs((niveau / prix - 1) * 100).toFixed(1).replace(".", ",")} %`;

function ListeNiveaux({ titre, niveaux, prix, classe }: { titre: string; niveaux: Niveau[]; prix: number; classe: string }) {
  return (
    <div>
      <div className="mb-1 text-xs text-doux">{titre}</div>
      {niveaux.length ? (
        <ul className="m-0 list-none space-y-0.5 p-0 text-sm">
          {niveaux.map((n) => (
            <li key={n.prix} className="flex items-baseline justify-between gap-2">
              <span className={`font-mono ${classe}`}>{formaterPrix(n.prix)}</span>
              <span className="text-xs text-doux">
                {ecart(n.prix, prix)} · {n.touches} touche{n.touches > 1 ? "s" : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-xs text-doux">aucun détecté</div>
      )}
    </div>
  );
}

function CarteScenario({ s, trace, surTracer }: { s: Scenario; trace: boolean; surTracer: () => void }) {
  return (
    <div className={`rounded-xl border p-3 text-sm ${trace ? "border-accent" : "border-ligne"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`font-semibold ${s.sens === "haussier" ? "text-hausse" : "text-baisse"}`}>
          {s.sens === "haussier" ? "▲" : "▼"} {s.nom}
        </span>
        <span className={`rounded-full border px-2 text-[11px] ${s.alignee ? "border-hausse/50 text-hausse" : "border-alerte/50 text-alerte"}`} title="Les scénarios à contre-courant de la tendance moyenne sont plus fragiles">
          {s.alignee ? "dans le sens de la tendance" : "à contre-courant"}
        </span>
      </div>
      <p className="m-0 mt-1 text-xs text-doux">{s.declencheur}</p>
      <dl className="m-0 mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        {s.zone && (
          <>
            <dt className="text-doux">Zone à surveiller</dt>
            <dd className="m-0 font-mono">
              {formaterPrix(s.zone[0])} – {formaterPrix(s.zone[1])}
            </dd>
          </>
        )}
        <dt className="text-doux">Invalidation</dt>
        <dd className="m-0 font-mono text-baisse">{formaterPrix(s.invalidation)}</dd>
        <dt className="text-doux">Objectifs</dt>
        <dd className="m-0 font-mono">{s.objectifs.map(formaterPrix).join(" → ")}</dd>
        <dt className="text-doux" title="Écart jusqu'au premier objectif ÷ écart jusqu'à l'invalidation, depuis le milieu de la zone (ou le seuil de cassure)">
          Gain / risque
        </dt>
        <dd className="m-0 font-mono">{s.ratio != null ? `${s.ratio.toFixed(1).replace(".", ",")} : 1` : "—"}</dd>
      </dl>
      <button className={`bouton mt-2 !py-0.5 text-xs ${trace ? "bouton-actif" : ""}`} aria-pressed={trace} onClick={surTracer} title="Dessine la zone, l'invalidation et les objectifs de ce scénario sur le graphique">
        {trace ? "Tracé sur le graphique" : "Tracer sur le graphique"}
      </button>
    </div>
  );
}

/** Bouton « Analyse technique » de l'en-tête du graphique et son panneau : lecture calculée, et interprétation facultative par l'IA. */
export function AnalyseTechnique({ actif, intervalle, config, surConfigurer, surReperes }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const [lecture, setLecture] = useState<LectureTechnique | null | "trop-court">(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [cle, setCle] = useState<boolean | null>(null);
  const [texteIa, setTexteIa] = useState<string | null>(null);
  const [iaEnCours, setIaEnCours] = useState(false);
  const [iaErreur, setIaErreur] = useState<string | null>(null);

  const [afficher, setAfficher] = useState(true);
  /** Panneau replié : le tracé reste sur le graphique, qu'on peut alors voir en entier. */
  const [reduit, setReduit] = useState(false);
  const [scenarioTrace, setScenarioTrace] = useState<string | null>(null);
  const [multi, setMulti] = useState<VueMulti | null>(null);
  const [multiEnCours, setMultiEnCours] = useState(false);
  const [multiErreur, setMultiErreur] = useState<string | null>(null);
  const reperesRef = useRef(surReperes);
  reperesRef.current = surReperes;

  const id = `${actif.source}:${actif.symbole}:${intervalle}`;
  useEffect(() => {
    setTexteIa(null);
    setIaErreur(null);
    setScenarioTrace(null);
  }, [id]);
  useEffect(() => {
    setMulti(null);
    setMultiErreur(null);
  }, [actif.source, actif.symbole]);

  // Les niveaux (et le scénario choisi) sont tracés sur le graphique tant que le panneau est ouvert ; sa fermeture les efface.
  useEffect(() => {
    if (!ouvert || !afficher || !lecture || lecture === "trop-court") return reperesRef.current(null);
    reperesRef.current(reperesDe(cleActif(actif), lecture, lecture.scenarios.find((x) => x.nom === scenarioTrace)));
  }, [ouvert, afficher, lecture, scenarioTrace, actif]);
  useEffect(() => () => reperesRef.current(null), []);

  const comparer = async () => {
    setMultiEnCours(true);
    setMultiErreur(null);
    const f = fournisseur(actif.source);
    const res = await Promise.allSettled(INTERVALLES_MULTI.map(async (i) => lireTechnique(await f.bougies(actif.symbole, i), i)));
    const lectures = res.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
    if (lectures.length < 2) setMultiErreur("Moins de deux intervalles disposent d'assez d'historique pour la comparaison.");
    else setMulti(vueMultiIntervalles(lectures));
    setMultiEnCours(false);
  };

  useEffect(() => {
    if (!ouvert) return;
    let annule = false;
    setLecture(null);
    setErreur(null);
    void secretExiste(SECRETS.openrouter).then((v) => !annule && setCle(v)).catch(() => !annule && setCle(false));
    fournisseur(actif.source)
      .bougies(actif.symbole, intervalle)
      .then((b) => {
        if (!annule) setLecture(lireTechnique(b, intervalle) ?? "trop-court");
      })
      .catch((e) => !annule && setErreur(messageErreur(e)));
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", touche);
    return () => {
      annule = true;
      window.removeEventListener("keydown", touche);
    };
  }, [ouvert, id, actif.source, actif.symbole, intervalle]);

  const interpreter = async (l: LectureTechnique) => {
    setIaEnCours(true);
    setIaErreur(null);
    try {
      // Les actualités sont un plus : sans elles (réseau, source muette), l'analyse reste purement technique.
      const actus = await actualitesActif(actif).catch(() => []);
      const { systeme, utilisateur } = construireInviteTechnique(`${symboleAffiche(actif)}${actif.nom && actif.nom !== actif.symbole ? ` (${actif.nom})` : ""}`, l, multi, actus);
      setTexteIa(await interroger(config.ia.modele, systeme, utilisateur, 1100));
    } catch (e) {
      setIaErreur(messageErreur(e));
    }
    setIaEnCours(false);
  };

  return (
    <>
      <button className={`puce !py-[2px] text-xs ${ouvert ? "!border-accent !text-accent" : ""}`} aria-pressed={ouvert} title="Tendance, niveaux, signaux de retournement et scénarios d'étude pour le graphique affiché" onClick={() => { setReduit(false); setOuvert(!ouvert); }}>
        <ScanSearch size={12} /> Analyse technique
      </button>
      {ouvert && reduit && createPortal(
        <div className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 rounded-full border border-ligne bg-carte px-3 py-1.5 text-xs shadow-xl">
          <ScanSearch size={13} className="text-accent" />
          <span>Analyse technique · {symboleAffiche(actif)}</span>
          <button className="bouton !py-0.5 text-xs" onClick={() => setReduit(false)}>
            Afficher
          </button>
          <button className="bouton-icone" aria-label="Fermer" onClick={() => setOuvert(false)}>
            <X size={14} />
          </button>
        </div>,
        document.body,
      )}
      {ouvert && !reduit && createPortal(
        <aside className="fixed bottom-6 right-6 top-24 z-[60] flex w-[440px] max-w-[calc(100vw-3rem)] flex-col rounded-2xl border border-ligne bg-carte shadow-2xl" role="dialog" aria-label="Analyse technique">
          <div className="flex items-start justify-between gap-3 border-b border-ligne px-4 py-3">
            <div>
              <h2 className="m-0 text-sm font-semibold">Analyse technique · {symboleAffiche(actif)}</h2>
              <p className="m-0 text-xs text-doux">Sur le graphique affiché ({LIBELLE_INTERVALLE[intervalle]}). Changez d'intervalle pour une autre lecture.</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button className="bouton-icone" aria-label="Replier le panneau (le tracé reste sur le graphique)" title="Replier : le tracé reste sur le graphique" onClick={() => setReduit(true)}>
                <Minus size={16} />
              </button>
              <button className="bouton-icone" aria-label="Fermer" onClick={() => setOuvert(false)}>
                <X size={16} />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-auto p-4">
            {erreur && <p className="m-0 text-xs text-baisse">Données indisponibles : {erreur}</p>}
            {lecture === null && !erreur && <Chargeur texte="Calcul de la lecture…" />}
            {lecture === "trop-court" && <p className="m-0 text-sm text-doux">Pas assez d'historique pour une lecture fiable (il faut au moins {BOUGIES_MIN} bougies sur cet intervalle). Choisissez un intervalle plus court ou une profondeur plus longue.</p>}
            {lecture && lecture !== "trop-court" && (
              <>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  {(
                    [
                      ["Court terme", lecture.tendance.court],
                      ["Moyen terme", lecture.tendance.moyen],
                      ["Long terme", lecture.tendance.long],
                    ] as const
                  ).map(([l, t]) => (
                    <div key={l} className="rounded-xl border border-ligne px-2 py-1.5" title={l === "Court terme" ? "Prix et pente de la SMA 20" : l === "Moyen terme" ? "Prix et pente de la SMA 50" : "Prix et pente de la SMA 200"}>
                      <div className="text-doux">{l}</div>
                      <div className={`font-semibold ${couleurTendance(t)}`}>{t ?? "n/d"}</div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-doux">
                  <span>
                    RSI 14 : <b className="text-texte">{lecture.rsi != null ? lecture.rsi.toFixed(0) : "—"}</b>
                  </span>
                  <span>
                    Volatilité (ATR) : <b className="text-texte">{lecture.atrPct != null ? `${lecture.atrPct.toFixed(1).replace(".", ",")} %` : "—"}</b>
                  </span>
                  <span>
                    Volume récent : <b className="text-texte">{lecture.volumeRelatif != null ? `×${lecture.volumeRelatif.toFixed(1).replace(".", ",")}` : "—"}</b>
                  </span>
                  <span>
                    vs plus haut : <b className={classePct(lecture.plusHaut.distancePct)}>{lecture.plusHaut.distancePct.toFixed(1).replace(".", ",")} %</b>
                  </span>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input type="checkbox" checked={afficher} onChange={(e) => setAfficher(e.target.checked)} />
                  Tracer les supports (S) et résistances (R) sur le graphique
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <ListeNiveaux titre="Résistances" niveaux={lecture.resistances} prix={lecture.prix} classe="text-baisse" />
                  <ListeNiveaux titre="Supports" niveaux={lecture.supports} prix={lecture.prix} classe="text-hausse" />
                </div>

                <div>
                  <h3 className="m-0 mb-1.5 text-xs font-semibold uppercase tracking-wide text-doux">Signaux de retournement et de momentum</h3>
                  {lecture.signaux.length ? (
                    <ul className="m-0 list-none space-y-1.5 p-0">
                      {lecture.signaux.map((s) => (
                        <li key={s.titre} className="text-sm">
                          <span className={`font-semibold ${s.sens === "haussier" ? "text-hausse" : s.sens === "baissier" ? "text-baisse" : "text-texte"}`}>
                            {s.sens === "haussier" ? "▲ " : s.sens === "baissier" ? "▼ " : "● "}
                            {s.titre}
                          </span>{" "}
                          <span className="rounded-full border border-ligne px-1.5 text-[10px] text-doux">{s.fiabilite}</span>
                          <div className="text-xs text-doux">{s.detail}</div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="m-0 text-xs text-doux">Aucun signal notable pour l'instant.</p>
                  )}
                </div>

                <div>
                  <h3 className="m-0 mb-1.5 text-xs font-semibold uppercase tracking-wide text-doux">Scénarios d'étude</h3>
                  {lecture.scenarios.length ? (
                    <div className="space-y-2">
                      {lecture.scenarios.map((s) => (
                        <CarteScenario key={s.nom} s={s} trace={afficher && scenarioTrace === s.nom} surTracer={() => { setAfficher(true); setScenarioTrace(scenarioTrace === s.nom ? null : s.nom); }} />
                      ))}
                    </div>
                  ) : (
                    <p className="m-0 text-xs text-doux">Le prix est loin de tout niveau : aucun scénario net.</p>
                  )}
                  <p className="m-0 mt-2 text-[11px] leading-snug text-doux">Repères de lecture calculés à partir des sommets, creux et de la volatilité (ATR). Ils décrivent des situations de graphique, pas des ordres : un niveau peut céder, un signal peut échouer. Ce n'est ni un conseil en investissement, ni un ordre ou une recommandation d'achat ou de vente.</p>
                </div>

                <div className="border-t border-ligne pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-doux">Plusieurs intervalles à la fois</h3>
                    <button className="bouton !py-0.5 text-xs" disabled={multiEnCours} onClick={() => void comparer()}>
                      {multi ? "Actualiser" : "Comparer 1 h · 4 h · 1 j · 1 sem"}
                    </button>
                  </div>
                  {multiEnCours && <Chargeur className="mt-2" texte="Calcul sur chaque intervalle…" />}
                  {multiErreur && <p className="m-0 mt-2 text-xs text-baisse">{multiErreur}</p>}
                  {multi && !multiEnCours && (
                    <div className="mt-2 space-y-2">
                      <p className="m-0 text-sm font-medium">{multi.alignement.phrase}</p>
                      <table className="w-full border-collapse text-xs">
                        <thead>
                          <tr className="text-left text-doux">
                            <th className="py-1 font-normal">Interv.</th>
                            <th className="font-normal">Court</th>
                            <th className="font-normal">Moyen</th>
                            <th className="font-normal">Long</th>
                            <th className="text-right font-normal">RSI</th>
                          </tr>
                        </thead>
                        <tbody>
                          {multi.lectures.map((l) => (
                            <tr key={l.intervalle} className="border-t border-ligne">
                              <td className="py-1 font-semibold">{LIBELLE_INTERVALLE[l.intervalle]}</td>
                              {([l.tendance.court, l.tendance.moyen, l.tendance.long] as const).map((t, i) => (
                                <td key={i} className={couleurTendance(t)}>
                                  {t === "haussière" ? "▲" : t === "baissière" ? "▼" : t === "neutre" ? "●" : "—"}
                                </td>
                              ))}
                              <td className="text-right font-mono">{l.rsi != null ? l.rsi.toFixed(0) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div>
                        <div className="mb-1 text-xs text-doux" title="Niveaux désignés par au moins deux intervalles à moins de 0,8 % d'écart : ils ont plus de poids qu'un niveau isolé.">
                          Niveaux confluents
                        </div>
                        {multi.niveauxConfluents.length ? (
                          <ul className="m-0 list-none space-y-0.5 p-0 text-sm">
                            {multi.niveauxConfluents.slice(0, 6).map((n) => (
                              <li key={n.prix} className="flex items-baseline justify-between gap-2">
                                <span className={`font-mono ${n.type === "support" ? "text-hausse" : "text-baisse"}`}>{formaterPrix(n.prix)}</span>
                                <span className="text-xs text-doux">
                                  {n.type} · {n.intervalles.map((i) => LIBELLE_INTERVALLE[i]).join(" + ")}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-xs text-doux">Aucun niveau commun à plusieurs intervalles.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-ligne pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-doux">Interprétation par l'IA</h3>
                    {cle === false ? (
                      <button className="bouton !py-0.5 text-xs" onClick={surConfigurer}>
                        Configurer OpenRouter…
                      </button>
                    ) : (
                      <button className="bouton bouton-actif !py-0.5 text-xs" disabled={iaEnCours || cle === null} onClick={() => void interpreter(lecture)}>
                        {texteIa ? "Actualiser" : "Interpréter"}
                      </button>
                    )}
                  </div>
                  {iaEnCours && <Chargeur className="mt-2" texte="Analyse en cours…" />}
                  {iaErreur && <p className="m-0 mt-2 text-xs text-baisse">{iaErreur}</p>}
                  {texteIa && !iaEnCours && (
                    <ul className="m-0 mt-2 list-none space-y-1.5 p-0 text-xs leading-relaxed">
                      {texteIa.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => {
                        const puce = /^[-•*]\s+/.test(l);
                        return (
                          <li key={i} className={puce ? "flex gap-1.5" : "pt-1 text-[11px] leading-snug text-doux"}>
                            {puce && <span className="text-doux">•</span>}
                            <span>{puce ? l.replace(/^[-•*]\s+/, "") : l}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {!texteIa && !iaEnCours && !iaErreur && cle !== false && <p className="m-0 mt-1 text-xs text-doux">L'IA commente la lecture ci-dessus{multi ? " et la comparaison des intervalles" : ""}, avec les titres des actualités récentes de l'actif s'il y en a (elle n'a accès à aucune autre donnée ni à votre portefeuille).</p>}
                </div>
              </>
            )}
          </div>
        </aside>,
        document.body,
      )}
    </>
  );
}
