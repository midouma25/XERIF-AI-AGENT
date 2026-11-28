import { memoryManager } from '../memory/MemoryManager.js';
import { localVectorStore } from '../memory/LocalVectorStore.js';

const DEFAULT_WORKSPACE = process.env.WORKSPACE_DIR || 'E:\\XERIF-AI AGENT\\workspace';

/**
 * استخراج المقطع الأكثر صلة من نص طويل بناءً على كلمات البحث
 */
function extractRelevantExcerpt(transcript, query, maxLength = 2800) {
  if (!transcript || transcript.length <= maxLength) return transcript;

  const keywords = String(query || '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const lowerText = transcript.toLowerCase();
  let bestIndex = 0;

  for (const kw of keywords) {
    const idx = lowerText.indexOf(kw);
    if (idx !== -1) {
      bestIndex = Math.max(0, idx - Math.floor(maxLength * 0.25));
      break;
    }
  }

  return transcript.slice(bestIndex, bestIndex + maxLength);
}

export class ToolRegistry {
  constructor() {
    this.tools = new Map();
    this.registerCoreMemoryTools();
    this.registerCoreDocumentTools();
  }

  registerTool({ name, description, parameters, riskLevel = 'safe', execute }) {
    if (!name || typeof execute !== 'function') {
      throw new Error(`Invalid tool registration for "${name}"`);
    }
    this.tools.set(name, {
      name,
      description,
      parameters: parameters || { type: 'object', properties: {} },
      riskLevel,
      execute,
    });
  }

  getTool(name) {
    return this.tools.get(name) || null;
  }

  hasTool(name) {
    return this.tools.has(name);
  }

  listTools() {
    return Array.from(this.tools.values()).map(({ name, description, parameters, riskLevel }) => ({
      name,
      description,
      parameters,
      riskLevel,
    }));
  }

  getToolsPromptSchema() {
    const toolsList = this.listTools();
    if (toolsList.length === 0) return 'No external tools currently registered.';

    return toolsList
      .map(
        (t) =>
          `- Tool Name: "${t.name}" [Risk: ${t.riskLevel}]\n  Description: ${t.description}\n  Parameters JSON Schema: ${JSON.stringify(t.parameters)}`
      )
      .join('\n\n');
  }

  /**
   * تنفيذ موحّد وآمن للأدوات مع التحقق من المعاملات وقياس زمن التنفيذ
   */
async executeTool(name, args = {}, context = {}) {
    const tool = this.getTool(name);
    if (!tool) {
      return {
        success: false,
        error: `Tool "${name}" is not registered in ToolRegistry.`,
      };
    }

    const safeArgs = args && typeof args === 'object' ? args : {};
    const requiredParams = tool.parameters?.required || [];
    const missingFields = requiredParams.filter(
      (field) => safeArgs[field] === undefined || safeArgs[field] === null || safeArgs[field] === ''
    );

    if (missingFields.length > 0) {
      return {
        success: false,
        error: `Missing required parameter(s) for "${name}": ${missingFields.join(', ')}`,
      };
    }

    const startedAt = Date.now();
    try {
      const result = await tool.execute(safeArgs, context);
      const durationMs = Date.now() - startedAt;

      if (result && typeof result === 'object' && !Array.isArray(result)) {
        return {
          ...result,
          _meta: { tool: name, durationMs },
        };
      }
      return result;
    } catch (err) {
      return {
        success: false,
        error: err?.message || `Unexpected error while executing "${name}"`,
        _meta: { tool: name, durationMs: Date.now() - startedAt },
      };
    }
  }

  registerCoreMemoryTools() {
    this.registerTool({
      name: 'memory_save',
      description:
        'Save an important user preference, architectural decision, project rule, or technical solution into permanent long-term memory.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'Unique short snake_case identifier' },
          content: { type: 'string', description: 'Detailed fact or rule to remember permanently' },
          category: { type: 'string', enum: ['preference', 'project', 'fact', 'solution', 'rule'] },
          importance: { type: 'number', description: 'Priority from 1 to 10' },
        },
        required: ['key', 'content'],
      },
      execute: async (args) => {
        return memoryManager.saveEpisodicFact({
          key: args.key,
          content: args.content,
          category: args.category || 'fact',
          importance: args.importance || 7,
        });
      },
    });

    this.registerTool({
      name: 'semantic_recall',
      description:
        'Search long-term semantic memory, imported shared conversations, saved facts, and indexed codebase files. Use sourceType="shared_chat" when searching for imported Gemini/ChatGPT conversations.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query in Arabic or English' },
          sourceType: {
            type: 'string',
            enum: ['all', 'shared_chat', 'memory', 'codebase'],
            description: 'Filter memory source type (default "all")',
          },
          topK: { type: 'number', description: 'Number of top matching chunks to return (default 6)' },
        },
        required: ['query'],
      },
      execute: async (args) => {
        const sourceType = args.sourceType || 'all';
        const results = await localVectorStore.search(args.query, {
          topK: args.topK || 6,
          minScore: 0.22,
          sourceType,
        });

        // فحص الجلسات المستوردة وترتيبها حسب الصلة لتجنب تضخم نافذة السياق
        const importedConversations = [];
        if (sourceType === 'all' || sourceType === 'shared_chat') {
          const allConvs = await memoryManager.listConversations(25);
          const queryTokens = String(args.query || '')
            .toLowerCase()
            .split(/\s+/)
            .filter((t) => t.length > 2);

          const candidates = [];
          for (const meta of allConvs) {
            if (meta.sessionId?.startsWith('shared_') || meta.title?.includes('مستورد')) {
              const fullConv = await memoryManager.getOrCreateConversation(meta.sessionId);
              const fullTranscript = (fullConv.messages || [])
                .map((m) => `[${m.role}]: ${m.content}`)
                .join('\n\n');

              if (!fullTranscript) continue;

              const haystack = `${meta.title || ''} ${fullTranscript}`.toLowerCase();
              const hitCount = queryTokens.reduce(
                (acc, token) => acc + (haystack.includes(token) ? 1 : 0),
                0
              );

              if (hitCount > 0 || sourceType === 'shared_chat') {
                candidates.push({
                  hitCount,
                  sessionId: meta.sessionId,
                  title: meta.title,
                  transcriptPreview: extractRelevantExcerpt(fullTranscript, args.query, 2800),
                });
              }
            }
          }

          candidates
            .sort((a, b) => b.hitCount - a.hitCount)
            .slice(0, 4)
            .forEach(({ sessionId, title, transcriptPreview }) => {
              importedConversations.push({ sessionId, title, transcriptPreview });
            });
        }

        return {
          matchesFound: results.length,
          importedSessionsFound: importedConversations.length,
          vectorResults: results.map((r) => ({
            source: r.source,
            score: Number(r.score.toFixed(3)),
            content: r.content,
          })),
          importedConversations,
        };
      },
    });
  }

  registerCoreDocumentTools() {
    this.registerTool({
      name: 'create_document',
      description:
        'Generate and save formatted Word (.docx) or PDF (.pdf) documents with full Arabic RTL support, headings, tables, and code blocks inside the active workspace.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          format: {
            type: 'string',
            enum: ['docx', 'pdf'],
            description: 'Target document format: "docx" for Microsoft Word or "pdf" for PDF.',
          },
          fileName: {
            type: 'string',
            description: 'Output file name (e.g., "architecture_report.pdf" or "contract.docx").',
          },
          title: {
            type: 'string',
            description: 'Main document heading/title.',
          },
          content: {
            type: 'string',
            description: 'Full Markdown content of the document (headings, lists, tables, code blocks).',
          },
        },
        required: ['format', 'fileName', 'content'],
      },
execute: async (args, context = {}) => {
        const { generateDocumentFile } = await import('../../services/DocumentGeneratorService.js');
        const workspaceDir = context?.workspacePath || DEFAULT_WORKSPACE;

        const result = await generateDocumentFile({
          format: args.format,
          fileName: args.fileName,
          title: args.title || '',
          content: args.content,
          workspaceDir,
        });

        return {
          ...result,
          previewUrl: `/api/workspace/file?path=${encodeURIComponent(result.path)}`,
          downloadUrl: `/api/workspace/file?path=${encodeURIComponent(result.path)}&download=1`,
        };
      },
    });
  }
}

export const toolRegistry = new ToolRegistry();