import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import {
  WORKSPACE_DIR,
  ensureWorkspaceDir,
  getWorkspaceStatus,
  extractZipToWorkspace,
  writeUploadedFolderToWorkspace,
  readWorkspaceFile,
  writeWorkspaceFile,
  applyRefinement,
  clearWorkspace,
  exportWorkspaceAsZip,
  saveUploadChunk,
  finishChunkedZipUpload,
  resolveWorkspaceFile,
  type RefinePayload,
} from './server/c3Service.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const uploadZip = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 150 * 1024 * 1024, // 150 MB zip limit
    files: 1,
  },
});

const uploadFolder = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 150 * 1024 * 1024,
    files: 3000,
  },
});

async function startServer(): Promise<void> {
  ensureWorkspaceDir();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '25mb' }));

  // Serve extracted Construct 3 game build in DOM-compatible preview mode (bypasses nested iframe Worker/SW issues)
  app.get('/c3-play-dom/scripts/main.js', (_req, res, next) => {
    try {
      const mainJsPath = resolveWorkspaceFile('scripts/main.js');
      if (!fs.existsSync(mainJsPath)) {
        next();
        return;
      }
      let mainJs = fs.readFileSync(mainJsPath, 'utf-8');
      mainJs = mainJs.replace(
        /const\s+e\s*=\s*(?:true|false)\s*;\s*window\["c3_runtimeInterface"\]/,
        'const e=false;window["c3_runtimeInterface"]'
      );
      mainJs = mainJs.replace(/useWorker\s*:\s*(?:true|false)/g, 'useWorker:false');
      res.setHeader('Cache-Control', 'no-store, must-revalidate');
      res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
      res.send(mainJs);
    } catch {
      next();
    }
  });

  app.get('/c3-play-dom/scripts/register-sw.js', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
    res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
    res.send('"use strict";window.C3_RegisterSW=async function(){};');
  });

  app.use(
    '/c3-play-dom',
    (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, must-revalidate');
      next();
    },
    express.static(WORKSPACE_DIR, {
      dotfiles: 'ignore',
      index: ['index.html'],
    })
  );

  app.use('/c3-play-dom', (_req, res) => {
    res.status(404).send('Asset not found in Construct 3 build.');
  });

  // Serve extracted Construct 3 game build for live iframe playtesting
  app.use(
    '/c3-play',
    (_req, res, next) => {
      res.setHeader('Cache-Control', 'no-store, must-revalidate');
      next();
    },
    express.static(WORKSPACE_DIR, {
      dotfiles: 'ignore',
      index: ['index.html'],
    })
  );

  app.use('/c3-play', (_req, res) => {
    res.status(404).send('Asset not found in Construct 3 build.');
  });

  app.get('/api/workspace/status', (_req, res) => {
    try {
      res.json(getWorkspaceStatus());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to inspect workspace.' });
    }
  });

  app.post('/api/workspace/upload-zip', uploadZip.single('bundle'), async (req, res) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a .zip archive to upload.' });
        return;
      }
      const status = await extractZipToWorkspace(req.file.buffer);
      res.json(status);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to unpack .zip archive.' });
    }
  });

  app.post('/api/workspace/upload-files', uploadFolder.array('files', 3000), (req, res) => {
    try {
      const uploadedFiles = req.files as Express.Multer.File[] | undefined;
      if (!uploadedFiles || uploadedFiles.length === 0) {
        res.status(400).json({ error: 'No files were uploaded from the selected folder.' });
        return;
      }

      let paths: unknown;
      try {
        paths = JSON.parse(String(req.body.paths || '[]'));
      } catch {
        res.status(400).json({ error: 'Invalid folder path metadata.' });
        return;
      }

      if (!Array.isArray(paths) || paths.length !== uploadedFiles.length) {
        res.status(400).json({ error: 'Mismatch between uploaded files and relative paths.' });
        return;
      }

      const payload = uploadedFiles.map((file, idx) => ({
        relativePath: typeof paths[idx] === 'string' ? paths[idx] : file.originalname,
        buffer: file.buffer,
      }));

      const status = writeUploadedFolderToWorkspace(payload);
      res.json(status);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to import folder.' });
    }
  });

  app.post(
    '/api/workspace/upload-chunk',
    express.raw({ type: 'application/octet-stream', limit: '6mb' }),
    (req, res) => {
      try {
        const uploadId = typeof req.query.uploadId === 'string' ? req.query.uploadId : '';
        const chunkIndex = Number(req.query.chunkIndex);
        if (!Buffer.isBuffer(req.body)) {
          res.status(400).json({ error: 'Chunk binary payload missing.' });
          return;
        }
        saveUploadChunk(uploadId, chunkIndex, req.body);
        res.json({ ok: true, chunkIndex });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to store chunk.' });
      }
    }
  );

  app.post('/api/workspace/upload-finish', async (req, res) => {
    try {
      const { uploadId, totalChunks } = req.body as { uploadId?: unknown; totalChunks?: unknown };
      if (typeof uploadId !== 'string' || typeof totalChunks !== 'number') {
        res.status(400).json({ error: 'uploadId and totalChunks are required.' });
        return;
      }
      const status = await finishChunkedZipUpload(uploadId, totalChunks);
      res.json(status);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to extract uploaded archive.' });
    }
  });

  app.get('/api/workspace/file', (req, res) => {
    try {
      const relPath = typeof req.query.path === 'string' ? req.query.path : '';
      if (!relPath) {
        res.status(400).json({ error: 'File path is required.' });
        return;
      }
      const result = readWorkspaceFile(relPath);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to read file.' });
    }
  });

  app.put('/api/workspace/file', (req, res) => {
    try {
      const { path: relPath, content } = req.body as { path?: unknown; content?: unknown };
      if (typeof relPath !== 'string' || typeof content !== 'string') {
        res.status(400).json({ error: 'Valid file path and string content are required.' });
        return;
      }
      const status = writeWorkspaceFile(relPath, content);
      res.json(status);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to save file.' });
    }
  });

  app.post('/api/workspace/refine', (req, res) => {
    try {
      const payload = req.body as RefinePayload;
      if (!payload || typeof payload.action !== 'string') {
        res.status(400).json({ error: 'Refinement action is required.' });
        return;
      }
      const status = applyRefinement(payload);
      res.json(status);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to apply refinement.' });
    }
  });

  app.post('/api/workspace/clear', (_req, res) => {
    try {
      clearWorkspace();
      res.json(getWorkspaceStatus());
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to clear workspace.' });
    }
  });

  app.get('/api/workspace/export-zip', async (_req, res) => {
    try {
      const { filename, buffer } = await exportWorkspaceAsZip();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to export build.' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Error handler for Multer / JSON body errors
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof Error) {
      res.status(500).json({ error: err.message });
      return;
    }
    next(err);
  });

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`C3 Build Studio running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
