import { memoryManager } from '../memory/MemoryManager.js';

/**
 * السجل المركزي للأدوات (MCP-Compatible Tool Registry) لـ XERIF-AI AGENT
 */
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
      riskLevel, // 'safe' | 'elevated' | 'destructive'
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
        'Search the local vector database for indexed codebase files, documentation, or past technical solutions using semantic similarity.',
      riskLevel: 'safe',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Natural language or technical search query' },
          topK: { type: 'number', description: 'Number of top matching chunks to return (default 5)' },
        },
        required: ['query'],
      },
      execute: async (args) => {
        const results = await memoryManager.semanticSearch(args.query, args.topK || 5);
        return {
          matchesFound: results.length,
          results: results.map((r) => ({
            source: r.source,
            score: Number(r.score.toFixed(3)),
            content: r.content,
          })),
        };
      },
    });
  }
}

export const toolRegistry = new ToolRegistry();