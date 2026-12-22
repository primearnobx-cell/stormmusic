export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  createdAt: number;
  expiresAt: number;
  isBlocked?: boolean;
  lastActiveAt?: number;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration?: string;
  durationSeconds?: number;
  thumbnail?: string;
  uri: string; // local file URI for offline, or stream URL for online
  isLocal: boolean;
  source: 'ytmusic' | 'youtube' | 'local';
  addedAt: number;
}

export interface BatchDownloadItem {
  query: string;
  status: 'queued' | 'searching' | 'downloading' | 'done' | 'error';
  title?: string;
  error?: string;
}

export interface BugReportPayload {
  uid: string;
  displayName: string;
  email: string;
  expiresAt: number;
  description: string;
  screenshotUrl: string;
  platform: string;
  createdAt: number;
  status: 'open' | 'resolved';
}
