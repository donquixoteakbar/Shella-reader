/**
 * Generates bespoke 2:3 SVG book covers encoded as Base64 data URIs.
 * Displays the age category ("Anak-anak" or "Remaja") clearly on the cover.
 */

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text, maxCharsPerLine, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function renderMotif(motif, accent) {
  switch (motif) {
    case 'hearts':
      return `
        <g opacity="0.22" fill="${accent}">
          <path d="M200 185 c-22-35 -75-20 -75 20 c0 35 75 75 75 75 s75-40 75-75 c0-40 -53-55 -75-20z"/>
          <circle cx="90" cy="145" r="8"/><circle cx="315" cy="175" r="6"/><circle cx="285" cy="120" r="10"/>
        </g>`;
    case 'moon':
      return `
        <g opacity="0.32" fill="${accent}">
          <path d="M235 120 a65 65 0 1 0 55 95 a52 52 0 1 1 -55 -95z"/>
          <circle cx="110" cy="140" r="4"/><circle cx="145" cy="110" r="3"/><circle cx="295" cy="135" r="5"/>
          <circle cx="315" cy="195" r="3"/><circle cx="95" cy="215" r="3"/>
        </g>`;
    case 'bolt':
      return `
        <g opacity="0.26" fill="${accent}">
          <polygon points="225,110 155,215 202,215 175,295 255,185 208,185"/>
          <circle cx="200" cy="200" r="92" fill="none" stroke="${accent}" stroke-width="3" stroke-dasharray="10 8"/>
        </g>`;
    case 'lantern':
      return `
        <g opacity="0.28" stroke="${accent}" fill="none" stroke-width="3">
          <circle cx="200" cy="195" r="78" stroke-dasharray="6 6"/>
          <rect x="175" y="150" width="50" height="75" rx="10" fill="${accent}" fill-opacity="0.18"/>
          <line x1="200" y1="120" x2="200" y2="150"/>
          <circle cx="200" cy="188" r="12" fill="${accent}" fill-opacity="0.7"/>
        </g>`;
    case 'campus':
      return `
        <g opacity="0.22" stroke="${accent}" fill="none" stroke-width="2.5">
          <rect x="115" y="130" width="170" height="125" rx="14"/>
          <line x1="140" y1="165" x2="260" y2="165"/>
          <line x1="140" y1="192" x2="245" y2="192"/>
          <line x1="140" y1="219" x2="220" y2="219"/>
        </g>`;
    case 'compass':
      return `
        <g opacity="0.26" stroke="${accent}" fill="none" stroke-width="3">
          <circle cx="200" cy="195" r="75"/>
          <polygon points="200,130 218,195 200,260 182,195" fill="${accent}" fill-opacity="0.3"/>
          <polygon points="135,195 200,177 265,195 200,213" fill="${accent}" fill-opacity="0.15"/>
        </g>`;
    case 'sparkles':
      return `
        <g opacity="0.28" fill="${accent}">
          <path d="M200 120 l14 42 l42 14 l-42 14 l-14 42 l-14-42 l-42-14 l42-14z"/>
          <path d="M110 190 l8 22 l22 8 l-22 8 l-8 22 l-8-22 l-22-8 l22-8z"/>
          <path d="M290 195 l7 18 l18 7 l-18 7 l-7 18 l-7-18 l-18-7 l18-7z"/>
        </g>`;
    case 'stars':
    default:
      return `
        <g opacity="0.28" fill="${accent}">
          <polygon points="200,120 218,172 272,172 228,204 244,256 200,224 156,256 172,204 128,172 182,172"/>
          <circle cx="105" cy="140" r="5"/><circle cx="295" cy="145" r="6"/><circle cx="280" cy="245" r="4"/>
        </g>`;
  }
}

/**
 * Generates an SVG cover data URI (`data:image/svg+xml;base64,...`).
 */
export function generateCoverDataUri({
  title,
  author,
  genre,
  ageGroup,
  subtitle = '',
  motif = 'stars',
  palette = ['#1e1b4b', '#6366f1', '#f472b6'],
}) {
  const [c1, c2, c3] = palette;
  const normalizedAge = String(ageGroup || 'Remaja').toLowerCase().includes('anak')
    ? 'ANAK-ANAK'
    : 'REMAJA';
  const ageColor = normalizedAge === 'ANAK-ANAK' ? '#10b981' : '#f59e0b';

  const titleLines = wrapText(title, 16, 4);
  const titleFontSize = titleLines.length >= 4 ? 26 : titleLines.length === 3 ? 30 : 34;
  const titleStartY = 330 - (titleLines.length - 1) * (titleFontSize * 0.55);

  const subtitleLines = wrapText(subtitle, 32, 2);

  const titleTspans = titleLines
    .map(
      (line, idx) =>
        `<tspan x="200" dy="${idx === 0 ? 0 : titleFontSize + 8}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const subtitleTspans = subtitleLines
    .map(
      (line, idx) =>
        `<tspan x="200" dy="${idx === 0 ? 0 : 18}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="400" height="600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="60%" stop-color="${c2}"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="35%" r="55%">
      <stop offset="0%" stop-color="${c3}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${c3}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="400" height="600" fill="url(#bg)"/>
  <rect width="400" height="600" fill="url(#glow)"/>
  <rect x="16" y="16" width="368" height="568" rx="18" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>

  <!-- Genre Pill -->
  <rect x="30" y="32" width="165" height="30" rx="15" fill="rgba(15,23,42,0.55)" stroke="rgba(255,255,255,0.25)"/>
  <text x="112" y="52" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700" fill="#e2e8f0" letter-spacing="0.8">${escapeXml(genre.toUpperCase().slice(0, 18))}</text>

  <!-- Age Rating Badge (Anak-anak / Remaja) -->
  <rect x="218" y="32" width="152" height="30" rx="15" fill="${ageColor}"/>
  <text x="294" y="52" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="800" fill="#0f172a" letter-spacing="0.8">UMUR: ${normalizedAge}</text>

  ${renderMotif(motif, c3)}

  <!-- Title -->
  <text x="200" y="${titleStartY}" text-anchor="middle" font-family="Georgia, serif" font-size="${titleFontSize}" font-weight="700" fill="#ffffff">
    ${titleTspans}
  </text>

  <!-- Divider -->
  <line x1="120" y1="452" x2="280" y2="452" stroke="${c3}" stroke-width="2.5" stroke-linecap="round"/>

  <!-- Tagline / Nuansa -->
  <text x="200" y="482" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-style="italic" fill="#e2e8f0">
    ${subtitleTspans}
  </text>

  <!-- Author & Characters -->
  <text x="200" y="542" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="600" fill="${c3}" letter-spacing="1">AKBAR &amp; SHELLA SERIES</text>
  <text x="200" y="564" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">Oleh: ${escapeXml(author)}</text>
</svg>`;

  const base64 = Buffer.from(svg, 'utf8').toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}
