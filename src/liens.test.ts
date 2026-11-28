import { describe, expect, it, vi } from "vitest";
import { LIENS_PAR_DEFAUT, liensExternes, lirePreferencesLiens, definirPreferencesLiens } from "./liens";

describe("liensExternes", () => {
  it("action Yahoo : par défaut actualités et fiche Yahoo Finance en français, symbole encodé", () => {
    const l = liensExternes({ source: "yahoo", symbole: "MC.PA", nom: "LVMH" });
    expect(l.map((x) => x.url)).toEqual(["https://fr.finance.yahoo.com/quote/MC.PA/news/", "https://fr.finance.yahoo.com/quote/MC.PA/"]);
  });

  it("crypto Binance connue : actualités Yahoo (BASE-USD) en français et fiche CoinMarketCap en français", () => {
    const l = liensExternes({ source: "binance", symbole: "FETUSDC", nom: "FET/USDC" });
    expect(l[0].url).toBe("https://fr.finance.yahoo.com/quote/FET-USD/news/");
    expect(l[1]).toMatchObject({ libelle: "CoinMarketCap", url: "https://coinmarketcap.com/fr/currencies/artificial-superintelligence-alliance/" });
  });

  it("crypto inconnue : recherche CoinGecko à défaut de fiche", () => {
    const l = liensExternes({ source: "binance", symbole: "ZZZUSDC", nom: "ZZZ/USDC" });
    expect(l[1].url).toBe("https://www.coingecko.com/fr/search?query=ZZZ");
  });

  it("crypto Yahoo (BTC-USD) traitée comme une crypto", () => {
    const l = liensExternes({ source: "yahoo", symbole: "BTC-USD", nom: "Bitcoin USD" });
    expect(l[1].url).toBe("https://coinmarketcap.com/fr/currencies/bitcoin/");
  });

  it("sources choisies : Cryptoast, TradingView, Boursorama, Google Actualités", () => {
    const prefs = { ...LIENS_PAR_DEFAUT, actusCrypto: "cryptoast", ficheCrypto: "tradingview", actusTitre: "boursorama", ficheTitre: "boursorama" };
    const c = liensExternes({ source: "binance", symbole: "ETHUSDC", nom: "ETH/USDC" }, prefs);
    expect(c.map((x) => x.url)).toEqual(["https://cryptoast.fr/?s=ETH", "https://fr.tradingview.com/symbols/ETHUSDT/?exchange=BINANCE"]);
    const t = liensExternes({ source: "yahoo", symbole: "MC.PA", nom: "LVMH & Co" }, prefs);
    expect(t[0].url).toBe("https://www.boursorama.com/recherche/?query=LVMH%20%26%20Co");
    const g = liensExternes({ source: "yahoo", symbole: "AAPL", nom: "Apple" }, { ...prefs, actusTitre: "google" });
    expect(g[0].url).toBe("https://news.google.com/search?q=Apple%20bourse&hl=fr&gl=FR&ceid=FR:fr");
  });

  it("préférences : valeurs par défaut, identifiants inconnus ignorés", () => {
    const memoire = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) });
    localStorage.removeItem("hune.sourcesLiens");
    expect(lirePreferencesLiens()).toEqual(LIENS_PAR_DEFAUT);
    localStorage.setItem("hune.sourcesLiens", JSON.stringify({ actusCrypto: "inconnu", ficheCrypto: "binance" }));
    expect(lirePreferencesLiens()).toEqual({ ...LIENS_PAR_DEFAUT, ficheCrypto: "binance" });
    definirPreferencesLiens({ ...LIENS_PAR_DEFAUT, actusTitre: "google" });
    expect(lirePreferencesLiens().actusTitre).toBe("google");
    vi.unstubAllGlobals();
  });
});
