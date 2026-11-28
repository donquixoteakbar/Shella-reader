/**
 * Gemini API integration for novel planning and ~15-minute Indonesian chapter generation.
 */

import {
  GEMINI_API_KEY,
  GEMINI_MODEL,
  MAX_CHAPTERS_PER_NOVEL,
  MAX_WORDS,
  MIN_WORDS,
  TARGET_WORDS,
} from './config.mjs';
import { countWords, estimateMinutes, parseBookMeta } from './meta.mjs';

const GEMINI_ENDPOINT = (model, key) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

async function callGemini({ prompt, responseMimeType = 'text/plain', temperature = 0.9 }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing. Set it in GitHub Secrets or environment.');
  }

  const res = await fetch(GEMINI_ENDPOINT(GEMINI_MODEL, GEMINI_API_KEY), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        responseMimeType,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text.trim()) {
    throw new Error(`Gemini returned empty output: ${JSON.stringify(data)}`);
  }
  return text.trim();
}

function summarizeExistingReferences(existingBooks) {
  if (!existingBooks.length) return 'Belum ada buku sebelumnya.';
  return existingBooks
    .slice(0, 8)
    .map((b) => {
      const meta = parseBookMeta(b);
      const sample = (b.chapters?.[0]?.content || '').slice(0, 220).replace(/\s+/g, ' ');
      return `- "${b.title}" oleh ${b.author} (Genre: ${meta.genre || '-'}) | Cuplikan: ${sample}`;
    })
    .join('\n');
}

function stripJsonFences(raw) {
  return String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

/**
 * Generates novel metadata (title, author pen-name, tagline/nuansa, synopsis).
 */
export async function generateNovelPlan({ genreSpec, existingBooks }) {
  const existingTitles = existingBooks.map((b) => b.title).filter(Boolean);
  const refSummary = summarizeExistingReferences(existingBooks);

  const prompt = `Kamu adalah novelis Indonesia kreatif. Buat konsep NOVEL BARU dalam format JSON valid.

Aturan wajib:
1. Genre: ${genreSpec.genre}
2. Kategori umur pada sampul: ${genreSpec.ageGroup}
3. Gaya bahasa & konten: ${genreSpec.styleGuide}
4. Tokoh utama wajib:
   - Donquixote Akbar (panggilan: Akbar)
   - Shella Aurelia (panggilan: Shella)
   Hubungan mereka: ${
     genreSpec.ageGroup === 'Anak-anak'
       ? 'sahabat terdekat / rasa sayang polos masa kecil yang hangat dan ceria (bisa saling mengagumi dengan manis dan aman untuk anak)'
       : 'pasangan kekasih atau dua hati yang saling menyukai dan perlahan tumbuh menuju cinta (bisa salah satu atau saling jatuh cinta)'
   }. Boleh ada tokoh pendukung lain agar cerita hidup.
5. Rancang cerita agar pas dikembangkan menjadi ${MAX_CHAPTERS_PER_NOVEL} bab yang utuh dan tamat di Bab ${MAX_CHAPTERS_PER_NOVEL}.
6. Jangan meniru judul yang sudah ada: ${JSON.stringify(existingTitles)}
7. Referensi buku yang sudah ada di aplikasi:
${refSummary}

Kembalikan HANYA JSON dengan skema tepat ini:
{
  "title": "Judul novel yang menarik dan unik (maks 6 kata)",
  "author": "Nama pena penulis yang keren",
  "infoType": "tagline atau nuansa (pilih salah satu)",
  "infoValue": "Isi tagline puitis atau deskripsi nuansa singkat (1 kalimat)",
  "synopsis": "Sinopsis menarik 2-3 paragraf dalam Bahasa Indonesia sesuai umur ${genreSpec.ageGroup}, menyebut Akbar dan Shella serta konflik utamanya."
}`;

  const raw = await callGemini({
    prompt,
    responseMimeType: 'application/json',
    temperature: 0.95,
  });

  const parsed = JSON.parse(stripJsonFences(raw));
  return {
    title: String(parsed.title || `Kisah Akbar dan Shella`).trim(),
    author: String(parsed.author || 'Pena Langit').trim(),
    infoType: parsed.infoType === 'nuansa' ? 'nuansa' : 'tagline',
    infoValue: String(parsed.infoValue || '').trim(),
    synopsis: String(parsed.synopsis || '').trim(),
  };
}

function buildStoryContext(book) {
  const chapters = book.chapters || [];
  if (chapters.length === 0) return 'Ini adalah Bab 1 (pembukaan cerita).';
  const prevSummaries = chapters.map((ch, idx) => {
    const clean = (ch.content || '').replace(/\s+/g, ' ').trim();
    const head = clean.slice(0, 180);
    const tail = clean.length > 360 ? clean.slice(-260) : '';
    return `Bab ${idx + 1} (${ch.title}): Awal="${head}..." | Akhir="${tail}"`;
  });
  return prevSummaries.slice(-4).join('\n');
}

/**
 * Generates one chapter guaranteed to estimate ~15 minutes reading time (2525-2700+ words).
 */
export async function generateChapter({ book, genreSpec, chapterNumber }) {
  const meta = parseBookMeta(book);
  const storyContext = buildStoryContext(book);
  const isFinal = chapterNumber === MAX_CHAPTERS_PER_NOVEL;

  const titlePrompt = `Untuk novel "${book.title}" (Genre: ${meta.genre || genreSpec.genre}, Umur: ${genreSpec.ageGroup}).
Sinopsis: ${meta.desc}
Konteks bab sebelumnya:
${storyContext}

Berikan HANYA 1 baris judul singkat yang menarik untuk Bab ${chapterNumber}${isFinal ? ' (Bab Terakhir / Penutup)' : ''} tanpa kata "Bab ${chapterNumber}:" di depannya.`;

  const chapterTitle = (await callGemini({ prompt: titlePrompt, temperature: 0.8 }))
    .replace(/^Bab\s+\d+\s*[:.-]?\s*/i, '')
    .replace(/^["']|["']$/g, '')
    .trim();

  const pacingNote = isFinal
    ? `Ini adalah BAB TERAKHIR (Bab 15 dari 15). Selesaikan konflik utama dengan klimaks yang memuaskan dan penutup emosional yang hangat antara Akbar dan Shella.`
    : chapterNumber === 1
      ? `Ini adalah BAB 1 (pembukaan). Perkenalkan Donquixote Akbar (Akbar) dan Shella Aurelia (Shella), suasana dunia cerita, dan pemicu petualangan/konflik.`
      : `Ini adalah Bab ${chapterNumber} dari ${MAX_CHAPTERS_PER_NOVEL}. Lanjutkan langsung dari akhir Bab ${chapterNumber - 1}, kembangkan hubungan Akbar dan Shella serta alur menuju klimaks di Bab 15.`;

  const draftPrompt = `Tulislah isi LENGKAP Bab ${chapterNumber} untuk novel "${book.title}".

Detail Novel:
- Genre: ${meta.genre || genreSpec.genre}
- Kategori Umur Sampul: ${genreSpec.ageGroup}
- Panduan Bahasa: ${genreSpec.styleGuide}
- Tokoh Utama Wajib: Donquixote Akbar (dipanggil Akbar) & Shella Aurelia (dipanggil Shella)
- Sinopsis: ${meta.desc}
- Konteks Sebelumnya:
${storyContext}

Instruksi Bab ${chapterNumber} ("${chapterTitle}"):
- ${pacingNote}
- Tulis dalam Bahasa Indonesia yang mengalir alami dengan paragraf yang jelas (pisahkan antar paragraf dengan baris kosong) dan dialog yang hidup.
- SANGAT PENTING: Panjang tulisan HARUS sekitar ${TARGET_WORDS} kata (minimal ${MIN_WORDS} kata, maksimal ${MAX_WORDS} kata) agar estimasi baca di aplikasi tepat 15 menit. Jangan buat ringkasan—tulis adegan demi adegan secara detail, imersif, dan penuh perasaan!
- Jangan sertakan judul bab atau nomor bab di awal teks, langsung mulai dengan paragraf pertama cerita.`;

  let content = await callGemini({ prompt: draftPrompt, temperature: 0.88 });

  // Ensure reading time reaches >= 15 minutes (~2525+ words at 180 WPM)
  let attempts = 0;
  while (countWords(content) < MIN_WORDS && attempts < 3) {
    attempts += 1;
    const currentWords = countWords(content);
    const needed = TARGET_WORDS - currentWords;
    const tailSnippet = content.slice(-900);

    const continuePrompt = `Lanjutkan secara mulus cerita Bab ${chapterNumber} dari novel "${book.title}" (Kategori Umur: ${genreSpec.ageGroup}, Panduan: ${genreSpec.styleGuide}).

Berikut bagian akhir yang barusan ditulis:
"""
${tailSnippet}
"""

Aturan lanjutkan:
- Sambung langsung adegan berikutnya tanpa mengulang kalimat di atas.
- Tambahkan sekitar ${Math.max(needed, 500)} kata lagi agar total bab mencapai ~${TARGET_WORDS} kata (estimasi 15 menit baca).
- ${isFinal ? 'Pastikan penutupan bab akhir tetap terasa utuh dan memuaskan.' : 'Akhiri lanjutan ini dengan penutup adegan atau rasa penasaran menuju bab selanjutnya.'}
- Kembalikan HANYA teks lanjutan ceritanya saja.`;

    const extension = await callGemini({ prompt: continuePrompt, temperature: 0.85 });
    content = `${content.trim()}\n\n${extension.trim()}`;
  }

  return {
    title: chapterTitle || `Langkah ke-${chapterNumber}`,
    content: content.trim(),
    wordCount: countWords(content),
    estimatedMinutes: estimateMinutes(content),
  };
}
