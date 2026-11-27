import { memoryManager } from '../memory/MemoryManager.js';
import { localVectorStore } from '../memory/LocalVectorStore.js';

export class ToolRegistry {
  constructor() {
    this.tools = new Map();
    this.registerCoreMemoryTools();
  }

  registerTool({ name, description, parameters, riskLevel = 'safe', execute }) {
    if (!name || typeof execute !== 'function') {
      throw new Error(`Invalid tool registration for "${name}"`);
    }
    this.tools.set(name, {
      name,
      description,
      parameters,
      riskLevel,
      execute,
    });
  }

  getTool(name) {
    return this.tools.get(name) || null;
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

        // فحص الجلسات المستوردة المخزنة في مدير الجلسات لضمان عدم تفويت أي محادثة مستوردة
        const importedConversations = [];
        if (sourceType === 'all' || sourceType === 'shared_chat') {
          const allConvs = await memoryManager.listConversations(25);
          for (const meta of allConvs) {
            if (meta.sessionId?.startsWith('shared_') || meta.title?.includes('مستورد')) {
              const fullConv = await memoryManager.getOrCreateConversation(meta.sessionId);
              const transcript = (fullConv.messages || [])
                .map((m) => `[${m.role}]: ${m.content}`)
                .join('\n\n')
                .slice(0, 6000);
              if (transcript) {
                importedConversations.push({
                  sessionId: meta.sessionId,
                  title: meta.title,
                  transcriptPreview: transcript,
                });
              }
            }
          }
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
}

export const toolRegistry = new ToolRegistry();