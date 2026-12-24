import { normalizeDriveImageUrl } from './teamImporter';

export interface ImportedPlayerDraft {
  name: string;
  photo: string;
  batch: string;
  category: string;
  basePrice: number;
  jerseyNumber?: string;
  jerseyName?: string;
  jerseySize?: string;
  age?: number;
  playingStyle?: string;
  mobileNumber?: string;
  registrationCode?: string;
  registeredAt?: number;
  notes?: string;
  warning?: string;
}

export interface ImportParseResult {
  players: ImportedPlayerDraft[];
  warnings: string[];
  format: 'json' | 'csv';
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parsePrice(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw));
  }
  const cleaned = String(raw ?? '')
    .replace(/[^0-9.]/g, '')
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 1000;
}

function mapObjectRecord(record: Record<string, unknown>, rowIndex: number): ImportedPlayerDraft | null {
  const byKey = new Map<string, unknown>();
  for (const [k, v] of Object.entries(record)) {
    byKey.set(normalizeHeader(k), v);
  }

  const pick = (aliases: string[]): string => {
    for (const alias of aliases) {
      const val = byKey.get(alias);
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return String(val).trim();
      }
    }
    return '';
  };

  const name = pick(['name', 'fullname', 'playername', 'player', 'applicantname', 'studentname']);
  if (!name) return null;

  const rawPhoto = pick(['photo', 'photourl', 'image', 'imageurl', 'avatar', 'picture', 'img']);
  const photo = normalizeDriveImageUrl(rawPhoto);
  const batch = pick(['batch', 'year', 'sscbatch', 'hscbatch', 'group', 'session', 'department']) || 'General';
  const category = pick(['category', 'role', 'position', 'specialty', 'playertype', 'skill']) || 'All-Rounder';
  const rawPrice = pick(['baseprice', 'price', 'startingprice', 'minbid', 'base', 'baseamount']);
  const basePrice = rawPrice ? parsePrice(rawPrice) : 1000;
  const jerseyNumber = pick(['jersey', 'jerseynumber', 'number', 'kitnumber']) || undefined;
  const jerseyName = pick(['jerseyname', 'nameonjersey', 'kitname', 'backname', 'shirtname']) || undefined;
  const jerseySize = pick(['jerseysize', 'size', 'kitsize', 'shirtsize']) || undefined;
  const rawAge = pick(['age', 'playerage', 'years']);
  const parsedAge = rawAge ? Math.round(Number(rawAge.replace(/[^0-9.]/g, ''))) : NaN;
  const age = Number.isFinite(parsedAge) && parsedAge >= 8 && parsedAge <= 99 ? parsedAge : undefined;
  const playingStyle = pick(['playingstyle', 'style', 'battingstyle', 'bowlingstyle']) || undefined;
  const mobileNumber = pick(['mobilenumber', 'mobile', 'phone', 'phonenumber', 'contact', 'whatsapp']) || undefined;
  const registrationCode = pick(['registrationcode', 'regcode', 'refcode', 'entryid']) || undefined;
  const rawRegisteredAt = pick(['registeredat', 'registrationdate']);
  const parsedRegTs = rawRegisteredAt ? Number(rawRegisteredAt) : NaN;
  const registeredAt = Number.isFinite(parsedRegTs) && parsedRegTs > 0 ? parsedRegTs : undefined;
  const notes = pick(['notes', 'bio', 'description', 'remarks', 'stats']) || undefined;

  let warning: string | undefined;
  if (!rawPrice) {
    warning = `Row ${rowIndex}: Base price missing, defaulted to 1,000.`;
  }

  return {
    name,
    photo,
    batch,
    category,
    basePrice,
    jerseyNumber,
    jerseyName,
    jerseySize,
    age,
    playingStyle,
    mobileNumber,
    registrationCode,
    registeredAt,
    notes,
    warning,
  };
}

function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((cell) => cell !== '')) rows.push(row);
  return rows;
}

export function parseRegistrationPayload(input: string, hintFilename?: string): ImportParseResult {
  const trimmed = input.trim().replace(/^\uFEFF/, '');
  if (!trimmed) {
    throw new Error('Input is empty. Paste JSON/CSV data or upload a file.');
  }

  const looksJson =
    hintFilename?.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('[') ||
    trimmed.startsWith('{');

  if (looksJson) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('Invalid JSON syntax. Verify brackets, quotes, and commas.');
    }

    let list: unknown[] = [];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const candidate = obj.players || obj.data || obj.registrations || obj.items;
      if (Array.isArray(candidate)) {
        list = candidate;
      }
    }

    if (list.length === 0) {
      throw new Error('JSON must contain an array of player objects (or a "players" array).');
    }

    const players: ImportedPlayerDraft[] = [];
    const warnings: string[] = [];
    list.forEach((entry, idx) => {
      if (entry && typeof entry === 'object') {
        const mapped = mapObjectRecord(entry as Record<string, unknown>, idx + 1);
        if (mapped) {
          players.push(mapped);
          if (mapped.warning) warnings.push(mapped.warning);
        } else {
          warnings.push(`Row ${idx + 1}: Skipped because "name" field was empty.`);
        }
      }
    });

    if (players.length === 0) {
      throw new Error('No valid player records found in JSON.');
    }
    return { players, warnings, format: 'json' };
  }

  // CSV parsing path
  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    throw new Error('CSV must include a header row and at least one player row.');
  }

  const headers = matrix[0];
  const players: ImportedPlayerDraft[] = [];
  const warnings: string[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((h, cIdx) => {
      obj[h] = cells[cIdx] ?? '';
    });
    const mapped = mapObjectRecord(obj, r);
    if (mapped) {
      players.push(mapped);
      if (mapped.warning) warnings.push(mapped.warning);
    } else {
      warnings.push(`Row ${r}: Skipped because player name is missing.`);
    }
  }

  if (players.length === 0) {
    throw new Error('No valid player rows found in CSV. Ensure a "name" column exists.');
  }

  return { players, warnings, format: 'csv' };
}

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  [
    {
      name: 'Ashraful Karim',
      photo: '/src/assets/images/player_portrait_opener_1797490277067.jpg',
      batch: "Batch '18",
      category: 'Opening Batsman',
      basePrice: 3000,
      jerseyNumber: '07',
      notes: 'Registered via External ZBSM Form #104',
    },
    {
      name: 'Tariqul Islam',
      photo: '/src/assets/images/player_portrait_bowler_1797490277593.jpg',
      batch: "Batch '20",
      category: 'Fast Bowler',
      basePrice: 2500,
      jerseyNumber: '99',
      notes: 'Registered via External ZBSM Form #108',
    },
    {
      name: 'Rashedul Haque',
      photo: '/src/assets/images/player_portrait_allrounder_1797490278099.jpg',
      batch: "Batch '19",
      category: 'All-Rounder',
      basePrice: 3500,
      jerseyNumber: '12',
      notes: 'Registered via External ZBSM Form #115',
    },
    {
      name: 'Mahmudul Hasan',
      photo: '/src/assets/images/player_portrait_keeper_1797490278243.jpg',
      batch: "Batch '21",
      category: 'Wicketkeeper',
      basePrice: 2000,
      jerseyNumber: '18',
      notes: 'Registered via External ZBSM Form #121',
    },
  ],
  null,
  2,
);

export const SAMPLE_CSV_TEMPLATE = [
  'name,photo,batch,category,basePrice,jerseyNumber,notes',
  'Ashraful Karim,/src/assets/images/player_portrait_opener_1797490277067.jpg,Batch \'18,Opening Batsman,3000,07,Top order powerplay batter',
  'Tariqul Islam,/src/assets/images/player_portrait_bowler_1797490277593.jpg,Batch \'20,Fast Bowler,2500,99,Right-arm express pace',
  'Rashedul Haque,/src/assets/images/player_portrait_allrounder_1797490278099.jpg,Batch \'19,All-Rounder,3500,12,Middle order finisher',
  'Mahmudul Hasan,/src/assets/images/player_portrait_keeper_1797490278243.jpg,Batch \'21,Wicketkeeper,2000,18,Agile keeper & anchor',
].join('\n');
