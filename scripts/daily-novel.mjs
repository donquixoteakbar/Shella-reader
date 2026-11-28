/**
 * Daily automated novelist entry point.
 * - Creates a brand new novel (cover + metadata + Bab 1) if no active auto-novel has < 15 chapters.
 * - Otherwise appends the next chapter (up to Bab 15) with ~15 minutes reading time (~2600 words).
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUTO_BOOK_PREFIX,
  GENRES,
  MAX_CHAPTERS_PER_NOVEL,
} from './shella/config.mjs';
import { generateCoverDataUri } from './shella/cover.mjs';
import { generateChapter, generateNovelPlan } from './shella/gemini.mjs';
import { formatBookDesc, parseBookMeta } from './shella/meta.mjs';
import { fetchBooks, upsertBook } from './shella/supabase.mjs';

/**
 * Picks the next genre/age spec while avoiding repeating the most recent auto-novels.
 */
export function selectNextGenre(autoBooks, randomFn = Math.random) {
  const recentGenres = autoBooks
    .slice(0, 3)
    .map((b) => parseBookMeta(b).genre.toLowerCase());

  const candidates = GENRES.filter(
    (g) => !recentGenres.includes(g.genre.toLowerCase())
  );
  const pool = candidates.length > 0 ? candidates : GENRES;
  return pool[Math.floor(randomFn() * pool.length)];
}

/**
 * Determines whether to append a chapter to an ongoing auto-novel or start a new novel.
 */
export function decideNextAction(allBooks) {
  const autoBooks = (allBooks || [])
    .filter((b) => String(b.id || '').startsWith(AUTO_BOOK_PREFIX))
    .sort((a, b) => {
      const tsA = Number(String(a.id).replace(AUTO_BOOK_PREFIX, '')) || 0;
      const tsB = Number(String(b.id).replace(AUTO_BOOK_PREFIX, '')) || 0;
      return tsB - tsA;
    });

  const latest = autoBooks[0] || null;
  if (!latest || (latest.chapters?.length || 0) >= MAX_CHAPTERS_PER_NOVEL) {
    return { mode: 'new_novel', latestAutoBook: latest, autoBooks };
  }
  return { mode: 'append_chapter', targetBook: latest, autoBooks };
}

function resolveGenreSpecForBook(book) {
  const meta = parseBookMeta(book);
  const match = GENRES.find(
    (g) => g.genre.toLowerCase() === meta.genre.toLowerCase()
  );
  return match || GENRES[0];
}

async function main() {
  const isDryRun = process.argv.includes('--dry-run');
  console.log(`[Shella Auto-Novelist] Starting run (dryRun=${isDryRun})...`);

  const allBooks = await fetchBooks();
  console.log(`Fetched ${allBooks.length} books from Supabase.`);

  const decision = decideNextAction(allBooks);

  if (decision.mode === 'new_novel') {
    const genreSpec = selectNextGenre(decision.autoBooks);
    console.log(
      `Creating NEW novel -> Genre: ${genreSpec.genre} | Umur: ${genreSpec.ageGroup}`
    );

    const plan = await generateNovelPlan({
      genreSpec,
      existingBooks: allBooks,
    });

    const cover = generateCoverDataUri({
      title: plan.title,
      author: plan.author,
      genre: genreSpec.genre,
      ageGroup: genreSpec.ageGroup,
      subtitle: plan.infoValue,
      motif: genreSpec.motif,
      palette: genreSpec.palette,
    });

    const newBook = {
      id: `${AUTO_BOOK_PREFIX}${Date.now()}`,
      title: plan.title,
      author: plan.author,
      desc: formatBookDesc({
        genre: genreSpec.genre,
        tagline: plan.infoType === 'tagline' ? plan.infoValue : '',
        nuansa: plan.infoType === 'nuansa' ? plan.infoValue : '',
        synopsis: plan.synopsis,
      }),
      cover,
      chapters: [],
    };

    const ch1 = await generateChapter({
      book: newBook,
      genreSpec,
      chapterNumber: 1,
    });

    newBook.chapters.push({ title: ch1.title, content: ch1.content });
    console.log(
      `Generated "${newBook.title}" - Bab 1: "${ch1.title}" (${ch1.wordCount} kata, ~${ch1.estimatedMinutes} mnt)`
    );

    if (!isDryRun) {
      await upsertBook(newBook);
      console.log(`Saved new novel ${newBook.id} to Supabase.`);
    }
    return;
  }

  const targetBook = decision.targetBook;
  const nextChapNum = (targetBook.chapters?.length || 0) + 1;
  const genreSpec = resolveGenreSpecForBook(targetBook);

  console.log(
    `Appending Bab ${nextChapNum}/${MAX_CHAPTERS_PER_NOVEL} to "${targetBook.title}" (${targetBook.id})`
  );

  const chapter = await generateChapter({
    book: targetBook,
    genreSpec,
    chapterNumber: nextChapNum,
  });

  const updatedBook = {
    ...targetBook,
    chapters: [
      ...(targetBook.chapters || []),
      { title: chapter.title, content: chapter.content },
    ],
  };

  console.log(
    `Generated Bab ${nextChapNum}: "${chapter.title}" (${chapter.wordCount} kata, ~${chapter.estimatedMinutes} mnt)`
  );

  if (!isDryRun) {
    await upsertBook(updatedBook);
    console.log(`Updated ${updatedBook.id} in Supabase.`);
  }
}

const isExecutedDirectly =
  process.argv[1] &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isExecutedDirectly) {
  main().catch((err) => {
    console.error('[ERROR]', err);
    process.exit(1);
  });
}
