#!/usr/bin/env node
/*
 * build_book.js — compile a manuscript written in the lightweight book markup
 * (see references/manuscript-format.md) into a print-ready .docx.
 *
 * Usage:
 *   node build_book.js <book.json> <manuscript.md> [output.docx]
 *
 * If output.docx is omitted, it is derived from the title and author.
 * All layout is configurable through book.json; sensible A5 defaults are used
 * for anything left out. See references/build-pipeline.md for the why behind
 * each decision (A5 trim, hyphenation, dot-leader TOC, render-and-count).
 */
const fs = require('fs');
const path = require('path');
const d = require('docx');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  PageBreak, Footer, PageNumber, TabStopType, convertInchesToTwip,
  Tab, LeaderType, BorderStyle,
} = d;

// ---- inputs ----
const [cfgPath, mdPath, outArg] = process.argv.slice(2);
if (!cfgPath || !mdPath) {
  console.error('Usage: node build_book.js <book.json> <manuscript.md> [output.docx]');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const src = fs.readFileSync(mdPath, 'utf8');

// ---- config with defaults ----
const TITLE = cfg.title || 'Untitled';
const SUBTITLE = cfg.subtitle || '';
const AUTHOR = cfg.author || '';
const PUBLISHER = cfg.publisher || '';
const YEAR = cfg.year || new Date().getFullYear();
const SERIF = cfg.font || 'Garamond';
const ISBN = cfg.isbn || '000-0-0000-0000-0 (Demo)';
const TRANSLATION = cfg.scriptureTranslation || 'King James Version';
const PRINT_LINE = cfg.printLine || 'Printed in the United States of America';

// Trim presets in twips (1 inch = 1440). A5 is the house default.
const TRIMS = {
  a5: { width: 8391, height: 11906 },   // 148 x 210 mm
  letter: { width: 12240, height: 15840 },
  a4: { width: 11906, height: 16838 },
  digest: { width: 7920, height: 12240 }, // 5.5 x 8.5 in
};
const trim = TRIMS[(cfg.trim || 'a5').toLowerCase()] || TRIMS.a5;
const m = cfg.margins || {};
const margin = {
  top: convertInchesToTwip(m.top ?? 0.6),
  bottom: convertInchesToTwip(m.bottom ?? 0.65),
  left: convertInchesToTwip(m.left ?? 0.68),
  right: convertInchesToTwip(m.right ?? 0.68),
};
// Right tab position for the TOC dot leaders = text width between margins.
const TOC_RIGHT = trim.width - margin.left - margin.right;
const RULE_INSET = Math.round((trim.width - margin.left - margin.right) * 0.32);

const outPath = outArg || `${TITLE.replace(/[^\w ]+/g, '')} - ${AUTHOR}`.trim() + '.docx';

// ---- parse manuscript ----
// Block grammar (one per line, blank lines ignored):
//   # N|Title      chapter heading, N is the chapter label (e.g. "One")
//   ## Text        subheading
//   > Text         scripture / block quotation
//   >> Ref         citation, right-aligned under the preceding quotation
//   - Text         litany / prayer line, indented italic, no first-line indent
//   Text           ordinary body paragraph
const chapters = [];
let cur = null;
for (const rawLine of src.split('\n')) {
  const line = rawLine.trim();
  if (!line) continue;
  if (line.startsWith('# ')) {
    const [num, title] = line.slice(2).split('|');
    cur = { num: (num || '').trim(), title: (title || num || '').trim(), blocks: [] };
    chapters.push(cur);
  } else if (!cur) {
    continue; // ignore anything before the first chapter heading
  } else if (line.startsWith('>> ')) {
    cur.blocks.push({ type: 'cite', text: line.slice(3).trim() });
  } else if (line.startsWith('> ')) {
    cur.blocks.push({ type: 'scripture', text: line.slice(2).trim() });
  } else if (line.startsWith('## ')) {
    cur.blocks.push({ type: 'sub', text: line.slice(3).trim() });
  } else if (line.startsWith('- ')) {
    cur.blocks.push({ type: 'line', text: line.slice(2).trim() });
  } else {
    cur.blocks.push({ type: 'para', text: line });
  }
}
if (chapters.length === 0) {
  console.error('No chapters found. Each chapter must start with "# Label|Title".');
  process.exit(1);
}

// ---- helpers ----
const P = (text, opts = {}) => new Paragraph({
  alignment: opts.align,
  spacing: opts.spacing,
  indent: opts.indent,
  border: opts.border,
  heading: opts.heading,
  children: [new TextRun({
    text, bold: opts.bold, italics: opts.italics, size: opts.size,
    color: opts.color, allCaps: opts.allCaps, font: SERIF, characterSpacing: opts.tracking,
  })],
});
const blank = (n = 1) => Array.from({ length: n }, () => new Paragraph({ text: '' }));

// ---- front matter ----
const titlePage = [
  ...blank(6),
  P(TITLE, { align: AlignmentType.CENTER, size: 44, bold: true, spacing: { after: 200 } }),
  ...(SUBTITLE ? [P(SUBTITLE, { align: AlignmentType.CENTER, size: 22, italics: true, color: '444444', spacing: { after: 1000 } })] : [...blank(1)]),
  P(AUTHOR, { align: AlignmentType.CENTER, size: 24, spacing: { after: 120 } }),
  ...blank(8),
  ...(PUBLISHER ? [P(PUBLISHER, { align: AlignmentType.CENTER, size: 20, allCaps: true, tracking: 30, color: '444444' })] : []),
  new Paragraph({ children: [new PageBreak()] }),
];

const copyrightPage = [
  ...blank(10),
  P(TITLE, { align: AlignmentType.CENTER, size: 26, bold: true, spacing: { after: 80 } }),
  ...(SUBTITLE ? [P(SUBTITLE, { align: AlignmentType.CENTER, size: 20, italics: true, spacing: { after: 320 } })] : [...blank(1)]),
  P(`Copyright © ${YEAR} by ${AUTHOR}`, { align: AlignmentType.CENTER, size: 20, spacing: { after: 80 } }),
  P('All rights reserved.', { align: AlignmentType.CENTER, size: 20, spacing: { after: 320 } }),
  P('No part of this publication may be reproduced, stored in a retrieval system, or transmitted in any form or by any means, electronic, mechanical, photocopying, recording or otherwise, without the prior written permission of the publisher.',
    { align: AlignmentType.CENTER, size: 18, color: '444444', spacing: { after: 320 } }),
  P(`ISBN: ${ISBN}`, { align: AlignmentType.CENTER, size: 22, bold: true, spacing: { after: 60 } }),
  ...(/demo/i.test(ISBN) ? [P('This ISBN is a placeholder for demonstration purposes only and is not a registered identifier.',
    { align: AlignmentType.CENTER, size: 17, italics: true, color: '666666', spacing: { after: 320 } })] : [...blank(1)]),
  P(`Unless otherwise indicated, all scripture quotations are taken from the ${TRANSLATION} of the Holy Bible.`,
    { align: AlignmentType.CENTER, size: 18, color: '444444', spacing: { after: 320 } }),
  ...(PUBLISHER ? [
    P('Published by', { align: AlignmentType.CENTER, size: 18, color: '444444', spacing: { after: 60 } }),
    P(PUBLISHER, { align: AlignmentType.CENTER, size: 22, allCaps: true, tracking: 30, spacing: { after: 320 } }),
  ] : []),
  P(PRINT_LINE, { align: AlignmentType.CENTER, size: 17, color: '666666' }),
  new Paragraph({ children: [new PageBreak()] }),
];

const tocEntry = (label, title) => new Paragraph({
  spacing: { after: 220 },
  tabStops: [
    { type: TabStopType.LEFT, position: convertInchesToTwip(0.8) },
    { type: TabStopType.RIGHT, position: TOC_RIGHT, leader: LeaderType.DOT },
  ],
  children: [
    new TextRun({ text: label, font: SERIF, size: 18, allCaps: true, color: '777777', characterSpacing: 20 }),
    new TextRun({ children: [new Tab()], font: SERIF, size: 21 }),
    new TextRun({ text: title, font: SERIF, size: 21 }),
    new TextRun({ children: [new Tab()], font: SERIF, size: 21 }),
    new TextRun({ text: '00', font: SERIF, size: 20, color: '777777' }),
  ],
});

const tocPage = [
  ...blank(3),
  P('Contents', { align: AlignmentType.CENTER, size: 30, bold: true, spacing: { after: 100 } }),
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 480 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'BBBBBB', space: 6 } },
    indent: { left: RULE_INSET, right: RULE_INSET },
    children: [new TextRun({ text: '' })],
  }),
  ...chapters.map((c) => tocEntry(c.num, c.title)),
];

// ---- body ----
const body = [];
chapters.forEach((c, ci) => {
  if (ci > 0) body.push(new Paragraph({ children: [new PageBreak()] }));
  body.push(...blank(2));
  if (c.num) {
    body.push(P(`Chapter ${c.num}`, {
      align: AlignmentType.CENTER, size: 20, allCaps: true, tracking: 60, color: '666666', spacing: { after: 160 },
    }));
  }
  body.push(new Paragraph({
    heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: c.title, font: SERIF, size: 34, bold: true })],
  }));
  body.push(new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 400 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'BBBBBB', space: 8 } },
    indent: { left: RULE_INSET, right: RULE_INSET },
    children: [new TextRun({ text: '' })],
  }));

  let afterBreak = true; // first paragraph after a heading/quote gets no first-line indent
  c.blocks.forEach((b) => {
    if (b.type === 'sub') {
      body.push(new Paragraph({
        heading: HeadingLevel.HEADING_2, spacing: { before: 400, after: 180 },
        children: [new TextRun({ text: b.text, font: SERIF, size: 24, bold: true })],
      }));
      afterBreak = true;
    } else if (b.type === 'scripture') {
      body.push(new Paragraph({
        spacing: { before: 240, after: 60, line: 300 },
        indent: { left: convertInchesToTwip(0.3), right: convertInchesToTwip(0.2) },
        alignment: AlignmentType.LEFT,
        children: [new TextRun({ text: b.text, font: SERIF, size: 22, italics: true })],
      }));
      afterBreak = true;
    } else if (b.type === 'cite') {
      body.push(new Paragraph({
        spacing: { after: 280 },
        indent: { left: convertInchesToTwip(0.3), right: convertInchesToTwip(0.2) },
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: b.text, font: SERIF, size: 19, bold: true, color: '555555' })],
      }));
      afterBreak = true;
    } else if (b.type === 'line') {
      body.push(new Paragraph({
        spacing: { after: 120, line: 300 },
        indent: { left: convertInchesToTwip(0.3) },
        children: [new TextRun({ text: b.text, font: SERIF, size: 22, italics: true })],
      }));
      afterBreak = true;
    } else {
      body.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED, spacing: { after: 160, line: 300 },
        indent: afterBreak ? undefined : { firstLine: convertInchesToTwip(0.3) },
        children: [new TextRun({ text: b.text, font: SERIF, size: 22 })],
      }));
      afterBreak = false;
    }
  });
});

// ---- document ----
const pageSetup = { size: { width: trim.width, height: trim.height }, margin };

const doc = new Document({
  creator: AUTHOR,
  // Auto-hyphenation is essential on a narrow measure like A5: without it,
  // justified text opens ugly rivers of white space. See build-pipeline.md.
  hyphenation: { autoHyphenation: true, doNotHyphenateCaps: true, consecutiveHyphenLimit: 2 },
  title: SUBTITLE ? `${TITLE}: ${SUBTITLE}` : TITLE,
  description: `${TITLE}.${SUBTITLE ? ' ' + SUBTITLE + '.' : ''} By ${AUTHOR}.`,
  styles: {
    default: { document: { run: { font: SERIF, size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: SERIF, size: 34, bold: true, color: '000000' } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: SERIF, size: 24, bold: true, color: '000000' } },
    ],
  },
  sections: [
    { properties: { page: pageSetup }, children: [...titlePage, ...copyrightPage, ...tocPage] },
    {
      properties: { page: { ...pageSetup, pageNumbers: { start: 1 } } },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ children: [PageNumber.CURRENT], font: SERIF, size: 19, color: '666666' })],
          })],
        }),
      },
      children: body,
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(outPath, buf);
  const words = chapters.reduce((n, c) =>
    n + c.blocks.reduce((s, b) => s + b.text.split(/\s+/).length, 0) + c.title.split(/\s+/).length, 0);
  console.log(`Wrote: ${outPath}`);
  console.log(`Trim: ${cfg.trim || 'a5'} (${trim.width} x ${trim.height} twips)`);
  console.log(`Chapters: ${chapters.length}`);
  console.log(`Manuscript words (chapter text only): ${words}`);
  chapters.forEach((c) => {
    const w = c.blocks.reduce((s, b) => s + b.text.split(/\s+/).length, 0);
    console.log(`  ${String(c.num).padEnd(7)} ${c.title.padEnd(30)} ${w} words`);
  });
  console.log('\nNext: render to PDF and COUNT PAGES (see references/build-pipeline.md).');
});
