import { ScanSearch, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Chargeur } from "../composants";
import { fournisseur } from "../donnees";
import { LIBELLE_INTERVALLE, type Actif, type Intervalle } from "../donnees/types";
import { classePct, formaterPrix } from "../format";
import { symboleAffiche } from "../noms-affiches";
import { messageErreur } from "./canaux";
import type { ConfigNotifications } from "./config";
import { construireInviteTechnique, interroger } from "./ia";
import { SECRETS, secretExiste } from "./secrets";
import { BOUGIES_MIN, lireTechnique, type LectureTechnique, type Niveau, type Scenario } from "./technique";

interface Props {
  actif: Actif;
  intervalle: Intervalle;
  config: ConfigNotifications;
  surConfigurer: () => void;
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

function CarteScenario({ s }: { s: Scenario }) {
  return (
    <div className="rounded-xl border border-ligne p-3 text-sm">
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
    </div>
  );
}

/** Bouton « Analyse technique » de l'en-tête du graphique et son panneau : lecture calculée, et interprétation facultative par l'IA. */
export function AnalyseTechnique({ actif, intervalle, config, surConfigurer }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const [lecture, setLecture] = useState<LectureTechnique | null | "trop-court">(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [cle, setCle] = useState<boolean | null>(null);
  const [texteIa, setTexteIa] = useState<string | null>(null);
  const [iaEnCours, setIaEnCours] = useState(false);
  const [iaErreur, setIaErreur] = useState<string | null>(null);

  const id = `${actif.source}:${actif.symbole}:${intervalle}`;
  useEffect(() => {
    setTexteIa(null);
    setIaErreur(null);
  }, [id]);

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
      const { systeme, utilisateur } = construireInviteTechnique(`${symboleAffiche(actif)}${actif.nom && actif.nom !== actif.symbole ? ` (${actif.nom})` : ""}`, l);
      setTexteIa(await interroger(config.ia.modele, systeme, utilisateur, 1100));
    } catch (e) {
      setIaErreur(messageErreur(e));
    }
    setIaEnCours(false);
  };

  return (
    <>
      <button className={`puce !py-[2px] text-xs ${ouvert ? "!border-accent !text-accent" : ""}`} aria-pressed={ouvert} title="Tendance, niveaux, signaux de retournement et scénarios d'étude pour le graphique affiché" onClick={() => setOuvert(!ouvert)}>
        <ScanSearch size={12} /> Analyse technique
      </button>
      {ouvert && (
        <aside className="fixed bottom-6 right-6 top-24 z-40 flex w-[440px] max-w-[calc(100vw-3rem)] flex-col rounded-2xl border border-ligne bg-carte shadow-2xl" role="dialog" aria-label="Analyse technique">
          <div className="flex items-start justify-between gap-3 border-b border-ligne px-4 py-3">
            <div>
              <h2 className="m-0 text-sm font-semibold">Analyse technique · {symboleAffiche(actif)}</h2>
              <p className="m-0 text-xs text-doux">Sur le graphique affiché ({LIBELLE_INTERVALLE[intervalle]}). Changez d'intervalle pour une autre lecture.</p>
            </div>
            <button className="bouton-icone" aria-label="Fermer" onClick={() => setOuvert(false)}>
              <X size={16} />
            </button>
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
                        <CarteScenario key={s.nom} s={s} />
                      ))}
                    </div>
                  ) : (
                    <p className="m-0 text-xs text-doux">Le prix est loin de tout niveau : aucun scénario net.</p>
                  )}
                  <p className="m-0 mt-2 text-[11px] leading-snug text-doux">Repères de lecture calculés à partir des sommets, creux et de la volatilité (ATR). Ils décrivent des situations de graphique, pas des ordres : un niveau peut céder, un signal peut échouer. Ce n'est pas un conseil financier.</p>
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
                  {texteIa && !iaEnCours && <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{texteIa}</div>}
                  {!texteIa && !iaEnCours && !iaErreur && cle !== false && <p className="m-0 mt-1 text-xs text-doux">L'IA commente la lecture ci-dessus (elle n'a accès à aucune autre donnée ni à votre portefeuille).</p>}
                </div>
              </>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
