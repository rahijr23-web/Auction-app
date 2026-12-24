export interface ImportedTeamDraft {
  name: string;
  shortCode: string;
  color: string;
  logo: string;
  purseTotal: number;
  maxSquadSize: number;
  managerPin?: string;
  warning?: string;
}

export interface TeamImportParseResult {
  teams: ImportedTeamDraft[];
  warnings: string[];
  format: 'json' | 'csv';
}

const DEFAULT_TEAM_COLORS = [
  '#EAB308',
  '#3B82F6',
  '#10B981',
  '#F43F5E',
  '#8B5CF6',
  '#F97316',
  '#06B6D4',
];

export function normalizeDriveImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;

  // Convert Google Drive file sharing links to direct viewable image URLs
  // e.g. https://drive.google.com/file/d/<ID>/view?usp=sharing
  const fileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
  }

  // e.g. https://drive.google.com/open?id=<ID> or https://drive.google.com/uc?id=<ID>
  const queryIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch?.[1]) {
    return `https://lh3.googleusercontent.com/d/${queryIdMatch[1]}`;
  }

  return trimmed;
}

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parsePositiveInt(raw: unknown, fallback: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  const cleaned = String(raw ?? '')
    .replace(/[^0-9.]/g, '')
    .trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : fallback;
}

function deriveShortCode(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    const initials = words.map((w) => w[0]).join('').toUpperCase();
    if (initials.length >= 2) return initials.slice(0, 4);
  }
  return name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'TM';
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

export function matrixToCsvText(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
            return `"${s.replace(/"/g, '""')}"`;
          }
          return s;
        })
        .join(','),
    )
    .join('\n');
}

function mapTeamObjectRecord(
  record: Record<string, unknown>,
  rowIndex: number,
): ImportedTeamDraft | null {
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

  const name = pick(['name', 'teamname', 'team', 'franchise', 'franchisename', 'club']);
  if (!name) return null;

  const rawShort = pick(['shortcode', 'shortname', 'code', 'abbr', 'abbreviation', 'tag']);
  const shortCode = (rawShort || deriveShortCode(name)).toUpperCase().slice(0, 4);
  const rawPurse = pick(['pursetotal', 'purse', 'budget', 'totalpurse', 'initialpurse', 'balance']);
  const purseTotal = rawPurse ? Math.max(1000, parsePositiveInt(rawPurse, 50000)) : 50000;
  const rawSquad = pick(['maxsquadsize', 'maxplayers', 'squadsize', 'maxsquad', 'playerslimit', 'slots']);
  const maxSquadSize = rawSquad ? Math.min(30, Math.max(1, parsePositiveInt(rawSquad, 15))) : 15;
  const rawColor = pick(['color', 'teamcolor', 'hex', 'theme']);
  const color = /^#[0-9a-fA-F]{3,8}$/.test(rawColor)
    ? rawColor
    : DEFAULT_TEAM_COLORS[(rowIndex - 1) % DEFAULT_TEAM_COLORS.length];
  const rawLogo = pick(['logo', 'logourl', 'crest', 'badge', 'image', 'imageurl', 'photourl']);
  const logo = normalizeDriveImageUrl(rawLogo);
  const managerPin = pick(['managerpin', 'pin', 'passcode', 'teampin']) || undefined;

  let warning: string | undefined;
  if (!rawPurse) {
    warning = `Row ${rowIndex}: Purse missing for "${name}", defaulted to 50,000.`;
  }

  return {
    name: name.slice(0, 50),
    shortCode,
    color,
    logo,
    purseTotal,
    maxSquadSize,
    managerPin,
    warning,
  };
}

export function parseTeamRegistrationPayload(
  input: string,
  hintFilename?: string,
): TeamImportParseResult {
  const trimmed = input.trim().replace(/^\uFEFF/, '');
  if (!trimmed) {
    throw new Error('Team import input is empty.');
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
      throw new Error('Invalid JSON syntax for teams.');
    }

    let list: unknown[] = [];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const candidate = obj.teams || obj.franchises || obj.data || obj.items;
      if (Array.isArray(candidate)) {
        list = candidate;
      }
    }

    if (list.length === 0) {
      throw new Error('JSON must contain an array of team objects (or a "teams" array).');
    }

    const teams: ImportedTeamDraft[] = [];
    const warnings: string[] = [];
    list.forEach((entry, idx) => {
      if (entry && typeof entry === 'object') {
        const mapped = mapTeamObjectRecord(entry as Record<string, unknown>, idx + 1);
        if (mapped) {
          teams.push(mapped);
          if (mapped.warning) warnings.push(mapped.warning);
        } else {
          warnings.push(`Row ${idx + 1}: Skipped because team "name" was empty.`);
        }
      }
    });

    if (teams.length === 0) {
      throw new Error('No valid team records found in JSON.');
    }
    return { teams, warnings, format: 'json' };
  }

  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    throw new Error('Team CSV/Sheet must include a header row and at least one team row.');
  }

  const headers = matrix[0];
  const teams: ImportedTeamDraft[] = [];
  const warnings: string[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r];
    const obj: Record<string, unknown> = {};
    headers.forEach((h, cIdx) => {
      obj[h] = cells[cIdx] ?? '';
    });
    const mapped = mapTeamObjectRecord(obj, r);
    if (mapped) {
      teams.push(mapped);
      if (mapped.warning) warnings.push(mapped.warning);
    } else {
      warnings.push(`Row ${r}: Skipped because team name is missing.`);
    }
  }

  if (teams.length === 0) {
    throw new Error('No valid team rows found. Ensure a "name" (or "teamName") column exists.');
  }

  return { teams, warnings, format: 'csv' };
}

export const SAMPLE_TEAM_CSV_TEMPLATE = [
  'name,shortCode,purseTotal,maxSquadSize,color,logo,managerPin',
  "Batch '18 Strikers,STR,50000,15,#EAB308,,1001",
  "Batch '19 Royals,ROY,50000,15,#3B82F6,,1002",
  "Batch '20 Tigers,TGR,50000,15,#10B981,,1003",
  "Batch '21 Knights,KNT,50000,15,#F43F5E,,1004",
].join('\n');
