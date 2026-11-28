/**
 * Configuration and genre catalog for Shella Reader auto-novelist.
 */

export const SUPABASE_URL =
  process.env.SUPABASE_URL || 'https://faclnbenlcsuubxexxrx.supabase.co';

export const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  'sb_publishable_TcuATihcZ7clQA3y7vL3IA_tik3MOuV';

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Must match Shella-reader's calculateReadingTime(): Math.ceil(totalWords / 180)
export const WORDS_PER_MINUTE = 180;
export const TARGET_MINUTES = 15;
export const MIN_WORDS = 2525; // Math.ceil(2525 / 180) = 15
export const TARGET_WORDS = 2620; // Math.ceil(2620 / 180) = 15
export const MAX_WORDS = 2700; // Math.ceil(2700 / 180) = 15
export const MAX_CHAPTERS_PER_NOVEL = 15;

export const AUTO_BOOK_PREFIX = 'auto_book_';

export const GENRES = [
  {
    key: 'percintaan',
    genre: 'Percintaan',
    ageGroup: 'Remaja',
    motif: 'hearts',
    palette: ['#4c1d95', '#be185d', '#f472b6'],
    styleGuide:
      'Bahasa remaja Indonesia yang manis, hangat, emosional, puitis tapi natural, tanpa konten dewasa eksplisit.',
  },
  {
    key: 'dongeng-tidur',
    genre: 'Dongeng Sebelum Tidur',
    ageGroup: 'Anak-anak',
    motif: 'moon',
    palette: ['#0f172a', '#1e3a8a', '#fcd34d'],
    styleGuide:
      'Bahasa Indonesia sederhana, lembut, menenangkan, penuh imajinasi hangat, aman dan mendidik untuk anak-anak sebelum tidur.',
  },
  {
    key: 'superhero',
    genre: 'Superhero',
    ageGroup: 'Remaja',
    motif: 'bolt',
    palette: ['#1e1b4b', '#dc2626', '#facc15'],
    styleGuide:
      'Bahasa remaja penuh energi, aksi seru, persahabatan, keberanian, dan momen romantis tipis di sela misi menyelamatkan kota.',
  },
  {
    key: 'fairy-tale',
    genre: 'Fairy Tale',
    ageGroup: 'Anak-anak',
    motif: 'stars',
    palette: ['#3b0764', '#7e22ce', '#67e8f9'],
    styleGuide:
      'Bahasa ceria dan mudah dipahami anak-anak, penuh keajaiban negeri dongeng, peri, kastel, dan pesan kebaikan.',
  },
  {
    key: 'sekolahan',
    genre: 'Sekolahan',
    ageGroup: 'Remaja',
    motif: 'campus',
    palette: ['#064e3b', '#0284c7', '#a7f3d0'],
    styleGuide:
      'Bahasa remaja masa SMA/kampus yang segar, akrab, dialog hidup, penuh dinamika kelas, ekskul, dan rasa suka yang malu-malu.',
  },
  {
    key: 'komedi',
    genre: 'Komedi',
    ageGroup: 'Anak-anak',
    motif: 'sparkles',
    palette: ['#7c2d12', '#ea580c', '#fde047'],
    styleGuide:
      'Bahasa ringan, kocak, penuh kelakuan lucu sehari-hari yang aman untuk anak-anak, bikin senyum dan tertawa.',
  },
  {
    key: 'horor',
    genre: 'Horor & Misteri',
    ageGroup: 'Remaja',
    motif: 'lantern',
    palette: ['#09090b', '#3f3f46', '#a855f7'],
    styleGuide:
      'Bahasa remaja bernuansa tegang, atmosfer menyeramkan dan misterius, mengandalkan rasa penasaran dan ketegangan tanpa sadisme/gore.',
  },
  {
    key: 'petualangan-anak',
    genre: 'Petualangan',
    ageGroup: 'Anak-anak',
    motif: 'compass',
    palette: ['#065f46', '#0d9488', '#fde68a'],
    styleGuide:
      'Bahasa anak-anak yang seru dan penuh rasa ingin tahu, menjelajah hutan, pulau rahasia, atau dunia mini bersama sahabat.',
  },
  {
    key: 'fantasi-remaja',
    genre: 'Fantasi',
    ageGroup: 'Remaja',
    motif: 'stars',
    palette: ['#1e293b', '#4338ca', '#38bdf8'],
    styleGuide:
      'Bahasa remaja bergaya dunia sihir/kerajaan fantasi modern yang epik, kaya deskripsi dunia dan ikatan hati tokoh utama.',
  },
  {
    key: 'komedi-remaja',
    genre: 'Komedi Romantis',
    ageGroup: 'Remaja',
    motif: 'hearts',
    palette: ['#312e81', '#db2777', '#fda4af'],
    styleGuide:
      'Bahasa remaja jenaka, banyak salah tingkah yang menggemaskan antara Akbar dan Shella, ringan dan menghibur.',
  },
];
