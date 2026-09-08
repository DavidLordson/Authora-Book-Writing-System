# Manuscript markup format

The manuscript is a single plain-text file (`.md`) written in a tiny line-based
grammar. `scripts/build_book.js` parses it into a formatted `.docx`. Keeping the
prose in this format (rather than editing the `.docx` by hand) means revisions
are quick and the layout is regenerated identically every time.

One marker per line. Blank lines are ignored, so use them freely for your own
readability. Do not use Markdown emphasis (`*`, `_`, `#` beyond the ones below);
they are not interpreted and will appear literally.

| Marker | Line looks like | Renders as |
|---|---|---|
| Chapter | `# One\|Past Finding Out` | new page, "Chapter One", the title, a rule |
| Subheading | `## The Cost Of Choosing` | bold section heading within the chapter |
| Scripture | `> For God so loved the world...` | indented italic block quotation |
| Citation | `>> John 3:16` | right-aligned reference under the quotation |
| Litany line | `- I choose the way of the Lord.` | indented italic line, for prayers/declarations |
| Body | `There is a prayer in Exodus...` | ordinary justified paragraph |

## Rules that matter to the parser

- **Chapter heading** is `# Label|Title`. The label is the chapter number word
  ("One", "Two", …) and becomes "Chapter One" above the title. The title is what
  appears in the Table of Contents. The pipe `|` separates them. Anything before
  the first `# ` line is ignored, so a stray document title at the top is safe.
- **Citation follows its scripture.** Put the `>> Ref` line immediately after the
  `> quotation` it belongs to. It is styled as the attribution for that quote.
- **A scripture block is one line.** Even a long passage spanning several verses
  goes on a single line. Do not wrap it across multiple `>` lines, or each line
  becomes a separate indented block.
- **First-line indent is automatic.** The first body paragraph after any heading,
  scripture, citation, or litany line is flush left; subsequent consecutive body
  paragraphs get a first-line indent. You do not manage this yourself — just
  write paragraphs in reading order.

## Example

```
# Three|More Than A Miracle Seeker

I want to ask you a question, and I want you to sit with it.

Are you following Jesus, or are you serving Him for the bread and the fish?

## The Generation That Sought A Sign

In the days of Jesus there was a crowd that wanted to see something.

> But he answered and said unto them, An evil and adulterous generation seeketh after a sign; and there shall no sign be given to it, but the sign of the prophet Jonas.
>> Matthew 12:39

That is strong language from the gentlest man who ever lived.

- I choose the way of the Lord.
- Not the bread and the fish.
```

## Scripture and style reminders (enforced by you, not the parser)

- Quote scripture in the translation set in `book.json` (`scriptureTranslation`),
  KJV by default. Verify each reference — a wrong book/chapter is easy to carry
  over from source notes and the parser cannot catch it.
- No em dashes (—) or en dashes (–) anywhere in the manuscript. Use plain
  sentences joined with conjunctions, or a full stop. Check with:
  `grep -n '[—–]' manuscript.md` — it should return nothing.
- Match the tone of the source document (sermon, testimony, teaching). Keep
  paragraphs natural and varied in length, not uniform or robotic.
