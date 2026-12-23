"""Badania z Europe PMC (oficjalne API; strony PubMed/PMC blokują boty, nie obchodzimy tego).
  python3 -I epmc.py szukaj 'TITLE:"low back pain" AND TITLE:"meta-analysis" AND TITLE:exercise' [ile]
  python3 -I epmc.py tekst PMC7719906 'wyrażenie regularne'   # fragmenty pełnego tekstu (open access)
"""
import sys, json, re, html, urllib.request, urllib.parse
B = "https://www.ebi.ac.uk/europepmc/webservices/rest/"
def get(u): return urllib.request.urlopen(urllib.request.Request(B + u, headers={"User-Agent": "Mozilla/5.0"}), timeout=40).read().decode()
czysc = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"</?[a-zA-Z][^>]*>", " ", s or "")))
if sys.argv[1] == "szukaj":
    n = sys.argv[3] if len(sys.argv) > 3 else "5"
    for x in json.loads(get(f"search?format=json&resultType=core&pageSize={n}&query=" + urllib.parse.quote(sys.argv[2])))["resultList"]["result"]:
        print("-", x.get("title"), "|", x.get("authorString", "")[:60], "|", x.get("journalInfo", {}).get("journal", {}).get("title"), x.get("pubYear"), "|", x.get("doi"), "|", x.get("pmcid"), "\n ", czysc(x.get("abstractText")), "\n")
else:
    t = re.sub(r"</t[dh]>", " | ", get(sys.argv[2] + "/fullTextXML")); t = czysc(t)
    for m in list(re.finditer(sys.argv[3], t, re.I))[:12]: print("..", t[max(0, m.start() - 300):m.end() + 400], "\n")
