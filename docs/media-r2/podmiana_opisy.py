"""Opisy z kart Fizjofy dla ćwiczeń, które dostają Twoją pętlę (SWAP). Wynik: apps/web/media-migration/opisy.json"""
import csv, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from podmiana_plan import SWAP_EXTRA
FZ = "/Users/wojciechdymek/Documents/Local Sites/Fizjofy app"
HERE = os.path.dirname(os.path.abspath(__file__))
rows = {r["slug"]: r for r in csv.DictReader(open(f"{FZ}/cwiczenia.csv", encoding="utf-8"))}
cards = {r["slug"]: r for r in csv.DictReader(open(f"{FZ}/karty.csv", encoding="utf-8"))}

def description(slug):  # ta sama logika co build_plan.py
    r, c = rows[slug], cards.get(slug)
    side = {"jednostronne": "Ćwiczenie jednostronne — wykonaj na obie strony.",
            "naprzemienne": "Wykonuj naprzemiennie na obie strony."}.get(r["strona"])
    if not c:
        out = [r["cue"].strip()] + ([f"Wskazówka: {side}"] if side else [])
        return "\n".join(x for x in out if x)
    split = lambda s: [x.strip() for x in s.split("|") if x.strip()]
    out = [c["setup"].strip()] + [f"{i}. {s}" for i, s in enumerate(split(c["steps"]), 1)]
    if c["breath"].strip(): out.append(f"Oddech: {c['breath'].strip()}")
    if c["feel"].strip(): out.append(f"Co czujesz: {c['feel'].strip()}")
    if split(c["mistakes"]): out += ["NAJCZĘSTSZE BŁĘDY"] + [f"• {m}" for m in split(c["mistakes"])]
    if c["easier"].strip(): out.append(f"Łatwiej: {c['easier'].strip()}")
    if c["harder"].strip(): out.append(f"Trudniej: {c['harder'].strip()}")
    if side: out.append(f"Wskazówka: {side}")
    if c["red_flags"].strip(): out.append(f"Uwaga: {c['red_flags'].strip()}")
    return "\n".join(x for x in out if x)

plan = json.load(open(f"{HERE}/../../apps/web/media-migration/migracja.json"))
slugs = sorted({r["slug"] for r in plan["replace"]} | set(SWAP_EXTRA.values()))
out = {s: description(s) for s in slugs}
json.dump(out, open(f"{HERE}/../../apps/web/media-migration/opisy.json", "w"), ensure_ascii=False, indent=1)
print(len(out), "opisów;", sum(1 for s in slugs if s in cards), "z pełnej karty")
