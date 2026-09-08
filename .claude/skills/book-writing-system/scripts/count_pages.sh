#!/usr/bin/env bash
# count_pages.sh — render a .docx to PDF with LibreOffice and report the page
# count. This is the ONLY reliable way to verify the 90–120 page rule; word
# counts do not predict pages closely enough on a small trim like A5.
#
# Usage: count_pages.sh <file.docx> [out_dir]
#
# On first use in a fresh container the required packages may be missing.
# Install them once with:
#   apt-get update && apt-get install -y libreoffice-writer poppler-utils hyphen-en-us
# libreoffice-writer  -> the actual .docx -> PDF converter (core alone can't)
# hyphen-en-us        -> hyphenation dictionary, so justified text matches Word
# poppler-utils       -> pdfinfo / pdftoppm for counting and page previews
set -euo pipefail

DOCX="${1:?usage: count_pages.sh <file.docx> [out_dir]}"
OUT="${2:-$(dirname "$DOCX")}"
PROFILE="/tmp/lo_profile_$$"

if ! command -v soffice >/dev/null 2>&1; then
  echo "LibreOffice not found. Install with:" >&2
  echo "  apt-get update && apt-get install -y libreoffice-writer poppler-utils hyphen-en-us" >&2
  exit 127
fi

mkdir -p "$OUT"
# A dedicated profile dir avoids clashes with any parallel soffice run.
soffice --headless -env:UserInstallation="file://$PROFILE" \
  --convert-to pdf --outdir "$OUT" "$DOCX" >/dev/null 2>&1

PDF="$OUT/$(basename "${DOCX%.docx}").pdf"
if [ ! -f "$PDF" ]; then
  echo "Conversion failed: no PDF produced. Is libreoffice-writer installed?" >&2
  exit 1
fi

if command -v pdfinfo >/dev/null 2>&1; then
  PAGES=$(pdfinfo "$PDF" | awk '/^Pages:/ {print $2}')
else
  # Fallback: parse the /Count entries in the PDF.
  PAGES=$(grep -a -o '/Count [0-9]\+' "$PDF" | awk '{print $2}' | sort -nr | head -1)
fi

echo "PDF:   $PDF"
echo "PAGES: $PAGES"
if [ "$PAGES" -ge 90 ] && [ "$PAGES" -le 120 ]; then
  echo "STATUS: IN RANGE (90-120)"
else
  echo "STATUS: OUT OF RANGE (target 90-120) — expand or tighten, then rebuild and re-count."
fi
