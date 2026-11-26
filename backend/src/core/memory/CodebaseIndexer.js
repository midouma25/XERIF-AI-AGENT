import fs from 'node:fs/promises';
import path from 'node:path';
import { localVectorStore, LocalVectorStore } from './LocalVectorStore.js';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  'dist',
  'build',
  'out',
  '__pycache__',
  'venv',
  '.venv',
  'vector_store',
  'chroma_db',
  'qdrant_storage',
  'temp',
  'uploads',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.py', '.json', '.md', '.txt', '.html', '.css',
  '.sql', '.sh', '.ps1', '.yaml', '.yml', '.env.example',
]);

/**
 * مفهرس المشاريع البرمجية الذكي لـ XERIF-AI AGENT
 * يقرأ مستودعاتك المحلية ويقسمها إلى مقاطع متداخلة ويضّمنها محلياً على كرت RTX 2060
 */
export class CodebaseIndexer {
  static splitIntoLineChunks(content, linesPerChunk = 65, overlapLines = 12) {
    const lines = content.split(/\r?\n/);
    if (lines.length <= linesPerChunk) {
      return [{ text: content, startLine: 1, endLine: lines.length }];
    }

    const chunks = [];
    let start = 0;

    while (start < lines.length) {
      const end = Math.min(start + linesPerChunk, lines.length);
      const slice = lines.slice(start, end).join('\n');
      chunks.push({
        text: slice,
        startLine: start + 1,
        endLine: end,
      });

      if (end === lines.length) break;
      start += linesPerChunk - overlapLines;
    }

    return chunks;
  }

  static async walkDirectory(rootDir, currentDir = rootDir, collected = []) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry.name)) continue;

      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await this.walkDirectory(rootDir, fullPath, collected);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ALLOWED_EXTENSIONS.has(ext) || entry.name === '.env.example') {
          const stats = await fs.stat(fullPath);
          if (stats.size > 0 && stats.size <= 400 * 1024) {
            collected.push(fullPath);
          }
        }
      }
    }

    return collected;
  }

  static async indexDirectory(targetDir) {
    const resolvedRoot = path.resolve(targetDir);
    await localVectorStore.init();

    const files = await this.walkDirectory(resolvedRoot);
    let indexedFiles = 0;
    let skippedUnchanged = 0;
    let totalChunks = 0;

    for (const filePath of files) {
      const relativePath = path.relative(resolvedRoot, filePath).replace(/\\/g, '/');
      const sourceKey = `repo:${resolvedRoot}::${relativePath}`;

      try {
        const content = await fs.readFile(filePath, 'utf-8');
        const fullHash = LocalVectorStore.computeHash(content);

        if (localVectorStore.isSourceUnchanged(sourceKey, fullHash)) {
          skippedUnchanged++;
          continue;
        }

        localVectorStore.removeBySource(sourceKey);

        const chunks = this.splitIntoLineChunks(content);
        for (let i = 0; i < chunks.length; i++) {
          const chunk = chunks[i];
          const enrichedText = `File: ${relativePath} (Lines ${chunk.startLine}-${chunk.endLine})\n\`\`\`\n${chunk.text}\n\`\`\``;

          await localVectorStore.upsertChunk({
            source: sourceKey,
            chunkIndex: i,
            content: enrichedText,
            metadata: {
              rootDir: resolvedRoot,
              relativePath,
              startLine: chunk.startLine,
              endLine: chunk.endLine,
              type: 'codebase',
            },
          });
          totalChunks++;
        }

        localVectorStore.setSourceHash(sourceKey, fullHash);
        indexedFiles++;
      } catch (err) {
        console.warn(`[XERIF-AI Indexer] ⚠️ تخطي الملف ${relativePath}: ${err.message}`);
      }
    }

    await localVectorStore.persistNow();

    return {
      rootDirectory: resolvedRoot,
      scannedFiles: files.length,
      newlyIndexedFiles: indexedFiles,
      skippedUnchangedFiles: skippedUnchanged,
      newChunksEmbedded: totalChunks,
      storeStats: localVectorStore.getStats(),
    };
  }
}