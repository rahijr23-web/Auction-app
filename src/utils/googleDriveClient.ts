import { matrixToCsvText } from './teamImporter';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetTabInfo {
  sheetId: number;
  title: string;
}

export class WorkspaceAuthExpiredError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'WorkspaceAuthExpiredError';
  }
}

export async function workspaceProxyFetch(
  accessToken: string,
  url: string,
  options?: { method?: 'GET' | 'POST'; payload?: unknown },
): Promise<Response> {
  return fetch('/api/workspace/proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      url,
      method: options?.method ?? 'GET',
      ...(options?.payload !== undefined ? { payload: options.payload } : {}),
    }),
  });
}

const SPREADSHEET_MIME = 'application/vnd.google-apps.spreadsheet';

export function isGoogleSpreadsheetMime(mimeType: string): boolean {
  return mimeType === SPREADSHEET_MIME;
}

export async function listDriveImportFiles(
  accessToken: string,
  searchQuery = '',
): Promise<DriveFileItem[]> {
  const mimeConditions = [
    `mimeType='${SPREADSHEET_MIME}'`,
    "mimeType='text/csv'",
    "mimeType='application/csv'",
    "mimeType='application/json'",
    "name contains '.csv'",
    "name contains '.json'",
  ];

  const baseFilter = `trashed=false and (${mimeConditions.join(' or ')})`;
  const cleanSearch = searchQuery.trim().replace(/'/g, "\\'");
  const fullQuery = cleanSearch
    ? `${baseFilter} and name contains '${cleanSearch}'`
    : baseFilter;

  const params = new URLSearchParams({
    q: fullQuery,
    pageSize: '30',
    orderBy: 'modifiedTime desc',
    includeItemsFromAllDrives: 'true',
    supportsAllDrives: 'true',
    fields: 'files(id,name,mimeType,modifiedTime,webViewLink)',
  });

  const res = await workspaceProxyFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
  );

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Drive request failed (${res.status}). ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as { files?: DriveFileItem[] };
  return (data.files ?? []).filter((f) => {
    const lower = f.name.toLowerCase();
    return (
      !lower.endsWith('.docx') &&
      !lower.endsWith('.doc') &&
      !lower.endsWith('.pdf') &&
      f.mimeType !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' &&
      f.mimeType !== 'application/msword'
    );
  });
}

export async function fetchSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string,
): Promise<{ title: string; tabs: SpreadsheetTabInfo[] }> {
  const params = new URLSearchParams({
    fields: 'properties.title,sheets(properties(sheetId,title))',
  });

  const res = await workspaceProxyFetch(
    accessToken,
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?${params.toString()}`,
  );

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Could not inspect Google Sheet tabs (${res.status}). ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as {
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };

  const tabs: SpreadsheetTabInfo[] = (data.sheets ?? [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title ?? '',
    }))
    .filter((t) => Boolean(t.title));

  return {
    title: data.properties?.title ?? 'Spreadsheet',
    tabs,
  };
}

export async function fetchSpreadsheetTabAsCsv(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
): Promise<string> {
  const range = encodeURIComponent(`'${sheetTitle.replace(/'/g, "''")}'`);
  const res = await workspaceProxyFetch(
    accessToken,
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`,
  );

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to read sheet "${sheetTitle}" (${res.status}). ${errText.slice(0, 140)}`);
  }

  const data = (await res.json()) as { values?: string[][] };
  const rows = data.values ?? [];
  if (rows.length === 0) {
    throw new Error(`Sheet tab "${sheetTitle}" is empty.`);
  }
  return matrixToCsvText(rows);
}

export async function fetchDriveRawFileText(
  accessToken: string,
  file: DriveFileItem,
): Promise<string> {
  const lower = file.name.toLowerCase();
  if (
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    lower.endsWith('.pdf') ||
    file.mimeType === 'application/vnd.google-apps.document'
  ) {
    throw new Error(
      `"${file.name}" is a document/PDF file. Please pick a Google Sheet, .CSV, or .JSON roster file.`,
    );
  }

  const url = isGoogleSpreadsheetMime(file.mimeType)
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`
    : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;

  const res = await workspaceProxyFetch(accessToken, url);

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to read "${file.name}" (${res.status}). ${errText.slice(0, 140)}`);
  }

  return res.text();
}
