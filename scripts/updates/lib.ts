/**
 * Reading situation updates (src/content/updates/<locale>/<date>.md) for the
 * checks that stand between an automatic update and the live site: the unit
 * tests (tests/unit/updates-automatic.test.ts) and `npm run check-update`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

export const UPDATES = 'src/content/updates';

export interface UpdateFile {
  data: { sources: string[]; keyPoints: string[]; automatic?: boolean };
  /** Key points, then every paragraph and list item, in order. */
  blocks: string[];
}

/** Paragraphs and list items of a page, in order, without headings. */
function bodyBlocks(body: string): string[] {
  const out: string[] = [];
  for (const chunk of body.split(/\n\s*\n/)) {
    const lines = chunk.trim().split('\n');
    if (!lines[0] || lines[0].startsWith('#')) continue;
    for (const line of lines) {
      if (out.length === 0 || line === lines[0] || /^(- |\d+\. )/.test(line)) out.push(line);
      else out[out.length - 1] += ` ${line.trim()}`;
    }
  }
  return out;
}

export function readUpdate(locale: string, slug: string): UpdateFile {
  const text = readFileSync(join(UPDATES, locale, `${slug}.md`), 'utf8');
  const end = text.indexOf('\n---', 3);
  const data = parse(text.slice(4, end)) as UpdateFile['data'];
  return { data, blocks: [...data.keyPoints, ...bodyBlocks(text.slice(end + 4))] };
}

/**
 * The figures in a text, whatever the language's way of writing them:
 * "13,875", "13 875" and "13875" are the same number, and so are "78.9%" and
 * "78,9 %". Whole numbers under 13 are left out, because some languages write
 * them as words. So are Chinese months ("12 月"), which others write as names.
 */
export function figuresIn(text: string): number[] {
  const flat = text
    .replace(/\[\[[^\]]+\]\]/g, ' ')
    .replace(/\]\([^)]*\)/g, '] ')
    .replace(/\d+\s*月/g, ' ')
    .replace(/(\d)[\u0020\u00a0\u202f,](?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d),(?=\d)/g, '$1.');
  return (flat.match(/\d+(?:\.\d+)?/g) ?? [])
    .map(Number)
    .filter((n) => n >= 13 || !Number.isInteger(n))
    .sort((a, b) => a - b);
}

/** The words around a number's first appearance in a source, in any of the usual spellings, or undefined. */
export function quoteAround(source: string, figure: number): string | undefined {
  const [whole, decimals] = String(figure).split('.') as [string, string?];
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '[\\s\\u00a0\\u202f.,]?');
  const match = new RegExp(`(?<![\\d])${grouped}${decimals ? `[.,]${decimals}(?!\\d)` : '(?!\\d|[.,]\\d)'}`).exec(source);
  if (!match) return undefined;
  return source.slice(Math.max(0, match.index - 60), match.index + match[0].length + 45).replace(/\s+/g, ' ').trim();
}

/** A line that only sends the reader to another page of the site makes no claim of its own. */
export const isSeeAlso = (block: string) => /\]\((\.\.\/|\/)/.test(block) && !block.includes('[[');
