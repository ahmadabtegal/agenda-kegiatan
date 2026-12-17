/**
 * API publik read-only untuk Dashboard Agenda DPMPTSP Kota Tegal.
 * Spreadsheet tetap privat; hanya kolom agenda yang diproyeksikan ke respons API.
 *
 * SETELAH MENEMPEL KODE:
 * 1. Pastikan nama tab pada SHEET_NAME benar.
 * 2. Deploy > New deployment > Web app.
 * 3. Execute as: Me
 * 4. Who has access: Anyone
 * 5. Salin URL /exec ke API_URL pada index.html.
 */

const SPREADSHEET_ID = '1sXcJ2Bjk2L2xlP1BQAWN_Acp0jBuTz_r6aMW9_jNV5s';
const SHEET_NAME = 'JADWAL KEGIATAN';
const TIME_ZONE = 'Asia/Jakarta';
const HEADER_SCAN_LIMIT = 20;

function doGet(e) {
  const callback = e && e.parameter ? String(e.parameter.callback || '') : '';
  if (callback && !/^[A-Za-z_$][0-9A-Za-z_$\.]{0,100}$/.test(callback)) {
    return ContentService.createTextOutput('/* invalid callback */')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  let payload;
  try {
    payload = {
      ok: true,
      generatedAt: Utilities.formatDate(new Date(), TIME_ZONE, "yyyy-MM-dd'T'HH:mm:ssXXX"),
      timezone: TIME_ZONE,
      events: readAgenda_()
    };
  } catch (err) {
    payload = { ok: false, error: String(err && err.message ? err.message : err), events: [] };
  }

  const json = JSON.stringify(payload);
  const output = callback ? callback + '(' + json + ');' : json;
  return ContentService.createTextOutput(output).setMimeType(
    callback ? ContentService.MimeType.JAVASCRIPT : ContentService.MimeType.JSON
  );
}

function readAgenda_() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error('Tab "' + SHEET_NAME + '" tidak ditemukan. Periksa SHEET_NAME pada Code.gs.');
  }

  const values = sheet.getDataRange().getValues();
  const displays = sheet.getDataRange().getDisplayValues();
  if (!values.length) return [];

  const headerIndex = findHeaderRow_(displays);
  const headers = displays[headerIndex].map(normalize_);
  const col = {
    date: findCol_(headers, ['hari/tanggal', 'tanggal', 'hari tanggal', 'hari dan tanggal']),
    event: findCol_(headers, ['kegiatan/acara', 'kegiatan', 'acara', 'nama kegiatan']),
    source: findCol_(headers, ['asal surat', 'surat']),
    notes: findCol_(headers, ['catatan', 'keterangan']),
    time: findCol_(headers, ['waktu', 'jam']),
    place: findCol_(headers, ['tempat', 'lokasi']),
    attendees: findCol_(headers, ['keterangan yang hadir', 'yang hadir', 'hadir', 'peserta']),
    dress: findCol_(headers, ['dress code', 'pakaian', 'ketentuan pakaian'])
  };

  // Fallback mengikuti struktur kolom A-H yang digunakan pada lembar jadwal.
  if (col.date < 0) col.date = 0;
  if (col.event < 0) col.event = 1;
  if (col.source < 0) col.source = 2;
  if (col.notes < 0) col.notes = 3;
  if (col.time < 0) col.time = 4;
  if (col.place < 0) col.place = 5;
  if (col.attendees < 0) col.attendees = 6;
  if (col.dress < 0) col.dress = 7;

  const events = [];
  for (let r = headerIndex + 1; r < values.length; r++) {
    const row = values[r];
    const display = displays[r];
    const title = cell_(display, col.event);
    const dateCell = row[col.date];
    const dateText = cell_(display, col.date);
    if (!title || (!dateText && !(dateCell instanceof Date))) continue;

    const range = parseDateRange_(dateCell, dateText);
    if (!range) continue;

    events.push({
      id: String(r + 1),
      startDate: range.start,
      endDate: range.end,
      dateLabel: dateText,
      title: title,
      sourceLetter: cell_(display, col.source),
      notes: cell_(display, col.notes),
      time: cell_(display, col.time),
      place: cell_(display, col.place),
      attendees: cell_(display, col.attendees),
      dressCode: cell_(display, col.dress)
    });
  }

  events.sort((a, b) => (a.startDate + a.time).localeCompare(b.startDate + b.time));
  return events;
}

function findHeaderRow_(rows) {
  for (let r = 0; r < Math.min(rows.length, HEADER_SCAN_LIMIT); r++) {
    const joined = rows[r].map(normalize_).join('|');
    if ((joined.includes('hari/tanggal') || joined.includes('tanggal')) &&
        (joined.includes('kegiatan/acara') || joined.includes('kegiatan') || joined.includes('acara'))) {
      return r;
    }
  }
  return 0;
}

function findCol_(headers, candidates) {
  for (let i = 0; i < headers.length; i++) {
    if (candidates.some(c => headers[i] === normalize_(c))) return i;
  }
  return -1;
}

function normalize_(value) {
  return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
}

function cell_(row, index) {
  return index >= 0 && index < row.length ? String(row[index] || '').trim() : '';
}

function parseDateRange_(raw, display) {
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    const d = Utilities.formatDate(raw, TIME_ZONE, 'yyyy-MM-dd');
    return { start: d, end: d };
  }

  const text = String(display || raw || '').trim();
  if (!text) return null;

  // Ambil tanggal numerik dd/mm/yyyy atau dd-mm-yyyy.
  const numeric = text.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/g);
  if (numeric && numeric.length) {
    const parsed = numeric.map(s => {
      const m = s.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
      return iso_(Number(m[3]), Number(m[2]), Number(m[1]));
    }).filter(Boolean);
    if (parsed.length) return { start: parsed[0], end: parsed[parsed.length - 1] };
  }

  const months = {
    januari:1, jan:1, februari:2, feb:2, maret:3, mar:3, april:4, apr:4,
    mei:5, juni:6, jun:6, juli:7, jul:7, agustus:8, agu:8, agt:8,
    september:9, sep:9, oktober:10, okt:10, november:11, nov:11,
    desember:12, des:12
  };
  const lower = text.toLowerCase();
  const monthPattern = '(januari|jan|februari|feb|maret|mar|april|apr|mei|juni|jun|juli|jul|agustus|agu|agt|september|sep|oktober|okt|november|nov|desember|des)';
  const yearMatch = lower.match(/\b(20\d{2})\b/);
  const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

  // Pola rentang: 14-16 Desember 2026 atau 14 s.d. 16 Desember 2026.
  const rangeRe = new RegExp('(\\d{1,2})\\s*(?:-|–|—|s\\.d\\.?|sampai dengan|hingga)\\s*(\\d{1,2})\\s*' + monthPattern + '\\s*(20\\d{2})?', 'i');
  const rm = lower.match(rangeRe);
  if (rm) {
    const month = months[rm[3]];
    const y = rm[4] ? Number(rm[4]) : year;
    const start = iso_(y, month, Number(rm[1]));
    const end = iso_(y, month, Number(rm[2]));
    if (start && end) return { start, end };
  }

  // Pola tanggal tunggal: 14 Desember 2026.
  const singleRe = new RegExp('(\\d{1,2})\\s*' + monthPattern + '\\s*(20\\d{2})?', 'i');
  const sm = lower.match(singleRe);
  if (sm) {
    const month = months[sm[2]];
    const d = iso_(sm[3] ? Number(sm[3]) : year, month, Number(sm[1]));
    if (d) return { start: d, end: d };
  }

  // Pola ISO yyyy-mm-dd.
  const isoMatch = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const d = iso_(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    if (d) return { start: d, end: d };
  }
  return null;
}

function iso_(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return '';
  return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}
