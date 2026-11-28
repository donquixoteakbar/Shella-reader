/**
 * Offline unit tests verifying Shella Reader compatibility, reading time math,
 * SVG cover generation, and 15-chapter rotation state machine.
 */

import assert from 'node:assert/strict';
import {
  AUTO_BOOK_PREFIX,
  MAX_CHAPTERS_PER_NOVEL,
  MIN_WORDS,
  TARGET_WORDS,
} from './shella/config.mjs';
import { generateCoverDataUri } from './shella/cover.mjs';
import {
  countWords,
  estimateMinutes,
  formatBookDesc,
  parseBookMeta,
} from './shella/meta.mjs';
import { decideNextAction, selectNextGenre } from './daily-novel.mjs';

// 1. Metadata round-trip matching Shella Reader's parseBookMeta
const desc = formatBookDesc({
  genre: 'Percintaan',
  tagline: 'Di bawah hujan senja, dua nama bertemu.',
  nuansa: '',
  synopsis: 'Akbar dan Shella belajar memahami arti pulang.',
});
const parsed = parseBookMeta({ desc });
assert.equal(parsed.genre, 'Percintaan');
assert.equal(parsed.tagline, 'Di bawah hujan senja, dua nama bertemu.');
assert.equal(parsed.nuansa, '');
assert.equal(parsed.desc, 'Akbar dan Shella belajar memahami arti pulang.');

// 2. Reading time calculation (180 WPM, ceil) => 15 minutes
const sample15Min = Array.from({ length: TARGET_WORDS }, (_, i) => `kata${i}`).join(' ');
assert.equal(countWords(sample15Min), TARGET_WORDS);
assert.equal(estimateMinutes(sample15Min), 15);
const sampleMin = Array.from({ length: MIN_WORDS }, (_, i) => `kata${i}`).join(' ');
assert.equal(estimateMinutes(sampleMin), 15);

// 3. Cover generator includes age rating ("ANAK-ANAK" / "REMAJA") and escapes XML
const kidsCoverUri = generateCoverDataUri({
  title: 'Akbar & Shella: Pulau Bintang <Edisi 1>',
  author: 'Pena Langit',
  genre: 'Dongeng Sebelum Tidur',
  ageGroup: 'Anak-anak',
  subtitle: 'Mimpi indah sebelum terlelap',
  motif: 'moon',
});
assert.ok(kidsCoverUri.startsWith('data:image/svg+xml;base64,'));
const kidsSvg = Buffer.from(kidsCoverUri.split(',')[1], 'base64').toString('utf8');
assert.ok(kidsSvg.includes('UMUR: ANAK-ANAK'));
assert.ok(kidsSvg.includes('&amp;'));
assert.ok(!kidsSvg.includes('<Edisi'));

const teenCoverUri = generateCoverDataUri({
  title: 'Detak Waktu',
  author: 'Senja',
  genre: 'Superhero',
  ageGroup: 'Remaja',
  subtitle: 'Melindungi kota dan hatinya',
  motif: 'bolt',
});
const teenSvg = Buffer.from(teenCoverUri.split(',')[1], 'base64').toString('utf8');
assert.ok(teenSvg.includes('UMUR: REMAJA'));

// 4. State machine: ignores manual novels, appends up to 15, then starts a new novel
const manualBook = { id: 'book_1700000000000', title: 'Manual', chapters: [{ title: '1', content: 'hi' }] };
const d0 = decideNextAction([manualBook]);
assert.equal(d0.mode, 'new_novel');

const auto14 = {
  id: `${AUTO_BOOK_PREFIX}1000`,
  title: 'Auto 1',
  desc: formatBookDesc({ genre: 'Percintaan', synopsis: 'test' }),
  chapters: Array.from({ length: 14 }, (_, i) => ({ title: `B${i + 1}`, content: 'x' })),
};
const d1 = decideNextAction([manualBook, auto14]);
assert.equal(d1.mode, 'append_chapter');
assert.equal(d1.targetBook.id, auto14.id);

const auto15 = {
  ...auto14,
  chapters: Array.from({ length: MAX_CHAPTERS_PER_NOVEL }, (_, i) => ({ title: `B${i + 1}`, content: 'x' })),
};
const d2 = decideNextAction([manualBook, auto15]);
assert.equal(d2.mode, 'new_novel');

const nextGenre = selectNextGenre([auto15], () => 0);
assert.notEqual(nextGenre.genre, 'Percintaan');

console.log('ALL TESTS PASSED');
