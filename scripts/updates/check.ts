/**
 * Sets the figures of a situation update beside the official sources it cites.
 *
 *   npm run check-update -- 2026-12-24
 *
 * It opens every source in the update's list (the Ministry's PDF report, or
 * the WHO, Africa CDC or CDC page), looks for each figure of the English text
 * in the sources cited next to it, and prints the words around it. Whoever
 * publishes the update reads that list: the quoted words must say what the
 * update says. A figure that is not found, or that is found in words about
 * something else, must be a calculation from those sources (the difference
 * between two reports, a total over several days), and is worked out again.
 * Anything else is a mistake to correct before publishing. The unit tests
 * then make sure that the other five languages give the same figures.
 *
 * It only reports: it writes nothing. It ends with an error if a source
 * cannot be opened, because then its figures have not been checked.
 */
import { SOURCES, type SourceId } from '../../src/data/sources';
import { citedIds, stripCitations } from '../../src/lib/citations';
import { fetchBytes, fetchText } from '../news/lib/fetchers';
import { embeddedPdf, isMinistryPdf, pdfText } from '../outbreak/lib/drc';
import { figuresIn, quoteAround, readUpdate } from './lib';

const htmlText = (html: string) =>
  html
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;|&#8239;/g, ' ')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));

/** The text of a source: its PDF for the Ministry's reports, otherwise its page. */
async function sourceText(id: SourceId): Promise<{ url: string; text: string }> {
  const versions = SOURCES[id].versions as Partial<Record<string, { url: string }>>;
  const url = (versions['en'] ?? versions['fr'] ?? Object.values(versions)[0])!.url;
  const page = await fetchText(url, { timeoutMs: 60_000 });
  if (new URL(url).host !== 'insp.cd') return { url, text: htmlText(page) };
  const pdf = embeddedPdf(page);
  if (!pdf || !isMinistryPdf(pdf)) throw new Error('no PDF found on the report’s page');
  return { url: pdf, text: await pdfText(await fetchBytes(pdf, { timeoutMs: 90_000 })) };
}

const slug = process.argv[2];
if (!slug || !/^\d{4}-\d{2}-\d{2}$/.test(slug)) {
  console.error('Give the date of the update: npm run check-update -- 2026-12-24');
  process.exit(2);
}

const update = readUpdate('en', slug);
const texts = new Map<string, string>();
let unopened = 0;
for (const id of update.data.sources) {
  try {
    const { url, text } = await sourceText(id as SourceId);
    texts.set(id, text);
    console.log(`Opened ${id} (${text.length} characters): ${url}`);
  } catch (error) {
    unopened += 1;
    console.log(`COULD NOT OPEN ${id}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** Dates are left out here: the unit tests compare them between the languages. */
const DATES = /\b(?:\d{1,2} (?:to|and) )?\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December)(?: \d{4})?/g;

let figureCount = 0;
let notFound = 0;
for (const block of update.blocks) {
  const ids = [...new Set(citedIds(block))];
  const figures = [...new Set(figuresIn(block.replace(DATES, ' ')))];
  if (ids.length === 0 || figures.length === 0) continue;
  console.log(`\n${stripCitations(block)}`);
  for (const figure of figures) {
    figureCount += 1;
    const id = ids.find((source) => quoteAround(texts.get(source) ?? '', figure));
    if (!id) notFound += 1;
    console.log(id ? `  ${figure}  ${id}: "${quoteAround(texts.get(id)!, figure)}"` : `  ${figure}  NOT FOUND in ${ids.join(', ')}`);
  }
}
console.log(`\n${figureCount} figures: ${notFound} not found, ${unopened} source(s) not opened.`);
if (unopened > 0) process.exit(1);
