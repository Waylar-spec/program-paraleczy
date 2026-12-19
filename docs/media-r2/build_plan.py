"""Builds migracja.json: which program exercises get Fizjofy media and which
Fizjofy exercises are imported as new. Inputs: the Fizjofy CSVs, the audit
CSVs next to this file, and a HEAD check of cdn.fizjofy.pl.
    python3 docs/media-r2/build_plan.py
"""
import csv, json, os, re, concurrent.futures as cf, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
FZ = "/Users/wojciechdymek/Documents/Local Sites/Fizjofy app"
CDN = "https://cdn.fizjofy.pl"
NOT_EXERCISES = {"final-draft-lordosis-hyperextension-program", "how-to-set-up-door-anchor",
                 "squat-foot-position", "theragun-ql"}

rows = {r["slug"]: r for r in csv.DictReader(open(f"{FZ}/cwiczenia.csv", encoding="utf-8"))}
cards = {r["slug"]: r for r in csv.DictReader(open(f"{FZ}/karty.csv", encoding="utf-8"))}
audit = list(csv.DictReader(open(f"{HERE}/audyt_program.csv", encoding="utf-8")))


def exists(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0"}), timeout=20) as r:
            return r.status == 200
    except Exception:
        return False


with cf.ThreadPoolExecutor(24) as ex:
    fut = {(s, k): ex.submit(exists, f"{CDN}/{k}/{s}.{e}")
           for s in rows for k, e in (("loops", "mp4"), ("cues", "mp3"), ("posters", "jpg"))}
have = {key: f.result() for key, f in fut.items()}


def media(slug):
    return {
        "animated_gif_url": f"{CDN}/loops/{slug}.mp4",
        "thumbnail_url": f"{CDN}/posters/{slug}.jpg",
        "audio_cue_url": f"{CDN}/cues/{slug}.mp3" if have[(slug, "cues")] else None,
    }


# ── region / category ───────────────────────────────────────────────────────
NECK = r"head|chin|neck|scalene|scm|suboccipital|quadruped-retractions|supine-retractions|roll-and-unroll|erectors|upper-trap|reach-around-stretch|body-pivot"
SHOULDER = r"band-protractions|band-retractions|scap|arm-circles|reach-arounds|downward-flys|elbow-|straight-arm|wall-spreads|pec-|lat-stretch|deep-tissue-lat|supraspinatus|rear-delt|quadruped-reverse-fly|quadruped-row|quadruped-extension|lat-pull|upright-row|tricep|push-press|dips|push-up|biceps|u-d-f-b|lean-away|wall-pivot|the-penguin|deltoid|rhomboid"
THORACIC = r"mid-back|open-book|chest-|t-spine|upper-body-rotations|reach-through|double-twist|windmill|scorpion"
LUMBAR = r"low-back|low-body|double-tilts|double-flex|double-extension|pelvic-lateral|childs-pose|-ql|knees-to-chest|knee-to-chest|traction-extensions|bow-pose|up-dog|resisted-cow|side-bends|bird-dog|curl-up|bicycles|plank|kij-twarz|supine-leg-over|boomerang|forward-fold|mountain-climbers|standing-banded-twist"
HIP = r"hip|glute|9090|kickback|single-leg-bridges|hip-drop|clamshell|monster|banded-walks|groin|adductor|tfl|v-ups|leg-levelers|kegel|rdl|kneeling-hinge|bottle-rock|deep-squat-abductions|sumo|golf|airplane|ankle-double-twist|psoas"
KNEE = r"squat|lunge|knee-traction|knee-extension|quad|popliteus|hamstring|wall-sit|plank-squat"
FOOT = r"ankle-cars|tootsie|gastroc|soleus|peroneal|pseudo-arch|rearfoot|dorsi|stopa|arch|tib-anterior|toe|wall-leans|banking"
WRIST = r"forearm|wrist"
BREATH = r"breath|exhalation|snap-technique"


def region(slug):
    for pat, name in ((BREATH, "Oddychanie"), (WRIST, "Ręka / Nadgarstek"), (FOOT, "Stopa / Kostka"),
                      (NECK, "Kręgosłup szyjny"), (SHOULDER, "Bark"), (THORACIC, "Kręgosłup piersiowy"),
                      (KNEE, "Kolano"), (HIP, "Biodro"), (LUMBAR, "Kręgosłup lędźwiowy")):
        if re.search(pat, slug):
            return name
    return "Inne"


def category(slug, zapis):
    if re.search(r"deep-tissue|theragun|radball", slug):
        return "Rolowanie"
    if re.search(BREATH, slug):
        return "Relaksacja"
    if re.search(r"stretch|fold|childs-pose|knees?-to-chest|bow-pose|groin-rock|head-hangs|leg-over|boomerang|chin-to-chest|sit-backs|traction|opener", slug):
        return "Rozciąganie"
    if re.search(r"back-squats|front-squats|sumo-squat|rdl|sissy|push-up|dips|push-press|upright-row|tricep|lat-pull|quadruped-row|wall-sit|lunge|single-leg-bridges", slug):
        return "Siła"
    if re.search(r"jump", slug):
        return "Pliometria"
    if re.search(r"plank|bird-dog|curl-up|bicycles|v-ups|sit-up|mountain|penguin|wall-leans", slug):
        return "Stabilizacja"
    if zapis == "powtórzenia" and re.search(r"band|resisted|isometric|scap|glute|clamshell|walks|kick|hip-hikes|hip-drop|toe|arch|tootsie|rearfoot|flys|straight-arm|elbow-in|kegel|hip-flexor", slug):
        return "Wzmocnienie"
    if re.search(r"isometric|resisted-head|ground-resisted|peanut|kegel|arch-contraction", slug):
        return "Wzmocnienie"
    return "Mobilność"


def params(slug, zapis, cat):
    if cat == "Rolowanie":
        return dict(default_sets=1, default_reps=None, default_duration_seconds=60, default_rest_seconds=0)
    if zapis == "czas":
        if cat in ("Rozciąganie", "Relaksacja", "Mobilność"):
            return dict(default_sets=2, default_reps=None, default_duration_seconds=30, default_rest_seconds=15)
        return dict(default_sets=3, default_reps=None, default_duration_seconds=20, default_rest_seconds=30)
    rest = 45 if cat in ("Siła", "Pliometria") else 30 if cat in ("Wzmocnienie", "Stabilizacja") else 20
    return dict(default_sets=3, default_reps=10, default_duration_seconds=None, default_rest_seconds=rest)


def description(slug):
    r, c = rows[slug], cards.get(slug)
    side = {"jednostronne": "Ćwiczenie jednostronne — wykonaj na obie strony.",
            "naprzemienne": "Wykonuj naprzemiennie na obie strony."}.get(r["strona"])
    if not c:
        out = [r["cue"].strip()]
        if side:
            out.append(f"Wskazówka: {side}")
        return "\n".join(x for x in out if x)
    split = lambda s: [x.strip() for x in s.split("|") if x.strip()]
    out = [c["setup"].strip()]
    out += [f"{i}. {s}" for i, s in enumerate(split(c["steps"]), 1)]
    if c["breath"].strip():
        out.append(f"Oddech: {c['breath'].strip()}")
    if c["feel"].strip():
        out.append(f"Co czujesz: {c['feel'].strip()}")
    if split(c["mistakes"]):
        out.append("NAJCZĘSTSZE BŁĘDY")
        out += [f"• {m}" for m in split(c["mistakes"])]
    if c["easier"].strip():
        out.append(f"Łatwiej: {c['easier'].strip()}")
    if c["harder"].strip():
        out.append(f"Trudniej: {c['harder'].strip()}")
    if side:
        out.append(f"Wskazówka: {side}")
    if c["red_flags"].strip():
        out.append(f"Uwaga: {c['red_flags'].strip()}")
    return "\n".join(x for x in out if x)


# Hand corrections where the slug patterns above guess wrong.
OVERRIDES = {
    "band-protractions": (None, "Wzmocnienie"), "band-retractions": (None, "Wzmocnienie"),
    "quadruped-retractions": (None, "Wzmocnienie"), "supine-retractions": (None, "Wzmocnienie"),
    "scap-dips": (None, "Wzmocnienie"), "scap-push-ups": (None, "Wzmocnienie"),
    "thumb-resisted-arch-contraction": (None, "Wzmocnienie"),
    "ankle-double-twist": ("Biodro", "Mobilność"), "chin-retracted-hip-drop": ("Biodro", None),
    "standing-hip-flexor-march": ("Biodro", None), "deep-squat-abductions": ("Biodro", None),
    "sit-up-hip-flexor": (None, "Wzmocnienie"), "v-ups": (None, "Wzmocnienie"),
    "big-tootsie-plank": (None, "Wzmocnienie"),
}

# Same exercise found after the audit (identical name in the library).
EXTRA_SAME = {"Mostek jednonóż": "single-leg-bridges"}

same = [r for r in audit if r["ocena"] == "TO SAMO"]
same += [{"nazwa": n, "fizjofy_slug": s} for n, s in EXTRA_SAME.items()]
variants = {r["fizjofy_slug"]: r["nazwa"] for r in audit if r["ocena"] == "WARIANT"}
same_slugs = {r["fizjofy_slug"] for r in same}

plan = {"replace": [], "new": [], "skipped": []}
for r in same:
    s = r["fizjofy_slug"]
    plan["replace"].append({"exercise_name": r["nazwa"], "slug": s, **media(s)})

for s, r in rows.items():
    if s in same_slugs:
        continue
    if s in NOT_EXERCISES or r["zapis"] == "nie dotyczy":
        plan["skipped"].append({"slug": s, "why": "nie ćwiczenie"})
        continue
    if not have[(s, "loops")]:
        plan["skipped"].append({"slug": s, "nazwa": r["nazwa_pl"], "why": "brak pętli wideo na CDN"})
        continue
    bp, cat = region(s), category(s, r["zapis"])
    bp, cat = (OVERRIDES.get(s, (None, None))[0] or bp), (OVERRIDES.get(s, (None, None))[1] or cat)
    plan["new"].append({
        "slug": s,
        "name": r["nazwa_pl"].replace('"', "”"),
        "name_en": r["nazwa_en"] or None,
        "variant_of": variants.get(s),
        "body_part": bp,
        "category": cat,
        "difficulty": 2 if cat in ("Siła", "Pliometria") else 1,
        "description": description(s),
        **params(s, r["zapis"], cat),
        **media(s),
    })

APP_PLAN = os.path.join(HERE, "..", "..", "apps", "web", "media-migration", "migracja.json")
os.makedirs(os.path.dirname(APP_PLAN), exist_ok=True)
json.dump(plan, open(APP_PLAN, "w"), ensure_ascii=False, indent=1)
with open(f"{HERE}/migracja_nowe.csv", "w", encoding="utf-8", newline="") as fh:
    w = csv.writer(fh)
    w.writerow(["slug", "nazwa", "wariant_cwiczenia", "region", "kategoria", "serie", "powt", "czas_s", "przerwa_s", "cue"])
    for n in plan["new"]:
        w.writerow([n["slug"], n["name"], n["variant_of"] or "", n["body_part"], n["category"], n["default_sets"],
                    n["default_reps"] or "", n["default_duration_seconds"] or "", n["default_rest_seconds"],
                    "tak" if n["audio_cue_url"] else "NIE"])
from collections import Counter
print("podmiana:", len(plan["replace"]), "nowe:", len(plan["new"]), "pominięte:", len(plan["skipped"]))
print(Counter(n["body_part"] for n in plan["new"]).most_common())
print(Counter(n["category"] for n in plan["new"]).most_common())
print("bez cue:", [n["slug"] for n in plan["new"] if not n["audio_cue_url"]])
