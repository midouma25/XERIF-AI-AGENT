import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localVectorStore, LocalVectorStore } from '../memory/LocalVectorStore.js';
import { CodebaseIndexer } from '../memory/CodebaseIndexer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_WATCH_DIR = path.resolve(__dirname, '../../../src');

const WATCHED_EXTS = new Set(['.js', '.jsx', '.ts', '.tsx', '.py', '.json', '.md']);

export class FileWatcherService {
  constructor() {
    this.watcher = null;
    this.debounceTimers = new Map();
    this.watchRoot = DEFAULT_WATCH_DIR;
  }

  start(targetDir = DEFAULT_WATCH_DIR) {
    this.stop();
    this.watchRoot = path.resolve(targetDir);

    try {
      this.watcher = fs.watch(this.watchRoot, { recursive: true }, (eventType, filename) => {
        if (!filename) return;
        const normalized = filename.replace(/\\/g, '/');
        if (
          normalized.includes('node_modules') ||
          normalized.includes('.next') ||
          normalized.includes('vector_store')
        ) {
          return;
        }

        const ext = path.extname(filename).toLowerCase();
        if (!WATCHED_EXTS.has(ext)) return;

        const fullPath = path.join(this.watchRoot, filename);
        if (this.debounceTimers.has(fullPath)) {
          clearTimeout(this.debounceTimers.get(fullPath));
        }

        const timer = setTimeout(() => {
          this.debounceTimers.delete(fullPath);
          this.reindexSingleFile(fullPath).catch(() => {});
        }, 2000);

        this.debounceTimers.set(fullPath, timer);
      });

      console.log(`👁️  [XERIF-AI FileWatcher]: يراقب التغييرات الحية في ${this.watchRoot}`);
    } catch (err) {
      console.warn(`[XERIF-AI FileWatcher] ⚠️ تعذر بدء المراقبة: ${err.message}`);
    }
  }

  async reindexSingleFile(filePath) {
    await localVectorStore.init();
    const relativePath = path.relative(this.watchRoot, filePath).replace(/\\/g, '/');
    const sourceKey = `repo:${this.watchRoot}::${relativePath}`;

    try {
      const stat = await fsPromises.stat(filePath);
      if (!stat.isFile() || stat.size === 0 || stat.size > 400 * 1024) return;

      const content = await fsPromises.readFile(filePath, 'utf-8');
      const fullHash = LocalVectorStore.computeHash(content);
      if (localVectorStore.isSourceUnchanged(sourceKey, fullHash)) return;

      localVectorStore.removeBySource(sourceKey);
      const chunks = CodebaseIndexer.splitIntoLineChunks(content);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        await localVectorStore.upsertChunk({
          source: sourceKey,
          chunkIndex: i,
          content: `File: ${relativePath} (Lines ${chunk.startLine}-${chunk.endLine})\n\`\`\`\n${chunk.text}\n\`\`\``,
          metadata: {
            rootDir: this.watchRoot,
            relativePath,
            startLine: chunk.startLine,
            endLine: chunk.endLine,
            type: 'codebase',
          },
        });
      }

      localVectorStore.setSourceHash(sourceKey, fullHash);
      await localVectorStore.persistNow();
      console.log(`🔄 [XERIF-AI FileWatcher]: تم تحديث فهرس الملف تلقائياً -> ${relativePath}`);
    } catch {
      // في حال تم حذف الملف، نزيله من المخزن الدلالي
      localVectorStore.removeBySource(sourceKey);
    }
  }

  stop() {
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
  }
}

export const fileWatcherService = new FileWatcherService();