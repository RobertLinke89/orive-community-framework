#!/usr/bin/env python3
"""
Orive Facilitator Website Enrichment Crawler
Crawls unenriched facilitators (quality_tier in A,B,C with website, not yet in facilitator_offer_enrichment),
extracts real offers (JSON-LD + structured HTML headings/cards with prices & durations),
enriches missing instagram/email/phone on facilitators, and writes to Supabase.
Safe to restart/resume at any time (skips already-enriched facilitator_ids).
"""
import argparse
import concurrent.futures
import hashlib
import html as html_mod
import json
import os
import re
import signal
import sys
import threading
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

import requests

ENV_PATH = "/opt/orive/.env"
STATUS_PATH = "/opt/orive/.directory-data/crawler-status.json"
PID_PATH = "/opt/orive/.directory-data/crawler.pid"
UA = "OriveDirectoryBot/1.0 (+https://orive.co)"

CUR_BY_COUNTRY = {
    "Switzerland": "CHF", "United Kingdom": "GBP", "Denmark": "DKK",
    "Norway": "NOK", "Sweden": "SEK", "Poland": "PLN", "Czechia": "CZK",
    "Hungary": "HUF", "Romania": "RON",
}

OFFER_LINK_RE = re.compile(
    r"/(angebot|angebote|kurs|kurse|preis|preise|leistung|leistungen|service|services|class|classes|workshop|workshops|event|events|termin|termine|retreat|retreats|pricing|offer|offers|session|sessions|tarif|tarife|training|coaching|yoga|pilates|massage|behandlung|therapie|programm|programs)",
    re.I,
)
SKIP_LINK_RE = re.compile(
    r"(impressum|datenschutz|privacy|terms|agb|cookie|login|signin|sign-in|cart|warenkorb|checkout|wp-admin|wp-content|feed|\.pdf|\.jpg|\.jpeg|\.png|\.webp|\.svg|\.mp4|mailto:|tel:|javascript:|#)",
    re.I,
)
JUNK_TITLE_RE = re.compile(
    r"(impressum|datenschutz|privacy|cookie|newsletter|warenkorb|checkout|login|anmelden|registrier|kontakt|contact|über uns|über mich|about us|about me|home|startseite|menu|menü|navigation|öffnungszeiten|opening hours|anfahrt|location|adresse|address|agb|terms|stornierung|cancellation|faq|häufige fragen|gutschein|voucher|gift card|bewertungen|reviews|testimonials|galerie|gallery|blog|aktuelles|news|team|karriere|jobs|partner|sponsoren|copyright|all rights reserved|alle rechte|folge uns|follow us|social media|jetzt buchen|book now|mehr erfahren|read more|learn more|hier klicken|click here|weiterlesen|zum shop|shop|warenkorb|suche|search|sprache|language|mein konto|my account|passwort|password|mitgliedschaft|membership|probetraining vereinbaren|kostenlos testen|jetzt starten|willkommen|welcome|herzlich willkommen|error 404|page not found|seite nicht gefunden)",
    re.I,
)
OFFER_HINT_RE = re.compile(
    r"(yoga|pilates|breathwork|atem|meditation|achtsamkeit|mindful|coaching|personal train|ems|crossfit|fitness|massage|osteopath|physio|cranio|shiatsu|reiki|sound|klang|sauna|eisbad|ice bath|retreat|workshop|kurs|course|session|einzel|gruppen|beratung|therapie|behandlung|training|bewegung|kraft|ausdauer|rücken|faszien|beckenboden|ernährung|heilung|healing|somatic|hypnose|feldenkrais|qigong|tai chi|tantra|zeremonie|ceremony|kambo|cacao|kakao)",
    re.I,
)
PRICE_RE = re.compile(
    r"(?:€|EUR|CHF|£|GBP)\s*(\d{1,4}(?:[.,]\d{1,2})?)|(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:€|EUR|Euro|CHF|Fr\.|£|GBP)",
    re.I,
)
DUR_RE = re.compile(
    r"\b(\d{1,3}\s*(?:min(?:uten|\.)?|std\.?|stunden?|hours?|hrs?|h|tage?|days?|wochen?|weeks?))\b",
    re.I,
)
EMAIL_RE = re.compile(r"\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b")
IG_RE = re.compile(r"(https?://(?:www\.)?instagram\.com/[a-zA-Z0-9._-]+/?)", re.I)
BAD_EMAIL_DOMAINS = ("example.com", "sentry.io", "wixpress.com", "wordpress.org", "w3.org", "schema.org", "googleapis.com", "googleusercontent.com", "cloudflare.com", "jquery.com", "bootstrapcdn.com", "domain.com", "email.com")
BAD_IG_PATHS = {"p", "reel", "reels", "explore", "accounts", "stories", "tv", "share", "sharer"}

STOP_FLAG = False


def handle_sig(signum, frame):
    global STOP_FLAG
    STOP_FLAG = True


signal.signal(signal.SIGTERM, handle_sig)
signal.signal(signal.SIGINT, handle_sig)


def load_env():
    env = {}
    with open(ENV_PATH) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    return env


class PageParser(HTMLParser):
    def __init__(self, base_url):
        super().__init__()
        self.base_url = base_url
        self.links = []
        self.jsonld = []
        self.blocks = []  # list of (tag, text)
        self._in_skip = 0
        self._in_jsonld = False
        self._cur_jsonld = []
        self._cur_tag = None
        self._cur_text = []

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()
        attr = dict(attrs)
        if tag in ("script", "style", "noscript", "svg", "nav", "footer", "header"):
            if tag == "script" and (attr.get("type") or "").lower().startswith("application/ld+json"):
                self._in_jsonld = True
                self._cur_jsonld = []
            else:
                self._in_skip += 1
            return
        if tag == "a" and attr.get("href"):
            href = attr["href"].strip()
            if href and not SKIP_LINK_RE.search(href):
                self.links.append(urljoin(self.base_url, href))
        if self._in_skip == 0 and tag in ("h1", "h2", "h3", "h4", "p", "li", "td", "dd"):
            if self._cur_tag and self._cur_text:
                txt = re.sub(r"\s+", " ", "".join(self._cur_text)).strip()
                if txt:
                    self.blocks.append((self._cur_tag, txt))
            self._cur_tag = tag
            self._cur_text = []

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag == "script" and self._in_jsonld:
            self._in_jsonld = False
            raw = "".join(self._cur_jsonld).strip()
            if raw:
                self.jsonld.append(raw)
            return
        if tag in ("script", "style", "noscript", "svg", "nav", "footer", "header"):
            if self._in_skip > 0:
                self._in_skip -= 1
            return
        if self._in_skip == 0 and tag == self._cur_tag:
            txt = re.sub(r"\s+", " ", "".join(self._cur_text)).strip()
            if txt:
                self.blocks.append((self._cur_tag, txt))
            self._cur_tag = None
            self._cur_text = []

    def handle_data(self, data):
        if self._in_jsonld:
            self._cur_jsonld.append(data)
        elif self._in_skip == 0 and self._cur_tag:
            self._cur_text.append(data)


def parse_price(text, default_cur="EUR"):
    m = PRICE_RE.search(text or "")
    if not m:
        return None, None
    raw_num = (m.group(1) or m.group(2) or "").replace(",", ".")
    try:
        val = float(raw_num)
    except ValueError:
        return None, None
    if val <= 0 or val > 15000:
        return None, None
    matched = m.group(0).upper()
    if "CHF" in matched or "FR." in matched:
        cur = "CHF"
    elif "£" in matched or "GBP" in matched:
        cur = "GBP"
    elif "€" in matched or "EUR" in matched:
        cur = "EUR"
    else:
        cur = default_cur
    return round(val, 2), cur


def clean_title(t):
    t = html_mod.unescape(t or "")
    t = re.sub(r"[\u200b\u00ad\r\n\t]+", " ", t)
    t = re.sub(r"\s+", " ", t).strip(" -–—|•·:/*")
    return t


def is_valid_title(t):
    if not t or len(t) < 5 or len(t) > 70:
        return False
    if JUNK_TITLE_RE.search(t):
        return False
    if sum(ch.isalpha() for ch in t) < 4:
        return False
    if t.startswith(("http://", "https://", "www.")) or "@" in t:
        return False
    return True


def infer_offer_type(title, desc):
    txt = f"{title} {desc}".lower()
    if any(w in txt for w in ("retreat", "workshop", "event", "zeremonie", "ceremony", "circle", "kreis")):
        return "event"
    if any(w in txt for w in ("kurs", "course", "ausbildung", "training", "programm", "wochen")):
        return "course"
    return "service"


def extract_jsonld_offers(jsonld_list, page_url, default_cur):
    offers = []
    def walk(obj):
        if isinstance(obj, list):
            for x in obj:
                walk(x)
            return
        if not isinstance(obj, dict):
            return
        t = obj.get("@type")
        types = [t] if isinstance(t, str) else (t if isinstance(t, list) else [])
        types_l = [str(x).lower() for x in types]
        if any(x in types_l for x in ("service", "offer", "event", "course", "product")):
            name = clean_title(obj.get("name") or obj.get("title") or "")
            if is_valid_title(name):
                desc = clean_title(obj.get("description") or "")[:600]
                price, cur = None, None
                off = obj.get("offers")
                if isinstance(off, list) and off:
                    off = off[0]
                if isinstance(off, dict):
                    try:
                        p = float(str(off.get("price", "")).replace(",", "."))
                        if 0 < p <= 15000:
                            price = round(p, 2)
                            cur = str(off.get("priceCurrency") or default_cur).upper()[:3]
                    except Exception:
                        pass
                if price is None:
                    price, cur = parse_price(f"{name} {desc}", default_cur)
                dur_m = DUR_RE.search(f"{name} {desc}")
                dur = dur_m.group(1) if dur_m else None
                u = obj.get("url") or page_url
                if isinstance(u, str) and not u.startswith(("http://", "https://")):
                    u = urljoin(page_url, u)
                offers.append({
                    "title": name,
                    "description": desc or None,
                    "price": price,
                    "currency": cur if price is not None else None,
                    "duration": dur,
                    "type": "event" if "event" in types_l else ("course" if "course" in types_l else infer_offer_type(name, desc)),
                    "url": u if isinstance(u, str) else page_url,
                })
        for v in obj.values():
            if isinstance(v, (dict, list)):
                walk(v)

    for raw in jsonld_list:
        try:
            walk(json.loads(raw))
        except Exception:
            pass
    return offers


def extract_html_offers(blocks, page_url, default_cur):
    offers = []
    n = len(blocks)
    for i, (tag, text) in enumerate(blocks):
        if tag not in ("h2", "h3", "h4"):
            continue
        title = clean_title(text)
        if not is_valid_title(title):
            continue
        # Gather up to 3 following non-heading blocks as context
        ctx_parts = []
        for j in range(i + 1, min(i + 4, n)):
            if blocks[j][0] in ("h1", "h2", "h3", "h4"):
                break
            ctx_parts.append(blocks[j][1])
        desc = " ".join(ctx_parts).strip()[:600]
        price, cur = parse_price(f"{title} {desc}", default_cur)
        dur_m = DUR_RE.search(f"{title} {desc}")
        dur = dur_m.group(1) if dur_m else None
        has_hint = bool(OFFER_HINT_RE.search(title))
        # Require either an offer keyword in title OR a real price/duration in the card
        if not has_hint and price is None and dur is None:
            continue
        offers.append({
            "title": title,
            "description": desc or None,
            "price": price,
            "currency": cur if price is not None else None,
            "duration": dur,
            "type": infer_offer_type(title, desc),
            "url": page_url,
        })
    return offers


def extract_contacts(raw_html):
    ig = None
    for m in IG_RE.finditer(raw_html):
        cand = m.group(1).rstrip("/")
        slug = cand.rsplit("/", 1)[-1].lower()
        if slug and slug not in BAD_IG_PATHS and len(slug) >= 2:
            ig = cand
            break
    email = None
    for m in EMAIL_RE.finditer(raw_html):
        em = m.group(1).lower()
        dom = em.split("@", 1)[1]
        if not any(b in dom for b in BAD_EMAIL_DOMAINS) and not em.endswith((".png", ".jpg", ".svg", ".webp")):
            email = em
            break
    return ig, email


def fetch_page(session, url):
    try:
        r = session.get(url, timeout=9, allow_redirects=True, stream=True)
        ct = (r.headers.get("content-type") or "").lower()
        if r.status_code in (401, 403, 429):
            return r.status_code, None, r.url
        if r.status_code >= 400 or "html" not in ct:
            return r.status_code, None, r.url
        chunks = []
        total = 0
        for chunk in r.iter_content(chunk_size=16384):
            chunks.append(chunk)
            total += len(chunk)
            if total > 350_000:
                break
        body = b"".join(chunks).decode(r.encoding or "utf-8", errors="replace")
        return r.status_code, body, r.url
    except Exception:
        return 0, None, url


def crawl_facilitator(fac):
    fac_id = fac["id"]
    website = (fac.get("website") or "").strip()
    if not website:
        return fac_id, "no_offers", "", [], {}
    if not website.startswith(("http://", "https://")):
        website = "https://" + website
    default_cur = CUR_BY_COUNTRY.get(fac.get("country") or "", "EUR")

    session = requests.Session()
    session.headers.update({"User-Agent": UA, "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8", "Accept-Language": "de,en;q=0.8"})

    code, html_home, final_url = fetch_page(session, website)
    if code in (401, 403, 429):
        return fac_id, "blocked", final_url, [], {}
    if not html_home:
        return fac_id, "no_offers", website, [], {}

    p_home = PageParser(final_url)
    try:
        p_home.feed(html_home)
    except Exception:
        pass

    ig, email = extract_contacts(html_home)
    patch = {}
    if ig and not (fac.get("instagram") or "").strip():
        patch["instagram"] = ig
    if email and not (fac.get("email") or "").strip():
        patch["email"] = email

    all_offers = []
    all_offers.extend(extract_jsonld_offers(p_home.jsonld, final_url, default_cur))
    all_offers.extend(extract_html_offers(p_home.blocks, final_url, default_cur))

    # Pick up to 2 best internal offer subpages
    base_host = (urlparse(final_url).hostname or "").lower()
    subpages = []
    seen_u = {final_url.rstrip("/")}
    for lnk in p_home.links:
        u_clean = lnk.split("#")[0].rstrip("/")
        if u_clean in seen_u:
            continue
        pu = urlparse(u_clean)
        if (pu.hostname or "").lower() != base_host:
            continue
        if OFFER_LINK_RE.search(pu.path or ""):
            seen_u.add(u_clean)
            subpages.append(u_clean)
            if len(subpages) >= 2:
                break

    for su in subpages:
        sc, sh, sfinal = fetch_page(session, su)
        if not sh:
            continue
        ps = PageParser(sfinal)
        try:
            ps.feed(sh)
        except Exception:
            continue
        all_offers.extend(extract_jsonld_offers(ps.jsonld, sfinal, default_cur))
        all_offers.extend(extract_html_offers(ps.blocks, sfinal, default_cur))
        if not patch.get("instagram") or not patch.get("email"):
            ig2, em2 = extract_contacts(sh)
            if ig2 and not (fac.get("instagram") or "").strip() and "instagram" not in patch:
                patch["instagram"] = ig2
            if em2 and not (fac.get("email") or "").strip() and "email" not in patch:
                patch["email"] = em2

    # Dedupe offers by normalized title, cap at 6
    deduped = []
    seen_t = set()
    now_iso = datetime.now(timezone.utc).isoformat()
    for o in all_offers:
        key = re.sub(r"[^a-z0-9äöüß]+", " ", o["title"].lower()).strip()
        if not key or key in seen_t:
            continue
        seen_t.add(key)
        chash = hashlib.md5(f"{fac_id}|{key}|{o.get('price')}|{o.get('url')}".encode()).hexdigest()
        deduped.append({
            "facilitator_id": fac_id,
            "type": o["type"],
            "title": o["title"][:120],
            "description": o["description"],
            "price": o["price"],
            "currency": o["currency"],
            "duration": o["duration"],
            "url": o["url"][:500],
            "source_url": final_url[:500],
            "fetched_at": now_iso,
            "content_hash": chash,
        })
        if len(deduped) >= 6:
            break

    status = "ok" if deduped else "no_offers"
    return fac_id, status, final_url[:500], deduped, patch


def sb_fetch_all(base, key, path_q):
    out = []
    step = 1000
    offset = 0
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    while True:
        h = dict(headers)
        h["Range"] = f"{offset}-{offset + step - 1}"
        h["Range-Unit"] = "items"
        r = requests.get(f"{base}/rest/v1/{path_q}", headers=h, timeout=20)
        r.raise_for_status()
        rows = r.json()
        if not rows:
            break
        out.extend(rows)
        offset += len(rows)
        if len(rows) < step:
            break
    return out


def trigger_directory_sync():
    import subprocess
    try:
        print("[sync] Refreshing a-profiles.json & syncing directory_search...", flush=True)
        cmd = (
            "rm -f /opt/orive/.directory-data/a-profiles.json && "
            "docker restart orive-web && sleep 4 && "
            "docker exec orive-web node -e 'fetch(\"http://127.0.0.1:8089/api/directory-search?action=sync\",{method:\"POST\"}).then(async r=>console.log(\"SYNC\",r.status,await r.text()))'"
        )
        res = subprocess.run(["bash", "-c", cmd], capture_output=True, text=True, timeout=300)
        print(f"[sync] rc={res.returncode} out={res.stdout.strip()[:220]} err={res.stderr.strip()[:120]}", flush=True)
    except Exception as e:
        print(f"[sync] skipped/err: {e}", flush=True)


def write_status(state):
    try:
        tmp = STATUS_PATH + ".tmp"
        with open(tmp, "w") as f:
            json.dump(state, f, indent=2)
        os.replace(tmp, STATUS_PATH)
    except Exception:
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=16)
    ap.add_argument("--limit", type=int, default=0, help="0 = all unenriched")
    ap.add_argument("--sync-every", type=int, default=1000)
    args = ap.parse_args()

    os.makedirs(os.path.dirname(PID_PATH), exist_ok=True)
    if os.path.exists(PID_PATH):
        try:
            old_pid = int(open(PID_PATH).read().strip())
            os.kill(old_pid, 0)
            print(f"Crawler already running with PID {old_pid}", flush=True)
            sys.exit(0)
        except Exception:
            pass
    with open(PID_PATH, "w") as f:
        f.write(str(os.getpid()))

    env = load_env()
    base = env["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
    key = env["SUPABASE_SERVICE_ROLE_KEY"]
    sb_headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }

    print(f"[crawler] Loading facilitators & already-enriched IDs from Supabase...", flush=True)
    enriched_rows = sb_fetch_all(base, key, "facilitator_offer_enrichment?select=facilitator_id&order=facilitator_id")
    done_ids = {r["facilitator_id"] for r in enriched_rows}
    facs = sb_fetch_all(base, key, "facilitators?select=id,name,country,website,email,instagram,quality_tier&quality_tier=in.(A,B,C)&website=neq.&website=not.is.null&order=quality_tier.asc,id.asc")
    todo = [f for f in facs if f["id"] not in done_ids and (f.get("website") or "").strip()]
    if args.limit > 0:
        todo = todo[:args.limit]

    print(f"[crawler] Already enriched: {len(done_ids)} | Todo with website: {len(todo)} | Workers: {args.workers}", flush=True)
    t0 = time.time()
    stats = {
        "pid": os.getpid(),
        "started_at": datetime.now(timezone.utc).isoformat(),
        "total_todo": len(todo),
        "processed": 0,
        "ok": 0,
        "no_offers": 0,
        "blocked": 0,
        "error": 0,
        "offers_inserted": 0,
        "contacts_enriched": 0,
        "running": True,
    }
    write_status(stats)

    enr_buf = []
    off_buf = []
    lock = threading.Lock()

    def flush_buffers():
        nonlocal enr_buf, off_buf
        if off_buf:
            batch = off_buf[:]
            off_buf = []
            oh = dict(sb_headers)
            oh["Prefer"] = "resolution=ignore-duplicates,return=minimal"
            for i in range(0, len(batch), 200):
                r = requests.post(f"{base}/rest/v1/facilitator_offers?on_conflict=facilitator_id,content_hash", headers=oh, json=batch[i:i+200], timeout=25)
                if r.status_code not in (200, 201, 204):
                    print(f"[warn] offers insert {r.status_code}: {r.text[:160]}", flush=True)
                else:
                    stats["offers_inserted"] += len(batch[i:i+200])
        if enr_buf:
            batch = enr_buf[:]
            enr_buf = []
            h = dict(sb_headers)
            h["Prefer"] = "resolution=merge-duplicates,return=minimal"
            for i in range(0, len(batch), 200):
                r = requests.post(f"{base}/rest/v1/facilitator_offer_enrichment?on_conflict=facilitator_id", headers=h, json=batch[i:i+200], timeout=25)
                if r.status_code not in (200, 201, 204):
                    print(f"[warn] enrichment upsert {r.status_code}: {r.text[:160]}", flush=True)

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
            it = iter(todo)
            in_flight = set()
            for _ in range(args.workers * 2):
                nxt = next(it, None)
                if nxt is None:
                    break
                in_flight.add(ex.submit(crawl_facilitator, nxt))

            while in_flight and not STOP_FLAG:
                done, in_flight = concurrent.futures.wait(in_flight, return_when=concurrent.futures.FIRST_COMPLETED)
                for fut in done:
                    try:
                        fac_id, status, src_url, offers, patch = fut.result()
                    except Exception:
                        continue
                    now_iso = datetime.now(timezone.utc).isoformat()
                    with lock:
                        stats["processed"] += 1
                        stats[status] = stats.get(status, 0) + 1
                        enr_buf.append({
                            "facilitator_id": fac_id,
                            "status": status,
                            "source_url": src_url,
                            "last_fetched_at": now_iso,
                        })
                        if offers:
                            off_buf.extend(offers)
                        if patch:
                            try:
                                pr = requests.patch(f"{base}/rest/v1/facilitators?id=eq.{fac_id}", headers=sb_headers, json=patch, timeout=10)
                                if pr.status_code in (200, 204):
                                    stats["contacts_enriched"] += 1
                            except Exception:
                                pass
                        if len(enr_buf) >= 50:
                            flush_buffers()
                            elapsed = max(1.0, time.time() - t0)
                            rate = stats["processed"] / elapsed
                            stats["rate_per_sec"] = round(rate, 2)
                            stats["updated_at"] = now_iso
                            write_status(stats)
                            print(
                                f"[progress] {stats['processed']}/{stats['total_todo']} | ok={stats['ok']} no_offers={stats['no_offers']} blocked={stats['blocked']} err={stats['error']} | offers=+{stats['offers_inserted']} contacts=+{stats['contacts_enriched']} ({rate:.1f}/s)",
                                flush=True,
                            )
                        if args.sync_every > 0 and stats["processed"] % args.sync_every == 0:
                            flush_buffers()
                            trigger_directory_sync()
                    if not STOP_FLAG:
                        nxt = next(it, None)
                        if nxt is not None:
                            in_flight.add(ex.submit(crawl_facilitator, nxt))
    finally:
        flush_buffers()
        if not STOP_FLAG and stats["processed"] > 0:
            trigger_directory_sync()
        stats["running"] = False
        stats["finished_at"] = datetime.now(timezone.utc).isoformat()
        write_status(stats)
        try:
            os.remove(PID_PATH)
        except Exception:
            pass
        print(f"[crawler] Stopped/Finished: {json.dumps(stats)}", flush=True)


if __name__ == "__main__":
    main()
