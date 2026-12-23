import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

export const WORKSPACE_DIR = path.resolve(process.cwd(), 'c3_workspace');
const UPLOAD_TMP_DIR = path.resolve(process.cwd(), '.c3_upload_tmp');

const MAX_ZIP_FILES = 5000;
const MAX_UNCOMPRESSED_BYTES = 600 * 1024 * 1024; // 600 MB
const MAX_UPLOAD_CHUNKS = 200;
const MAX_UPLOAD_TOTAL_BYTES = 500 * 1024 * 1024; // 500 MB

const TEXT_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.txt',
  '.svg',
  '.xml',
  '.webmanifest',
]);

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

export interface WorkspaceStatus {
  loaded: boolean;
  summary: {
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
  } | null;
  files: WorkspaceFileEntry[];
  audit: AuditCheck[];
}

export function ensureWorkspaceDir(): void {
  if (!fs.existsSync(WORKSPACE_DIR)) {
    fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
  }
}

export function sanitizeRelativePath(rawPath: string): string {
  const cleaned = rawPath
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/');
  if (!cleaned || cleaned.includes('\0') || /^[a-zA-Z]:/.test(cleaned)) {
    throw new Error(`Unsafe path rejected: ${rawPath}`);
  }
  const segments = cleaned.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    throw new Error(`Invalid path segment in: ${rawPath}`);
  }
  return cleaned;
}

export function resolveWorkspaceFile(relPath: string): string {
  ensureWorkspaceDir();
  const sanitized = sanitizeRelativePath(relPath);
  const resolved = path.resolve(WORKSPACE_DIR, sanitized);
  if (!resolved.startsWith(WORKSPACE_DIR + path.sep)) {
    throw new Error('Path escapes workspace boundary');
  }
  return resolved;
}

export function clearWorkspace(): void {
  if (fs.existsSync(WORKSPACE_DIR)) {
    fs.rmSync(WORKSPACE_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
}

function stripCommonTopFolder(paths: string[]): (p: string) => string {
  if (paths.length === 0) return (p) => p;
  const splitPaths = paths.map((p) => p.split('/'));
  const firstRoot = splitPaths[0][0];
  const allHaveRootFolder =
    splitPaths.every((parts) => parts.length > 1 && parts[0] === firstRoot);
  if (allHaveRootFolder) {
    const prefix = firstRoot + '/';
    return (p) => (p.startsWith(prefix) ? p.slice(prefix.length) : p);
  }
  return (p) => p;
}

function shouldSkipArchivePath(relPath: string): boolean {
  const lower = relPath.toLowerCase();
  return (
    lower.startsWith('__macosx/') ||
    lower.endsWith('/.ds_store') ||
    lower === '.ds_store' ||
    lower.endsWith('/thumbs.db') ||
    lower === 'thumbs.db'
  );
}

export async function extractZipToWorkspace(buffer: Buffer): Promise<WorkspaceStatus> {
  const zip = await JSZip.loadAsync(buffer);
  const rawEntries: Array<{ rawPath: string; entry: JSZip.JSZipObject }> = [];

  zip.forEach((rawPath, entry) => {
    if (entry.dir) return;
    const normalized = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!normalized || shouldSkipArchivePath(normalized)) return;
    rawEntries.push({ rawPath: normalized, entry });
  });

  if (rawEntries.length === 0) {
    throw new Error('The uploaded archive contains no files.');
  }
  if (rawEntries.length > MAX_ZIP_FILES) {
    throw new Error(`Archive exceeds the ${MAX_ZIP_FILES} file limit.`);
  }

  const stripPrefix = stripCommonTopFolder(rawEntries.map((item) => item.rawPath));
  const stagingDir = path.resolve(process.cwd(), `.c3_staging_${Date.now()}`);
  let totalUncompressed = 0;

  try {
    fs.mkdirSync(stagingDir, { recursive: true });
    for (const item of rawEntries) {
      const relPath = sanitizeRelativePath(stripPrefix(item.rawPath));
      const target = path.resolve(stagingDir, relPath);
      if (!target.startsWith(stagingDir + path.sep)) {
        throw new Error('Path escapes staging boundary');
      }
      const content = await item.entry.async('nodebuffer');
      totalUncompressed += content.byteLength;
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('Extracted archive exceeds the 600 MB safety limit.');
      }
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }

    clearWorkspace();
    if (fs.existsSync(WORKSPACE_DIR)) {
      fs.rmSync(WORKSPACE_DIR, { recursive: true, force: true });
    }
    fs.renameSync(stagingDir, WORKSPACE_DIR);
  } finally {
    if (fs.existsSync(stagingDir)) {
      fs.rmSync(stagingDir, { recursive: true, force: true });
    }
  }

  return getWorkspaceStatus();
}

export function writeUploadedFolderToWorkspace(
  files: Array<{ relativePath: string; buffer: Buffer }>
): WorkspaceStatus {
  const validFiles = files
    .map((f) => ({
      rawPath: f.relativePath.replace(/\\/g, '/').replace(/^\/+/, ''),
      buffer: f.buffer,
    }))
    .filter((f) => f.rawPath && !shouldSkipArchivePath(f.rawPath));

  if (validFiles.length === 0) {
    throw new Error('No valid files were found in the selected folder.');
  }
  if (validFiles.length > MAX_ZIP_FILES) {
    throw new Error(`Folder exceeds the ${MAX_ZIP_FILES} file limit.`);
  }

  const stripPrefix = stripCommonTopFolder(validFiles.map((f) => f.rawPath));
  let totalBytes = 0;
  const prepared: Array<{ relPath: string; buffer: Buffer }> = [];

  for (const item of validFiles) {
    const relPath = sanitizeRelativePath(stripPrefix(item.rawPath));
    totalBytes += item.buffer.byteLength;
    if (totalBytes > MAX_UNCOMPRESSED_BYTES) {
      throw new Error('Folder exceeds the 250 MB safety limit.');
    }
    prepared.push({ relPath, buffer: item.buffer });
  }

  clearWorkspace();
  for (const item of prepared) {
    const target = resolveWorkspaceFile(item.relPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, item.buffer);
  }

  return getWorkspaceStatus();
}

function classifyPath(relPath: string): AssetCategory {
  const lower = relPath.toLowerCase();
  if (lower.startsWith('images/') || /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(lower)) {
    return 'images';
  }
  if (lower.startsWith('media/') || /\.(webm|ogg|mp3|wav|m4a|opus|mp4)$/i.test(lower)) {
    return 'media';
  }
  if (lower.startsWith('fonts/') || /\.(woff2?|ttf|otf|eot)$/i.test(lower)) {
    return 'fonts';
  }
  if (lower.startsWith('scripts/') || /\.(js|mjs|wasm)$/i.test(lower)) {
    return 'scripts';
  }
  if (
    lower === 'index.html' ||
    lower === 'style.css' ||
    lower === 'data.json' ||
    lower === 'appmanifest.json' ||
    lower === 'offline.json' ||
    lower === 'sw.js' ||
    lower === 'workermain.js'
  ) {
    return 'config';
  }
  return 'other';
}

function isEditableFile(relPath: string): boolean {
  const ext = path.extname(relPath).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

function walkWorkspaceFiles(): WorkspaceFileEntry[] {
  ensureWorkspaceDir();
  const entries: WorkspaceFileEntry[] = [];

  function walk(dir: string, prefix: string): void {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const rel = prefix ? `${prefix}/${item.name}` : item.name;
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        walk(fullPath, rel);
      } else if (item.isFile()) {
        const stat = fs.statSync(fullPath);
        entries.push({
          path: rel,
          size: stat.size,
          category: classifyPath(rel),
          editable: isEditableFile(rel),
        });
      }
    }
  }

  walk(WORKSPACE_DIR, '');
  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

function readTextIfExists(relPath: string): string | null {
  try {
    const full = resolveWorkspaceFile(relPath);
    if (!fs.existsSync(full)) return null;
    return fs.readFileSync(full, 'utf-8');
  } catch {
    return null;
  }
}

function parseC3DataSummary(rawDataJson: string | null): C3DataSummary | null {
  if (!rawDataJson) return null;
  try {
    const parsed = JSON.parse(rawDataJson);
    const project = Array.isArray(parsed?.project) ? parsed.project : null;
    if (!project) return null;

    const projectName = typeof project[0] === 'string' && project[0].trim() ? project[0] : 'Untitled Project';
    const firstLayout = typeof project[1] === 'string' ? project[1] : '';

    const rawObjects = Array.isArray(project[3])
      ? project[3]
      : Array.isArray(project[2])
        ? project[2]
        : [];
    const objectNames: string[] = [];
    for (const obj of rawObjects) {
      if (Array.isArray(obj) && typeof obj[0] === 'string') {
        objectNames.push(obj[0]);
      }
    }

    const rawLayouts = Array.isArray(project[5]) ? project[5] : [];
    const layouts: string[] = [];
    for (const layout of rawLayouts) {
      if (Array.isArray(layout) && typeof layout[0] === 'string') {
        layouts.push(layout[0]);
      }
    }

    const rawEventSheets = Array.isArray(project[6]) ? project[6] : [];
    const eventSheets: string[] = [];
    for (const sheet of rawEventSheets) {
      if (Array.isArray(sheet) && typeof sheet[0] === 'string') {
        eventSheets.push(sheet[0]);
      }
    }

    const viewportWidth = typeof project[10] === 'number' && project[10] > 0 ? project[10] : null;
    const viewportHeight = typeof project[11] === 'number' && project[11] > 0 ? project[11] : null;
    const fullscreenMode = typeof project[12] === 'number' ? project[12] : null;
    const raw16 = typeof project[16] === 'string' ? project[16] : '';
    const raw14 = typeof project[14] === 'string' ? project[14] : '';
    const version =
      raw16 ||
      (raw14 && !/^(nearest|bilinear|trilinear)$/i.test(raw14) ? raw14 : '');
    const author = typeof project[15] === 'string' ? project[15] : '';

    return {
      projectName,
      firstLayout,
      version,
      author,
      viewportWidth,
      viewportHeight,
      fullscreenMode,
      objectCount: objectNames.length,
      layoutCount: layouts.length,
      eventSheetCount: eventSheets.length,
      layouts,
      objectNames,
      eventSheets,
    };
  } catch {
    return null;
  }
}

function parseManifestConfig(rawManifest: string | null): ManifestConfig | null {
  if (!rawManifest) return null;
  try {
    const data = JSON.parse(rawManifest);
    return {
      name: typeof data.name === 'string' ? data.name : '',
      shortName: typeof data.short_name === 'string' ? data.short_name : '',
      display: typeof data.display === 'string' ? data.display : 'fullscreen',
      orientation: typeof data.orientation === 'string' ? data.orientation : 'any',
      backgroundColor: typeof data.background_color === 'string' ? data.background_color : '#000000',
      themeColor: typeof data.theme_color === 'string' ? data.theme_color : '#000000',
    };
  } catch {
    return null;
  }
}

function extractHtmlTitle(rawHtml: string | null): string | null {
  if (!rawHtml) return null;
  const match = rawHtml.match(/<title>([^<]*)<\/title>/i);
  return match ? match[1].trim() : null;
}

function inspectStyleConfig(rawCss: string | null, rawMainJs?: string | null): StyleConfig {
  const css = rawCss ?? '';
  const mainJs = rawMainJs ?? '';
  const domRuntimeEnabled =
    /const\s+e\s*=\s*false\s*;\s*window\["c3_runtimeInterface"\]/.test(mainJs) ||
    /useWorker\s*:\s*false/.test(mainJs);
  return {
    touchLocked:
      css.includes('touch-action: none') &&
      css.includes('overscroll-behavior: none'),
    pixelatedRendering:
      css.includes('image-rendering: pixelated') ||
      css.includes('image-rendering: crisp-edges'),
    safeAreaEnabled: css.includes('env(safe-area-inset-'),
    domRuntimeEnabled,
  };
}

export function getWorkspaceStatus(): WorkspaceStatus {
  const files = walkWorkspaceFiles();
  if (files.length === 0) {
    return {
      loaded: false,
      summary: null,
      files: [],
      audit: [],
    };
  }

  const fileSet = new Set(files.map((f) => f.path));
  const hasIndexHtml = fileSet.has('index.html');
  const hasDataJson = fileSet.has('data.json');
  const hasManifest = fileSet.has('appmanifest.json');
  const hasOfflineJson = fileSet.has('offline.json');
  const hasSwJs = fileSet.has('sw.js');

  const rawIndex = readTextIfExists('index.html');
  const rawCss = readTextIfExists('style.css');
  const rawMainJs = readTextIfExists('scripts/main.js');
  const rawDataJson = readTextIfExists('data.json');
  const rawManifest = readTextIfExists('appmanifest.json');
  const rawOffline = readTextIfExists('offline.json');

  const c3Data = parseC3DataSummary(rawDataJson);
  const manifestConfig = parseManifestConfig(rawManifest);
  const styleConfig = inspectStyleConfig(rawCss, rawMainJs);

  const gameTitle =
    c3Data?.projectName ||
    manifestConfig?.name ||
    extractHtmlTitle(rawIndex) ||
    'Construct 3 Build';

  const assetBreakdown: Record<AssetCategory, { count: number; bytes: number }> = {
    images: { count: 0, bytes: 0 },
    media: { count: 0, bytes: 0 },
    fonts: { count: 0, bytes: 0 },
    scripts: { count: 0, bytes: 0 },
    config: { count: 0, bytes: 0 },
    other: { count: 0, bytes: 0 },
  };

  let totalBytes = 0;
  for (const file of files) {
    totalBytes += file.size;
    assetBreakdown[file.category].count += 1;
    assetBreakdown[file.category].bytes += file.size;
  }

  const largestAssets = [...files]
    .filter((f) => f.path !== 'data.json')
    .sort((a, b) => b.size - a.size)
    .slice(0, 6);

  // Build real audit checks
  const audit: AuditCheck[] = [];

  if (hasIndexHtml) {
    const hasViewportCover = rawIndex?.includes('viewport-fit=cover') ?? false;
    const hasTouchLock = styleConfig.touchLocked;
    audit.push({
      id: 'touch-viewport',
      label: 'Touch & Viewport Lock',
      status: hasViewportCover && hasTouchLock ? 'pass' : 'warn',
      detail:
        hasViewportCover && hasTouchLock
          ? 'Viewport-fit cover, overscroll lock, and touch-action none are active.'
          : 'Missing overscroll/touch-action lock or viewport-fit=cover for mobile play.',
      actionId: 'lockTouchAndViewport',
    });
  }

  audit.push({
    id: 'pixel-rendering',
    label: 'Canvas Rendering Mode',
    status: 'info',
    detail: styleConfig.pixelatedRendering
      ? 'Crisp pixel-art canvas scaling (pixelated) is enabled.'
      : 'Standard smooth bilinear canvas scaling is active.',
    actionId: styleConfig.pixelatedRendering ? 'smoothRendering' : 'crispPixelRendering',
  });

  if (fileSet.has('scripts/main.js')) {
    audit.push({
      id: 'runtime-mode',
      label: 'Iframe / Web Runtime Mode',
      status: styleConfig.domRuntimeEnabled ? 'pass' : 'info',
      detail: styleConfig.domRuntimeEnabled
        ? 'DOM main-thread mode is baked into scripts/main.js for broad iframe & mobile compatibility.'
        : 'Web Worker mode (OffscreenCanvas) is active; switch to DOM mode if embedded iframes stall.',
      actionId: styleConfig.domRuntimeEnabled ? 'enableWorkerRuntime' : 'enableDomRuntime',
    });
  }

  if (hasOfflineJson) {
    let staleCount = 0;
    let missingCount = 0;
    try {
      const offline = JSON.parse(rawOffline || '{}');
      const listed = new Set<string>(Array.isArray(offline.fileList) ? offline.fileList : []);
      for (const f of files) {
        if (f.path !== 'sw.js' && f.path !== 'offline.json' && !listed.has(f.path)) {
          missingCount += 1;
        }
      }
      for (const entry of listed) {
        if (!fileSet.has(entry)) {
          staleCount += 1;
        }
      }
    } catch {
      missingCount = files.length;
    }

    audit.push({
      id: 'offline-sync',
      label: 'Offline Cache Manifest',
      status: missingCount === 0 && staleCount === 0 ? 'pass' : 'warn',
      detail:
        missingCount === 0 && staleCount === 0
          ? 'All build assets match offline.json fileList.'
          : `${missingCount} uncached file(s) and ${staleCount} stale path(s) in offline.json.`,
      actionId: 'syncOfflineManifest',
    });
  }

  if (hasManifest) {
    const validManifest = Boolean(manifestConfig?.name && manifestConfig?.display);
    audit.push({
      id: 'pwa-manifest',
      label: 'Web App Manifest',
      status: validManifest ? 'pass' : 'warn',
      detail: validManifest
        ? `Configured as "${manifestConfig?.name}" (${manifestConfig?.display}).`
        : 'Manifest is missing a display mode or app name.',
    });
  }

  const heavyAssets = files.filter(
    (f) =>
      (f.category === 'images' && f.size > 1024 * 1024) ||
      (f.category === 'media' && f.size > 3 * 1024 * 1024)
  );
  audit.push({
    id: 'asset-weight',
    label: 'Asset Payload Check',
    status: heavyAssets.length > 0 ? 'warn' : 'pass',
    detail:
      heavyAssets.length > 0
        ? `${heavyAssets.length} heavy media/image file(s) over 1–3 MB detected.`
        : 'All individual images and audio assets are compact.',
  });

  return {
    loaded: true,
    summary: {
      gameTitle,
      fileCount: files.length,
      totalBytes,
      hasIndexHtml,
      hasDataJson,
      hasManifest,
      hasOfflineJson,
      hasSwJs,
      assetBreakdown,
      largestAssets,
      c3Data,
      manifestConfig,
      styleConfig,
    },
    files,
    audit,
  };
}

export function readWorkspaceFile(relPath: string): {
  path: string;
  size: number;
  editable: boolean;
  isBinary: boolean;
  content?: string;
} {
  const sanitized = sanitizeRelativePath(relPath);
  const full = resolveWorkspaceFile(sanitized);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
    throw new Error(`File not found: ${sanitized}`);
  }
  const stat = fs.statSync(full);
  const editable = isEditableFile(sanitized);
  if (!editable) {
    return {
      path: sanitized,
      size: stat.size,
      editable: false,
      isBinary: true,
    };
  }
  return {
    path: sanitized,
    size: stat.size,
    editable: true,
    isBinary: false,
    content: fs.readFileSync(full, 'utf-8'),
  };
}

export function writeWorkspaceFile(relPath: string, content: string): WorkspaceStatus {
  const sanitized = sanitizeRelativePath(relPath);
  if (!isEditableFile(sanitized)) {
    throw new Error('Only text-based files can be edited directly.');
  }
  if (sanitized.toLowerCase().endsWith('.json') || sanitized.toLowerCase().endsWith('.webmanifest')) {
    JSON.parse(content);
  }
  const full = resolveWorkspaceFile(sanitized);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf-8');
  return getWorkspaceStatus();
}

const STUDIO_CSS_START = '/* BEGIN C3 BUILD STUDIO REFINEMENTS */';
const STUDIO_CSS_END = '/* END C3 BUILD STUDIO REFINEMENTS */';

function updateStudioCssBlock(
  css: string,
  updater: (opts: { touchLock: boolean; pixelated: boolean; safeArea: boolean }) => {
    touchLock: boolean;
    pixelated: boolean;
    safeArea: boolean;
  }
): string {
  const current = inspectStyleConfig(css);
  const next = updater({
    touchLock: current.touchLocked,
    pixelated: current.pixelatedRendering,
    safeArea: current.safeAreaEnabled,
  });

  const blockLines: string[] = [STUDIO_CSS_START];
  if (next.touchLock) {
    blockLines.push(
      'html, body {',
      '  margin: 0;',
      '  padding: 0;',
      '  width: 100%;',
      '  height: 100%;',
      '  overflow: hidden;',
      '  overscroll-behavior: none;',
      '  touch-action: none;',
      '  user-select: none;',
      '  -webkit-user-select: none;',
      '  -webkit-touch-callout: none;',
      '}',
      'canvas {',
      '  touch-action: none;',
      '  -webkit-tap-highlight-color: transparent;',
      '}'
    );
  }
  if (next.safeArea) {
    blockLines.push(
      'body {',
      '  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);',
      '  box-sizing: border-box;',
      '}'
    );
  }
  if (next.pixelated) {
    blockLines.push(
      'canvas {',
      '  image-rendering: -moz-crisp-edges;',
      '  image-rendering: -webkit-crisp-edges;',
      '  image-rendering: pixelated;',
      '  image-rendering: crisp-edges;',
      '}'
    );
  }
  blockLines.push(STUDIO_CSS_END);

  const blockPattern = new RegExp(
    `${STUDIO_CSS_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${STUDIO_CSS_END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
    'g'
  );
  const stripped = css.replace(blockPattern, '').trimEnd();
  if (blockLines.length <= 2) {
    return stripped + '\n';
  }
  return `${stripped}\n\n${blockLines.join('\n')}\n`;
}

export interface RefinePayload {
  action:
    | 'lockTouchAndViewport'
    | 'crispPixelRendering'
    | 'smoothRendering'
    | 'toggleSafeArea'
    | 'syncOfflineManifest'
    | 'enableDomRuntime'
    | 'enableWorkerRuntime'
    | 'updateMetadata';
  metadata?: {
    title?: string;
    shortName?: string;
    display?: string;
    orientation?: string;
    backgroundColor?: string;
    themeColor?: string;
    viewportWidth?: number;
    viewportHeight?: number;
  };
}

export function applyRefinement(payload: RefinePayload): WorkspaceStatus {
  const files = walkWorkspaceFiles();
  if (files.length === 0) {
    throw new Error('No Construct 3 build is loaded.');
  }

  const ensureCss = (): { full: string; content: string } => {
    const full = resolveWorkspaceFile('style.css');
    const content = fs.existsSync(full) ? fs.readFileSync(full, 'utf-8') : '';
    return { full, content };
  };

  if (payload.action === 'lockTouchAndViewport') {
    const htmlPath = resolveWorkspaceFile('index.html');
    if (fs.existsSync(htmlPath)) {
      let html = fs.readFileSync(htmlPath, 'utf-8');
      const desiredMeta =
        '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no, viewport-fit=cover">';
      if (/<meta\s+name=["']viewport["'][^>]*>/i.test(html)) {
        html = html.replace(/<meta\s+name=["']viewport["'][^>]*>/i, desiredMeta);
      } else if (/<head>/i.test(html)) {
        html = html.replace(/<head>/i, `<head>\n${desiredMeta}`);
      }
      fs.writeFileSync(htmlPath, html, 'utf-8');
    }

    const { full, content } = ensureCss();
    const updatedCss = updateStudioCssBlock(content, (opts) => ({
      ...opts,
      touchLock: true,
    }));
    fs.writeFileSync(full, updatedCss, 'utf-8');
  } else if (payload.action === 'crispPixelRendering') {
    const { full, content } = ensureCss();
    const updatedCss = updateStudioCssBlock(content, (opts) => ({
      ...opts,
      pixelated: true,
    }));
    fs.writeFileSync(full, updatedCss, 'utf-8');
  } else if (payload.action === 'smoothRendering') {
    const { full, content } = ensureCss();
    const updatedCss = updateStudioCssBlock(content, (opts) => ({
      ...opts,
      pixelated: false,
    }));
    fs.writeFileSync(full, updatedCss, 'utf-8');
  } else if (payload.action === 'toggleSafeArea') {
    const { full, content } = ensureCss();
    const updatedCss = updateStudioCssBlock(content, (opts) => ({
      ...opts,
      safeArea: !opts.safeArea,
    }));
    fs.writeFileSync(full, updatedCss, 'utf-8');
  } else if (payload.action === 'syncOfflineManifest') {
    const offlinePath = resolveWorkspaceFile('offline.json');
    const currentFiles = walkWorkspaceFiles()
      .map((f) => f.path)
      .filter((p) => p !== 'sw.js' && p !== 'offline.json');
    let existing: Record<string, unknown> = { version: Date.now(), fileList: currentFiles };
    if (fs.existsSync(offlinePath)) {
      try {
        existing = JSON.parse(fs.readFileSync(offlinePath, 'utf-8'));
      } catch {
        existing = {};
      }
    }
    existing.version = Date.now();
    existing.fileList = currentFiles;
    fs.writeFileSync(offlinePath, JSON.stringify(existing, null, 2) + '\n', 'utf-8');
  } else if (payload.action === 'enableDomRuntime' || payload.action === 'enableWorkerRuntime') {
    const mainJsPath = resolveWorkspaceFile('scripts/main.js');
    if (fs.existsSync(mainJsPath)) {
      let mainJs = fs.readFileSync(mainJsPath, 'utf-8');
      const targetFlag = payload.action === 'enableDomRuntime' ? 'false' : 'true';
      mainJs = mainJs.replace(
        /const\s+e\s*=\s*(?:true|false)\s*;\s*window\["c3_runtimeInterface"\]/,
        `const e=${targetFlag};window["c3_runtimeInterface"]`
      );
      mainJs = mainJs.replace(/useWorker\s*:\s*(?:true|false)/g, `useWorker:${targetFlag}`);
      fs.writeFileSync(mainJsPath, mainJs, 'utf-8');
    }
  } else if (payload.action === 'updateMetadata' && payload.metadata) {
    const meta = payload.metadata;

    if (meta.title && meta.title.trim()) {
      const cleanTitle = meta.title.trim();
      const htmlPath = resolveWorkspaceFile('index.html');
      if (fs.existsSync(htmlPath)) {
        let html = fs.readFileSync(htmlPath, 'utf-8');
        const escapedTitle = cleanTitle
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        if (/<title>[\s\S]*?<\/title>/i.test(html)) {
          html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
        }
        fs.writeFileSync(htmlPath, html, 'utf-8');
      }

      const dataPath = resolveWorkspaceFile('data.json');
      if (fs.existsSync(dataPath)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
          if (Array.isArray(parsed?.project)) {
            parsed.project[0] = cleanTitle;
            if (
              typeof meta.viewportWidth === 'number' &&
              meta.viewportWidth >= 160 &&
              meta.viewportWidth <= 8192 &&
              typeof parsed.project[10] === 'number'
            ) {
              parsed.project[10] = Math.round(meta.viewportWidth);
            }
            if (
              typeof meta.viewportHeight === 'number' &&
              meta.viewportHeight >= 160 &&
              meta.viewportHeight <= 8192 &&
              typeof parsed.project[11] === 'number'
            ) {
              parsed.project[11] = Math.round(meta.viewportHeight);
            }
            fs.writeFileSync(dataPath, JSON.stringify(parsed), 'utf-8');
          }
        } catch {
          // Skip data.json update if structure is non-standard
        }
      }
    }

    const manifestPath = resolveWorkspaceFile('appmanifest.json');
    let manifest: Record<string, unknown> = {};
    if (fs.existsSync(manifestPath)) {
      try {
        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      } catch {
        manifest = {};
      }
    }
    if (meta.title?.trim()) manifest.name = meta.title.trim();
    if (meta.shortName?.trim()) manifest.short_name = meta.shortName.trim();
    if (meta.display) manifest.display = meta.display;
    if (meta.orientation) manifest.orientation = meta.orientation;
    if (meta.backgroundColor) manifest.background_color = meta.backgroundColor;
    if (meta.themeColor) manifest.theme_color = meta.themeColor;
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');

    // Sync body background in style.css if backgroundColor provided
    if (meta.backgroundColor) {
      const { full, content } = ensureCss();
      if (/background(?:-color)?\s*:\s*#[0-9a-fA-F]{3,8}/i.test(content)) {
        const updated = content.replace(
          /background(?:-color)?\s*:\s*#[0-9a-fA-F]{3,8}/i,
          `background: ${meta.backgroundColor}`
        );
        fs.writeFileSync(full, updated, 'utf-8');
      }
    }
  }

  return getWorkspaceStatus();
}

export async function exportWorkspaceAsZip(): Promise<{ filename: string; buffer: Buffer }> {
  const status = getWorkspaceStatus();
  if (!status.loaded) {
    throw new Error('No Construct 3 build is loaded to export.');
  }

  const zip = new JSZip();
  for (const file of status.files) {
    const fullPath = resolveWorkspaceFile(file.path);
    zip.file(file.path, fs.readFileSync(fullPath));
  }

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const slug = (status.summary?.gameTitle || 'construct3-game')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'construct3-game';

  return {
    filename: `${slug}-refined.zip`,
    buffer,
  };
}

function validateUploadId(uploadId: string): string {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(uploadId)) {
    throw new Error('Invalid upload session identifier.');
  }
  return uploadId;
}

export function saveUploadChunk(uploadId: string, chunkIndex: number, data: Buffer): void {
  const safeId = validateUploadId(uploadId);
  if (!Number.isInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= MAX_UPLOAD_CHUNKS) {
    throw new Error('Invalid upload chunk index.');
  }
  const sessionDir = path.resolve(UPLOAD_TMP_DIR, safeId);
  if (!sessionDir.startsWith(UPLOAD_TMP_DIR + path.sep)) {
    throw new Error('Invalid upload session directory.');
  }
  fs.mkdirSync(sessionDir, { recursive: true });
  const chunkFile = path.join(sessionDir, `${String(chunkIndex).padStart(5, '0')}.part`);
  fs.writeFileSync(chunkFile, data);
}

export async function finishChunkedZipUpload(
  uploadId: string,
  totalChunks: number
): Promise<WorkspaceStatus> {
  const safeId = validateUploadId(uploadId);
  if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > MAX_UPLOAD_CHUNKS) {
    throw new Error('Invalid total chunk count.');
  }
  const sessionDir = path.resolve(UPLOAD_TMP_DIR, safeId);
  if (!sessionDir.startsWith(UPLOAD_TMP_DIR + path.sep)) {
    throw new Error('Invalid upload session directory.');
  }

  try {
    const parts: Buffer[] = [];
    let totalBytes = 0;
    for (let i = 0; i < totalChunks; i++) {
      const chunkFile = path.join(sessionDir, `${String(i).padStart(5, '0')}.part`);
      if (!fs.existsSync(chunkFile)) {
        throw new Error(`Missing upload chunk ${i + 1} of ${totalChunks}.`);
      }
      const buf = fs.readFileSync(chunkFile);
      totalBytes += buf.byteLength;
      if (totalBytes > MAX_UPLOAD_TOTAL_BYTES) {
        throw new Error('Uploaded archive exceeds the 200 MB limit.');
      }
      parts.push(buf);
    }

    const fullBuffer = Buffer.concat(parts);
    return await extractZipToWorkspace(fullBuffer);
  } finally {
    if (fs.existsSync(sessionDir)) {
      fs.rmSync(sessionDir, { recursive: true, force: true });
    }
  }
}
