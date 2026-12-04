#!/usr/bin/env bash
set -euo pipefail

# Redacts the private phone number, tel: links, and extra metadata from Fatma's
# private CV PDF and writes the public copy to public/cv/Fatma_Hazem_CV.pdf.
#
# Note: The published copy also had its contact line re-set by hand in the
# embedded Lato font (email | Cairo, Egypt | Behance | LinkedIn) so the
# separators stay tidy. Rerunning this script produces a correct but plainer
# header; always inspect the rendered first page visually before publishing:
#   pdftoppm -png -r 80 -f 1 -l 1 public/cv/Fatma_Hazem_CV.pdf /tmp/cv-preview

in="${1:-_private/Fatma_Hazem_UIUX_Designer_CV.pdf}"
out="${2:-public/cv/Fatma_Hazem_CV.pdf}"

mkdir -p "$(dirname "$out")"

uv run --with pymupdf python - "$in" "$out" <<'PY'
import re
import sys
import pymupdf

in_path, out_path = sys.argv[1], sys.argv[2]

# Assemble phone digit pattern from pieces so the full number is never a literal.
p1, p2, p3 = "115", "813", "5896"
phone_re = re.compile(rf"\+?20?\s*0?{p1}\s*{p2}\s*{p3}|{p1}\s*{p2}\s*{p3}")
part_re = re.compile(rf"(?:^\+?20?0?{p1}$|^{p2}$|^{p3}$|{p1}{p2}{p3})")

doc = pymupdf.open(in_path)

for page in doc:
    words = page.get_text("words")
    line_text = " ".join(w[4] for w in words)

    # Search for full matches and matching word tokens on the page, then redact.
    targets = set(phone_re.findall(line_text))
    for w in words:
        token = w[4]
        if phone_re.search(token) or part_re.search(token):
            targets.add(token)

    for target in targets:
        for rect in page.search_for(target):
            page.add_redact_annot(rect, fill=(1, 1, 1))

    page.apply_redactions()

    # Remove any tel: hyperlinks.
    for link in list(page.get_links()):
        uri = link.get("uri") or ""
        if uri.lower().startswith("tel:"):
            page.delete_link(link)

doc.set_metadata(
    {
        "title": "Fatma Hazem CV",
        "author": "",
        "subject": "",
        "keywords": "",
        "creator": "",
        "producer": "",
        "creationDate": "",
        "modDate": "",
    }
)

doc.save(out_path, garbage=4, deflate=True, clean=True)
doc.close()
PY

# Assemble grep pattern from pieces so the full number is never a literal.
a="115"
b="813"
c="5896"
pattern="${a}${b}${c}|${a} ?${b} ?${c}"

if pdftotext "$out" - | grep -Eq "$pattern"; then
  echo "phone still present" >&2
  exit 1
fi

echo "Wrote phone-free CV to $out"
