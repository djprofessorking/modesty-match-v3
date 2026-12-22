export type AssetCategory = 'images' | 'media' | 'fonts' | 'scripts' | 'config' | 'other';

export interface WorkspaceFileEntry {
  path: string;
  size: number;
  category: AssetCategory;
  editable: boolean;
}

export interface C3DataSummary {
  projectName: string;
  firstLayout: string;
  version: string;
  author: string;
  viewportWidth: number | null;
  viewportHeight: number | null;
  fullscreenMode: number | null;
  objectCount: number;
  layoutCount: number;
  eventSheetCount: number;
  layouts: string[];
  objectNames: string[];
  eventSheets: string[];
}

export interface AuditCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'info';
  detail: string;
  actionId?: string;
}

export interface ManifestConfig {
  name: string;
  shortName: string;
  display: string;
  orientation: string;
  backgroundColor: string;
  themeColor: string;
}

export interface StyleConfig {
  touchLocked: boolean;
  pixelatedRendering: boolean;
  safeAreaEnabled: boolean;
  domRuntimeEnabled: boolean;
}

export interface WorkspaceSummary {
  gameTitle: string;
  fileCount: number;
  totalBytes: number;
  hasIndexHtml: boolean;
  hasDataJson: boolean;
  hasManifest: boolean;
  hasOfflineJson: boolean;
  hasSwJs: boolean;
  assetBreakdown: Record<AssetCategory, { count: number; bytes: number }>;
  largestAssets: WorkspaceFileEntry[];
  c3Data: C3DataSummary | null;
  manifestConfig: ManifestConfig | null;
  styleConfig: StyleConfig;
}

export interface WorkspaceStatus {
  loaded: boolean;
  summary: WorkspaceSummary | null;
  files: WorkspaceFileEntry[];
  audit: AuditCheck[];
}

export interface FileReadResult {
  path: string;
  size: number;
  editable: boolean;
  isBinary: boolean;
  content?: string;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function safeFetchJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const text = await res.text();
  const trimmed = text.trim();

  if (trimmed.startsWith('<')) {
    throw new Error(
      `Server returned an HTML error page (HTTP ${res.status}). If uploading a large build, wait for chunked upload or reload the page.`
    );
  }

  let parsed: unknown;
  try {
    parsed = trimmed ? JSON.parse(trimmed) : {};
  } catch {
    throw new Error(`Invalid JSON response from server (HTTP ${res.status}).`);
  }

  if (!res.ok) {
    const errMsg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed (HTTP ${res.status}).`;
    throw new Error(errMsg);
  }

  return parsed as T;
}
