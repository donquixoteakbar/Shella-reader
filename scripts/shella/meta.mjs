/**
 * Metadata and reading-time helpers matching Shella Reader's exact HTML logic.
 */

import { WORDS_PER_MINUTE } from './config.mjs';

/**
 * Parses `---META--- ... ---ENDMETA---` block from a book's `desc` field.
 * Mirrors `parseBookMeta(b)` in Shella Reader.
 */
export function parseBookMeta(book) {
  let desc = book?.desc || '';
  const meta = {
    genre: book?.genre || '',
    tagline: book?.tagline || '',
    nuansa: book?.nuansa || '',
  };

  const match = desc.match(/---META---\n([\s\S]*?)\n---ENDMETA---\n/);
  if (match) {
    const lines = match[1].split('\n');
    for (const line of lines) {
      if (line.startsWith('GENRE::') && line.length > 7) {
        meta.genre = line.substring(7);
      }
      if (line.startsWith('TAGLINE::') && line.length > 9) {
        meta.tagline = line.substring(9);
      }
      if (line.startsWith('NUANSA::') && line.length > 8) {
        meta.nuansa = line.substring(8);
      }
    }
    desc = desc.replace(match[0], '');
  }

  return { desc, ...meta };
}

/**
 * Formats metadata and synopsis into the `desc` string expected by Shella Reader.
 */
export function formatBookDesc({ genre = '', tagline = '', nuansa = '', synopsis = '' }) {
  const clean = (val) => String(val || '').replace(/\r?\n/g, ' ').trim();
  const metaStr =
    `---META---\n` +
    `GENRE::${clean(genre)}\n` +
    `TAGLINE::${clean(tagline)}\n` +
    `NUANSA::${clean(nuansa)}\n` +
    `---ENDMETA---\n`;
  return metaStr + String(synopsis || '').trim();
}

/**
 * Counts whitespace-delimited words using the exact logic in Shella Reader.
 */
export function countWords(text) {
  if (!text) return 0;
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

/**
 * Estimates reading time in minutes (180 WPM, rounded up), matching Shella Reader.
 */
export function estimateMinutes(text) {
  const words = countWords(text);
  if (words === 0) return 0;
  return Math.ceil(words / WORDS_PER_MINUTE);
}
