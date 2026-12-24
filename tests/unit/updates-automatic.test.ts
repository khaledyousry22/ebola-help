/**
 * Situation updates written and published by the scheduled AI task
 * (`automatic: true`, since 24 December 2026) reach the site without the
 * editor's approval, so these tests stand in for part of that reading. The
 * editorial policy tells readers about them: keep both in step.
 */
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { figuresIn, isSeeAlso, quoteAround, readUpdate, UPDATES } from '../../scripts/updates/lib';
import { LOCALE_CODES } from '../../src/i18n';
import { citedIds } from '../../src/lib/citations';

const slugs = readdirSync(`${UPDATES}/en`)
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.replace(/\.md$/, ''))
  .filter((slug) => LOCALE_CODES.some((locale) => readUpdate(locale, slug).data.automatic))
  .sort();

describe('automatic situation updates', () => {
  it('are recognised', () => {
    expect(slugs[0]).toBe('2026-12-24');
  });

  for (const slug of slugs) {
    const en = readUpdate('en', slug);

    for (const locale of LOCALE_CODES) {
      const page = readUpdate(locale, slug);

      it(`${locale}/${slug} tells readers it was written automatically`, () => {
        expect(page.data.automatic).toBe(true);
      });

      it(`${locale}/${slug} gives the same figures as English, in the same places`, () => {
        expect(page.blocks.length).toBe(en.blocks.length);
        page.blocks.forEach((block, i) => {
          expect(figuresIn(block), `${locale}/${slug}: ${block}\nEnglish: ${en.blocks[i]}`).toEqual(figuresIn(en.blocks[i]!));
        });
      });

      it(`${locale}/${slug} names a source after every key point, paragraph and list item`, () => {
        for (const block of page.blocks) {
          if (!isSeeAlso(block)) expect(citedIds(block).length, block).toBeGreaterThan(0);
        }
      });

      it(`${locale}/${slug} has no em dash (the editor's style)`, () => {
        expect(page.blocks.filter((block) => block.includes('\u2014'))).toEqual([]);
      });
    }
  }
});

describe('figures in a text', () => {
  it('are the same number however each language writes them', () => {
    expect(figuresIn('13,875 cases (78.9%) on 23 December')).toEqual([23, 78.9, 13875]);
    expect(figuresIn('13 875 cas (78,9 %) le 23 décembre')).toEqual([23, 78.9, 13875]);
    expect(figuresIn('12 月 23 日 13875 例（78.9%）')).toEqual([23, 78.9, 13875]);
    expect(figuresIn('Six in 10 of 6974.[[drcSitrep223]] [21 days](../../health/contacts/)')).toEqual([21, 6974]);
  });

  it('are found in a source with the words around them', () => {
    const report = 'Depuis le début de l’épidémie, 13 875 cas confirmés, dont 6 974 décès ; Mutwanga (55,8 %), Beni 55 %';
    expect(quoteAround(report, 13875)).toContain('13 875 cas confirmés');
    expect(quoteAround(report, 55.8)).toContain('Mutwanga (55,8 %)');
    expect(quoteAround(report, 55)).toMatch(/Beni 55 %$/);
    expect(quoteAround(report, 97)).toBeUndefined();
  });
});
