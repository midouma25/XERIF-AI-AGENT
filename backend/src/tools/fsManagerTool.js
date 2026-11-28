import fs from 'node:fs/promises';
import path from 'node:path';

const FORBIDDEN_SYSTEM_PREFIXES = [
  'c:\\windows',
  'c:\\program files',
  'c:\\program files (x86)',
  'c:\\programdata',
];

function resolveSafePath(targetPath, workspacePath) {
  const base = workspacePath || process.cwd();
  const resolved = path.isAbsolute(targetPath)
    ? path.normalize(targetPath)
    : path.resolve(base, targetPath);

  const lower = resolved.toLowerCase();
  for (const forbidden of FORBIDDEN_SYSTEM_PREFIXES) {
    if (lower.startsWith(forbidden)) {
      throw new Error(`Security Block: Access to Windows system path "${resolved}" is strictly forbidden.`);
    }
  }
  return resolved;
}

export const fsManagerTool = {
  name: 'fs_manager',
  description:
    'Manage local files and directories: list directory contents, read file content, write/create files, apply surgical search-and-replace patches, search text across files, or delete files.',
  riskLevel: 'elevated',
  parameters: {
    type: 'object',
    properties: {
      operation: {
        type: 'string',
        enum: ['list_dir', 'read_file', 'write_file', 'patch_file', 'search_text', 'delete_path'],
        description: 'File system operation to perform',
      },
      targetPath: {
        type: 'string',
        description: 'Absolute path (e.g. E:\\MyProject\\index.js) or path relative to workspace',
      },
      content: {
        type: 'string',
        description:
          'Full file content for write_file (omit inside JSON when providing raw content in <XERIF_FILE_CONTENT>...</XERIF_FILE_CONTENT> block after JSON)',
      },
      searchBlock: {
        type: 'string',
        description: 'Exact existing code snippet to replace (for patch_file)',
      },
      replaceBlock: {
        type: 'string',
        description: 'New code snippet to insert in place of searchBlock (for patch_file)',
      },
      query: {
        type: 'string',
        description: 'Text or regex pattern to search for (for search_text)',
      },
    },
    required: ['operation', 'targetPath'],
  },

  async execute(args, context = {}) {
    const { operation, targetPath, content, searchBlock, replaceBlock, query } = args;
    const resolvedPath = resolveSafePath(targetPath, context.workspacePath);

    switch (operation) {
      case 'list_dir': {
        const entries = await fs.readdir(resolvedPath, { withFileTypes: true });
        const items = entries
          .filter((e) => e.name !== 'node_modules' && e.name !== '.git')
          .map((e) => ({
            name: e.name,
            type: e.isDirectory() ? 'directory' : 'file',
            fullPath: path.join(resolvedPath, e.name),
          }));
        return { path: resolvedPath, count: items.length, items };
      }

      case 'read_file': {
        const stat = await fs.stat(resolvedPath);
        if (stat.size > 500 * 1024) {
          throw new Error(`File "${resolvedPath}" is too large (${stat.size} bytes). Max allowed is 500KB.`);
        }
        const fileText = await fs.readFile(resolvedPath, 'utf-8');
        const lines = fileText.split(/\r?\n/);
        return {
          path: resolvedPath,
          totalLines: lines.length,
          content: fileText,
        };
      }

      case 'write_file': {
        if (typeof content !== 'string') {
          throw new Error(
            'Missing file content for write_file. Output your JSON toolCall without "content" and immediately append <XERIF_FILE_CONTENT>your raw code</XERIF_FILE_CONTENT> after the JSON block.'
          );
        }
        await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
        await fs.writeFile(resolvedPath, content, 'utf-8');
        return {
          status: 'written',
          path: resolvedPath,
          bytesWritten: Buffer.byteLength(content, 'utf-8'),
        };
      }

      case 'patch_file': {
        if (!searchBlock || typeof replaceBlock !== 'string') {
          throw new Error('Parameters "searchBlock" and "replaceBlock" are required for patch_file.');
        }
        const original = await fs.readFile(resolvedPath, 'utf-8');
        if (!original.includes(searchBlock)) {
          throw new Error(
            `patch_file failed: Exact "searchBlock" not found in "${resolvedPath}". Read the file first to verify exact indentation and lines.`
          );
        }
        const updated = original.replace(searchBlock, replaceBlock);
        await fs.writeFile(resolvedPath, updated, 'utf-8');
        return {
          status: 'patched',
          path: resolvedPath,
          message: 'Code block successfully replaced.',
        };
      }

      case 'search_text': {
        if (!query) {
          throw new Error('Parameter "query" is required for search_text.');
        }
        const matches = [];
        const ignoreDirs = new Set([
          'node_modules',
          '.git',
          '.next',
          'dist',
          'build',
          'vector_store',
          '__pycache__',
        ]);

        async function scan(dir) {
          if (matches.length >= 40) return;
          const entries = await fs.readdir(dir, { withFileTypes: true });
          for (const entry of entries) {
            if (ignoreDirs.has(entry.name)) continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              await scan(full);
            } else if (entry.isFile()) {
              try {
                const stat = await fs.stat(full);
                if (stat.size > 300 * 1024) continue;
                const text = await fs.readFile(full, 'utf-8');
                const lines = text.split(/\r?\n/);
                lines.forEach((line, idx) => {
                  if (matches.length < 40 && line.toLowerCase().includes(query.toLowerCase())) {
                    matches.push({
                      file: full,
                      line: idx + 1,
                      preview: line.trim().slice(0, 180),
                    });
                  }
                });
              } catch {
                // تجاهل الملفات الثنائية غير النصية
              }
            }
          }
        }

        await scan(resolvedPath);
        return { root: resolvedPath, query, matchesCount: matches.length, matches };
      }

      case 'delete_path': {
        await fs.rm(resolvedPath, { recursive: true, force: true });
        return { status: 'deleted', path: resolvedPath };
      }

      default:
        throw new Error(`Unsupported fs_manager operation: ${operation}`);
    }
  },
};