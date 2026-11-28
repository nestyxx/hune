import { useSyncExternalStore } from "react";
import type { Actif } from "./donnees/types";
import { baseCrypto } from "./icones";

/**
 * Liens externes d'un actif. Rien n'est téléchargé : Hune n'ouvre le lien dans le navigateur qu'au clic,
 * et seul le symbole de l'actif figure dans l'adresse.
 */
export interface LienExterne {
  /** Libellé du bouton. */
  libelle: string;
  /** Infobulle : où le lien mène. */
  aide: string;
  url: string;
}

/** Page CoinMarketCap de quelques dizaines de jetons courants (chaque adresse a été vérifiée) ; les autres passent par la recherche CoinGecko. */
const CMC: Record<string, string> = {
  BTC: "bitcoin", ETH: "ethereum", BNB: "bnb", SOL: "solana", XRP: "xrp", ADA: "cardano", DOGE: "dogecoin", TRX: "tron", LINK: "chainlink", DOT: "polkadot-new",
  AVAX: "avalanche", LTC: "litecoin", BCH: "bitcoin-cash", XLM: "stellar", ATOM: "cosmos", UNI: "uniswap", NEAR: "near-protocol", ICP: "internet-computer",
  SHIB: "shiba-inu", PEPE: "pepe", AAVE: "aave", CRV: "curve-dao-token", ETC: "ethereum-classic", GRT: "the-graph", RENDER: "render", RNDR: "render",
  SAND: "the-sandbox", SUI: "sui", VET: "vechain", MINA: "mina", NEXO: "nexo", OSMO: "osmosis", POL: "polygon-ecosystem-token", MATIC: "polygon-ecosystem-token",
  FET: "artificial-superintelligence-alliance", ASI: "artificial-superintelligence-alliance", DYDX: "dydx-chain", EDU: "edu-coin", EGLD: "multiversx-egld",
  ENS: "ethereum-name-service", ETHFI: "ether-fi-ethfi", STRK: "starknet-token", TRB: "tellor", HBAR: "hedera", CRO: "cronos", APT: "aptos", ARB: "arbitrum",
  INJ: "injective", MKR: "maker", ALGO: "algorand", FIL: "filecoin", XMR: "monero", EOS: "eos", XTZ: "tezos", THETA: "theta-network", AXS: "axie-infinity",
  MANA: "decentraland", GALA: "gala", IMX: "immutable-x", LDO: "lido-dao", FTM: "fantom", PYTH: "pyth-network", JUP: "jupiter-ag", BONK: "bonk",
  WIF: "dogwifhat", FLOKI: "floki", COMP: "compound", AR: "arweave", HNT: "helium",
};

// ---------------------------------------------------------------- sources au choix

/** Sources proposées (Réglages › Général › Sources d'information). Toutes en français, ou avec une interface en français. */
export interface Source {
  id: string;
  nom: string;
}
export const ACTUS_TITRE: Source[] = [
  { id: "yahoo-fr", nom: "Yahoo Finance (français)" },
  { id: "boursorama", nom: "Boursorama" },
  { id: "google", nom: "Google Actualités (français)" },
  { id: "yahoo-en", nom: "Yahoo Finance (anglais)" },
];
export const ACTUS_CRYPTO: Source[] = [
  { id: "yahoo-fr", nom: "Yahoo Finance (français)" },
  { id: "cryptoast", nom: "Cryptoast" },
  { id: "journalducoin", nom: "Journal du Coin" },
  { id: "google", nom: "Google Actualités (français)" },
  { id: "yahoo-en", nom: "Yahoo Finance (anglais)" },
];
export const FICHE_TITRE: Source[] = [
  { id: "yahoo-fr", nom: "Yahoo Finance (français)" },
  { id: "boursorama", nom: "Boursorama (recherche)" },
  { id: "yahoo-en", nom: "Yahoo Finance (anglais)" },
];
export const FICHE_CRYPTO: Source[] = [
  { id: "cmc", nom: "CoinMarketCap (français)" },
  { id: "tradingview", nom: "TradingView (français)" },
  { id: "binance", nom: "Binance (français)" },
  { id: "yahoo-fr", nom: "Yahoo Finance (français)" },
  { id: "coingecko", nom: "CoinGecko" },
];

export interface PreferencesLiens {
  actusTitre: string;
  actusCrypto: string;
  ficheTitre: string;
  ficheCrypto: string;
}
export const LIENS_PAR_DEFAUT: PreferencesLiens = { actusTitre: "yahoo-fr", actusCrypto: "yahoo-fr", ficheTitre: "yahoo-fr", ficheCrypto: "cmc" };

const CLE_LIENS = "hune.sourcesLiens";
const abonnesLiens = new Set<() => void>();
let cacheBrut: string | null | undefined; // undefined : pas encore lu
let cacheValeur: PreferencesLiens = LIENS_PAR_DEFAUT;

/** Préférences enregistrées (propres à cet appareil) ; un identifiant inconnu retombe sur la valeur par défaut. */
export function lirePreferencesLiens(): PreferencesLiens {
  const brut = localStorage.getItem(CLE_LIENS);
  if (brut === cacheBrut) return cacheValeur; // même objet tant que le stockage ne change pas (exigé par useSyncExternalStore)
  let lu: Partial<PreferencesLiens> = {};
  try {
    lu = JSON.parse(brut ?? "{}") ?? {};
  } catch {
    lu = {};
  }
  const choisir = (cle: keyof PreferencesLiens, options: Source[]) => (options.some((o) => o.id === lu[cle]) ? (lu[cle] as string) : LIENS_PAR_DEFAUT[cle]);
  cacheBrut = brut;
  cacheValeur = { actusTitre: choisir("actusTitre", ACTUS_TITRE), actusCrypto: choisir("actusCrypto", ACTUS_CRYPTO), ficheTitre: choisir("ficheTitre", FICHE_TITRE), ficheCrypto: choisir("ficheCrypto", FICHE_CRYPTO) };
  return cacheValeur;
}
export function definirPreferencesLiens(p: PreferencesLiens) {
  localStorage.setItem(CLE_LIENS, JSON.stringify(p));
  abonnesLiens.forEach((f) => f());
}
export function usePreferencesLiens(): PreferencesLiens {
  return useSyncExternalStore(
    (f) => {
      abonnesLiens.add(f);
      return () => abonnesLiens.delete(f);
    },
    lirePreferencesLiens,
  );
}

// ---------------------------------------------------------------- adresses

const e = encodeURIComponent;

function urlActus(id: string, actif: Pick<Actif, "symbole" | "nom">, base: string | null): { nom: string; url: string } {
  if (base) {
    switch (id) {
      case "cryptoast":
        return { nom: "Cryptoast", url: `https://cryptoast.fr/?s=${e(base)}` };
      case "journalducoin":
        return { nom: "Journal du Coin", url: `https://journalducoin.com/?s=${e(base)}` };
      case "google":
        return { nom: "Google Actualités", url: `https://news.google.com/search?q=${e(`${base} crypto`)}&hl=fr&gl=FR&ceid=FR:fr` };
      case "yahoo-en":
        return { nom: "Yahoo Finance", url: `https://finance.yahoo.com/quote/${e(base)}-USD/news/` };
      default:
        return { nom: "Yahoo Finance", url: `https://fr.finance.yahoo.com/quote/${e(base)}-USD/news/` };
    }
  }
  const nom = actif.nom?.trim() || actif.symbole;
  switch (id) {
    case "boursorama":
      return { nom: "Boursorama", url: `https://www.boursorama.com/recherche/?query=${e(nom)}` };
    case "google":
      return { nom: "Google Actualités", url: `https://news.google.com/search?q=${e(`${nom} bourse`)}&hl=fr&gl=FR&ceid=FR:fr` };
    case "yahoo-en":
      return { nom: "Yahoo Finance", url: `https://finance.yahoo.com/quote/${e(actif.symbole)}/news/` };
    default:
      return { nom: "Yahoo Finance", url: `https://fr.finance.yahoo.com/quote/${e(actif.symbole)}/news/` };
  }
}

function urlFiche(id: string, actif: Pick<Actif, "symbole" | "nom">, base: string | null): { nom: string; url: string; libelle: string } {
  if (base) {
    const slug = CMC[base];
    switch (id) {
      case "tradingview":
        return { nom: "TradingView", libelle: "TradingView", url: `https://fr.tradingview.com/symbols/${e(base)}USDT/?exchange=BINANCE` };
      case "binance":
        return { nom: "Binance", libelle: "Binance", url: `https://www.binance.com/fr/trade/${e(base)}_USDT` };
      case "yahoo-fr":
        return { nom: "Yahoo Finance", libelle: "Fiche", url: `https://fr.finance.yahoo.com/quote/${e(base)}-USD/` };
      case "coingecko":
        return { nom: "CoinGecko", libelle: "CoinGecko", url: `https://www.coingecko.com/fr/search?query=${e(base)}` };
      default:
        // CoinMarketCap n'a pas de recherche par adresse : pour un jeton hors de la liste connue, on passe par la recherche CoinGecko.
        return slug ? { nom: "CoinMarketCap", libelle: "CoinMarketCap", url: `https://coinmarketcap.com/fr/currencies/${slug}/` } : { nom: "CoinGecko", libelle: "Fiche du jeton", url: `https://www.coingecko.com/fr/search?query=${e(base)}` };
    }
  }
  const nom = actif.nom?.trim() || actif.symbole;
  switch (id) {
    case "boursorama":
      return { nom: "Boursorama", libelle: "Boursorama", url: `https://www.boursorama.com/recherche/?query=${e(nom)}` };
    case "yahoo-en":
      return { nom: "Yahoo Finance", libelle: "Fiche", url: `https://finance.yahoo.com/quote/${e(actif.symbole)}/` };
    default:
      return { nom: "Yahoo Finance", libelle: "Fiche", url: `https://fr.finance.yahoo.com/quote/${e(actif.symbole)}/` };
  }
}

/** Liens « actualités » et « fiche » d'un actif, selon les sources choisies dans Réglages (par défaut : Yahoo Finance en français, CoinMarketCap pour les cryptos). */
export function liensExternes(actif: Pick<Actif, "source" | "symbole" | "nom">, prefs: PreferencesLiens = LIENS_PAR_DEFAUT): LienExterne[] {
  const base = baseCrypto(actif);
  const a = urlActus(base ? prefs.actusCrypto : prefs.actusTitre, actif, base);
  const f = urlFiche(base ? prefs.ficheCrypto : prefs.ficheTitre, actif, base);
  const sujet = base ?? actif.symbole;
  return [
    { libelle: "Actualités", aide: `Actualités de ${sujet} sur ${a.nom} (s'ouvre dans votre navigateur)`, url: a.url },
    { libelle: f.libelle, aide: `Fiche de ${sujet} sur ${f.nom} (s'ouvre dans votre navigateur)`, url: f.url },
  ];
}
