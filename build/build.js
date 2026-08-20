const fs = require('fs');
const d = require('docx');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  PageBreak, Footer, PageNumber, TabStopType, LevelFormat, convertInchesToTwip,
  Tab, LeaderType, BorderStyle,
} = d;

const TITLE = "God's Ways";
const SUBTITLE = 'From Seeking His Hand to Seeking His Heart';
const AUTHOR = 'Tina Suwa';
const PUBLISHER = 'Authora';
const YEAR = 2026;
const SERIF = 'Garamond';

const src = fs.readFileSync('manuscript/manuscript.md', 'utf8');

// ---- parse ----
const chapters = [];
let cur = null;
for (const rawLine of src.split('\n')) {
  const line = rawLine.trim();
  if (!line) continue;
  if (line.startsWith('# ')) {
    const [num, title] = line.slice(2).split('|');
    cur = { num: num.trim(), title: title.trim(), blocks: [] };
    chapters.push(cur);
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

// ---- helpers ----
const P = (text, opts = {}) => new Paragraph({
  alignment: opts.align,
  spacing: opts.spacing,
  indent: opts.indent,
  border: opts.border,
  heading: opts.heading,
  children: [new TextRun({
    text,
    bold: opts.bold,
    italics: opts.italics,
    size: opts.size,
    color: opts.color,
    allCaps: opts.allCaps,
    font: SERIF,
    characterSpacing: opts.tracking,
  })],
});

const blank = (n = 1) => Array.from({ length: n }, () => new Paragraph({ text: '' }));

// ---- front matter ----
const titlePage = [
  ...blank(6),
  P(TITLE, { align: AlignmentType.CENTER, size: 44, bold: true, spacing: { after: 200 } }),
  P(SUBTITLE, { align: AlignmentType.CENTER, size: 22, italics: true, color: '444444', spacing: { after: 1000 } }),
  P(AUTHOR, { align: AlignmentType.CENTER, size: 24, spacing: { after: 120 } }),
  ...blank(8),
  P(PUBLISHER, { align: AlignmentType.CENTER, size: 20, allCaps: true, tracking: 30, color: '444444' }),
  new Paragraph({ children: [new PageBreak()] }),
];

const copyrightPage = [
  ...blank(10),
  P(TITLE, { align: AlignmentType.CENTER, size: 26, bold: true, spacing: { after: 80 } }),
  P(SUBTITLE, { align: AlignmentType.CENTER, size: 20, italics: true, spacing: { after: 320 } }),
  P(`Copyright © ${YEAR} by ${AUTHOR}`, { align: AlignmentType.CENTER, size: 20, spacing: { after: 80 } }),
  P('All rights reserved.', { align: AlignmentType.CENTER, size: 20, spacing: { after: 320 } }),
  P('No part of this publication may be reproduced, stored in a retrieval system, or transmitted in any form or by any means, electronic, mechanical, photocopying, recording or otherwise, without the prior written permission of the publisher.',
    { align: AlignmentType.CENTER, size: 18, color: '444444', spacing: { after: 320 } }),
  P('ISBN: 000-0-0000-0000-0 (Demo)', { align: AlignmentType.CENTER, size: 22, bold: true, spacing: { after: 60 } }),
  P('This ISBN is a placeholder for demonstration purposes only and is not a registered identifier.',
    { align: AlignmentType.CENTER, size: 17, italics: true, color: '666666', spacing: { after: 320 } }),
  P('Unless otherwise indicated, all scripture quotations are taken from the King James Version of the Holy Bible.',
    { align: AlignmentType.CENTER, size: 18, color: '444444', spacing: { after: 320 } }),
  P('Published by', { align: AlignmentType.CENTER, size: 18, color: '444444', spacing: { after: 60 } }),
  P(PUBLISHER, { align: AlignmentType.CENTER, size: 22, allCaps: true, tracking: 30, spacing: { after: 320 } }),
  P('Printed in the United States of America', { align: AlignmentType.CENTER, size: 17, color: '666666' }),
  new Paragraph({ children: [new PageBreak()] }),
];

const TOC_RIGHT = convertInchesToTwip(4.47); // text width at A5 with 0.68in margins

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
    indent: { left: convertInchesToTwip(1.4), right: convertInchesToTwip(1.4) },
    children: [new TextRun({ text: '' })],
  }),
  ...chapters.map((c) => tocEntry(c.num, c.title)),
];

// ---- body ----
const body = [];
chapters.forEach((c, ci) => {
  if (ci > 0) body.push(new Paragraph({ children: [new PageBreak()] }));
  body.push(...blank(2));
  body.push(P(`Chapter ${c.num}`, {
    align: AlignmentType.CENTER, size: 20, allCaps: true, tracking: 60,
    color: '666666', spacing: { after: 160 },
  }));
  body.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
    children: [new TextRun({ text: c.title, font: SERIF, size: 34, bold: true })],
  }));
  body.push(new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 400 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'BBBBBB', space: 8 } },
    indent: { left: convertInchesToTwip(1.5), right: convertInchesToTwip(1.5) },
    children: [new TextRun({ text: '' })],
  }));

  let afterBreak = true; // first paragraph after a heading gets no first-line indent
  c.blocks.forEach((b) => {
    if (b.type === 'sub') {
      body.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 400, after: 180 },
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
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 160, line: 300 },
        indent: afterBreak ? undefined : { firstLine: convertInchesToTwip(0.3) },
        children: [new TextRun({ text: b.text, font: SERIF, size: 22 })],
      }));
      afterBreak = false;
    }
  });
});

// ---- document ----
// A5 trim: 148 x 210 mm
const pageSetup = {
  size: { width: 8391, height: 11906 },
  margin: {
    top: convertInchesToTwip(0.6),
    bottom: convertInchesToTwip(0.65),
    left: convertInchesToTwip(0.68),
    right: convertInchesToTwip(0.68),
  },
};

const doc = new Document({
  creator: AUTHOR,
  hyphenation: { autoHyphenation: true, doNotHyphenateCaps: true, consecutiveHyphenLimit: 2 },
  title: `${TITLE}: ${SUBTITLE}`,
  description: `${TITLE}. ${SUBTITLE}. By ${AUTHOR}.`,
  styles: {
    default: {
      document: { run: { font: SERIF, size: 22 } },
    },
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
  fs.writeFileSync('Gods Ways - Tina Suwa.docx', buf);
  const words = chapters.reduce((n, c) =>
    n + c.blocks.reduce((m, b) => m + b.text.split(/\s+/).length, 0) + c.title.split(/\s+/).length, 0);
  console.log('Chapters:', chapters.length);
  console.log('Manuscript words (chapter text, excluding front matter):', words);
  chapters.forEach((c) => {
    const w = c.blocks.reduce((m, b) => m + b.text.split(/\s+/).length, 0);
    console.log(`  Ch ${c.num.padEnd(6)} ${c.title.padEnd(28)} ${w} words`);
  });
});
