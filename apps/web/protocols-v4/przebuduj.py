"""Buduje nowe teksty faz (nazwa, cele, zasady z kryteriami) → fazy_nowe.json.
Wejście: zrzut faz z bazy (argv[1]). Wynik czyta fazy.mjs (apply/rollback)."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kryteria import SPEC

phases = json.load(open(sys.argv[1]))
HEAD = re.compile(r"^(?:[🚫🚨⚠️🧠✅]|[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ /()0-9—–-]{3,}:)")
EMOJI = re.compile(r"^[✅\s]+")

def unjson(text):
    """'["a","b"]' (także kilka tablic sklejonych) → linie."""
    if not text or "[" not in text:
        return text
    def sub(m):
        try:
            arr = json.loads(m.group(0))
            return "\n".join(str(x) for x in arr)
        except Exception:
            return m.group(0)
    return re.sub(r'\[(?:\s*"(?:[^"\\]|\\.)*"\s*,?)*\s*\]', sub, text)

def clean_item(s):
    s = re.sub(r"^[\s•\-–—*]+", "", s)
    s = re.sub(r"[\s✓✔]+$", "", s).strip()
    # „bez bólu > 3/10” → „z bólem ≤ 3/10”
    s = re.sub(r"bez\s+bólu\s*(?:>|powyżej)\s*(\d+)\s*/\s*10", r"z bólem ≤ \1/10", s)
    return s[:1].upper() + s[1:] if s else s

def bullets(lines):
    out = []
    for l in lines:
        t = l.strip()
        if not t:
            if out and out[-1] != "":
                out.append("")
            continue
        if HEAD.match(t) or t.endswith(":"):
            if out and out[-1] != "":
                out.append("")
            out.append(EMOJI.sub("", t).strip() if t.startswith("✅") else t)
        else:
            out.append("• " + clean_item(t))
    while out and out[-1] == "":
        out.pop()
    return out

def split_blocks(text):
    """Zwraca (linie bez bloków kryteriów, kryteria przejścia, kryteria końca, kryteria połowy fazy)."""
    lines = text.split("\n")
    keep, crit, end, mid = [], [], [], []
    i = 0
    while i < len(lines):
        t = lines[i].strip()
        low = t.lower()
        target = None
        if "kryteri" in low or "zakończenie protokołu" in low:
            target = mid if "drugiej części" in low else end if ("zakończ" in low) else crit
            # „KRYTERIA PRZEJŚCIA: a · b · c” w jednej linii
            rest = t.split(":", 1)[1] if ":" in t else ""
            for part in re.split(r"[·•]", rest):
                if part.strip():
                    target.append(clean_item(part))
            i += 1
            while i < len(lines):
                u = lines[i].strip()
                if u and (HEAD.match(u) or "DRUGA CZĘŚĆ" in u or u.endswith(":")) and "✓" not in u:
                    break
                if u:
                    for part in re.split(r"\s+·\s+", u):
                        if clean_item(part):
                            target.append(clean_item(part))
                i += 1
            continue
        keep.append(lines[i])
        i += 1
    return keep, crit, end, mid

def norm_name(name, order):
    n = re.sub(r"^\s*faza\s*\d+\s*[—–-]?\s*", "", name, flags=re.I).strip()
    return f"Faza {order} — {n}" if n else f"Faza {order}"

def dedupe(lines):
    seen, out = set(), []
    for l in lines:
        k = l.strip().lower()
        if k and k not in seen:
            seen.add(k); out.append(l.strip())
    return out

def spec_for(prot, order):
    for k, v in SPEC.items():
        if prot.startswith(k):
            return v.get(order, {})
    return {}

result, report = {}, []
for p in phases:
    o, prot = p["o"], p["prot"]
    sp = spec_for(prot, o)
    new = {}
    name = sp.get("name") or norm_name(p["name"], o)
    if name != p["name"]:
        new["name"] = name
    if sp.get("desc"):
        new["description"] = sp["desc"]
    goals = sp.get("goals") or "\n".join(dedupe(unjson(p["goals"] or "").split("\n")))
    if goals and goals != (p["goals"] or ""):
        new["goals"] = goals

    if o in (1, 2) and p["rules"] is not None or sp.get("crit") or sp.get("rules"):
        raw = unjson(p["rules"] or "")
        if sp.get("rules"):
            base, crit, end, mid = sp["rules"], [], [], []
            base_lines = base.split("\n")
            second = []
        else:
            a, _, b = raw.partition("DRUGA CZĘŚĆ FAZY:")
            ka, ca, ea, ma = split_blocks(a)
            kb, cb, eb, mb = split_blocks(b)
            crit, end, mid = ca + cb, ea + eb, ma + mb
            base_lines = bullets(ka)
            second = bullets(kb)
        final = sp.get("crit") or crit or end
        nxt = "KRYTERIA PRZEJŚCIA DO FAZY %d:" % (o + 1)
        parts = ["\n".join(base_lines).strip()]
        if mid:
            parts.append("ZANIM ZACZNIESZ DRUGĄ POŁOWĘ FAZY:\n" + "\n".join("• " + m for m in mid))
        if second:
            parts.append("W DRUGIEJ POŁOWIE FAZY:\n" + "\n".join(second).strip())
        if final and o < max(x["o"] for x in phases if x["prot"] == prot):
            parts.append(nxt + "\n" + "\n".join("• " + clean_item(c) for c in final))
        rules = "\n\n".join(x for x in parts if x)
        if rules.strip() != (p["rules"] or "").strip():
            new["rules"] = rules
    if new:
        result[p["id"]] = new
        report.append((prot, o, new))

json.dump(result, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fazy_nowe.json"), "w"), ensure_ascii=False, indent=1)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "fazy_podglad.md"), "w") as f:
    for prot, o, new in report:
        f.write(f"## {prot} — faza {o}\n")
        for k, v in new.items():
            f.write(f"**{k}:**\n```\n{v}\n```\n")
print(len(result), "faz do zmiany")
