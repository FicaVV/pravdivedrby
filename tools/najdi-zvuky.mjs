// Hledá zvukové efekty na Pixabay, Freesound a Wikimedia Commons a vypíše odkazy s autorem, licencí a délkou.
// Běží v GitHub Actions (workflow „Najít zvuky“), protože tam není síť omezená; výsledek je v souhrnu běhu.
// Stahuje je pak člověk ručně a nahraje do audio/<obec>/ (zápis do audio/<obec>/LICENSE.md).
// Dotazy jsou v tools/zvuky.json:
//   { "hledat": [ { "id": "kocka-mnau", "dotaz": "cat meow", "zdroje": ["pixabay", "freesound", "commons"], "pocet": 4 } ] }

import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, ".zvuky-tmp");
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const log = (s) => console.error(s);

async function get(url, typ = "text") {
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en;q=0.9", Accept: typ === "text" ? "text/html,application/json;q=0.9,*/*;q=0.8" : "*/*" }, redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return typ === "text" ? r.text() : Buffer.from(await r.arrayBuffer());
}
const html = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const meta = (h, prop) => { const m = h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']*)`, "i")) || h.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${prop}["']`, "i")); return m ? html(m[1]) : ""; };
function licence(h) {
  const m = h.match(/creativecommons\.org\/(publicdomain\/zero|licenses\/[a-z-]+)\/[\d.]+\/?/i);
  if (!m) return "";
  const u = "https://" + m[0].replace(/\/?$/, "/");
  if (/zero/.test(m[1])) return "CC0 1.0 " + u;
  return "CC " + m[1].split("/")[1].toUpperCase() + " " + u;
}

// ---------- stránka → přímý odkaz na zvuk + údaje o autorovi a licenci ----------
async function vyres(url) {
  if (/\.(mp3|ogg|oga|wav|flac|m4a|opus)(\?|$)/i.test(url) && !/commons\.wikimedia\.org\/wiki\//.test(url)) return { stranka: url, audio: url, nazev: path.basename(new URL(url).pathname), autor: "", licence: "" };
  if (/freesound\.org\/people\/[^/]+\/sounds\/\d+/.test(url)) {
    const h = await get(url);
    const audio = (h.match(/https:\/\/cdn\.freesound\.org\/previews\/[^"'\s]+?-hq\.mp3/) || h.match(/https:\/\/cdn\.freesound\.org\/previews\/[^"'\s]+?\.mp3/) || [])[0];
    const autor = url.match(/people\/([^/]+)/)[1];
    return { stranka: url, audio, nazev: meta(h, "og:title") || "", autor, licence: licence(h) };
  }
  if (/commons\.wikimedia\.org\/wiki\/File:/.test(url) || /^File:/.test(url)) {
    const title = /^File:/.test(url) ? url : decodeURIComponent(url.split("/wiki/")[1]);
    const j = JSON.parse(await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size&titles=${encodeURIComponent(title)}`));
    const p = Object.values(j.query.pages)[0], ii = p.imageinfo && p.imageinfo[0];
    if (!ii) throw new Error("Commons: soubor nenalezen " + title);
    const em = ii.extmetadata || {}, strip = (s) => (s || "").replace(/<[^>]+>/g, "").trim();
    return { stranka: ii.descriptionurl, audio: ii.url, nazev: title.replace(/^File:/, ""), autor: strip(em.Artist && em.Artist.value), licence: [strip(em.LicenseShortName && em.LicenseShortName.value), em.LicenseUrl && em.LicenseUrl.value].filter(Boolean).join(" "), delka: ii.duration };
  }
  if (/pixabay\.com\//.test(url)) {
    const h = await get(url);
    const audio = (h.match(/https:\/\/cdn\.pixabay\.com\/(?:download\/)?audio\/[^"'\s\\]+?\.mp3[^"'\s\\]*/) || [])[0];
    const t = meta(h, "og:title");
    const autor = (h.match(/"author"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)/) || h.match(/pixabay\.com\/users\/([a-z0-9_-]+?)-\d+\//i) || [])[1] || "";
    return { stranka: url, audio: audio && html(audio), nazev: t.replace(/\s*[|–-]\s*Pixabay.*$/i, ""), autor, licence: "Pixabay Content License https://pixabay.com/service/license-summary/" };
  }
  throw new Error("Neznámý zdroj: " + url);
}

// ---------- hledání ----------
async function hledej(zdroj, dotaz, pocet) {
  const q = encodeURIComponent(dotaz);
  if (zdroj === "freesound") {
    const h = await get(`https://freesound.org/search/?q=${q}&f=license:%22Creative+Commons+0%22+duration:%5B0+TO+15%5D&s=Rating+highest+first`);
    const u = [...new Set([...h.matchAll(/\/people\/[^/"']+\/sounds\/\d+\//g)].map((m) => "https://freesound.org" + m[0]))];
    return u.slice(0, pocet);
  }
  if (zdroj === "commons") {
    const j = JSON.parse(await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=${pocet}&srsearch=${q}%20filetype:audio`));
    return j.query.search.map((s) => "https://commons.wikimedia.org/wiki/" + encodeURIComponent(s.title.replace(/ /g, "_")));
  }
  if (zdroj === "pixabay") {
    const h = await get(`https://pixabay.com/sound-effects/search/${encodeURIComponent(dotaz.replace(/\s+/g, "-"))}/`);
    const u = [...new Set([...h.matchAll(/\/sound-effects\/[a-z0-9-]+-\d+\//g)].map((m) => "https://pixabay.com" + m[0]))].filter((x) => !/\/search\//.test(x));
    return u.slice(0, pocet);
  }
  throw new Error("Neznámý zdroj hledání: " + zdroj);
}

async function delka(f) {
  try { const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]); return Math.round(parseFloat(stdout) * 100) / 100; } catch { return null; }
}

async function nahled(info) {
  const raw = path.join(OUT, "_tmp");
  await mkdir(OUT, { recursive: true });
  await writeFile(raw, await get(info.audio, "bin"));
  info.delka = info.delka || (await delka(raw));
  await rm(raw, { force: true });
}

async function main() {
  const cfg = JSON.parse(await readFile(path.join(ROOT, "tools/zvuky.json"), "utf8"));
  const md = ["# Nalezené zvuky", ""];
  for (const hl of cfg.hledat || []) {
    md.push(`## ${hl.id} („${hl.dotaz}“)`, "");
    for (const z of hl.zdroje || ["pixabay", "freesound", "commons"]) {
      let urls = [];
      try { urls = await hledej(z, hl.dotaz, hl.pocet || 4); log(`${hl.id} na ${z}: ${urls.length} výsledků`); }
      catch (e) { log(`${hl.id} na ${z} selhalo: ${e.message}`); md.push(`- ${z}: hledání selhalo (${e.message})`); continue; }
      for (const u of urls) {
        try {
          const info = await vyres(u);
          if (info.audio) await nahled(info).catch(() => {});
          md.push(`- ${z}: [${info.nazev || u}](${info.stranka}) · ${info.autor || "?"} · ${info.delka != null ? info.delka + " s" : "? s"} · ${info.licence || "licence?"}`);
        } catch (e) { md.push(`- ${z}: ${u} (${e.message})`); }
      }
    }
    md.push("");
  }
  const text = md.join("\n") + "\n";
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) await writeFile(process.env.GITHUB_STEP_SUMMARY, text, { flag: "a" });
}

main().catch((e) => { console.error(e); process.exit(1); });
