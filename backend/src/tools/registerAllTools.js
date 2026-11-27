import { toolRegistry } from '../core/agent/ToolRegistry.js';
import { fsManagerTool } from './fsManagerTool.js';
import { terminalExecutorTool } from './terminalExecutorTool.js';
import { webResearcherTool } from './webResearcherTool.js';
import { visionInspectorTool } from './visionInspectorTool.js';
import { sharedChatReaderTool } from './sharedChatReaderTool.js';

export function registerAllTools() {
  toolRegistry.registerTool(fsManagerTool);
  toolRegistry.registerTool(terminalExecutorTool);
  toolRegistry.registerTool(webResearcherTool);
  toolRegistry.registerTool(visionInspectorTool);
  toolRegistry.registerTool(sharedChatReaderTool);
}