import firebaseConfig from '../../firebase-applet-config.json';
import {
  WorkspaceAuthExpiredError,
  workspaceProxyFetch,
  type DriveFileItem,
} from './googleDriveClient';
import type { ImportedPlayerDraft } from './playerImporter';

export interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
}

export interface ChatSpaceItem {
  name: string;
  displayName?: string;
  spaceType?: string;
}

export interface CreatedCalendarEvent {
  id: string;
  summary: string;
  htmlLink?: string;
}

export interface CreatedMeetSpace {
  name: string;
  meetingUri: string;
  meetingCode?: string;
}

declare global {
  interface Window {
    gapi?: {
      load: (api: string, opts: { callback: () => void; onerror?: () => void }) => void;
    };
    google?: {
      picker?: {
        PickerBuilder: new () => {
          addView: (view: unknown) => unknown;
          setOAuthToken: (token: string) => unknown;
          setCallback: (cb: (data: { action: string; docs?: Array<{ id: string; name: string; mimeType: string }> }) => void) => unknown;
          setOrigin: (origin: string) => unknown;
          build: () => { setVisible: (visible: boolean) => void };
        };
        ViewId: {
          DOCS: unknown;
          SPREADSHEETS: unknown;
        };
        Action: {
          PICKED: string;
          CANCEL: string;
        };
      };
    };
  }
}

let pickerLoaderPromise: Promise<void> | null = null;

function ensureGooglePickerLoaded(): Promise<void> {
  if (window.google?.picker) {
    return Promise.resolve();
  }
  if (pickerLoaderPromise) return pickerLoaderPromise;

  pickerLoaderPromise = new Promise<void>((resolve, reject) => {
    const loadPickerModule = () => {
      if (!window.gapi) {
        reject(new Error('Google Picker loader unavailable.'));
        return;
      }
      window.gapi.load('picker', {
        callback: () => resolve(),
        onerror: () => reject(new Error('Failed to load Google Picker library.')),
      });
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://apis.google.com/js/api.js"]',
    );
    if (existing) {
      if (window.gapi) {
        loadPickerModule();
      } else {
        existing.addEventListener('load', loadPickerModule, { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load Google API script.')), {
          once: true,
        });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://apis.google.com/js/api.js';
    script.async = true;
    script.onload = loadPickerModule;
    script.onerror = () => reject(new Error('Failed to load Google API script.'));
    document.head.appendChild(script);
  });

  return pickerLoaderPromise;
}

export async function openGoogleDrivePicker(accessToken: string): Promise<DriveFileItem | null> {
  await ensureGooglePickerLoaded();
  const pickerApi = window.google?.picker;
  if (!pickerApi) {
    throw new Error('Google Picker failed to initialize.');
  }

  const pickerOrigin =
    window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

  return new Promise<DriveFileItem | null>((resolve) => {
    const builder = new pickerApi.PickerBuilder();
    const configured = builder.addView(pickerApi.ViewId.DOCS) as typeof builder;
    configured.setOAuthToken(accessToken);
    configured.setOrigin(pickerOrigin);
    configured.setCallback((data) => {
      if (data.action === pickerApi.Action.PICKED && data.docs && data.docs.length > 0) {
        const picked = data.docs[0];
        resolve({
          id: picked.id,
          name: picked.name,
          mimeType: picked.mimeType,
        });
      } else if (data.action === pickerApi.Action.CANCEL) {
        resolve(null);
      }
    });
    const picker = configured.build();
    picker.setVisible(true);
  });
}

export async function listClassroomCourses(accessToken: string): Promise<ClassroomCourse[]> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE&pageSize=25',
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Classroom courses lookup failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    courses?: Array<{ id?: string; name?: string; section?: string }>;
  };
  return (data.courses ?? [])
    .filter((c) => Boolean(c.id && c.name))
    .map((c) => ({
      id: c.id!,
      name: c.name!,
      section: c.section,
    }));
}

export async function importClassroomRosterAsPlayers(
  accessToken: string,
  course: ClassroomCourse,
  defaultBasePrice = 1500,
): Promise<ImportedPlayerDraft[]> {
  const res = await workspaceProxyFetch(
    accessToken,
    `https://classroom.googleapis.com/v1/courses/${encodeURIComponent(course.id)}/students?pageSize=100`,
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Classroom student roster failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    students?: Array<{
      profile?: {
        name?: { fullName?: string };
        photoUrl?: string;
      };
    }>;
  };
  const students = data.students ?? [];
  return students
    .map((s) => {
      const fullName = s.profile?.name?.fullName?.trim();
      if (!fullName) return null;
      const rawPhoto = s.profile?.photoUrl || '';
      const photo = rawPhoto.startsWith('//') ? `https:${rawPhoto}` : rawPhoto;
      return {
        name: fullName,
        photo,
        batch: (course.section || course.name || 'Classroom').slice(0, 40),
        category: 'All-Rounder',
        basePrice: defaultBasePrice,
      } satisfies ImportedPlayerDraft;
    })
    .filter((p): p is ImportedPlayerDraft => p !== null);
}

export async function createAuctionMeetSpace(accessToken: string): Promise<CreatedMeetSpace> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://meet.googleapis.com/v2/spaces',
    { method: 'POST', payload: {} },
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Meet space creation failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    name?: string;
    meetingUri?: string;
    meetingCode?: string;
  };
  if (!data.meetingUri) {
    throw new Error('Google Meet did not return a meeting URL.');
  }
  return {
    name: data.name || 'Meeting Space',
    meetingUri: data.meetingUri,
    meetingCode: data.meetingCode,
  };
}

export async function createAuctionCalendarEvent(
  accessToken: string,
  params: {
    summary: string;
    description: string;
    startIso: string;
    endIso: string;
    location?: string;
  },
): Promise<CreatedCalendarEvent> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      payload: {
        summary: params.summary,
        description: params.description,
        location: params.location || undefined,
        start: { dateTime: params.startIso },
        end: { dateTime: params.endIso },
      },
    },
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Calendar event creation failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as {
    id?: string;
    summary?: string;
    htmlLink?: string;
  };
  return {
    id: data.id || 'event',
    summary: data.summary || params.summary,
    htmlLink: data.htmlLink,
  };
}

export const CHAT_APP_CONSOLE_URL = `https://console.cloud.google.com/apis/api/chat.googleapis.com/hangouts-chat?project=${firebaseConfig.projectId}`;

export async function listChatSpaces(accessToken: string): Promise<ChatSpaceItem[]> {
  const res = await workspaceProxyFetch(
    accessToken,
    'https://chat.googleapis.com/v1/spaces?pageSize=20',
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (res.status === 404) {
    throw new Error(
      'Google Chat app not found. Google Chat requires a Business/Enterprise Workspace account and Chat API configuration in Google Cloud Console.',
    );
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Google Chat spaces lookup failed (${res.status}). ${text.slice(0, 140)}`);
  }
  const data = (await res.json()) as { spaces?: ChatSpaceItem[] };
  return data.spaces ?? [];
}

export async function postAuctionChatMessage(
  accessToken: string,
  spaceName: string,
  text: string,
): Promise<void> {
  const res = await workspaceProxyFetch(
    accessToken,
    `https://chat.googleapis.com/v1/${spaceName}/messages`,
    { method: 'POST', payload: { text } },
  );
  if (res.status === 401) throw new WorkspaceAuthExpiredError();
  if (res.status === 404) {
    throw new Error(
      'Google Chat app not found. Google Chat requires a Business/Enterprise Workspace account and Chat API configuration in Google Cloud Console.',
    );
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Chat send failed (${res.status}). ${errText.slice(0, 140)}`);
  }
}
