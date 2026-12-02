import { useEffect, useState, type ReactNode } from "react";
import { diffuser, manque, messageErreur, nomCanal, canauxAbonnes } from "./canaux";
import { CONFIG_PAR_DEFAUT, type CanalId, type ConfigNotifications, type Evenement } from "./config";
import { interroger } from "./ia";
import { chargerModeles, detailModele, filtrerModeles, modelesProches, type ModeleIA } from "./modeles-ia";
import { messageTest } from "./messages";
import type { EntreesRecap } from "./recap-donnees";
import { preparerRecap } from "./recap-envoi";
import { definirSecret, secretExiste, secretsDisponibles, SECRETS } from "./secrets";

export interface PropsNotifications {
  config: ConfigNotifications;
  surChangement: (c: ConfigNotifications) => void;
  lireEntrees: () => Omit<EntreesRecap, "depuisMs">;
}

type Resultat = { ok: boolean; texte: string } | null;

function Retour({ r }: { r: Resultat }) {
  return r ? <span className={`text-xs ${r.ok ? "text-hausse" : "text-baisse"}`}>{r.texte}</span> : null;
}

function Champ({ libelle, valeur, surChange, placeholder, type = "text", aide, className = "" }: { libelle: string; valeur: string | number; surChange: (v: string) => void; placeholder?: string; type?: string; aide?: ReactNode; className?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block text-xs text-doux">{libelle}</span>
      <input className="champ w-full" type={type} value={valeur} placeholder={placeholder} onChange={(e) => surChange(e.target.value)} spellCheck={false} autoComplete="off" />
      {aide && <span className="mt-1 block text-xs text-doux">{aide}</span>}
    </label>
  );
}

/** Choix exclusif sous forme de boutons. */
function Choix<T extends string>({ nom, valeur, options, surChoix, className = "" }: { nom: string; valeur: T; options: readonly (readonly [T, string])[]; surChoix: (v: T) => void; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${className}`} role="radiogroup" aria-label={nom}>
      {options.map(([v, l]) => (
        <button key={v} role="radio" aria-checked={valeur === v} className={`bouton ${valeur === v ? "bouton-actif" : ""}`} onClick={() => surChoix(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

/** Champ d'un secret : il s'enregistre dans le coffre du système et ne se relit jamais (on sait seulement s'il existe). */
function ChampSecret({ nom, libelle, aide, placeholder }: { nom: string; libelle: string; aide?: ReactNode; placeholder?: string }) {
  const [existe, setExiste] = useState<boolean | null>(null);
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  useEffect(() => {
    void secretExiste(nom).then(setExiste).catch(() => setExiste(false));
  }, [nom]);
  const enregistrer = async (valeur: string) => {
    try {
      await definirSecret(nom, valeur);
      setExiste(valeur !== "");
      setSaisie("");
      setErreur(null);
    } catch (e) {
      setErreur(messageErreur(e));
    }
  };
  return (
    <div className="text-sm">
      <span className="mb-1 block text-xs text-doux">
        {libelle} {existe && <span className="text-hausse">· enregistré dans le coffre du système</span>}
      </span>
      <div className="flex gap-2">
        <input className="champ min-w-0 flex-1" type="password" value={saisie} placeholder={existe ? "•••••••• (laisser vide pour conserver)" : (placeholder ?? "")} onChange={(e) => setSaisie(e.target.value)} autoComplete="new-password" spellCheck={false} />
        <button className="bouton" disabled={!saisie || !secretsDisponibles()} onClick={() => void enregistrer(saisie)}>
          Enregistrer
        </button>
        {existe && (
          <button className="bouton !border-baisse !text-baisse" onClick={() => void enregistrer("")}>
            Effacer
          </button>
        )}
      </div>
      {aide && <span className="mt-1 block text-xs text-doux">{aide}</span>}
      {erreur && <span className="mt-1 block text-xs text-baisse">{erreur}</span>}
    </div>
  );
}

// ---------------------------------------------------------------- canaux

/** Types de canaux proposés. Le SMS regroupe deux fournisseurs (Brevo, OVH) : on choisit le fournisseur dans la carte. */
type TypeCanal = "ntfy" | "mail" | "sms" | "telegram" | "discord" | "webhook";
const TYPES: { id: TypeCanal; nom: string; aide: string; ids: CanalId[] }[] = [
  { id: "ntfy", nom: "ntfy", aide: "Notification push gratuite sur téléphone, via ntfy.sh ou votre propre serveur.", ids: ["ntfy"] },
  { id: "mail", nom: "E-mail", aide: "Via votre serveur de messagerie (SMTP) : Gmail, OVH, Brevo, Synology MailPlus…", ids: ["mail"] },
  { id: "sms", nom: "SMS", aide: "Un SMS par alerte, via Brevo ou OVH (crédits SMS requis).", ids: ["smsBrevo", "smsOvh"] },
  { id: "telegram", nom: "Telegram", aide: "Message de votre propre bot Telegram.", ids: ["telegram"] },
  { id: "discord", nom: "Discord", aide: "Message dans un salon, par webhook.", ids: ["discord"] },
  { id: "webhook", nom: "Webhook", aide: "Slack, Mattermost, Rocket.Chat, n8n… : une adresse qui reçoit du JSON.", ids: ["webhook"] },
];

const EVENEMENTS: [Evenement, string][] = [
  ["alertes", "Alertes de prix et d'indicateurs"],
  ["niveaux", "Objectifs (TP) et stop loss"],
  ["recap", "Récap quotidien"],
];

/** Un canal est « présent » dans la liste s'il est actif ou déjà renseigné. */
const estPresent = (c: ConfigNotifications, type: TypeCanal) => TYPES.find((t) => t.id === type)!.ids.some((id) => c[id].actif || JSON.stringify(c[id]) !== JSON.stringify(CONFIG_PAR_DEFAUT[id]));

function CarteCanal({ canal, titre, aide, config, surChangement, surRetirer, entete, enfants }: { canal: CanalId; titre: string; aide: string; config: ConfigNotifications; surChangement: (c: ConfigNotifications) => void; surRetirer: () => void; entete?: ReactNode; enfants: ReactNode }) {
  const c = config[canal];
  const [test, setTest] = useState<Resultat>(null);
  const [enCours, setEnCours] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const maj = (patch: Partial<ConfigNotifications[CanalId]>) => surChangement({ ...config, [canal]: { ...c, ...patch } });
  const incomplet = manque(canal, config);

  const tester = async () => {
    setEnCours(true);
    setTest(null);
    const [r] = await diffuser(config, messageTest(nomCanal(canal)), [canal]);
    setTest(r.ok ? { ok: true, texte: "Message envoyé : vérifiez sa réception." } : { ok: false, texte: r.erreur ?? "Échec" });
    setEnCours(false);
  };

  return (
    <div className={`rounded-xl border border-ligne p-4 ${c.actif ? "" : "opacity-80"}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-semibold">{titre}</div>
          <div className="text-xs text-doux">{aide}</div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input type="checkbox" checked={c.actif} onChange={(e) => maj({ actif: e.target.checked })} />
            {c.actif ? "Actif" : "En pause"}
          </label>
          {confirmer ? (
            <span className="flex items-center gap-2">
              Retirer ce canal ?
              <button className="bouton !border-baisse !py-0.5 !text-baisse" onClick={surRetirer}>
                Retirer
              </button>
              <button className="bouton !py-0.5" onClick={() => setConfirmer(false)}>
                Annuler
              </button>
            </span>
          ) : (
            <button className="bouton !py-0.5 text-xs" onClick={() => setConfirmer(true)}>
              Retirer
            </button>
          )}
        </div>
      </div>
      <div className="mt-3 space-y-3 border-t border-ligne pt-3">
        {entete}
        {enfants}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <span className="text-xs text-doux">Reçoit :</span>
          {EVENEMENTS.map(([ev, libelle]) => (
            <label key={ev} className="flex cursor-pointer items-center gap-2 text-xs">
              <input type="checkbox" checked={c[ev]} onChange={(e) => maj({ [ev]: e.target.checked })} />
              {libelle}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="bouton" disabled={enCours || incomplet !== null} onClick={() => void tester()}>
            {enCours ? "Envoi…" : "Envoyer un test"}
          </button>
          {incomplet && <span className="text-xs text-doux">À renseigner : {incomplet}.</span>}
          <Retour r={test} />
        </div>
      </div>
    </div>
  );
}

/** Réglages › canaux de notification à distance : on ajoute les types voulus, chacun avec sa carte. */
export function SectionCanaux({ config, surChangement }: PropsNotifications) {
  const maj = <K extends keyof ConfigNotifications>(cle: K, patch: Partial<ConfigNotifications[K]>) => surChangement({ ...config, [cle]: { ...config[cle], ...patch } });
  const [presents, setPresents] = useState<TypeCanal[]>(() => TYPES.map((t) => t.id).filter((t) => estPresent(config, t)));
  const dansApp = secretsDisponibles();

  const ajouter = (type: TypeCanal) => {
    const t = TYPES.find((x) => x.id === type)!;
    setPresents((p) => [...p, type]);
    surChangement({ ...config, [t.ids[0]]: { ...config[t.ids[0]], actif: true } });
  };
  const retirer = (type: TypeCanal) => {
    const t = TYPES.find((x) => x.id === type)!;
    const prochain = { ...config };
    for (const id of t.ids) (prochain as Record<string, unknown>)[id] = structuredClone(CONFIG_PAR_DEFAUT[id]);
    surChangement(prochain);
    setPresents((p) => p.filter((x) => x !== type));
  };

  // Fournisseur de SMS : celui qui est actif, sinon celui qui est déjà renseigné.
  const fournisseurSms: "smsBrevo" | "smsOvh" = config.smsOvh.actif ? "smsOvh" : config.smsBrevo.actif ? "smsBrevo" : config.smsOvh.cleApplication || config.smsOvh.service ? "smsOvh" : "smsBrevo";
  const changerFournisseurSms = (v: "smsBrevo" | "smsOvh") => {
    if (v === fournisseurSms) return;
    const { actif, alertes, niveaux, recap } = config[fournisseurSms];
    surChangement({ ...config, [fournisseurSms]: { ...config[fournisseurSms], actif: false }, [v]: { ...config[v], actif, alertes, niveaux, recap } });
  };

  const disponibles = TYPES.filter((t) => !presents.includes(t.id));
  const carte = (type: TypeCanal) => {
    const t = TYPES.find((x) => x.id === type)!;
    const commun = { titre: t.nom, aide: t.aide, config, surChangement, surRetirer: () => retirer(type) };
    switch (type) {
      case "ntfy":
        return (
          <CarteCanal key={type} canal="ntfy" {...commun}
            enfants={
              <>
                <div className="grid gap-3 md:grid-cols-2">
                  <Champ libelle="Serveur" valeur={config.ntfy.serveur} surChange={(v) => maj("ntfy", { serveur: v })} placeholder="https://ntfy.sh" />
                  <Champ libelle="Sujet (topic)" valeur={config.ntfy.sujet} surChange={(v) => maj("ntfy", { sujet: v })} placeholder="hune-alertes-xxxxxx" aide="Choisissez un nom difficile à deviner : sur ntfy.sh, qui connaît le sujet peut le lire." />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-doux">Accès au serveur</span>
                  <Choix
                    nom="Accès au serveur ntfy"
                    valeur={config.ntfy.auth}
                    options={[["aucune", "Aucun (serveur ouvert)"], ["jeton", "Jeton d'accès"], ["basique", "Identifiant et mot de passe"]] as const}
                    surChoix={(v) => maj("ntfy", { auth: v })}
                  />
                </div>
                {config.ntfy.auth === "jeton" && <ChampSecret nom={SECRETS.ntfy} libelle="Jeton d'accès ntfy" placeholder="tk_…" />}
                {config.ntfy.auth === "basique" && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <Champ libelle="Identifiant" valeur={config.ntfy.utilisateur} surChange={(v) => maj("ntfy", { utilisateur: v })} />
                    <ChampSecret nom={SECRETS.ntfyMotDePasse} libelle="Mot de passe" />
                  </div>
                )}
                <p className="m-0 text-xs text-doux">Installez l'application ntfy sur votre téléphone et abonnez-vous au même sujet (avec le même identifiant si le serveur en demande un).</p>
              </>
            }
          />
        );
      case "mail":
        return (
          <CarteCanal key={type} canal="mail" {...commun}
            enfants={
              <>
                <div className="grid gap-3 md:grid-cols-3">
                  <Champ className="md:col-span-2" libelle="Serveur SMTP" valeur={config.mail.serveur} surChange={(v) => maj("mail", { serveur: v })} placeholder="smtp.exemple.fr" />
                  <Champ libelle="Port" type="number" valeur={config.mail.port} surChange={(v) => maj("mail", { port: Number(v) || 0 })} />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-doux">Sécurité de la connexion</span>
                  <div className="flex flex-wrap items-center gap-2 text-sm" role="radiogroup" aria-label="Sécurité">
                    {([["starttls", "STARTTLS (587)", 587], ["ssl", "SSL/TLS (465)", 465], ["aucune", "Aucune (réseau local)", 25]] as const).map(([v, l, port]) => (
                      <button key={v} role="radio" aria-checked={config.mail.securite === v} className={`bouton ${config.mail.securite === v ? "bouton-actif" : ""}`} onClick={() => maj("mail", { securite: v, port })}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Champ libelle="Identifiant (souvent l'adresse)" valeur={config.mail.utilisateur} surChange={(v) => maj("mail", { utilisateur: v })} placeholder="laisser vide si le serveur n'exige rien" />
                  <ChampSecret nom={SECRETS.smtp} libelle="Mot de passe" />
                  <Champ libelle="Expéditeur" valeur={config.mail.expediteur} surChange={(v) => maj("mail", { expediteur: v })} placeholder="Hune <hune@exemple.fr>" />
                  <Champ libelle="Destinataire(s)" valeur={config.mail.destinataires} surChange={(v) => maj("mail", { destinataires: v })} placeholder="moi@exemple.fr, autre@exemple.fr" />
                </div>
              </>
            }
          />
        );
      case "sms":
        return (
          <CarteCanal key={type} canal={fournisseurSms} {...commun}
            entete={
              <div>
                <span className="mb-1 block text-xs text-doux">Fournisseur</span>
                <Choix nom="Fournisseur de SMS" valeur={fournisseurSms} options={[["smsBrevo", "Brevo"], ["smsOvh", "OVHcloud"]] as const} surChoix={changerFournisseurSms} />
              </div>
            }
            enfants={
              fournisseurSms === "smsBrevo" ? (
                <div className="grid gap-3 md:grid-cols-2">
                  <ChampSecret nom={SECRETS.brevo} libelle="Clé d'API Brevo" placeholder="xkeysib-…" aide="Brevo › Paramètres › Clés API. Achetez des crédits SMS dans votre compte." />
                  <Champ libelle="Nom d'expéditeur (11 caractères max.)" valeur={config.smsBrevo.expediteur} surChange={(v) => maj("smsBrevo", { expediteur: v })} placeholder="Hune" />
                  <Champ className="md:col-span-2" libelle="Numéro(s) de téléphone" valeur={config.smsBrevo.destinataires} surChange={(v) => maj("smsBrevo", { destinataires: v })} placeholder="06 12 34 56 78 ou +33612345678" aide="Un SMS par alerte et par numéro, 160 caractères sans accents. Chaque envoi consomme un crédit. Les SMS ne reçoivent pas le récap par défaut." />
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <span className="mb-1 block text-xs text-doux">Région</span>
                    <Choix nom="Région OVH" valeur={config.smsOvh.region} options={[["eu", "OVHcloud Europe"], ["ca", "OVHcloud Canada"]] as const} surChoix={(v) => maj("smsOvh", { region: v })} />
                  </div>
                  <Champ libelle="Clé d'application (Application Key)" valeur={config.smsOvh.cleApplication} surChange={(v) => maj("smsOvh", { cleApplication: v })} />
                  <ChampSecret nom={SECRETS.ovhSecret} libelle="Secret d'application (Application Secret)" />
                  <ChampSecret nom={SECRETS.ovhConsumer} libelle="Consumer key" aide="Créée sur api.ovh.com/createToken avec le droit POST /sms/*/jobs." />
                  <Champ libelle="Compte SMS" valeur={config.smsOvh.service} surChange={(v) => maj("smsOvh", { service: v })} placeholder="sms-ab123456-1" />
                  <Champ libelle="Expéditeur (facultatif)" valeur={config.smsOvh.expediteur} surChange={(v) => maj("smsOvh", { expediteur: v })} placeholder="un expéditeur validé chez OVH" />
                  <Champ libelle="Numéro(s) de téléphone" valeur={config.smsOvh.destinataires} surChange={(v) => maj("smsOvh", { destinataires: v })} placeholder="06 12 34 56 78 ou +33612345678" />
                </div>
              )
            }
          />
        );
      case "telegram":
        return (
          <CarteCanal key={type} canal="telegram" {...commun}
            enfants={
              <div className="grid gap-3 md:grid-cols-2">
                <ChampSecret nom={SECRETS.telegram} libelle="Jeton du bot" placeholder="123456:ABC…" aide="Créez un bot avec @BotFather, puis envoyez-lui un message." />
                <Champ libelle="Identifiant de conversation (chat id)" valeur={config.telegram.chatId} surChange={(v) => maj("telegram", { chatId: v })} placeholder="123456789" aide="Visible avec @userinfobot, ou dans la réponse de getUpdates." />
              </div>
            }
          />
        );
      case "discord":
        return <CarteCanal key={type} canal="discord" {...commun} enfants={<ChampSecret nom={SECRETS.discord} libelle="Adresse du webhook" placeholder="https://discord.com/api/webhooks/…" aide="Salon › Modifier › Intégrations › Webhooks. Cette adresse donne le droit d'écrire dans le salon : gardez-la privée." />} />;
      case "webhook":
        return (
          <CarteCanal key={type} canal="webhook" {...commun}
            enfants={
              <>
                <ChampSecret nom={SECRETS.webhook} libelle="Adresse du webhook" placeholder="https://…" />
                <div>
                  <span className="mb-1 block text-xs text-doux">Format du message</span>
                  <Choix nom="Format" valeur={config.webhook.format} options={[["texte", "Slack / Mattermost : {\"text\": …}"], ["json", "JSON : {evenement, titre, message}"]] as const} surChoix={(v) => maj("webhook", { format: v })} />
                </div>
              </>
            }
          />
        );
    }
  };

  return (
    <section className="rounded-2xl border border-ligne bg-carte p-5">
      <h3 className="m-0 mb-1 text-base font-semibold">Notifications à distance</h3>
      <p className="m-0 mb-4 text-xs text-doux">
        Recevez vos alertes, objectifs (TP) et stop loss sur votre téléphone quand vous n'êtes pas devant l'ordinateur. Hune doit rester lancé (il vit dans la zone de notification) et l'ordinateur allumé. Cette configuration reste sur ce PC : elle n'est ni exportée, ni synchronisée. Mots de passe, jetons et clés sont rangés dans le coffre du système (Gestionnaire d'identifiants de Windows, Trousseau sur Mac), jamais dans les fichiers de Hune.
      </p>
      {!dansApp && <p className="mb-3 text-xs text-alerte">Les envois et le coffre de secrets ne fonctionnent que dans l'application installée.</p>}
      <div className="space-y-3">
        {presents.map(carte)}
        {!presents.length && <p className="m-0 rounded-xl border border-dashed border-ligne p-4 text-sm text-doux">Aucun canal configuré. Ajoutez-en un ci-dessous : le plus simple est ntfy (gratuit, sans compte).</p>}
      </div>
      {disponibles.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-doux">Ajouter un canal :</span>
          {disponibles.map((t) => (
            <button key={t.id} className="bouton" title={t.aide} onClick={() => ajouter(t.id)}>
              + {t.nom}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- récap

function useCleIA(dependance: unknown) {
  const [cle, setCle] = useState<boolean | null>(null);
  useEffect(() => {
    void secretExiste(SECRETS.openrouter).then(setCle).catch(() => setCle(false));
  }, [dependance]);
  return cle;
}

export function SectionRecap({ config, surChangement, lireEntrees }: PropsNotifications) {
  const maj = <K extends keyof ConfigNotifications>(cle: K, patch: Partial<ConfigNotifications[K]>) => surChangement({ ...config, [cle]: { ...config[cle], ...patch } });
  const [test, setTest] = useState<Resultat>(null);
  const [enCours, setEnCours] = useState(false);
  const iaCle = useCleIA(null);

  const envoyer = async () => {
    setEnCours(true);
    setTest(null);
    try {
      const canaux = canauxAbonnes(config, "recap");
      if (!canaux.length) throw new Error("Aucun canal actif n'est abonné au récap quotidien.");
      const message = await preparerRecap(config, { ...lireEntrees(), depuisMs: 0 }, "matin");
      const res = await diffuser(config, message, canaux);
      const echecs = res.filter((r) => !r.ok);
      setTest({ ok: !echecs.length, texte: echecs.length ? echecs.map((e) => `${nomCanal(e.canal)} : ${e.erreur}`).join(" · ") : `Récap envoyé sur ${canaux.map(nomCanal).join(", ")}.` });
    } catch (e) {
      setTest({ ok: false, texte: messageErreur(e) });
    }
    setEnCours(false);
  };

  return (
    <section className="rounded-2xl border border-ligne bg-carte p-5">
      <h3 className="m-0 mb-1 text-base font-semibold">Récap quotidien</h3>
      <p className="m-0 mb-3 text-xs text-doux">Valeur du portefeuille, gains, plus fortes hausses et baisses de votre liste, alertes déclenchées depuis le dernier récap, objectifs et stops proches. Envoyé sur les canaux abonnés au récap. Si l'ordinateur était éteint à l'heure prévue, il part au réveil (dans les 3 heures).</p>
      <div className="space-y-2">
        {([["matin", "Récap du matin"], ["soir", "Récap du soir"]] as const).map(([k, l]) => (
          <div key={k} className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex w-40 cursor-pointer items-center gap-2">
              <input type="checkbox" checked={config.recap[k].actif} onChange={(e) => maj("recap", { [k]: { ...config.recap[k], actif: e.target.checked } })} />
              {l}
            </label>
            <input type="time" className="champ" value={config.recap[k].heure} disabled={!config.recap[k].actif} onChange={(e) => e.target.value && maj("recap", { [k]: { ...config.recap[k], heure: e.target.value } })} />
            <span className="text-xs text-doux">{k === "matin" ? "crypto de la nuit, clôtures de la veille" : "bourses européennes clôturées, Wall Street en cours"}</span>
          </div>
        ))}
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={config.recap.commentaireIa} disabled={!iaCle} onChange={(e) => maj("recap", { commentaireIa: e.target.checked })} />
        <span>
          Ajouter un court commentaire de l'IA
          <span className="block text-xs text-doux">{iaCle ? "Utilise la clé OpenRouter configurée dans la section Intelligence artificielle." : "Nécessite une clé OpenRouter (section Intelligence artificielle)."}</span>
        </span>
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button className="bouton" disabled={enCours} onClick={() => void envoyer()}>
          {enCours ? "Préparation…" : "Envoyer un récap maintenant"}
        </button>
        <Retour r={test} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- IA

/** Champ du modèle avec le catalogue d'OpenRouter : recherche par nom ou identifiant, filtre « gratuits », un clic pour choisir. */
function ChoixModele({ valeur, surChoix }: { valeur: string; surChoix: (id: string) => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [liste, setListe] = useState<ModeleIA[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [gratuits, setGratuits] = useState(false);

  const charger = (forcer = false) => {
    setErreur(null);
    if (forcer) setListe(null);
    chargerModeles(forcer).then(setListe).catch((e) => setErreur(messageErreur(e)));
  };
  useEffect(() => {
    if (ouvert && !liste && !erreur) charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);

  const trouves = liste ? filtrerModeles(liste, recherche, gratuits) : [];
  const connu = liste?.find((m) => m.id === valeur.trim());
  return (
    <div className="block text-sm md:col-span-2">
      <span className="mb-1 block text-xs text-doux">Modèle</span>
      <div className="flex gap-2">
        <input className="champ min-w-0 flex-1" value={valeur} onChange={(e) => surChoix(e.target.value)} spellCheck={false} />
        <button className={`bouton ${ouvert ? "bouton-actif" : ""}`} aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}>
          Parcourir…
        </button>
      </div>
      {connu && <span className="mt-1 block text-xs text-hausse">{connu.nom} · {detailModele(connu)}</span>}
      {!connu && !ouvert && <span className="mt-1 block text-xs text-doux">« openrouter/auto » choisit un modèle selon la question. « Parcourir » liste tous les modèles disponibles.</span>}
      {ouvert && (
        <div className="mt-2 rounded-xl border border-ligne">
          <div className="flex flex-wrap items-center gap-3 border-b border-ligne p-2">
            <input autoFocus className="champ min-w-0 flex-1" placeholder="Rechercher : claude, gemini, glm, llama, flash…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
            <label className="flex cursor-pointer items-center gap-1.5 text-xs">
              <input type="checkbox" checked={gratuits} onChange={(e) => setGratuits(e.target.checked)} />
              Gratuits seulement
            </label>
            <button className="bouton !py-0.5 text-xs" onClick={() => charger(true)}>
              Actualiser
            </button>
          </div>
          <div className="max-h-72 overflow-auto">
            {!liste && !erreur && <div className="p-3 text-xs text-doux">Chargement du catalogue…</div>}
            {erreur && <div className="p-3 text-xs text-baisse">Catalogue indisponible : {erreur}</div>}
            {liste && !trouves.length && <div className="p-3 text-xs text-doux">Aucun modèle ne correspond.</div>}
            {trouves.slice(0, 100).map((m) => (
              <button
                key={m.id}
                className={`block w-full border-0 border-b border-ligne bg-transparent px-3 py-1.5 text-left last:border-b-0 hover:bg-fond ${m.id === valeur.trim() ? "!bg-accent-doux" : ""}`}
                onClick={() => {
                  surChoix(m.id);
                  setOuvert(false);
                }}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold">{m.nom}</span>
                  {m.gratuit && <span className="shrink-0 rounded-full border border-hausse/50 px-1.5 text-[10px] text-hausse">gratuit</span>}
                </span>
                <span className="block truncate font-mono text-[11px] text-doux">{m.id}</span>
                <span className="block text-[11px] text-doux">{detailModele(m)}</span>
              </button>
            ))}
            {liste && trouves.length > 100 && <div className="p-2 text-center text-xs text-doux">{trouves.length - 100} autres : précisez la recherche.</div>}
          </div>
          {liste && <div className="border-t border-ligne px-3 py-1 text-[11px] text-doux">{liste.length} modèles de texte · prix par million de jetons · catalogue public d'OpenRouter</div>}
        </div>
      )}
    </div>
  );
}

export function SectionIA({ config, surChangement }: PropsNotifications) {
  const maj = <K extends keyof ConfigNotifications>(cle: K, patch: Partial<ConfigNotifications[K]>) => surChangement({ ...config, [cle]: { ...config[cle], ...patch } });
  const [test, setTest] = useState<Resultat>(null);
  const [enCours, setEnCours] = useState(false);
  const iaCle = useCleIA(test);

  const tester = async () => {
    setEnCours(true);
    setTest(null);
    try {
      // Un identifiant inconnu d'OpenRouter est la cause la plus courante d'un échec : on le vérifie d'abord, avec des suggestions.
      const catalogue = await chargerModeles().catch(() => null);
      const id = config.ia.modele.trim();
      if (catalogue && id !== "openrouter/auto" && !catalogue.some((m) => m.id === id)) {
        const proches = modelesProches(catalogue, id);
        throw new Error(`Le modèle « ${id} » n'existe pas sur OpenRouter.${proches.length ? ` Vouliez-vous dire : ${proches.map((m) => m.id).join(", ")} ?` : " Utilisez « Parcourir… » pour choisir dans le catalogue."}`);
      }
      const r = await interroger(config.ia.modele, "Tu réponds en une courte phrase.", "Dis simplement « Hune est prêt. »", 80);
      setTest({ ok: true, texte: `Réponse du modèle : ${r}` });
    } catch (e) {
      setTest({ ok: false, texte: messageErreur(e) });
    }
    setEnCours(false);
  };

  return (
    <section className="rounded-2xl border border-ligne bg-carte p-5">
      <h3 className="m-0 mb-1 text-base font-semibold">OpenRouter : clé et modèle</h3>
      <p className="m-0 mb-3 text-xs text-doux">
        Active le bouton « Analyser le marché » de l'onglet Marché, l'interprétation de l'analyse technique et le commentaire du récap. Une seule clé OpenRouter (openrouter.ai) donne accès à des centaines de modèles, dont des modèles gratuits ; vous payez à l'usage. Les cours de votre liste de suivi sont envoyés au modèle choisi. Analyse indicative : ce n'est pas un conseil financier.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <ChampSecret nom={SECRETS.openrouter} libelle="Clé d'API OpenRouter" placeholder="sk-or-v1-…" />
        <ChoixModele valeur={config.ia.modele} surChoix={(id) => maj("ia", { modele: id })} />
      </div>
      <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={config.ia.inclurePortefeuille} onChange={(e) => maj("ia", { inclurePortefeuille: e.target.checked })} />
        <span>
          Inclure mon portefeuille dans l'analyse
          <span className="block text-xs text-doux">Envoie au modèle la répartition et la performance de vos lignes en pourcentages, avec leurs prix unitaires (cours, prix de revient, objectif, stop), jamais les montants ni les quantités. Les titres d'actualités de quelques actifs sont toujours joints (données publiques). Désactivé par défaut.</span>
        </span>
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button className="bouton" disabled={enCours || !iaCle} onClick={() => void tester()}>
          {enCours ? "Test…" : "Tester la clé et le modèle"}
        </button>
        <Retour r={test} />
      </div>
    </section>
  );
}
