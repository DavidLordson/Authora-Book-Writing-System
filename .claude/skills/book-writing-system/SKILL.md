---
name: book-writing-system
description: >-
  Turn a source document (a blurb, sermon notes, a transcript, testimony,
  teaching, or outline) into a finished, print-ready book manuscript delivered
  as an A5 Word (.docx) file. Use this skill whenever the user wants to write,
  ghostwrite, structure, format, or compile a BOOK or booklet from source
  material — including any request that mentions writing a book, turning
  notes/a sermon/a transcript into a book, chapters, a manuscript, front matter,
  an ISBN or copyright page, or a table of contents. It runs a strict staged
  workflow with approval gates (title first, then chapter structure, then
  writing), defaults scripture to the King James Version, forbids em dashes,
  and produces a book of 90 to 120 A5 pages verified by rendering. Trigger it
  even when the user does not say the word "skill", as long as the underlying
  task is producing a book from source content.
---

# Book Writing System

Convert a source document into a complete book manuscript, formatted as a
print-ready A5 `.docx`. The work moves through five stages **in order**, with
hard stops for approval at stages 1 and 2. The stops exist because the title and
the chapter structure are the two decisions that everything else is built on;
guessing them and pressing ahead wastes a whole draft.

## Before anything: get the source

The user supplies source material — a blurb, transcript, sermon or teaching
notes, testimony, or outline. If it is a `.docx`, extract its text with the
`docx` skill's approach (`pandoc -t markdown`, or unzip and read
`word/document.xml`). Read the **entire** source before proposing anything; the
title and structure must come from what is actually there, not the first page.

Also collect, asking only if missing: **author name** and **publisher**. Never
invent these. Note any preference on Bible translation (KJV is the default) and
whether the user wants chapters one at a time or the full manuscript in one pass.

## Stage 1 — Title proposal (STOP for approval)

Propose 3 to 5 candidate titles, each with an optional subtitle, drawn from the
themes and voice of the source. Recommend one and say why in a sentence. Then
**stop and wait**. Do not propose structure and do not write any chapter until
the user confirms a title. This is a real gate, not a formality.

## Stage 2 — Structure proposal (STOP for approval)

Once the title is set, propose a chapter list: each chapter a title plus a
one-line description. Shape the list to follow the source's own movement, so the
book has an arc rather than a pile of points. Then **stop and wait** for
approval. Adjust and re-propose if asked. Only after the user approves the list
do you write full chapters.

## Stage 3 — Front matter

Generate, in this exact order:

1. **Title page** — title, subtitle, author, publisher.
2. **Copyright / ISBN page** — title, author, `Copyright © [year] by [author]`,
   "All rights reserved", the demo ISBN marked as a placeholder
   (`ISBN: 000-0-0000-0000-0 (Demo)`), the scripture-translation note, and a
   publisher line. This page is **required**, not optional.
3. **Table of contents** — generated from the approved chapter list, with page
   number placeholders.

The build script (Stage 5) produces all three automatically from `book.json` and
the manuscript, so you do not hand-format them. You only need the details right.

## Stage 4 — Write the chapters

Write into a single manuscript file using the lightweight markup in
`references/manuscript-format.md` (read it before writing). Hold to these,
because they are what make the book read like the person and not like a machine:

- **Scripture in the King James Version by default**, unless the user chose
  another translation. Verify every reference; a wrong book or chapter number is
  the easiest error to inherit from source notes, and nothing downstream catches
  it. Quote the chosen translation's actual wording, not a paraphrase.
- **No em dashes and no en dashes.** Use plain, connected sentences joined with
  conjunctions, or end the sentence. This is a firm stylistic requirement of this
  house style; check with `grep -n '[—–]'` and fix any that appear.
- **Match the tone and voice of the source** — sermon, testimony, teaching,
  whatever it is. Preserve the author's first-person address, their idioms, their
  prophetic or pastoral cadence. You are giving their voice a book, not replacing
  it with yours.
- **Keep paragraphs natural.** Vary length. Avoid the uniform, evenly-sized
  paragraphs and the inflated connective phrasing that mark generated text.

Write to the length the page target needs (see Stage 5). If asked for the full
manuscript in one pass, write every chapter; if asked for one at a time, write
one and stop for review.

## Stage 5 — Compile, verify, and deliver

Full mechanics and the reasoning behind each step are in
`references/build-pipeline.md`. Read it the first time. In brief:

1. Ensure the `docx` npm package is installed (`npm install docx` if needed).
2. Write a `book.json` from `assets/book.template.json`.
3. Build: `node scripts/build_book.js book.json manuscript.md "Title - Author.docx"`
4. **Count pages by rendering** — this is the acceptance test, not an estimate:
   `bash scripts/count_pages.sh "Title - Author.docx"`. The first run in a fresh
   container may need `apt-get install -y libreoffice-writer poppler-utils hyphen-en-us`.
5. If outside 90–120 pages, develop or tighten the manuscript (never pad with
   filler) and rebuild until it is in range.
6. Render a few pages to images and actually look at them — title page, copyright
   page, table of contents (the dot leaders must show), and a body page.
7. Confirm final word count, chapter count, and the verified page count with the
   user, then deliver the `.docx`.

## The hard rules (hold these on every book)

These are the non-negotiables of the house style. Everything else is judgment.

- Pause for approval at Stage 1 and Stage 2. Never assume the title or structure
  and skip ahead.
- Scripture defaults to KJV unless the user says otherwise.
- Always include the demo ISBN/copyright page and the table of contents. They are
  required front matter.
- Ask for missing details (author, publisher) rather than inventing them.
- Page size is **A5** (148 x 210 mm).
- The finished book is **90 to 120 pages**, verified by rendering the document,
  not estimated from word count.
- No em dashes.
