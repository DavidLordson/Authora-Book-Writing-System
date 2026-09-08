# Build pipeline: from markup to a verified .docx

This explains how to turn a finished manuscript into the deliverable and, just
as important, *why* each step is there. The goal is a book that opens correctly
in Microsoft Word, is A5, and lands between 90 and 120 pages — verified, not
estimated.

## 1. Prerequisites

The build needs the `docx` npm package. Install it in the working directory if
`require('docx')` fails:

```bash
npm install docx
```

Rendering to count pages needs LibreOffice Writer plus a hyphenation dictionary
and Poppler. In a fresh container these are often missing; install once:

```bash
apt-get update && apt-get install -y libreoffice-writer poppler-utils hyphen-en-us
```

Why each one:
- **libreoffice-writer** — `libreoffice-core` alone cannot open a `.docx`
  ("source file could not be loaded"). Writer is the component that converts.
- **hyphen-en-us** — without the dictionary, LibreOffice ignores the document's
  hyphenation setting and justified text on the narrow A5 measure opens loose,
  gappy lines. Installing it makes the rendered PDF match how Word will hyphenate.
- **poppler-utils** — `pdfinfo` counts pages; `pdftoppm` rasterizes pages so you
  can actually look at the layout.

## 2. Configure the book

Write a `book.json` (see `assets`/your project for a template). Fields:

```json
{
  "title": "God's Ways",
  "subtitle": "From Seeking His Hand to Seeking His Heart",
  "author": "Tina Suwa",
  "publisher": "Authora",
  "year": 2026,
  "isbn": "000-0-0000-0000-0 (Demo)",
  "scriptureTranslation": "King James Version",
  "trim": "a5",
  "font": "Garamond"
}
```

Leave `isbn` containing the word "Demo" and the copyright page auto-adds the
placeholder disclaimer. `trim` accepts `a5` (default), `digest`, `letter`, `a4`.
Omit `margins` to use the tuned A5 defaults.

## 3. Build

```bash
node <skill>/scripts/build_book.js book.json manuscript.md "Title - Author.docx"
```

It prints the trim, chapter count, and per-chapter word counts, then reminds you
to count pages.

## 4. Count pages — this is the acceptance test

```bash
bash <skill>/scripts/count_pages.sh "Title - Author.docx"
```

It renders to PDF and prints the page count with an IN RANGE / OUT OF RANGE
verdict against 90–120. **Do not skip this and do not estimate from word count.**
On A5 with these settings the book runs roughly 200–215 words per rendered page,
but that ratio drifts with chapter breaks (each chapter starts a fresh page and
spends most of one on its title), so only a real render is trustworthy.

If it is out of range, expand or tighten the manuscript and rebuild. Expanding
means developing the material — more illustration, another supporting passage,
deeper exposition — never padding with repetition or filler. Tightening means
cutting what does not earn its place. Then re-count. Iterate until in range.

## 5. Look at it

Numbers are not enough; render a few pages and read them:

```bash
cd <out_dir>
pdftoppm -jpeg -r 80 -f 1 -l 6 "Title - Author.pdf" pg   # front matter + ch.1 open
```

Then open the `pg-*.jpg` images. Check specifically:
- **Title page and copyright page** — title, author, publisher, the demo ISBN
  line, the KJV note.
- **Table of contents** — dot leaders must actually render and titles must sit in
  a straight column. (An earlier version used positional tabs that vanished on
  render; the script now uses left+right tab stops with a dot leader, which is
  reliable. If you ever see the leaders disappear, that is the thing to check.)
- **A body page** — justified text should be even, without rivers of white space
  (that is the hyphenation dictionary doing its job).

## 6. Verify content integrity

A quick round-trip check that every manuscript block made it into the file and
that no dashes crept in:

```bash
grep -n '[—–]' manuscript.md            # must print nothing
```

For a fuller check, unzip the `.docx` and confirm each source paragraph's text is
present in `word/document.xml`, and that `<w:pgSz>` equals the intended trim
(A5 = 8391 x 11906 twips). This catches a truncated build or a wrong page size
before the book goes to the user.

## 7. Deliver

Confirm final word count, chapter count, and the verified page count with the
user, then hand over the `.docx`. Keep `book.json`, `manuscript.md`, and the
build script in the repo so the book can be rebuilt or revised without redoing
any formatting by hand.
